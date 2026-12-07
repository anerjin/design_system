import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chart,
  CountingNumber,
  Fieldset,
  Icon,
  Input,
  Label,
  Modal,
  Progress,
  SectionHeading,
  Select,
  SlidingNumber,
  Table,
  type BadgeProps,
  type ChartProps,
  type TableColumn,
} from '@neowave/core';
import {
  dashboardPeriods,
  dashboardTeam,
  initialActivity,
  initialProjects,
  projectStatuses,
  type DashboardPeriod,
  type DashboardProject,
  type ProjectStatus,
} from './dashboardData';
import './dashboard.css';
import { DashboardDaily } from './DashboardHighlights';
import { DashboardCumulativeChart, DashboardProjectCharts } from './DashboardProjectCharts';
import { SectionMenu, stagger, useSectionNav } from './dashboardShared';
import { useTokenColors } from '../shared/tokens';
import { MetricCards } from './MetricCards';
import { downloadCsv } from '../shared/download';
import { formatNumber, signedPercent } from '../shared/format';
import { newId } from '../shared/ids';
import { relativeTime } from '../shared/time';

const SECTIONS = ['overview', 'projects', 'activity'] as const;

/** Status → badge: in progress info, review warning, done success (same tokens as the doughnut and its legend). */
const STATUS_BADGE: Record<ProjectStatus, Pick<BadgeProps, 'variant' | 'color'>> = {
  active: { variant: 'soft', color: 'info' },
  review: { variant: 'soft', color: 'warning' },
  done: { variant: 'soft', color: 'success' },
};
/** Doughnut slices, same order as `projectStatuses` and the legend dots in dashboard.css. */
const STATUS_TOKENS = ['--nw-info', '--nw-warning', '--nw-success'] as const;
/** The previous period stays a quiet gray line; the selected period is the main series (cat-1, the Chart default). */
const COMPARE_TOKENS = ['--nw-ink-subtle'] as const;

/** Static chart options (inline objects would update every chart on each keystroke in the search box). */
const TREND_OPTIONS: ChartProps['options'] = {
  interaction: { mode: 'index', intersect: false },
  plugins: { filler: { drawTime: 'beforeDatasetsDraw' } },
  scales: { y: { ticks: { precision: 0 } } },
};
const STATUS_OPTIONS: ChartProps['options'] = { cutout: '76%' };

