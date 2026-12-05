import './jobs.css';
import { useEffect, useRef, useState } from 'react';
import { Modal } from '@neowave/core';
import { JobApplyModule } from '../modules/JobApplyModule';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { useHashParam } from '../shared/hash';
import { newId } from '../shared/ids';
import { notify } from '../shared/toast';
import { JobsApplied } from './jobs-applied';
import { DEMO_APPLICATIONS, companyOf, jobById, processOf, type Application, type Job } from './jobs-data';
import { JobDetail } from './jobs-detail';
import { JobsList, jobsHref } from './jobs-list';
import { SiteFrame } from './site-frame';

/**
 * NW-L-JOBS — 채용 사이트. 한 페이지 안에서 주소(&job= · &view=)로 세 화면을 오간다.
 *   목록      소개 띠 + 필터(직군 · 경력 · 고용 형태 · 근무지 · 조건) · 정렬 · 카드(마감 D-day · 새 공고 · 지원 완료 · 저장)
 *   상세      머리 · 붙는 요약 카드(지원하기) · 구역 목차 · 채용 절차 · 회사 · 비슷한 공고
 *   지원 현황  진행 중 · 종료 탭, 단계, 다음 일정, 지원 취소
 * 지원하기는 지원서 모듈(NW-M-JOB-APPLY)을 창으로 연다. 저장 · 지원은 세 화면이 같이 본다(예제가 열려 있는 동안만).
 */
export function JobsLayout() {
  const jobParam = useHashParam('job');
  const view = useHashParam('view');
  const job = jobById(jobParam);
  const page = job ? 'detail' : view === 'applied' ? 'applied' : 'list';

  const [saved, setSaved] = useState<string[]>(['sky-fe', 'forest-ml', 'wave-ios']);
  const [applications, setApplications] = useState<Application[]>(DEMO_APPLICATIONS);
  const [query, setQuery] = useState('');
  const [applyFor, setApplyFor] = useState<Job | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const bodyRef = useRef<HTMLDivElement>(null);

  // 화면이 바뀌면 스크롤 상자를 맨 위로, 제목으로 포커스(링크를 따라온 키보드 사용자)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    bodyRef.current?.scrollTo({ top: 0 });
    bodyRef.current?.querySelector<HTMLElement>('h1[tabindex]')?.focus({ preventScroll: true });
  }, [page, jobParam]);

  const active = applications.filter((application) => application.result !== 'withdrawn');
  const appliedIds = active.map((application) => application.jobId);
  const inProgress = applications.filter((application) => application.result === 'progress').length;

  const toggleSave = (target: Job) => {
    const on = saved.includes(target.id);
    setSaved((current) => (on ? current.filter((id) => id !== target.id) : [...current, target.id]));
    announce(on ? `${target.title} 저장을 풀었어요.` : `${target.title}을(를) 저장했어요.`);
  };

  const submitApplication = (target: Job) => {
    const id = newId('app');
    setApplications((current) => [{ id, jobId: target.id, appliedAgo: 0, stage: 0, result: 'progress' }, ...current]);
    setFlash(id);
  };

  const withdraw = (application: Application) => {
    setApplications((current) =>
      current.map((item) => (item.id === application.id ? { ...item, result: 'withdrawn', next: undefined } : item)),
    );
    setFlash(application.id);
    notify.success('지원을 취소했어요.');
  };

  const showList = (value: string) => {
    if (page !== 'list') window.location.hash = jobsHref();
    announce(value.trim() ? `‘${value.trim()}’ 검색` : '모든 공고');
  };

  return (
    <SiteFrame
      className="jobs"
      brand={{ icon: 'briefcase', label: 'NEOWAVE 커리어', href: jobsHref() }}
      navLabel="채용 사이트"
      nav={[
        { label: '채용 공고', href: jobsHref(), current: page === 'list' && view !== 'saved' },
        { label: '저장한 공고', href: jobsHref('saved'), current: page === 'list' && view === 'saved', count: saved.length },
        { label: '지원 현황', href: jobsHref('applied'), current: page === 'applied', count: inProgress },
      ]}
      search={{ label: '공고 검색', placeholder: '직무, 회사, 기술', value: query, onChange: setQuery, onSubmit: showList }}
      bodyRef={bodyRef}
    >
      {page === 'list' && (
        <JobsList
          query={query}
          onClearQuery={() => setQuery('')}
          savedOnly={view === 'saved'}
          saved={saved}
          applied={appliedIds}
          onToggleSave={toggleSave}
        />
      )}
      {page === 'detail' && job && (
        <JobDetail
          key={job.id}
          job={job}
          saved={saved.includes(job.id)}
          application={active.find((application) => application.jobId === job.id)}
          savedIds={saved}
          appliedIds={appliedIds}
          onToggleSave={toggleSave}
          onApply={setApplyFor}
          bodyRef={bodyRef}
        />
      )}
      {page === 'applied' && <JobsApplied applications={applications} flash={flash} onWithdraw={withdraw} />}

      <Modal open={applyFor !== null} onClose={() => setApplyFor(null)} size="lg" title="지원서 작성">
        {applyFor && (
          <JobApplyModule
            key={applyFor.id}
            job={{ title: applyFor.title, company: companyOf(applyFor).name }}
            process={processOf(applyFor)}
            defaultValues={{ name: '최민지', email: 'minji@example.com' }}
            onSubmit={() => submitApplication(applyFor)}
            onCancel={() => setApplyFor(null)}
          />
        )}
      </Modal>
      <LiveRegion message={announcement} />
    </SiteFrame>
  );
}
