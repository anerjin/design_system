import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Chart } from './Chart';
import { Icon } from './Icon';
import { Legend, type LegendItem } from './Legend';
import { Progress } from './Progress';

const SERIES = [
  { key: 'search', label: '검색', data: [42, 48, 51, 55, 60, 58] },
  { key: 'social', label: '소셜', data: [18, 22, 20, 27, 31, 35] },
  { key: 'direct', label: '직접 방문', data: [25, 24, 26, 25, 27, 29] },
  { key: 'mail', label: '메일', data: [8, 9, 12, 10, 11, 14] },
];

const meta: Meta<typeof Legend> = {
  title: 'Data Display/Legend',
  component: Legend,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '색 칸 + 이름(+ 값) 범례. 색을 주지 않으면 Chart 기본 계열 색을 순서대로 받아 차트와 저절로 맞는다. onToggle을 주면 계열을 켜고 끄는 버튼이 된다. 알약 칩 · 줄 끝 값 · 눈금 모양도 있다.',
      cssClass: 'nw-legend',
      props: [
        { name: 'items', type: 'LegendItem[]', description: '{ key?, label, color?, tone?, shape?, icon?, value?, hidden? }' },
        { name: 'shape', type: 'dot | rect | line | dash | tick', defaultValue: 'dot', description: 'tick = 막대 위 목표 · 경과 눈금(세로 선)' },
        { name: 'variant', type: 'plain | chip', defaultValue: 'plain', description: 'chip = 테두리 있는 알약(계열 필터 칩)' },
        { name: 'valueAlign', type: 'inline | end', defaultValue: 'inline', description: 'end = 값을 줄 끝에(세로 비중 표)' },
        { name: 'direction', type: 'horizontal | vertical', defaultValue: 'horizontal' },
        { name: 'onToggle', type: '(item, index) => void', description: '주면 항목이 aria-pressed 버튼' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 차트와 같은 순서로 색을 받는다. 눌러서 계열을 숨긴다 */
export const Default: Story = {
  render: function DefaultStory() {
    const [hidden, setHidden] = useState<Set<string>>(new Set());
    const items: LegendItem[] = SERIES.map((s) => ({ key: s.key, label: s.label, hidden: hidden.has(s.key) }));
    return (
      <div className="ex-stack" style={{ maxWidth: 520 }}>
        <Legend
          items={items}
          shape="line"
          aria-label="유입 경로"
          onToggle={(item) =>
            setHidden((current) => {
              const next = new Set(current);
              if (next.has(item.key!)) next.delete(item.key!);
              else next.add(item.key!);
              return next;
            })
          }
        />
        <Chart
          type="line"
          height={200}
          labels={['7월', '8월', '9월', '10월', '11월', '12월']}
          datasets={SERIES.map((s) => ({ label: s.label, data: hidden.has(s.key) ? [] : s.data }))}
          showLegend={false}
          title="월별 유입"
        />
      </div>
    );
  },
};

/** 역할 색·모양·값·아이콘 */
export const Variants: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4">
      <Legend
        shape="rect"
        aria-label="가동 상태"
        items={[
          { label: '정상', tone: 'success' },
          { label: '일부 장애', tone: 'warning' },
          { label: '장애', tone: 'error' },
          { label: '점검', tone: 'info' },
        ]}
      />
      <Legend
        shape="line"
        aria-label="응답 시간"
        items={[
          { label: '이번 주' },
          { label: '지난주', shape: 'dash', color: 'var(--nw-ink-muted)' },
          { label: 'SLO 300ms', shape: 'dash', tone: 'error' },
        ]}
      />
      <Legend
        direction="vertical"
        aria-label="플랫폼 비중"
        items={[
          { label: 'iOS', value: '48%' },
          { label: 'Android', value: '39%' },
          { label: '웹', value: '13%' },
        ]}
      />
      <Legend
        aria-label="일정 종류"
        items={[
          { label: '회의', icon: <Icon name="users" size={14} />, tone: 'info' },
          { label: '마감', icon: <Icon name="flag" size={14} />, tone: 'error' },
        ]}
      />
    </div>
  ),
};

/** 알약 칩 — 계열 필터처럼 켜고 끈다. 꺼진 칩은 점선 테두리 */
export const Chips: Story = {
  render: function ChipsStory() {
    const [hidden, setHidden] = useState<Set<string>>(new Set(['mail']));
    return (
      <Legend
        variant="chip"
        shape="rect"
        aria-label="유입 경로"
        items={SERIES.map((s) => ({ key: s.key, label: s.label, value: `${s.data[s.data.length - 1]}k`, hidden: hidden.has(s.key) }))}
        onToggle={(item) =>
          setHidden((current) => {
            const next = new Set(current);
            if (next.has(item.key!)) next.delete(item.key!);
            else next.add(item.key!);
            return next;
          })
        }
      />
    );
  },
};

const SHARE = [
  { label: 'iOS', value: 48 },
  { label: 'Android', value: 39 },
  { label: '웹', value: 13 },
];

/** 줄 끝 값 — 도넛 옆 비중 표. 이름과 값이 양 끝으로 갈라진다 */
export const Shares: Story = {
  render: () => (
    <div className="ex-row" style={{ alignItems: 'center', gap: 24, maxWidth: 420 }}>
      <div style={{ width: 140, flexShrink: 0 }}>
        <Chart type="doughnut" height={140} labels={SHARE.map((s) => s.label)} datasets={[{ label: '비중', data: SHARE.map((s) => s.value) }]} showLegend={false} title="플랫폼 비중" />
      </div>
      <Legend direction="vertical" valueAlign="end" aria-label="플랫폼 비중" style={{ flex: 1 }} items={SHARE.map((s) => ({ label: s.label, value: `${s.value}%` }))} />
    </div>
  ),
};

/** 눈금(tick) — 막대 위 목표 · 경과 표시를 알린다 */
export const Tick: Story = {
  render: () => (
    <div className="ex-stack" style={{ maxWidth: 360, gap: 8 }}>
      <div style={{ position: 'relative' }}>
        <Progress value={54} max={100} aria-label="분기 목표 달성 54%" />
        <span aria-hidden="true" style={{ position: 'absolute', top: -3, bottom: -3, left: '68%', width: 2, borderRadius: 1, background: 'var(--nw-ink)' }} />
      </div>
      <Legend
        aria-label="막대 읽는 법"
        items={[
          { label: '달성 54%', shape: 'rect', color: 'var(--nw-primary)' },
          { label: '분기 경과 68%', shape: 'tick', color: 'var(--nw-ink)' },
        ]}
      />
    </div>
  ),
};
