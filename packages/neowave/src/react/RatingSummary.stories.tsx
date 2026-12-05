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
