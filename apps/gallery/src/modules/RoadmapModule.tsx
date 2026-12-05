import './roadmap.css';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import {
  AutoHeight,
  Avatar,
  AvatarLabel,
  Badge,
  EmptyState,
  Icon,
  Progress,
  Steps,
  Tabs,
  cx,
  type Color,
  type BadgeCategory,
} from '@neowave/core';
import { LiveRegion } from '../shared/announce';

/* ---- Data ------------------------------------------------------------------------------------ */

type Stage = 'planned' | 'active' | 'done';
type Filter = 'all' | Stage;
type IssueState = 'open' | 'progress' | 'closed';

type Milestone = { label: string; date: string; done: boolean };
type Issue = { key: string; title: string; state: IssueState };
/** 제품 영역 — 분류색 번호 하나씩(영역 배지) */
const AREA_CATEGORY = { 모바일: 1, 결제: 2, 플랫폼: 3, 협업: 4, AI: 5, 보안: 6 } as const satisfies Record<string, BadgeCategory>;
type RoadmapArea = keyof typeof AREA_CATEGORY;

type RoadmapItem = {
  id: string;
  quarter: string;
  title: string;
  area: RoadmapArea;
  owner: string;
  stage: Stage;
  progress: number;
  target: string;
  description: string;
  milestones: Milestone[];
  issues: Issue[];
};

const QUARTERS = [
  { id: '2026-q3', name: '2026년 3분기', period: '7월 – 9월', current: false },
  { id: '2026-q4', name: '2026년 4분기', period: '10월 – 12월', current: true },
  { id: '2027-q1', name: '2027년 1분기', period: '1월 – 3월', current: false },
  { id: '2027-q2', name: '2027년 2분기', period: '4월 – 6월', current: false },
];