export function DashboardType01() {
  const id = useId();
  const nav = useSectionNav(SECTIONS);
  const statusChart = useRef<HTMLDivElement>(null);
  const statusColors = useTokenColors(statusChart, STATUS_TOKENS);
  const [compareColor] = useTokenColors(statusChart, COMPARE_TOKENS);
  const [period, setPeriod] = useState<DashboardPeriod>('week');
  const [projects, setProjects] = useState(initialProjects);
  const [activity, setActivity] = useState(initialActivity);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const report = dashboardPeriods[period];
  const completedTasks = report.current.reduce((sum, value) => sum + value, 0);
  const previousTasks = report.previous.reduce((sum, value) => sum + value, 0);
  const growth = (completedTasks / previousTasks - 1) * 100;
  const goal = Math.round((completedTasks / report.target) * 100);
  const activeCount = projects.filter((project) => project.status !== 'done').length;
  const statusCounts = useMemo(
    () =>
      (Object.keys(projectStatuses) as ProjectStatus[]).map((status) => ({
        status,
        label: projectStatuses[status],
        value: projects.filter((project) => project.status === status).length,
      })),
    [projects],
  );
  const statusData = useMemo(
    () =>
      statusCounts.map((item, index) => ({
        label: item.label,
        value: item.value,
        color: statusColors[index] || undefined,
      })),
    [statusCounts, statusColors],
  );
  const trendDatasets = useMemo(
    () => [
      { label: '선택 기간', data: report.current, fill: true },
      {
        label: '이전 기간',
        data: report.previous,
        fill: false,
        borderColor: compareColor || undefined,
        backgroundColor: compareColor || undefined,
      },
    ],
    [report, compareColor],
  );
  const visibleProjects = projects.filter(
    (project) =>
      (filter === 'all' || project.status === filter) &&
      `${project.name} ${project.category} ${project.owner}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const selectedProject = projects.find((project) => project.id === selectedId);

  // The changed row flashes once; clearing it lets the same row flash again later.
  useEffect(() => {
    if (!flashId) return;
    const timer = window.setTimeout(() => setFlashId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [flashId]);

  function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') ?? '').trim();
    if (!name) return;
    const owner = String(fields.get('owner'));
    const project: DashboardProject = {
      id: newId('project'),
      name,
      owner,
      category: 'New project',
      progress: 0,
      status: 'active',
    };
    setProjects((current) => [project, ...current]);
    setActivity((current) => [
      { id: newId('activity'), person: owner, subject: name, action: '프로젝트를 만들었어요', time: relativeTime(Date.now()), fresh: true },
      ...current,
    ]);
    setFilter('all');
    setSearch('');
    setFlashId(project.id);
    setCreateOpen(false);
    setAnnouncement(`${name} 프로젝트를 추가했습니다.`);
  }
  function completeProject() {
    if (!selectedProject || selectedProject.status === 'done') return;
    setProjects((current) =>
      current.map((project) =>
        project.id === selectedId ? { ...project, status: 'done', progress: 100 } : project,
      ),
    );
    setActivity((current) => [
      {
        id: newId('activity'),
        person: selectedProject.owner,
        subject: selectedProject.name,
        action: '프로젝트를 완료했어요',
        time: relativeTime(Date.now()),
        fresh: true,
      },
      ...current,
    ]);
    setFlashId(selectedProject.id);
    setAnnouncement(`${selectedProject.name} 프로젝트를 완료했습니다.`);
    setDetailOpen(false);
  }
  function downloadReport() {
    downloadCsv('nw-projects.csv', [
      ['프로젝트', '담당자', '상태', '진행률'],
      ...visibleProjects.map((project) => [
        project.name,
        project.owner,
        projectStatuses[project.status],
        project.progress,
      ]),
    ]);
    setAnnouncement('현재 목록을 CSV 파일로 다운로드했습니다.');
  }
  const columns: TableColumn<DashboardProject>[] = [
    {
      key: 'name',
      label: '프로젝트',
      sortable: true,
      render: (_, project) => (
        <div className="dashboard-project-name">
          <Button
            variant="link"
            inline
            onClick={() => {
              setSelectedId(project.id);
              setDetailOpen(true);
            }}
          >
            {project.name}
          </Button>
          <span>{project.category}</span>
        </div>
      ),
    },
    {
      key: 'status',
      label: '상태',
      render: (_, project) => (
        <Badge size="sm" {...STATUS_BADGE[project.status]}>
          {projectStatuses[project.status]}
        </Badge>
      ),
    },
    {
      key: 'owner',
      label: '담당',
      render: (_, project) => (
        <Avatar size="xs" initials={project.owner.slice(1)} title={project.owner} aria-label={project.owner} />
      ),
    },
    {
      key: 'progress',
      label: '진행률',
      sortable: true,
      render: (_, project) => (
        <div className="dashboard-project-progress">
          <Progress layout="inline" showValue size="xs" color="primary" value={project.progress} aria-label={`${project.name} 진행률`} />
        </div>
      ),
    },
  ];
  const metrics = [
    {
      id: 'projects',
      title: '진행 프로젝트',
      value: activeCount,
      description: `전체 ${projects.length}개 프로젝트`,
      icon: 'folder' as const,
    },
    {
      id: 'tasks',
      title: '완료한 작업',
      value: formatNumber(completedTasks),
      description: `이전 기간 대비 ${signedPercent(growth)}`,
      icon: 'circle-check' as const,
    },
    {
      id: 'goal',
      title: '기간 목표 달성',
      value: `${goal}%`,
      description: `목표 ${formatNumber(report.target)}개 작업`,
      icon: 'flag' as const,
    },
    {
      id: 'team',
      title: '함께하는 멤버',
      value: dashboardTeam.length,
      description: '디자인 · 개발 · 운영',
      icon: 'users' as const,
    },
  ];

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar" aria-label="워크스페이스 사이드바">
        <div className="dashboard-sidebar-inner">
          <div className="dashboard-brand">
            <span className="dashboard-brand-mark" aria-hidden="true">
              <Icon name="blocks" size={18} />
            </span>
            <span className="dashboard-brand-name">NEOWAVE</span>
          </div>
          <div className="dashboard-workspace">
            <Icon name="layers" size={17} />
            <div>
              <strong>디자인 워크스페이스</strong>
              <small>Team workspace</small>
            </div>
          </div>
          <p className="dashboard-nav-label" aria-hidden="true">
            WORKSPACE
          </p>
          <SectionMenu
            label="대시보드 메뉴"
            active={nav.active}
            onSelect={nav.go}
            items={[
              { key: 'overview', label: '개요', icon: 'layout-grid' },
              { key: 'projects', label: '프로젝트', icon: 'folder', count: projects.length },
              { key: 'activity', label: '최근 활동', icon: 'clock' },
            ]}
          />
          <div className="dashboard-sidebar-bottom">
            <Button variant="ghost" size="sm" align="start" className="dashboard-help" onClick={() => setHelpOpen(true)}>
              <Icon name="circle-help" size={16} />
              <span className="dashboard-help-label">사용 가이드</span>
            </Button>
            <div className="dashboard-user">
              <Avatar size="xs" initials="도윤" />
              <div>
                <strong>김도윤</strong>
                <small>워크스페이스 관리자</small>
              </div>
            </div>
          </div>
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <p className="dashboard-crumb">
            워크스페이스 <Icon name="chevron-right" size={13} /> <span>대시보드</span>
          </p>
          <Badge variant="outline" size="sm">
            샘플 데이터
          </Badge>
        </header>
        <section ref={nav.refs.overview} className="dashboard-section dashboard-overview" aria-labelledby={`${id}-overview`}>
          <SectionHeading
            variant="page"
            className="dashboard-heading"
            eyebrow="OVERVIEW"
            title="팀의 오늘을 한눈에."
            description="프로젝트의 흐름을 확인하고, 다음 작업을 이어가세요."
            titleProps={{ id: `${id}-overview`, tabIndex: -1, 'data-section-heading': true }}
            actions={
              <>
                <Select
                  className="dashboard-period"
                  aria-label="대시보드 조회 기간"
                  size="sm"
                  value={period}
                  onChange={(event) => {
                    const next = event.target.value as DashboardPeriod;
                    setPeriod(next);
                    setAnnouncement(`${dashboardPeriods[next].label} 기준으로 지표와 차트를 갱신했습니다.`);
                  }}
                  options={Object.entries(dashboardPeriods).map(([value, item]) => ({
                    value,
                    label: item.label,
                  }))}
                />
                <Button color="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  <Icon name="plus" size={15} />새 프로젝트
                </Button>
              </>
            }
          />
          <MetricCards label="프로젝트 지표" items={metrics} />
          <div className="dashboard-primary-charts">
            <Card variant="border" className="dashboard-panel dashboard-trend" style={stagger(4)}>
              <Card.Header>
                <Card.Title level="h3" size="sm">작업 완료 추이</Card.Title>
                <Badge variant="soft" color={growth >= 0 ? 'success' : 'error'} size="sm">
                  {signedPercent(growth)}
                </Badge>
              </Card.Header>
              <Card.Body>
                <div className="dashboard-chart-summary">
                  <strong>
                    <CountingNumber value={completedTasks} locale="en-US" suffix="개 완료" />
                  </strong>
                  <span>{report.label} · 이전 기간과 비교</span>
                </div>
                <Chart
                  type="area"
                  title="작업 완료 추이"
                  className="dashboard-chart"
                  hideTitle
                  labels={report.labels}
                  datasets={trendDatasets}
                  height={236}
                  options={TREND_OPTIONS}
                />
              </Card.Body>
            </Card>
            <Card variant="border" className="dashboard-panel" style={stagger(5)}>
              <Card.Header icon={<Icon name="chart-line" size={16} />}>
                <Card.Title level="h3" size="sm">프로젝트 현황</Card.Title>
              </Card.Header>
              <Card.Body className="dashboard-status-body">
                <div className="dashboard-status" ref={statusChart}>
                  <div className="dashboard-donut">
                    <Chart
                      type="doughnut"
                      title="프로젝트 상태 분포"
                      className="dashboard-chart"
                      hideTitle
                      data={statusData}
                      height={180}
                      showLegend={false}
                      options={STATUS_OPTIONS}
                    />
                    <div className="dashboard-donut-total" aria-hidden="true">
                      <strong>
                        <SlidingNumber value={projects.length} />
                      </strong>
                      <span>전체 프로젝트</span>
                    </div>
                  </div>
                  <ul className="dashboard-status-list">
                    {statusCounts.map((item) => (
                      <li key={item.status}>
                        <span>
                          <i data-status={item.status} aria-hidden="true" />
                          {item.label}
                        </span>
                        <strong>
                          <SlidingNumber value={item.value} />
                          <small>개</small>
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card.Body>
            </Card>
            <DashboardCumulativeChart period={period} order={6} />
          </div>
          <DashboardProjectCharts projects={projects} order={7} />
          <DashboardDaily
            projects={projects}
            order={9}
            onMember={(name) => {
              setSearch(name);
              setFilter('all');
              nav.go('projects');
            }}
          />
        </section>
        <div className="dashboard-bottom-grid">
          <section ref={nav.refs.projects} className="dashboard-section" aria-labelledby={`${id}-projects`}>
            <Card variant="border" className="dashboard-panel" style={stagger(11)}>
              <Card.Header>
                <Card.Title level="h3" size="sm" id={`${id}-projects`} tabIndex={-1} data-section-heading>
                  프로젝트
                </Card.Title>
                <Button variant="ghost" size="xs" onClick={downloadReport} aria-label="프로젝트 목록 CSV 다운로드">
                  <Icon name="download" size={15} />
                  CSV
                </Button>
              </Card.Header>
              <Card.Body className="dashboard-table-body">
                <div className="dashboard-project-tools">
                  <Input
                    type="search"
                    aria-label="프로젝트 검색"
                    placeholder="프로젝트 검색…"
                    size="sm"
                    block
                    leftIcon={<Icon name="search" size={15} />}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                  <Select
                    aria-label="프로젝트 상태 필터"
                    size="sm"
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    options={[
                      { value: 'all', label: '모든 상태' },
                      ...Object.entries(projectStatuses).map(([value, label]) => ({ value, label })),
                    ]}
                  />
                </div>
                <Table
                  aria-label="워크스페이스 프로젝트"
                  columns={columns}
                  data={visibleProjects}
                  rowKey={(project) => project.id}
                  rowClassName={(project) => (project.id === flashId ? 'dashboard-row-flash' : '')}
                  size="sm"
                  captionHeader
                  hoverable
                  animateSort
                  emptyText="조건에 맞는 프로젝트가 없습니다."
                />
                <p className="dashboard-table-count" aria-live="polite">
                  전체 {projects.length}개 중 {visibleProjects.length}개 표시
                </p>
              </Card.Body>
            </Card>
          </section>
          <section ref={nav.refs.activity} className="dashboard-section" aria-labelledby={`${id}-activity`}>
            <Card variant="border" className="dashboard-panel" style={stagger(12)}>
              <Card.Header icon={<Icon name="clock" size={16} />}>
                <Card.Title level="h3" size="sm" id={`${id}-activity`} tabIndex={-1} data-section-heading>
                  최근 활동
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <ul className="dashboard-activity">
                  {activity.slice(0, 5).map((item) => (
                    <li key={item.id} data-fresh={item.fresh || undefined}>
                      <Avatar size="xs" initials={item.person.slice(1)} />
                      <div>
                        <p>
                          <strong>{item.person}</strong> 님이 {item.action}
                        </p>
                        <span>{item.subject}</span>
                        <small>{item.time}</small>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card.Body>
            </Card>
          </section>
        </div>
        <footer className="dashboard-footer">
          <span>NEOWAVE · Team workspace</span>
          <span role="status">{announcement || '샘플 데이터 · 변경사항은 이 화면에서만 유지됩니다.'}</span>
        </footer>
      </div>
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="새 프로젝트"
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setCreateOpen(false)}>
              취소
            </Button>
            <Button color="primary" type="submit" form={`${id}-create`}>
              프로젝트 만들기
            </Button>
          </>
        }
      >
        {createOpen && (
          <form id={`${id}-create`} onSubmit={createProject} className="dashboard-create-form">
            <Fieldset>
              <Label htmlFor={`${id}-name`}>프로젝트 이름</Label>
              <Input
                id={`${id}-name`}
                name="name"
                placeholder="어떤 프로젝트를 시작할까요?"
                required
                pattern=".*\S.*"
                maxLength={80}
                autoFocus
              />
            </Fieldset>
            <Fieldset>
              <Label htmlFor={`${id}-owner`}>담당자</Label>
              <Select
                id={`${id}-owner`}
                name="owner"
                defaultValue={dashboardTeam[0]}
                options={dashboardTeam.map((name) => ({ value: name, label: name }))}
              />
            </Fieldset>
          </form>
        )}
      </Modal>
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={selectedProject?.name ?? '프로젝트'}
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setDetailOpen(false)}>
              닫기
            </Button>
            {selectedProject && selectedProject.status !== 'done' && (
              <Button color="primary" onClick={completeProject}>
                완료로 변경
              </Button>
            )}
          </>
        }
      >
        {selectedProject && (
          <div className="dashboard-project-detail">
            <Badge {...STATUS_BADGE[selectedProject.status]}>{projectStatuses[selectedProject.status]}</Badge>
            <p>담당자 · {selectedProject.owner}</p>
            <Progress color="primary" value={selectedProject.progress} label="프로젝트 진행률" showValue />
            <p>목록과 프로젝트 현황, 최근 활동에 변경사항이 함께 반영됩니다.</p>
          </div>
        )}
      </Modal>
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="대시보드 사용 가이드"
        size="sm"
        footer={
          <Button color="primary" onClick={() => setHelpOpen(false)}>
            확인
          </Button>
        }
      >
        <p>
          기간을 바꾸면 작업 지표와 추이가 갱신됩니다. 프로젝트를 검색하거나 이름을 눌러 완료 처리할 수 있고,
          CSV 버튼으로 현재 목록을 내려받을 수 있습니다.
        </p>
      </Modal>
    </div>
  );
}
