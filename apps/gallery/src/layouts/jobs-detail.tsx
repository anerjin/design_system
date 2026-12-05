import type { RefObject } from 'react';
import { Alert, Badge, Breadcrumb, Button, DescriptionList, Icon, Steps } from '@neowave/core';
import { copyWithToast } from '../shared/clipboard';
import { layoutPage } from '../shared/hash';
import {
  JOBS,
  JOBS_ID,
  JOB_TYPES,
  REMOTE_LABEL,
  ROLES,
  careerText,
  companyOf,
  ddayText,
  postedText,
  processOf,
  salaryText,
  type Application,
  type Job,
} from './jobs-data';
import { DetailPage, DetailSection } from './detail-page';
import { DeadlineBadge, JobCard, JobTags, jobHref, jobMeta, jobsHref } from './jobs-list';
import { SectionNav, useSectionSpy } from './section-nav';
import { ThumbArt } from './thumb-art';

const SECTIONS = [
  { id: 'duties', label: '주요 업무' },
  { id: 'requirements', label: '자격 요건' },
  { id: 'preferred', label: '우대 사항' },
  { id: 'process', label: '채용 절차' },
  { id: 'company', label: '회사 · 혜택' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];
const SECTION_IDS = SECTIONS.map((s) => s.id);
const sectionId = (id: SectionId) => `jobs-section-${id}`;

const deadlineDate = (inDays: number) => {
  const date = new Date();
  date.setDate(date.getDate() + inDays);
  return date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
};

export interface JobDetailProps {
  job: Job;
  saved: boolean;
  /** 이 공고에 낸 지원 — 취소한 것은 빼고 넘긴다(다시 지원할 수 있게) */
  application?: Application;
  savedIds: readonly string[];
  appliedIds: readonly string[];
  onToggleSave: (job: Job) => void;
  onApply: (job: Job) => void;
  bodyRef: RefObject<HTMLDivElement>;
}

/** 공고 상세 — 머리(회사 · 제목 · 태그 · 저장 · 공유), 붙는 요약 카드(지원하기), 구역 목차 + 본문, 비슷한 공고 */
export function JobDetail({ job, saved, application, savedIds, appliedIds, onToggleSave, onApply, bodyRef }: JobDetailProps) {
  const company = companyOf(job);
  const process = processOf(job);
  const { active, jump } = useSectionSpy(bodyRef, SECTION_IDS, sectionId);
  const role = ROLES.find((r) => r.id === job.role)!;
  const similar = JOBS.filter((other) => other.id !== job.id && (other.role === job.role || other.company === job.company)).slice(0, 3);

  const share = () =>
    copyWithToast(`${window.location.origin}${window.location.pathname}${jobHref(job.id)}`, { ok: '공고 링크를 복사했어요.' });

  const list = (items: string[]) => (
    <ul className="jobs-detail-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );

  return (
    <DetailPage
      className="jobs-detail"
      asideLabel="공고 요약"
      head={
        <>
          <Breadcrumb
            size="sm"
            items={[
              { id: 'all', label: '채용 공고', href: jobsHref() },
              { id: 'role', label: role.label, href: jobsHref() },
              { id: 'here', label: job.title },
            ]}
          />
          <div className="jobs-detail-title-row">
            <ThumbArt className="jobs-detail-logo" tone={company.tone} icon={company.icon} ratio="square" iconSize={26} rounded />
            <div className="jobs-detail-title">
              <p className="jobs-detail-company">
                {company.name} · {company.industry} · {company.people.toLocaleString('ko-KR')}명
              </p>
              <h1 tabIndex={-1}>{job.title}</h1>
              <p className="jobs-detail-meta">
                <DeadlineBadge job={job} />
                <span>{jobMeta(job)}</span>
                <span>{postedText(job.postedAgo)}</span>
              </p>
            </div>
            <div className="jobs-detail-actions">
              <Button size="sm" variant="surface" leftIcon={<Icon name="share-2" size={14} />} onClick={share}>
                공유
              </Button>
              <Button
                size="sm"
                variant="surface"
                pressed={saved}
                leftIcon={<Icon name="bookmark" size={14} />}
                onClick={() => onToggleSave(job)}
              >
                {saved ? '저장함' : '저장'}
              </Button>
            </div>
          </div>
          <p className="jobs-detail-summary">{job.summary}</p>
          <JobTags job={job} />
        </>
      }
      aside={
        <div className="jobs-detail-card">
          <DescriptionList
            size="sm"
            layout="side"
            items={[
              { key: 'career', label: '경력', value: careerText(job.career) },
              { key: 'type', label: '고용 형태', value: JOB_TYPES.find((t) => t.id === job.type)!.label },
              { key: 'place', label: '근무지', value: job.region === 'remote' ? '어디서나' : job.area },
              { key: 'remote', label: '근무 방식', value: REMOTE_LABEL[job.remote] },
              { key: 'salary', label: job.type === 'intern' ? '급여' : '연봉', value: salaryText(job) },
              {
                key: 'deadline',
                label: '마감',
                value: job.deadlineIn === null ? '상시 채용' : `${deadlineDate(job.deadlineIn)} (${ddayText(job.deadlineIn)})`,
              },
              { key: 'applicants', label: '지원자', value: `${job.applicants + (application ? 1 : 0)}명` },
            ]}
          />
          {application ? (
            <Alert
              color={application.result === 'rejected' ? undefined : 'success'}
              variant="soft"
              icon={<Icon name="circle-check" size={16} />}
              title={
                application.result === 'progress' ? '지원했어요' : application.result === 'passed' ? '최종 합격했어요' : '결과가 나왔어요'
              }
              description={application.result === 'progress' ? `지금 단계: ${process[application.stage]}` : undefined}
              actions={
                <Button as="a" size="xs" variant="surface" href={jobsHref('applied')}>
                  지원 현황
                </Button>
              }
            />
          ) : (
            <Button color="primary" block onClick={() => onApply(job)}>
              지원하기
            </Button>
          )}
          {!application && job.deadlineIn !== null && job.deadlineIn <= 3 && (
            <p className="jobs-detail-hurry">
              <Icon name="clock" size={14} />{' '}
              {job.deadlineIn === 0 ? '오늘 마감이에요' : job.deadlineIn === 1 ? '내일 마감이에요' : `${job.deadlineIn}일 뒤 마감이에요`}
            </p>
          )}
        </div>
      }
      after={
        similar.length > 0 && (
          <section className="jobs-detail-similar" aria-labelledby="jobs-similar-h">
            <h2 id="jobs-similar-h">비슷한 공고</h2>
            <ul className="jobs-detail-similar-list">
              {similar.map((other) => (
                <li key={other.id}>
                  <JobCard
                    job={other}
                    saved={savedIds.includes(other.id)}
                    applied={appliedIds.includes(other.id)}
                    onToggleSave={onToggleSave}
                  />
                </li>
              ))}
            </ul>
          </section>
        )
      }
    >
      <SectionNav
        label="공고 내용"
        items={SECTIONS}
        active={active}
        href={(id) => layoutPage(JOBS_ID, { job: job.id, section: id })}
        onJump={jump}
      />
      <DetailSection divided id={sectionId('duties')} title="주요 업무">
        {list(job.duties)}
      </DetailSection>
      <DetailSection divided id={sectionId('requirements')} title="자격 요건">
        {list(job.requirements)}
      </DetailSection>
      <DetailSection divided id={sectionId('preferred')} title="우대 사항">
        {list(job.preferred)}
      </DetailSection>
      <DetailSection divided id={sectionId('process')} title="채용 절차">
        <Steps
          className="jobs-detail-steps"
          direction="vertical"
          steps={process}
          currentStep={application?.result === 'progress' ? application.stage : -1}
          aria-label="채용 절차"
        />
        <p className="jobs-detail-note">단계마다 결과를 메일로 알려 드려요. 서류 검토는 보통 일주일 안에 끝나요.</p>
      </DetailSection>
      <DetailSection divided id={sectionId('company')} title={`${company.name}은 이런 곳이에요`}>
        <p className="jobs-detail-text">{company.about}</p>
        <ul className="jobs-detail-benefits" aria-label="복지 · 혜택">
          {company.benefits.map((benefit) => (
            <li key={benefit}>
              <Badge variant="soft" size="md">
                {benefit}
              </Badge>
            </li>
          ))}
        </ul>
      </DetailSection>
    </DetailPage>
  );
}
