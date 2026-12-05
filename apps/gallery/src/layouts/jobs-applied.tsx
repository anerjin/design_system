import { useId, useRef, useState } from 'react';
import { Badge, Button, EmptyState, Icon, Modal, SectionHeading, Steps, Tabs } from '@neowave/core';
import { useElementWidth } from '../shared/size';
import { RESULT_LABEL, companyOf, jobById, processOf, type Application, type ApplicationResult } from './jobs-data';
import { jobHref, jobsHref } from './jobs-list';
import { ThumbArt } from './thumb-art';

type Tab = 'progress' | 'ended';

const RESULT_BADGE: Record<ApplicationResult, { color?: 'success' | 'error'; variant: 'soft' | 'solid' | 'outline' }> = {
  progress: { variant: 'soft' },
  passed: { color: 'success', variant: 'solid' },
  rejected: { color: 'error', variant: 'soft' },
  withdrawn: { variant: 'outline' },
};

const dayText = (inDays: number) => {
  const date = new Date();
  date.setDate(date.getDate() + inDays);
  return date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
};
const appliedText = (ago: number) => (ago === 0 ? '오늘 지원' : `${ago}일 전 지원`);

export interface JobsAppliedProps {
  applications: Application[];
  /** 방금 바뀐 지원(취소 · 새 지원) — 한 번 반짝인다 */
  flash: string | null;
  onWithdraw: (application: Application) => void;
}

/** 지원 현황 — 진행 중 · 끝남 탭, 단계(Steps), 다음 일정, 지원 취소(확인) */
export function JobsApplied({ applications, flash, onWithdraw }: JobsAppliedProps) {
  const uid = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const narrow = useElementWidth(listRef) < 560;
  const [tab, setTab] = useState<Tab>('progress');
  const [confirm, setConfirm] = useState<Application | null>(null);

  const inTab = (application: Application, key: Tab) =>
    key === 'progress' ? application.result === 'progress' : application.result !== 'progress';
  const shown = applications.filter((application) => inTab(application, tab)).sort((a, b) => a.appliedAgo - b.appliedAgo);
  const progress = applications.filter((application) => application.result === 'progress');
  const upcoming = progress.filter((application) => application.next).sort((a, b) => a.next!.inDays - b.next!.inDays)[0];

  const withdraw = () => {
    if (!confirm) return;
    onWithdraw(confirm);
    setConfirm(null);
    // 누른 버튼이 사라지므로 목록 제목으로
    requestAnimationFrame(() => document.getElementById(`${uid}-title`)?.focus());
  };

  return (
    <div className="jobs-applied" ref={listRef}>
      <SectionHeading
        as="header"
        size="sm"
        className="jobs-applied-head"
        eyebrow="지원 현황"
        title={`지원한 공고 ${applications.length}개`}
        titleAs="h1"
        titleProps={{ id: `${uid}-title`, tabIndex: -1 }}
        description={
          upcoming
            ? `다음 일정: ${dayText(upcoming.next!.inDays)} — ${companyOf(jobById(upcoming.jobId)!).name} ${upcoming.next!.label}`
            : progress.length
              ? '진행 중인 지원의 결과를 기다리고 있어요.'
              : '진행 중인 지원이 없어요.'
        }
      />

      <Tabs
        id={`${uid}-tabs`}
        size="sm"
        listLabel="지원 상태"
        activeKey={tab}
        onChange={(key) => setTab(key as Tab)}
        panels={false}
        controls={`${uid}-panel`}
        items={[
          { key: 'progress', label: '진행 중', count: progress.length },
          { key: 'ended', label: '종료', count: applications.length - progress.length },
        ]}
      />
      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tabs-tab-${tab}`} className="jobs-applied-panel">
        {shown.length === 0 ? (
          <EmptyState
            size="md"
            icon={<Icon name="briefcase" />}
            title={tab === 'progress' ? '진행 중인 지원이 없어요' : '끝난 지원이 없어요'}
            description={
              tab === 'progress' ? '마음에 드는 공고에 지원하면 단계별로 여기서 볼 수 있어요.' : '결과가 나온 지원은 여기에 모여요.'
            }
            actions={
              <Button as="a" size="sm" color="primary" href={jobsHref()}>
                공고 보러 가기
              </Button>
            }
          />
        ) : (
          <ol className="jobs-applied-list">
            {shown.map((application, index) => {
              const job = jobById(application.jobId)!;
              const company = companyOf(job);
              const process = processOf(job);
              const badge = RESULT_BADGE[application.result];
              return (
                <li
                  key={application.id}
                  className="jobs-app"
                  data-flash={flash === application.id ? '' : undefined}
                  style={{ '--i': index } as React.CSSProperties}
                >
                  <div className="jobs-app-head">
                    <ThumbArt className="jobs-app-logo" tone={company.tone} icon={company.icon} ratio="square" iconSize={18} rounded />
                    <div className="jobs-app-title">
                      <span className="jobs-app-company">
                        {company.name} · {appliedText(application.appliedAgo)}
                      </span>
                      <h2>
                        <a href={jobHref(job.id)}>{job.title}</a>
                      </h2>
                    </div>
                    <Badge size="sm" color={badge.color} variant={badge.variant}>
                      {application.result === 'progress' ? `${process[application.stage]} 중` : RESULT_LABEL[application.result]}
                    </Badge>
                  </div>

                  {application.result === 'progress' ? (
                    <>
                      <Steps
                        className="jobs-app-steps"
                        direction={narrow ? 'vertical' : 'horizontal'}
                        steps={process}
                        currentStep={application.stage}
                        aria-label={`${job.title} 채용 단계 — 지금 ${process[application.stage]}`}
                      />
                      {application.next && (
                        <p className="jobs-app-next">
                          <Icon name="calendar" size={14} />
                          <span className="jobs-app-next-text">
                            <strong>{dayText(application.next.inDays)}</strong> · {application.next.label}
                          </span>
                          <Badge size="sm" color="info" variant="soft">
                            D-{application.next.inDays}
                          </Badge>
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="jobs-app-result">
                      {application.result === 'withdrawn'
                        ? '지원을 취소했어요. 마감 전이면 다시 지원할 수 있어요.'
                        : application.result === 'rejected'
                          ? `${process[application.stage]}에서 아쉽게 마무리됐어요. 결과 메일에 피드백이 있어요.`
                          : '최종 합격을 축하해요!'}
                    </p>
                  )}

                  <div className="jobs-app-actions">
                    <Button as="a" size="xs" variant="surface" href={jobHref(job.id)}>
                      공고 보기
                    </Button>
                    {application.result === 'progress' && (
                      <Button size="xs" variant="ghost" color="error" onClick={() => setConfirm(application)}>
                        지원 취소
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        size="sm"
        title="지원을 취소할까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirm(null)}>
              계속 진행
            </Button>
            <Button color="error" onClick={withdraw}>
              지원 취소
            </Button>
          </>
        }
      >
        {confirm && (
          <p className="jobs-applied-confirm">
            {companyOf(jobById(confirm.jobId)!).name} · {jobById(confirm.jobId)!.title} 지원을 취소해요. 회사에 보낸 서류는 지워지고, 같은
            공고에는 마감 전까지 다시 지원할 수 있어요.
          </p>
        )}
      </Modal>
    </div>
  );
}
