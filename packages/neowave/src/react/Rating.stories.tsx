import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Rating } from './Rating';
import type { RatingShape } from './Rating';
import type { Size } from './utils';

const SHAPES: RatingShape[] = ['star', 'star-2', 'heart', 'squircle', 'circle', 'diamond'];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Rating> = {
  title: 'Data Input/Rating',
  component: Rating,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '별점 등 점수 입력. 라디오 묶음이라 키보드로도 조작된다.',
      cssClass: 'nw-rating',
      props: [
        { name: 'max', type: 'number', defaultValue: '5' },
        { name: 'shape', type: 'star | star-2 | heart | squircle | circle | diamond', defaultValue: 'star' },
        { name: 'color', type: 'neutral | primary | … | error', defaultValue: "'warning'", description: '채워진 항목의 역할 색' },
        { name: 'half', type: 'boolean', defaultValue: 'false', description: '반 칸 단위' },
        { name: 'readOnly', type: 'boolean', defaultValue: 'false' },
        { name: 'variant', type: "'stars' | 'score'", defaultValue: "'stars'", description: 'score = 모양 하나 + 점수 숫자(목록 · 카드의 "★ 4.8 (1,204)"), 보여 주기만' },
        { name: 'showValue', type: 'boolean', defaultValue: 'false', description: 'stars 뒤에 점수 숫자' },
        { name: 'count', type: 'number', description: '후기 수 — 흐리게 "(1,204)", 화면 읽기 이름에도' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    shape: { control: 'select', options: SHAPES },
    size: { control: 'select', options: SIZES },
    max: { control: { type: 'number', min: 1, max: 10 } },
    half: { control: 'boolean' },
    readOnly: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { defaultValue: 4, color: 'warning' },
};

export const Shapes: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      {SHAPES.map((shape) => (
        <div key={shape} className="ex-row ex-gap-4 ex-nowrap ex-items-center">
          <span className="ex-caption" style={{ width: '80px' }}>{shape}</span>
          <Rating name={`shape-${shape}`} shape={shape} defaultValue={3} color="warning" />
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      {SIZES.map((size) => (
        <Rating key={size} name={`size-${size}`} size={size} defaultValue={4} color="warning" />
      ))}
    </div>
  ),
};

export const Colors: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      {(['warning', 'primary', 'neutral', 'accent', 'error'] as const).map((color) => (
        <Rating key={color} name={`color-${color}`} color={color} defaultValue={4} />
      ))}
    </div>
  ),
};

/** 반 칸 단위로 고를 수 있다 */
export const HalfSteps: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Rating name="half-1" half defaultValue={3.5} color="warning" />
      <Rating name="half-2" half defaultValue={4.5} color="error" shape="heart" />
    </div>
  ),
};

/** 점수만 보여주고 바꿀 수 없게 한다 */
export const ReadOnly: Story = {
  render: () => (
    <div className="ex-row ex-gap-3 ex-nowrap ex-items-center">
      <Rating name="ro" value={4} readOnly color="warning" />
      <span className="ex-note">4.0 (128개 평가)</span>
    </div>
  ),
};

export const Controlled: Story = {
  render: function ControlledStory() {
    const [score, setScore] = useState(0);

    return (
      <div className="ex-stack ex-gap-3">
        <Rating name="ctl" value={score} onChange={setScore} color="warning" size="lg" />
        <p className="ex-note">
          {score === 0 ? '아직 평가하지 않았습니다' : `${score}점을 주셨습니다`}
        </p>
      </div>
    );
  },
};

/** 점수 — 모양 하나 + 숫자. 상품 카드 · 가게 머리 · 강의 목록처럼 좁은 자리의 평균 점수 */
export const Score: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Rating variant="score" size="xs" value={4.8} count={1204} />
      <Rating variant="score" size="sm" value={4.6} count={328} />
      <Rating variant="score" value={4.2} />
      <Rating variant="score" size="sm" shape="heart" color="error" value={4.9} count={86} />
    </div>
  ),
};

/** 점수 붙이기 — 별 뒤에 숫자(showValue)와 후기 수(count). 고르는 중에도 숫자가 따라온다 */
export const WithValue: Story = {
  render: function WithValueStory() {
    const [score, setScore] = useState(3);
    return (
      <div className="ex-stack ex-gap-3">
        <Rating value={4.5} half readOnly size="sm" showValue count={128} />
        <Rating value={score} onChange={setScore} showValue aria-label="별점 주기" />
      </div>
    );
  },
};
