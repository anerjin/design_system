import { useMemo, useState } from 'react';
import { Badge, Button, EmptyState, Icon } from '@neowave/core';
import { layoutPage } from '../shared/hash';
import { CatalogBrowse, CatalogFilterChecks, CatalogFilters, type CatalogChip } from './catalog-browse';
import {
  CAREER_BANDS,
  JOBS,
  JOBS_ID,
  JOB_TYPES,
  REGIONS,
  ROLES,
  careerText,
  companyOf,
  ddayText,
  inBand,
  matchesQuery,
  postedText,
  salaryText,
  type CareerBand,
  type Job,
  type JobRegion,
  type JobRole,
  type JobType,
} from './jobs-data';
import { ListingCard } from './listing-card';
import { SiteHero } from './site-frame';
import { ThumbArt } from './thumb-art';

export const jobHref = (id: string) => layoutPage(JOBS_ID, { job: id });
export const jobsHref = (view?: 'saved' | 'applied') => layoutPage(JOBS_ID, { view });

const regionLabel = (region: JobRegion) => REGIONS.find((r) => r.id === region)!.label;
const typeLabel = (type: JobType) => JOB_TYPES.find((t) => t.id === type)!.label;

/** 기술 · 키워드 줄 — 카드와 상세가 같이 쓴다 */
export function JobTags({ job, max }: { job: Job; max?: number }) {
  return (
    <ul className="jobs-tags" aria-label="기술 · 키워드">
      {job.skills.slice(0, max).map((skill) => (
        <li key={skill}>
          <Badge size="sm" variant="outline">
            {skill}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/** 근무지 · 경력 · 고용 형태 한 줄 */
export const jobMeta = (job: Job) =>
  `${regionLabel(job.region)} ${job.region === 'remote' ? '' : job.area} · ${careerText(job.career)} · ${typeLabel(job.type)}`.replace(
    '  ',
    ' ',
  );

/** 마감 배지 — 3일 안이면 주의 색 */
export function DeadlineBadge({ job }: { job: Job }) {
  const soon = job.deadlineIn !== null && job.deadlineIn <= 3;
  return (
    <Badge size="sm" variant={soon ? 'solid' : 'soft'} color={soon ? 'warning' : undefined}>
      {ddayText(job.deadlineIn)}
    </Badge>
  );
}

export interface JobCardProps {
  job: Job;
  saved: boolean;
  applied: boolean;
  onToggleSave: (job: Job) => void;
  headingLevel?: 'h2' | 'h3';
}

export function JobCard({ job, saved, applied, onToggleSave, headingLevel }: JobCardProps) {
  const company = companyOf(job);
  return (
    <ListingCard
      className="jobs-card"
      headingLevel={headingLevel}
      media={<ThumbArt tone={company.tone} icon={company.icon} ratio="wide" iconSize={30} />}
      badges={
        <>
          <DeadlineBadge job={job} />
          {applied ? (
            <Badge size="sm" color="success">
              지원 완료
            </Badge>
          ) : (
            job.postedAgo <= 2 && (
              <Badge size="sm" variant="soft" color="info">
                새 공고
              </Badge>
            )
          )}
        </>
      }
      wish={{ kind: 'bookmark', pressed: saved, label: `${job.title} 저장`, onToggle: () => onToggleSave(job) }}
      before={
        <span className="jobs-card-company">
          {company.name} · {company.industry}
        </span>
      }
      title={job.title}
      href={jobHref(job.id)}
      foot={
        <>
          <span className="jobs-card-salary">{salaryText(job)}</span>
          <span>{postedText(job.postedAgo)}</span>
        </>
      }
    >
      <p className="jobs-card-meta">{jobMeta(job)}</p>
      <JobTags job={job} max={3} />
    </ListingCard>
  );
}

type Sort = 'recent' | 'deadline' | 'salary' | 'applicants';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'recent', label: '최신순' },
  { value: 'deadline', label: '마감 임박순' },
  { value: 'salary', label: '연봉 높은순' },
  { value: 'applicants', label: '지원자 적은순' },
];
const BY: Record<Sort, (a: Job, b: Job) => number> = {
  recent: (a, b) => a.postedAgo - b.postedAgo,
  deadline: (a, b) => (a.deadlineIn ?? 999) - (b.deadlineIn ?? 999),
  salary: (a, b) => (b.salary?.[1] ?? -1) - (a.salary?.[1] ?? -1),
  applicants: (a, b) => a.applicants - b.applicants,
};

type Extra = 'salary' | 'remote' | 'soon';
const EXTRAS: { value: Extra; label: string; test: (job: Job) => boolean }[] = [
  { value: 'salary', label: '연봉 공개', test: (job) => job.salary !== null },
  { value: 'remote', label: '재택 가능', test: (job) => job.remote !== 'office' },
  { value: 'soon', label: '7일 안에 마감', test: (job) => job.deadlineIn !== null && job.deadlineIn <= 7 },
];

interface Filters {
  roles: JobRole[];
  careers: CareerBand[];
  types: JobType[];
  regions: JobRegion[];
  extras: Extra[];
}
const NO_FILTERS: Filters = { roles: [], careers: [], types: [], regions: [], extras: [] };
const PAGE = 9;

export interface JobsListProps {
  query: string;
  onClearQuery: () => void;
  savedOnly: boolean;
  saved: readonly string[];
  applied: readonly string[];
  onToggleSave: (job: Job) => void;
}

/** 공고 목록 — 소개 띠 + 필터 · 정렬 · 카드 격자(CatalogBrowse) */
export function JobsList({ query, onClearQuery, savedOnly, saved, applied, onToggleSave }: JobsListProps) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>('recent');
  const [shown, setShown] = useState(PAGE);
  const update = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setShown(PAGE);
  };

  // 저장 · 검색어로 먼저 거르고(필터 개수의 바탕), 그다음 필터
  const pool = useMemo(
    () => JOBS.filter((job) => (!savedOnly || saved.includes(job.id)) && matchesQuery(job, query)),
    [savedOnly, saved, query],
  );
  const pass = (job: Job, skip?: keyof Filters) =>
    (skip === 'roles' || !filters.roles.length || filters.roles.includes(job.role)) &&
    (skip === 'careers' || !filters.careers.length || filters.careers.some((band) => inBand(job, band))) &&
    (skip === 'types' || !filters.types.length || filters.types.includes(job.type)) &&
    (skip === 'regions' || !filters.regions.length || filters.regions.includes(job.region)) &&
    (skip === 'extras' || filters.extras.every((extra) => EXTRAS.find((e) => e.value === extra)!.test(job)));
  const results = useMemo(() => pool.filter((job) => pass(job)).sort(BY[sort]), [pool, filters, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  // 각 묶음의 개수는 그 묶음만 빼고 거른 결과로 센다(고르면 몇 개가 되는지)
  const countOf = (group: keyof Filters, test: (job: Job) => boolean) => pool.filter((job) => pass(job, group) && test(job)).length;

  const chips: CatalogChip[] = [
    ...filters.roles.map((role) => ({
      key: role,
      label: ROLES.find((r) => r.id === role)!.label,
      clear: () => update({ roles: filters.roles.filter((x) => x !== role) }),
    })),
    ...filters.careers.map((band) => ({
      key: band,
      label: band === 'new' ? '신입' : `경력 ${CAREER_BANDS.find((b) => b.id === band)!.label}`,
      clear: () => update({ careers: filters.careers.filter((x) => x !== band) }),
    })),
    ...filters.types.map((type) => ({
      key: type,
      label: typeLabel(type),
      clear: () => update({ types: filters.types.filter((x) => x !== type) }),
    })),
    ...filters.regions.map((region) => ({
      key: region,
      label: regionLabel(region),
      clear: () => update({ regions: filters.regions.filter((x) => x !== region) }),
    })),
    ...filters.extras.map((extra) => ({
      key: extra,
      label: EXTRAS.find((e) => e.value === extra)!.label,
      clear: () => update({ extras: filters.extras.filter((x) => x !== extra) }),
    })),
  ];

  const filterPanel = () => (
    <CatalogFilters>
      <CatalogFilterChecks
        legend="직군"
        options={ROLES.map((r) => ({ value: r.id, label: r.label, count: countOf('roles', (job) => job.role === r.id) }))}
        value={filters.roles}
        onChange={(roles) => update({ roles })}
      />
      <CatalogFilterChecks
        legend="경력"
        options={CAREER_BANDS.map((b) => ({ value: b.id, label: b.label, count: countOf('careers', (job) => inBand(job, b.id)) }))}
        value={filters.careers}
        onChange={(careers) => update({ careers })}
      />
      <CatalogFilterChecks
        legend="고용 형태"
        options={JOB_TYPES.map((t) => ({ value: t.id, label: t.label, count: countOf('types', (job) => job.type === t.id) }))}
        value={filters.types}
        onChange={(types) => update({ types })}
      />
      <CatalogFilterChecks
        legend="근무지"
        options={REGIONS.map((r) => ({ value: r.id, label: r.label, count: countOf('regions', (job) => job.region === r.id) }))}
        value={filters.regions}
        onChange={(regions) => update({ regions })}
      />
      <CatalogFilterChecks
        legend="조건"
        options={EXTRAS.map((e) => ({ value: e.value, label: e.label, count: countOf('extras', e.test) }))}
        value={filters.extras}
        onChange={(extras) => update({ extras })}
      />
    </CatalogFilters>
  );

  const fresh = JOBS.filter((job) => job.postedAgo <= 7).length;
  const closing = JOBS.filter((job) => job.deadlineIn !== null && job.deadlineIn <= 3).length;

  const empty = (clearAll: () => void) =>
    savedOnly && !JOBS.some((job) => saved.includes(job.id)) ? (
      <EmptyState
        size="lg"
        role="status"
        icon={<Icon name="bookmark" />}
        title="저장한 공고가 없어요"
        description="카드의 책갈피를 누르면 여기에 모아 둡니다. 마감이 다가오면 알려 드려요."
        actions={
          <Button as="a" size="sm" variant="surface" href={jobsHref()}>
            모든 공고 보기
          </Button>
        }
      />
    ) : (
      <EmptyState
        size="lg"
        role="status"
        icon={<Icon name="search" />}
        title="조건에 맞는 공고가 없어요"
        description={query.trim() ? `‘${query.trim()}’에 맞는 공고가 없어요. 검색어나 필터를 줄여 보세요.` : '필터를 줄여 보세요.'}
        actions={
          <>
            {query.trim() && (
              <Button size="sm" variant="outline" onClick={onClearQuery}>
                검색어 지우기
              </Button>
            )}
            {chips.length > 0 && (
              <Button size="sm" variant="surface" onClick={clearAll}>
                필터 모두 풀기
              </Button>
            )}
          </>
        }
      />
    );

  return (
    <div className="jobs-list">
      <SiteHero
        eyebrow={savedOnly ? '저장한 공고' : '채용 공고'}
        title={savedOnly ? '나중에 볼 공고' : '다음 일을 찾고 있나요?'}
        lead={
          savedOnly
            ? `저장한 공고 ${saved.length}개 · 마감이 가까운 것부터 보려면 ‘마감 임박순’으로 바꿔 보세요`
            : `공고 ${JOBS.length}개 · 이번 주 새 공고 ${fresh}개 · 3일 안에 마감 ${closing}개`
        }
      />
      <CatalogBrowse
        label="공고 목록"
        minItemWidth="240px"
        filters={filterPanel}
        chips={chips}
        onClearFilters={() => update(NO_FILTERS)}
        total={results.length}
        countLabel={(n) => (
          <>
            {query.trim() ? `‘${query.trim()}’ ` : ''}공고 <strong>{n}</strong>개
          </>
        )}
        showLabel={(n) => `공고 ${n}개 보기`}
        toolbar={
          <Button
            size="sm"
            variant="surface"
            pressed={savedOnly}
            leftIcon={<Icon name="bookmark" size={14} />}
            onClick={() => (window.location.hash = savedOnly ? jobsHref() : jobsHref('saved'))}
          >
            저장 {saved.length}
          </Button>
        }
        sort={{ value: sort, options: SORTS, onChange: setSort }}
        items={results.slice(0, shown)}
        getKey={(job) => job.id}
        renderItem={(job) => (
          <JobCard job={job} saved={saved.includes(job.id)} applied={applied.includes(job.id)} onToggleSave={onToggleSave} />
        )}
        pageSize={PAGE}
        onMore={() => setShown((n) => n + PAGE)}
        empty={empty}
      />
    </div>
  );
}
