import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { RatingSummary } from './RatingSummary';

const meta: Meta<typeof RatingSummary> = {
  title: 'Data Display/RatingSummary',
  component: RatingSummary,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '평균 점수·별·리뷰 개수와 점수별 분포 막대. onSelect를 주면 점수 줄을 눌러 그 점수의 리뷰만 고른다.',
      cssClass: 'nw-rating-summary',
      props: [
        { name: 'counts', type: 'readonly number[]', description: '점수별 개수, 높은 점수부터([5점 … 1점])' },
        { name: 'average', type: 'number', description: '없으면 counts로 계산' },
        { name: 'caption', type: 'ReactNode', description: '개수 문장 뒤 한 줄(출처 등)' },
        { name: 'selected / onSelect', type: 'number | null', description: '고른 점수. onSelect를 주면 줄이 토글 버튼이 된다' },
        { name: 'allLabel', type: 'string', defaultValue: '전체 리뷰' },
        { name: 'layout', type: "'stack' | 'side'", defaultValue: 'stack', description: 'stack = 옆 칸, side = 본문 폭(평균 왼쪽)' },
        { name: 'size', type: "'sm' | 'md'", defaultValue: 'md' },
        { name: 'countFormat', type: "'count' | 'percent'", defaultValue: 'count', description: '점수 줄 끝 숫자 — 개수 또는 비율' },
        { name: 'aspects', type: '{ key?, label, value }[]', description: '항목별 평균(청결도 · 위치 …) — 분포 아래 이름 · 막대 · 점수' },
        { name: 'aspectsLabel', type: 'string', defaultValue: '항목별 점수' },
      ],
    },
  },
  tags: ['autodocs'],
  args: { counts: [980, 180, 40, 20, 14] },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 보기 전용: 평균과 분포만. */
export const Default: Story = {
  render: (args) => (
    <div style={{ maxWidth: 320 }}>
      <RatingSummary {...args} caption="최근 1년" />
    </div>
  ),
};

/** 점수 줄을 누르면 그 점수만 고른다. 같은 줄을 다시 누르거나 '전체 리뷰'로 풀린다. */
export const Selectable: Story = {
  render: function SelectableStory(args) {
    const [score, setScore] = useState<number | null>(null);
    return (
      <div className="ex-stack" style={{ maxWidth: 320 }}>
        <RatingSummary {...args} selected={score} onSelect={setScore} />
        <p className="ex-caption">고른 점수: {score ?? '전체'}</p>
      </div>
    );
  },
};

/** 본문 폭에서는 평균을 왼쪽에, 막대를 오른쪽에 둔다. 0개인 점수는 누를 수 없다. */
export const Side: Story = {
  render: function SideStory(args) {
    const [score, setScore] = useState<number | null>(4);
    return (
      <div style={{ maxWidth: 560 }}>
        <RatingSummary {...args} counts={[212, 64, 9, 0, 2]} layout="side" size="sm" selected={score} onSelect={setScore} allLabel="" countLabel={(n) => `수강평 ${n}개`} />
      </div>
    );
  },
};

/** 항목별 평균 — 숙소 · 강의처럼 항목마다 점수가 있을 때 분포 아래에 이름 · 막대 · 점수로 */
export const Aspects: Story = {
  render: (args) => (
    <div style={{ maxWidth: 320 }}>
      <RatingSummary
        {...args}
        size="sm"
        counts={[412, 88, 21, 6, 3]}
        countLabel={(total) => `후기 ${total}개`}
        aspects={[
          { key: 'clean', label: '청결도', value: 4.9 },
          { key: 'place', label: '위치', value: 4.7 },
          { key: 'value', label: '가격 대비', value: 4.5 },
          { key: 'host', label: '소통', value: 4.8 },
        ]}
      />
    </div>
  ),
};

/** 비율 — 줄 끝에 개수 대신 %. side 배치에서는 항목별 점수가 막대 아래 오른쪽 칸에 온다 */
export const Percent: Story = {
  render: (args) => (
    <div style={{ maxWidth: 560 }}>
      <RatingSummary
        {...args}
        layout="side"
        countFormat="percent"
        caption="구매자 만족도"
        aspects={[
          { key: 'fit', label: '사이즈', value: 4.4 },
          { key: 'quality', label: '품질', value: 4.6 },
        ]}
      />
    </div>
  ),
};