const ITEMS: RoadmapItem[] = [
  {
    id: 'mobile-2',
    quarter: '2026-q3',
    title: '모바일 앱 2.0',
    area: '모바일',
    owner: '김서준',
    stage: 'done',
    progress: 100,
    target: '9월 18일',
    description:
      'iOS·Android 앱을 새 디자인 시스템으로 다시 만들고 오프라인 편집을 넣었습니다. 출시 4주 만에 주간 활성 사용자가 18% 늘었습니다.',
    milestones: [
      { label: '디자인 확정', date: '7월 11일', done: true },
      { label: '클로즈드 베타', date: '8월 22일', done: true },
      { label: '스토어 출시', date: '9월 18일', done: true },
    ],
    issues: [
      { key: 'MOB-412', title: '오프라인 동기화 충돌 해결', state: 'closed' },
      { key: 'MOB-438', title: '푸시 권한 안내 개선', state: 'closed' },
    ],
  },
  {
    id: 'easy-pay',
    quarter: '2026-q3',
    title: '간편결제 확대',
    area: '결제',
    owner: '이하윤',
    stage: 'done',
    progress: 100,
    target: '8월 28일',
    description: '네이버페이·카카오페이·토스페이를 연동하고, 정기 결제에서도 간편결제를 쓸 수 있게 했습니다.',
    milestones: [
      { label: '제휴 계약·심사', date: '7월 24일', done: true },
      { label: '네이버페이 연동', date: '8월 7일', done: true },
      { label: '카카오페이·토스페이 연동', date: '8월 28일', done: true },
    ],
    issues: [
      { key: 'PAY-188', title: '정기 결제 토큰 갱신', state: 'closed' },
      { key: 'PAY-201', title: '결제 수단 선택 화면', state: 'closed' },
    ],
  },
  {
    id: 'permissions',
    quarter: '2026-q4',
    title: '팀 권한 관리 개편',
    area: '플랫폼',
    owner: '박지우',
    stage: 'active',
    progress: 72,
    target: '12월 18일',
    description: '권한을 프로젝트 단위로 나누고, 관리자가 사용자 지정 역할을 만들어 팀원에게 줄 수 있게 합니다.',
    milestones: [
      { label: '권한 모델 설계', date: '10월 16일', done: true },
      { label: 'API 적용', date: '11월 20일', done: true },
      { label: '관리 화면 출시', date: '12월 18일', done: false },
    ],
    issues: [
      { key: 'PLT-532', title: '사용자 지정 역할 API', state: 'closed' },
      { key: 'PLT-547', title: '권한 변경 감사 기록', state: 'progress' },
      { key: 'PLT-551', title: '기존 역할 마이그레이션', state: 'open' },
    ],
  },
  {
    id: 'co-editing',
    quarter: '2026-q4',
    title: '실시간 공동 편집',
    area: '협업',
    owner: '최유진',
    stage: 'active',
    progress: 45,
    target: '12월 30일',
    description: '여러 사람이 같은 문서를 동시에 고치고, 서로의 커서와 선택 영역을 실시간으로 봅니다.',
    milestones: [
      { label: '동기화 엔진 검증', date: '10월 30일', done: true },
      { label: '사내 베타', date: '12월 9일', done: false },
      { label: '전체 공개', date: '12월 30일', done: false },
    ],
    issues: [
      { key: 'COL-73', title: '오프라인 편집 병합', state: 'progress' },
      { key: 'COL-81', title: '커서 표시 성능 개선', state: 'open' },
    ],
  },
  {
    id: 'usage-billing',
    quarter: '2026-q4',
    title: '사용량 기반 요금제',
    area: '결제',
    owner: '이하윤',
    stage: 'active',
    progress: 30,
    target: '12월 22일',
    description: 'API 호출량과 저장 용량에 따라 요금이 매겨지는 종량제 플랜과 월별 청구서를 추가합니다.',
    milestones: [
      { label: '요금 정책 확정', date: '11월 6일', done: true },
      { label: '사용량 집계 파이프라인', date: '12월 12일', done: false },
      { label: '청구서·결제 화면', date: '12월 22일', done: false },
    ],
    issues: [
      { key: 'PAY-231', title: '사용량 집계 파이프라인', state: 'progress' },
      { key: 'PAY-236', title: '청구서 PDF 양식', state: 'open' },
    ],
  },
  {
    id: 'accessibility',
    quarter: '2026-q4',
    title: '웹 접근성 인증',
    area: '플랫폼',
    owner: '정민서',
    stage: 'done',
    progress: 100,
    target: '11월 14일',
    description: '키보드 탐색, 명도 대비, 스크린 리더 안내를 정비해 웹 접근성 품질 인증을 받았습니다.',
    milestones: [
      { label: '전체 화면 진단', date: '10월 10일', done: true },
      { label: '수정 반영', date: '11월 3일', done: true },
      { label: '인증 심사 통과', date: '11월 14일', done: true },
    ],
    issues: [
      { key: 'DS-310', title: '포커스 표시 통일', state: 'closed' },
      { key: 'DS-322', title: '차트 대체 텍스트', state: 'closed' },
    ],
  },
  {
    id: 'ai-summary',
    quarter: '2027-q1',
    title: 'AI 문서 요약',
    area: 'AI',
    owner: '한도윤',
    stage: 'planned',
    progress: 10,
    target: '2월 26일',
    description: '긴 문서와 회의록을 세 줄로 요약하고, 할 일을 뽑아 담당자에게 바로 배정합니다.',
    milestones: [
      { label: '모델 품질 평가', date: '1월 15일', done: false },
      { label: '비공개 베타', date: '2월 12일', done: false },
      { label: '정식 출시', date: '2월 26일', done: false },
    ],
    issues: [
      { key: 'AI-12', title: '요약 품질 평가 세트', state: 'progress' },
      { key: 'AI-15', title: '개인정보 마스킹', state: 'open' },
    ],
  },
  {
    id: 'export-api',
    quarter: '2027-q1',
    title: '데이터 내보내기 API',
    area: '플랫폼',
    owner: '박지우',
    stage: 'planned',
    progress: 0,
    target: '3월 19일',
    description: '프로젝트·문서·댓글을 JSON과 CSV로 내보내는 공개 API와 완료 웹훅을 제공합니다.',
    milestones: [
      { label: '스펙 공개', date: '1월 22일', done: false },
      { label: '베타 키 발급', date: '2월 19일', done: false },
      { label: '정식 출시', date: '3월 19일', done: false },
    ],
    issues: [{ key: 'PLT-560', title: '내보내기 작업 대기열', state: 'open' }],
  },
  {
    id: 'widgets',
    quarter: '2027-q1',
    title: '홈 화면 위젯',
    area: '모바일',
    owner: '김서준',
    stage: 'planned',
    progress: 5,
    target: '3월 5일',
    description: '오늘 할 일과 최근 문서를 휴대폰 홈 화면에서 바로 확인합니다.',
    milestones: [
      { label: '위젯 디자인', date: '1월 9일', done: false },
      { label: 'iOS 위젯', date: '2월 6일', done: false },
      { label: 'Android 위젯', date: '3월 5일', done: false },
    ],
    issues: [{ key: 'MOB-470', title: '앱 그룹 데이터 공유', state: 'open' }],
  },
  {
    id: 'sso',
    quarter: '2027-q2',
    title: '엔터프라이즈 SSO',
    area: '보안',
    owner: '강민재',
    stage: 'planned',
    progress: 0,
    target: '5월 8일',
    description: 'Okta·Microsoft Entra ID와 SAML 2.0으로 연동하고, SCIM으로 구성원을 자동 동기화합니다.',
    milestones: [
      { label: '보안 검토', date: '4월 10일', done: false },
      { label: 'SAML 연동', date: '5월 8일', done: false },
      { label: 'SCIM 동기화', date: '6월 12일', done: false },
    ],
    issues: [
      { key: 'SEC-41', title: 'SAML 메타데이터 등록', state: 'open' },
      { key: 'SEC-44', title: 'SCIM 사용자 매핑', state: 'open' },
    ],
  },
  {
    id: 'audit-log',
    quarter: '2027-q2',
    title: '감사 로그',
    area: '보안',
    owner: '강민재',
    stage: 'planned',
    progress: 0,
    target: '6월 26일',
    description: '누가 언제 무엇을 바꿨는지 1년간 보관하고, 조건으로 검색하거나 CSV로 내보냅니다.',
    milestones: [
      { label: '이벤트 정의', date: '4월 24일', done: false },
      { label: '저장소 구축', date: '5월 29일', done: false },
      { label: '검색 화면', date: '6월 26일', done: false },
    ],
    issues: [{ key: 'SEC-47', title: '로그 보존 정책', state: 'open' }],
  },
];

