import { useId, useRef, useState, type CSSProperties } from 'react';
import {
  Badge,
  Button,
  DescriptionList,
  EmptyState,
  Icon,
  Modal,
  Radio,
  RadioGroup,
  Select,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { INDUSTRIES, PROJECTS, SERVICES, type Industry, type Project, type ServiceId } from './landing-agency-data';

/* 에이전시 랜딩의 작업: 서비스 칩 + 업종 고르기 → 작업 카드 → 사례 창(앞뒤 작업, 비슷한 프로젝트 문의). */

const serviceOf = (id: ServiceId) => SERVICES.find((service) => service.id === id)!;
const industryOf = (value: Industry) => INDUSTRIES.find((item) => item.value === value)!.label;

const COVER = {
  rings: 'landing-agency-cover--rings',
  grid: 'landing-agency-cover--grid',
  stripes: 'landing-agency-cover--stripes',
  arc: 'landing-agency-cover--arc',
  dots: 'landing-agency-cover--dots',
  blocks: 'landing-agency-cover--blocks',
} as const;

export function AgencyCover({ project, large = false }: { project: Project; large?: boolean }) {
  return (
    <div
      className={`landing-agency-cover ${COVER[project.cover]}`}
      data-large={large || undefined}
      style={{ '--agency-cat': serviceOf(project.service).tint } as CSSProperties}
      aria-hidden="true"
    >
      <span className="landing-agency-cover-mark">{project.client.slice(0, 1)}</span>
    </div>
  );
}

export function AgencyWork({ onInquire }: { onInquire: (service: ServiceId) => void }) {
  const uid = useId();
  const [service, setService] = useState<'all' | ServiceId>('all');
  const [industry, setIndustry] = useState<'all' | Industry>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, announce] = useAnnouncer();
  const filtersRef = useRef<HTMLDivElement>(null);

  const byIndustry = industry === 'all' ? PROJECTS : PROJECTS.filter((project) => project.industry === industry);
  const list = service === 'all' ? byIndustry : byIndustry.filter((project) => project.service === service);
  const countOf = (key: 'all' | ServiceId) =>
    key === 'all' ? byIndustry.length : byIndustry.filter((project) => project.service === key).length;

  const openIndex = list.findIndex((project) => project.id === openId);
  const open = openIndex >= 0 ? list[openIndex] : null;

  const update = (nextService: typeof service, nextIndustry: typeof industry) => {
    setService(nextService);
    setIndustry(nextIndustry);
    const scoped = nextIndustry === 'all' ? PROJECTS : PROJECTS.filter((project) => project.industry === nextIndustry);
    const count = nextService === 'all' ? scoped.length : scoped.filter((project) => project.service === nextService).length;
    announce(`작업 ${count}개`);
  };

  return (
    <div className="landing-agency-work">
      <div className="landing-agency-filters" ref={filtersRef} data-reveal>
        <RadioGroup
          name={`${uid}-service`}
          value={service}
          onChange={(event) => update(event.target.value as typeof service, industry)}
          aria-label="서비스로 거르기"
        >
          {(['all', ...SERVICES.map((item) => item.id)] as const).map((key) => {
            const label = key === 'all' ? '전체' : serviceOf(key).label;
            const category = key === 'all' ? undefined : serviceOf(key).category;
            const count = countOf(key);
            return (
              <Radio
                key={key}
                variant="chip"
                value={key}
                aria-label={`${label} ${count}개`}
                label={
                  <>
                    {label}
                    <Badge count={count} category={category} variant={category ? 'soft' : undefined} aria-hidden="true" />
                  </>
                }
              />
            );
          })}
        </RadioGroup>
        <Select
          size="sm"
          aria-label="업종"
          className="landing-agency-industry"
          value={industry}
          onChange={(event) => update(service, event.target.value as typeof industry)}
          options={INDUSTRIES.map((item) => ({ value: item.value, label: item.label }))}
        />
      </div>

      {list.length ? (
        <ul className="landing-agency-grid" key={`${service}-${industry}`}>
          {list.map((project, index) => (
            <li key={project.id} data-wide={project.wide || undefined} style={{ '--i': index } as CSSProperties}>
              <article className="landing-agency-card">
                <AgencyCover project={project} />
                <div className="landing-agency-card-body">
                  <p className="landing-agency-card-meta">
                    {project.client} · {project.year}
                  </p>
                  <h3 className="landing-agency-card-title">
                    <button
                      type="button"
                      className="landing-agency-card-button"
                      aria-haspopup="dialog"
                      onClick={() => setOpenId(project.id)}
                    >
                      {project.title}
                    </button>
                  </h3>
                  <p className="landing-agency-card-summary">{project.summary}</p>
                  <span className="landing-agency-card-tags">
                    <Badge category={serviceOf(project.service).category} variant="soft">
                      {serviceOf(project.service).label}
                    </Badge>
                    <Badge variant="ghost">
                      {industryOf(project.industry)}
                    </Badge>
                  </span>
                </div>
                <span className="landing-agency-card-arrow" aria-hidden="true">
                  <Icon name="arrow-up-right" size={18} />
                </span>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          variant="dashed"
          icon={<Icon name="layout-grid" size={22} />}
          title="이 조건의 작업은 아직 없어요"
          description={`${industryOf(industry as Industry)} 업종의 ${serviceOf(service as ServiceId).label} 작업은 준비 중이에요. 처음이 되어 주실래요?`}
          actions={
            <>
              <Button
                size="sm"
                variant="surface"
                onClick={() => {
                  update('all', 'all');
                  requestAnimationFrame(() => filtersRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus());
                }}
              >
                필터 초기화
              </Button>
              <Button size="sm" color="primary" onClick={() => onInquire(service as ServiceId)}>
                이 작업 문의하기
              </Button>
            </>
          }
        />
      )}
      <LiveRegion message={message} />

      <Modal
        open={open !== null}
        size="lg"
        title={open?.title}
        onClose={() => setOpenId(null)}
        footer={
          open && (
            <div className="landing-agency-case-footer">
              <span className="landing-agency-case-nav">
                <Button
                  size="sm"
                  variant="surface"
                  shape="square"
                  aria-label="이전 작업"
                  disabled={openIndex <= 0}
                  onClick={() => setOpenId(list[openIndex - 1].id)}
                >
                  <Icon name="arrow-left" size={16} />
                </Button>
                <span className="landing-agency-case-count">
                  {openIndex + 1} / {list.length}
                </span>
                <Button
                  size="sm"
                  variant="surface"
                  shape="square"
                  aria-label="다음 작업"
                  disabled={openIndex >= list.length - 1}
                  onClick={() => setOpenId(list[openIndex + 1].id)}
                >
                  <Icon name="arrow-right" size={16} />
                </Button>
              </span>
              <Button
                color="primary"
                onClick={() => {
                  const target = open.service;
                  setOpenId(null);
                  onInquire(target);
                }}
              >
                비슷한 프로젝트 문의하기
              </Button>
            </div>
          )
        }
      >
        {open && (
          <div className="landing-agency-case" key={open.id}>
            <AgencyCover project={open} large />
            <DescriptionList
              layout="stack"
              className="landing-agency-case-facts"
              items={[
                { label: '고객', value: open.client },
                { label: '연도', value: open.year },
                {
                  label: '서비스',
                  value: (
                    <Badge category={serviceOf(open.service).category} variant="soft">
                      {serviceOf(open.service).title}
                    </Badge>
                  ),
                },
                { label: '업종', value: industryOf(open.industry) },
              ]}
            />
            <div className="landing-agency-case-story">
              <section>
                <h3>과제</h3>
                <p>{open.challenge}</p>
              </section>
              <section>
                <h3>해결</h3>
                <p>{open.solution}</p>
              </section>
            </div>
            <ul className="landing-agency-case-results" aria-label="결과">
              {open.results.map((result) => (
                <li key={result.label}>
                  <strong>{result.value}</strong>
                  <span>{result.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </div>
  );
}
