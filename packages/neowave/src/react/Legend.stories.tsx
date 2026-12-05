import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Chart } from './Chart';
import { Icon } from './Icon';
import { Legend, type LegendItem } from './Legend';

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
      description: '색 칸 + 이름(+ 값) 범례. 색을 주지 않으면 Chart 기본 계열 색을 순서대로 받아 차트와 저절로 맞는다. onToggle을 주면 계열을 켜고 끄는 버튼이 된다.',
      cssClass: 'nw-legend',
      props: [
        { name: 'items', type: 'LegendItem[]', description: '{ key?, label, color?, tone?, shape?, icon?, value?, hidden? }' },
        { name: 'shape', type: 'dot | rect | line | dash', defaultValue: 'dot' },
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