const STAGE_LABEL: Record<Stage, string> = { planned: '계획', active: '진행 중', done: '완료' };
const STAGE_BADGE: Record<Stage, { variant: 'outline' | 'soft'; color?: Color }> = {
  planned: { variant: 'outline' },
  active: { variant: 'soft', color: 'info' },
  done: { variant: 'soft', color: 'success' },
};
const ISSUE_LABEL: Record<IssueState, string> = { open: '대기', progress: '진행 중', closed: '완료' };
const ISSUE_BADGE: Record<IssueState, { variant: 'outline' | 'soft'; color?: Color }> = {
  open: { variant: 'outline' },
  progress: { variant: 'soft', color: 'info' },
  closed: { variant: 'soft', color: 'success' },
};
const FILTERS: { key: Filter; label: string; empty: string }[] = [
  { key: 'all', label: '전체', empty: '이 분기에 등록된 항목이 없습니다.' },
  { key: 'planned', label: '계획', empty: '계획된 항목이 없습니다.' },
  { key: 'active', label: '진행 중', empty: '진행 중인 항목이 없습니다.' },
  { key: 'done', label: '완료', empty: '완료된 항목이 없습니다.' },
];

const matches = (item: RoadmapItem, filter: Filter) => filter === 'all' || item.stage === filter;
const overall = Math.round(ITEMS.reduce((sum, item) => sum + item.progress, 0) / ITEMS.length);

/* ---- Module ---------------------------------------------------------------------------------- */

