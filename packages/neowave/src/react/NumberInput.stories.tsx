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
        '− / + 버튼이 붙은 숫자 입력. 필드에서 ↑↓로 step만큼, PageUp·PageDown으로 10배, Home·End로 최솟값·최댓값까지 옮기고 범위 끝에서는 멈춘다. 버튼은 오른쪽 끝 위 · 아래(controls end)나 없게(none) 둘 수 있고, 단위(prefix · suffix)와 폭 채우기(block)가 있다.',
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
        { name: 'grouping', type: 'boolean', defaultValue: 'false', description: '천 단위 쉼표' },
        {
          name: 'controls',
          type: 'sides | end | none',
          defaultValue: "'sides'",
          description: 'end = 오른쪽 끝 위 · 아래 화살표, none = 버튼 없이 숫자만(↑↓ 키는 그대로)',
        },
        { name: 'prefix / suffix', type: 'ReactNode', description: '숫자 앞 · 뒤 흐린 글자(₩ · 원 · % · kg). 글자면 스크린리더 값에도 붙는다' },
        { name: 'block', type: 'boolean', defaultValue: 'false', description: '부모 폭을 다 채운다' },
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

/** 단위 — 숫자 앞 · 뒤 흐린 글자. 스크린리더는 '15%'처럼 단위까지 읽는다 */
export const Units: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <NumberInput aria-label="할인율" min={0} max={90} step={5} defaultValue={15} suffix="%" />
      <NumberInput aria-label="무게" min={0} max={30} step={0.5} defaultValue={2.5} suffix="kg" />
      <NumberInput aria-label="인원" min={1} max={8} defaultValue={2} suffix="명" size="sm" />
      <NumberInput aria-label="환전 금액" controls="none" grouping min={0} step={10} defaultValue={250} prefix="$" />
    </div>
  ),
};

/** 버튼 자리 — 양옆(수량) · 오른쪽 끝 위 · 아래(설정 · 폼) · 없음(금액, ↑↓ 키는 그대로) */
export const Controls: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3" style={{ width: 220 }}>
      <NumberInput aria-label="수량" min={1} max={9} defaultValue={1} />
      <NumberInput aria-label="글꼴 크기" controls="end" min={8} max={72} defaultValue={14} suffix="px" />
      <NumberInput aria-label="금액" controls="none" grouping min={0} step={1000} defaultValue={24000} suffix="원" />
    </div>
  ),
};

/** 폭 채우기 — 폼 한 칸에 꽉. 금액은 버튼 없이 오른쪽 정렬 · 천 단위 쉼표 · 원 */
export const Block: Story = {
  parameters: { layout: 'padded' },
  render: function BlockStory() {
    const [amount, setAmount] = useState(1_800_000);
    return (
      <div className="ex-grid ex-gap-3 ex-max-md" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="ex-stack ex-gap-1">
          <Label htmlFor="story-amount">금액</Label>
          <NumberInput id="story-amount" block controls="none" grouping min={0} step={10_000} value={amount} onChange={setAmount} suffix="원" />
        </div>
        <div className="ex-stack ex-gap-1">
          <Label htmlFor="story-months">할부</Label>
          <NumberInput id="story-months" block controls="end" min={1} max={24} defaultValue={3} suffix="개월" />
        </div>
      </div>
    );
  },
};
