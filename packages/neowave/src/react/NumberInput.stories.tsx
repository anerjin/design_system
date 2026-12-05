import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { NumberInput } from './NumberInput';
import { Label } from './Fieldset';

const meta: Meta<typeof NumberInput> = {
  title: 'Data Input/NumberInput',
  component: NumberInput,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '− / + 버튼이 붙은 숫자 입력. 필드에서 ↑↓로 step만큼, PageUp·PageDown으로 10배, Home·End로 최솟값·최댓값까지 옮기고 범위 끝에서는 멈춘다.',
      cssClass: 'nw-number-input',
      props: [
        { name: 'value', type: 'number', description: '제어 값' },
        { name: 'defaultValue', type: 'number', description: '비제어 처음 값 (기본 min 또는 0)' },
        { name: 'onChange', type: '(value: number) => void' },
        { name: 'min', type: 'number', defaultValue: '-Infinity' },
        { name: 'max', type: 'number', defaultValue: 'Infinity' },
        { name: 'step', type: 'number', defaultValue: '1' },
        { name: 'size', type: 'sm | md | lg', defaultValue: "'md'" },
        { name: 'disabled', type: 'boolean', defaultValue: 'false' },
        { name: 'decrementLabel', type: 'string', defaultValue: "'값 줄이기'" },
        { name: 'incrementLabel', type: 'string', defaultValue: "'값 늘리기'" },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 기본 — 제어. 수량은 1~9개 */
export const Default: Story = {
  render: () => {
    const [count, setCount] = useState(2);
    return (
      <div className="ex-stack">
        <Label htmlFor="story-qty">수량</Label>
        <NumberInput id="story-qty" value={count} onChange={setCount} min={1} max={9} />
        <span className="ex-caption">장바구니에 {count}개를 담습니다</span>
      </div>
    );
  },
};

/** 크기 */
export const Sizes: Story = {
  render: () => (
    <div className="ex-stack">
      <NumberInput aria-label="작은 수량" size="sm" defaultValue={1} min={0} />
      <NumberInput aria-label="보통 수량" size="md" defaultValue={1} min={0} />
      <NumberInput aria-label="큰 수량" size="lg" defaultValue={1} min={0} />
    </div>
  ),
};

/** 소수 step — 할인율 0~1을 0.05씩. 직접 입력한 값은 Enter·포커스 이탈 때 범위 안으로 맞춘다 */
export const DecimalStep: Story = {
  render: () => {
    const [rate, setRate] = useState(0.15);
    return (
      <div className="ex-stack">
        <NumberInput aria-label="할인율" value={rate} onChange={setRate} min={0} max={1} step={0.05} />
        <span className="ex-caption">할인 {Math.round(rate * 100)}%</span>
      </div>
    );
  },
};

/** 금액 — `grouping`이면 천 단위 쉼표(1,800,000). 쉼표를 쳐도 빼도 같은 값으로 확정한다 */
export const Grouping: Story = {
  render: () => {
    const [price, setPrice] = useState(1800000);
    return (
      <div className="ex-stack">
        <NumberInput aria-label="단가(원)" grouping value={price} onChange={setPrice} min={0} step={10000} />
        <span className="ex-caption">₩{price.toLocaleString('ko-KR')}</span>
      </div>
    );
  },
};

/** 비활성 · 읽기 전용 */
export const Disabled: Story = {
  render: () => (
    <div className="ex-stack">
      <NumberInput aria-label="인원(비활성)" defaultValue={4} disabled />
      <NumberInput aria-label="인원(읽기 전용)" defaultValue={4} readOnly />
    </div>
  ),
};