export function RoadmapModule() {
  const uid = useId();
  const [filter, setFilter] = useState<Filter>('all');
  const [filtered, setFiltered] = useState(false);
  const [entering, setEntering] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>(['permissions']);
  const [toggled, setToggled] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, DOMRect> | null>(null);

  const visible = ITEMS.filter((item) => matches(item, filter));
  const label = FILTERS.find((entry) => entry.key === filter)!;

  // 필터를 바꾸기 직전 카드 위치를 재 두고(First), 바뀐 뒤 새 위치(Last)와의 차이만큼 되돌렸다가(Invert)
  // 0으로 풀어(Play) 남는 카드가 제자리로 미끄러져 들어가게 한다. 빠지는 카드는 바로 사라진다.
  const changeFilter = (key: string) => {
    const next = key as Filter;
    if (next === filter) return;
    const rects = new Map<string, DOMRect>();
    root.current?.querySelectorAll<HTMLElement>('[data-roadmap-id]').forEach((node) => {
      rects.set(node.dataset.roadmapId!, node.getBoundingClientRect());
    });
    before.current = rects;
    setEntering(ITEMS.filter((item) => matches(item, next) && !rects.has(item.id)).map((item) => item.id));
    setFiltered(true);
    setToggled(null);
    setFilter(next);
  };

  useLayoutEffect(() => {
    const rects = before.current;
    const board = root.current;
    before.current = null;
    if (!rects || !board) return;
    const moved: HTMLElement[] = [];
    board.querySelectorAll<HTMLElement>('[data-roadmap-id]').forEach((node) => {
      const from = rects.get(node.dataset.roadmapId!);
      if (!from) return;
      const to = node.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      node.style.setProperty('--roadmap-dx', `${dx}px`);
      node.style.setProperty('--roadmap-dy', `${dy}px`);
      node.setAttribute('data-flip', '');
      moved.push(node);
    });
    if (!moved.length) return;
    void board.offsetWidth; // 되돌린 위치를 한 번 그리게 한 뒤 풀어야 transition이 생긴다
    moved.forEach((node) => node.removeAttribute('data-flip'));
  }, [filter]);

  const toggle = (id: string) => {
    setToggled(id);
    setExpanded((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  };

  const board = (
    <div className="roadmap-board">
      {QUARTERS.map((quarter) => {
        const all = ITEMS.filter((item) => item.quarter === quarter.id);
        const items = all.filter((item) => matches(item, filter));
        const done = all.filter((item) => item.stage === 'done').length;
        const average = Math.round(all.reduce((sum, item) => sum + item.progress, 0) / all.length);
        const headingId = `${uid}-${quarter.id}`;
        return (
          <section
            key={quarter.id}
            className={cx('roadmap-column', quarter.current && 'roadmap-column--current')}
            aria-labelledby={headingId}
          >
            <header className="roadmap-column-head">
              <div className="roadmap-column-title">
                <h3 id={headingId}>{quarter.name}</h3>
                <span className="module-small">{quarter.period}</span>
              </div>
              {quarter.current && (
                <Badge size="sm" variant="soft">
                  현재
                </Badge>
              )}
            </header>
            <div className="roadmap-column-progress">
              <Progress
                size="xs"
                layout="inline"
                value={average}
                showValue
                formatValue={() => `완료 ${done}/${all.length}`}
                aria-label={`${quarter.name} 평균 진행률`}
              />
            </div>
            {items.length ? (
              <ul className="roadmap-items">
                {items.map((item) => {
                  const open = expanded.includes(item.id);
                  const enterIndex = entering.indexOf(item.id);
                  const detailsId = `${uid}-${item.id}-details`;
                  const lastDone = item.milestones.reduce((last, milestone, index) => (milestone.done ? index : last), -1);
                  return (
                    <li
                      key={item.id}
                      data-roadmap-id={item.id}
                      className={cx('roadmap-item', enterIndex >= 0 && 'roadmap-item--enter', open && 'is-open')}
                      style={{ '--roadmap-i': Math.max(enterIndex, 0) } as CSSProperties}
                    >
                      <div className="roadmap-item-summary">
                        <div className="roadmap-item-tags">
                          <Badge size="sm" category={AREA_CATEGORY[item.area]} variant="soft">
                            {item.area}
                          </Badge>
                          <Badge size="sm" variant={STAGE_BADGE[item.stage].variant} color={STAGE_BADGE[item.stage].color}>
                            {STAGE_LABEL[item.stage]}
                          </Badge>
                        </div>
                        <h4 className="roadmap-item-heading">
                          <button
                            type="button"
                            className="roadmap-item-toggle"
                            aria-expanded={open}
                            aria-controls={detailsId}
                            onClick={() => toggle(item.id)}
                          >
                            <span>{item.title}</span>
                            <Icon name="chevron-down" size={16} className="roadmap-chevron" />
                          </button>
                        </h4>
                        <div className="roadmap-item-progress">
                          <Progress
                            size="sm"
                            layout="inline"
                            value={item.progress}
                            showValue
                            color={item.stage === 'done' ? 'success' : undefined}
                            aria-label={`${item.title} 진행률`}
                          />
                        </div>
                        <div className="roadmap-item-meta">
                          <AvatarLabel avatar={<Avatar size="2xs" name={item.owner} />} title={item.owner} />
                          <span className="roadmap-item-target">
                            <Icon name="calendar" size={12} />
                            {item.target}
                          </span>
                        </div>
                      </div>
                      <AutoHeight>
                        <div id={detailsId} role="region" aria-label={`${item.title} 상세`} hidden={!open}>
                          {open && (
                            <div className={cx('roadmap-details', toggled === item.id && 'roadmap-details--enter')}>
                              <p className="roadmap-details-text">{item.description}</p>
                              <div className="roadmap-details-block">
                                <h5 className="roadmap-details-title">마일스톤</h5>
                                <Steps
                                  direction="vertical"
                                  color="accent"
                                  className="roadmap-milestones"
                                  currentStep={lastDone}
                                  steps={item.milestones.map((milestone) => ({
                                    label: (
                                      <span className="roadmap-milestone">
                                        <span>{milestone.label}</span>
                                        <span className="module-small">
                                          {milestone.date}
                                          {milestone.done ? ' · 완료' : ''}
                                        </span>
                                      </span>
                                    ),
                                    content: milestone.done ? <Icon name="check" size={12} /> : undefined,
                                  }))}
                                />
                              </div>
                              <div className="roadmap-details-block">
                                <h5 className="roadmap-details-title">연결된 이슈 {item.issues.length}</h5>
                                <ul className="roadmap-issues">
                                  {item.issues.map((issue) => (
                                    <li key={issue.key}>
                                      <code className="roadmap-issue-key">{issue.key}</code>
                                      <span className="roadmap-issue-title">{issue.title}</span>
                                      <Badge
                                        size="xs"
                                        variant={ISSUE_BADGE[issue.state].variant}
                                        color={ISSUE_BADGE[issue.state].color}
                                      >
                                        {ISSUE_LABEL[issue.state]}
                                      </Badge>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}
                        </div>
                      </AutoHeight>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState size="sm" variant="dashed" description={label.empty} />
            )}
          </section>
        );
      })}
    </div>
  );

  return (
    <div className="roadmap">
      <div className="roadmap-summary">
        <div className="roadmap-summary-text">
          <strong>2026 하반기 – 2027 상반기</strong>
          <span className="module-small">항목 {ITEMS.length}개 · 12월 4일 기준 · 카드를 누르면 상세가 열립니다</span>
        </div>
        <div className="roadmap-summary-progress">
          <Progress label="전체 진행률" showValue value={overall} />
        </div>
      </div>
      <div ref={root}>
        <Tabs
          variant="box"
          size="sm"
          className="roadmap-tabs"
          activeKey={filter}
          onChange={changeFilter}
          items={FILTERS.map((entry) => ({
            key: entry.key,
            label: entry.label,
            count: ITEMS.filter((item) => matches(item, entry.key)).length,
            content: entry.key === filter ? board : null,
          }))}
        />
      </div>
      <LiveRegion message={filtered ? `${label.label} 항목 ${visible.length}개를 표시합니다.` : ''} />
    </div>
  );
}
