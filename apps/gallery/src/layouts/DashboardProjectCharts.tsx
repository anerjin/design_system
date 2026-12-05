import { useMemo } from 'react';
import { Badge, Card, Chart, CountingNumber, Icon, Progress, type ChartProps } from '@neowave/core';
import {
  dashboardPeriods,
  dashboardTeam,
  type DashboardPeriod,
  type DashboardProject,
} from './dashboardData';
import { stagger } from './dashboardShared';
import { formatNumber } from '../shared/format';

/** Static options: the charts keep the core entry animation (stagger) and only update on data changes. */
const CUMULATIVE_OPTIONS: ChartProps['options'] = {
  scales: { x: { ticks: { maxTicksLimit: 3 } }, y: { display: false } },
};

/** Radar point labels: break at spaces into lines of up to 8 characters; trim very long words. */
function wrapLabel(label: string) {
  const lines: string[] = [];
  for (const raw of label.split(/\s+/)) {
    const word = raw.length > 10 ? `${raw.slice(0, 9)}…` : raw;
    const last = lines[lines.length - 1];
    if (last && `${last} ${word}`.length <= 8) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.slice(0, 2);
}

const PROGRESS_OPTIONS: ChartProps['options'] = {
  scales: {
    r: {
      min: 0,
      max: 100,
      ticks: { stepSize: 25, display: false },
      pointLabels: { font: { size: 11 }, callback: (label: string) => wrapLabel(label) },
    },
  },
  plugins: {
    tooltip: { callbacks: { label: (context) => `진행률: ${context.formattedValue}%` } },
  },
};

const WORKLOAD_OPTIONS: ChartProps['options'] = {
  scales: { r: { ticks: { stepSize: 1, precision: 0, display: false }, suggestedMax: 2 } },
  plugins: {
    tooltip: { callbacks: { label: (context) => `진행 중 ${context.formattedValue}개` } },
  },
};

export function DashboardCumulativeChart({ period, order }: { period: DashboardPeriod; order: number }) {
  const report = dashboardPeriods[period];
  const cumulative = useMemo(() => {
    let total = 0;
    return report.current.map((value, index) => ({ label: report.labels[index], value: (total += value) }));
  }, [report]);
  const completed = cumulative[cumulative.length - 1]?.value ?? 0;
  return (
    <Card variant="border" className="dashboard-panel" style={stagger(order)}>
      <Card.Header>
        <Card.Title level="h3">누적 작업 완료</Card.Title>
        <Icon name="circle-check" size={16} />
      </Card.Header>
      <Card.Body>
        <div className="dashboard-chart-summary">
          <strong>
            <CountingNumber value={completed} locale="en-US" start="visible" />
            <span className="dashboard-chart-unit">개 완료</span>
          </strong>
        </div>
        <Chart
          type="line"
          title="누적 작업 완료"
          className="dashboard-chart"
          hideTitle
          data={cumulative}
          height={164}
          showLegend={false}
          options={CUMULATIVE_OPTIONS}
        />
        <div className="dashboard-cumulative-goal">
          <div>
            <span>기간 목표 달성</span>
            <strong>
              <CountingNumber value={Math.round((completed / report.target) * 100)} start="visible" />%
            </strong>
          </div>
          <Progress value={completed} max={report.target} color="primary" size="xs" aria-label="누적 작업 목표 달성" />
          <p>
            {report.label} · 목표 {formatNumber(report.target)}개
          </p>
        </div>
      </Card.Body>
    </Card>
  );
}

export function DashboardProjectCharts({ projects, order }: { projects: DashboardProject[]; order: number }) {
  const progress = useMemo(
    () => projects.slice(0, 5).map((project) => ({ label: project.name, value: project.progress })),
    [projects],
  );
  const workload = useMemo(
    () =>
      dashboardTeam.map((name) => ({
        label: name,
        value: projects.filter((project) => project.owner === name && project.status !== 'done').length,
      })),
    [projects],
  );
  const activeCount = workload.reduce((sum, member) => sum + member.value, 0);

  return (
    <div className="dashboard-project-charts">
      <Card variant="border" className="dashboard-panel" style={stagger(order)}>
        <Card.Header>
          <Card.Title level="h3">주요 프로젝트 진행률</Card.Title>
          <Badge variant="outline" size="sm">
            {progress.length}개 프로젝트
          </Badge>
        </Card.Header>
        <Card.Body>
          <p className="dashboard-chart-caption">
            목록 상단 {progress.length}개 프로젝트 비교 · 바깥선은 100%입니다.
          </p>
          <Chart
            type="radar"
            title="주요 프로젝트 진행률"
            className="dashboard-chart"
            hideTitle
            data={progress}
            height={240}
            showLegend={false}
            options={PROGRESS_OPTIONS}
          />
        </Card.Body>
      </Card>
      <Card variant="border" className="dashboard-panel" style={stagger(order + 1)}>
        <Card.Header>
          <Card.Title level="h3">담당자별 진행 프로젝트</Card.Title>
          <Icon name="users" size={16} />
        </Card.Header>
        <Card.Body>
          <p className="dashboard-chart-caption">
            멤버 {dashboardTeam.length}명이 진행 중인 {activeCount}개 프로젝트의 분포입니다.
          </p>
          <Chart
            type="polarArea"
            title="담당자별 진행 프로젝트"
            className="dashboard-chart"
            hideTitle
            data={workload}
            height={240}
            options={WORKLOAD_OPTIONS}
          />
        </Card.Body>
      </Card>
    </div>
  );
}
