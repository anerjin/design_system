import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { SlidingNumber } from './SlidingNumber';

const meta: Meta<typeof SlidingNumber> = {
  title: 'Effects/SlidingNumber',
  component: SlidingNumber,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '주행 거리계처럼 자리마다 숫자 띠가 굴러 값이 바뀐다. 부호·자릿수 구분·소수점을 지키고, 자리 수가 늘면 새 자리가 펼쳐진다. reduced motion이면 바로 바뀐다.',
      cssClass: 'nw-sliding-number',
      props: [
        { name: 'value', type: 'number', description: '보여 줄 값' },
        { name: 'format', type: 'Intl.NumberFormatOptions', description: '자릿수 구분·소수·통화 …' },
        { name: 'locale', type: 'string | string[]', description: 'Intl.NumberFormat 로캘' },
        { name: 'trend', type: 'boolean', defaultValue: 'false', description: '오르면 잠깐 success, 내리면 error 글자색 — 화살표 · 부호를 함께 둔다' },
        { name: 'stagger', type: 'boolean', defaultValue: 'false', description: '자리마다 조금씩 늦게(오른쪽부터) 굴러간다' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    value: { control: { type: 'number' } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { value: 1284, locale: 'ko-KR' },
  render: (args) => (
    <span className="ex-strong" style={{ fontSize: 'var(--nw-text-5xl)' }}>
      <SlidingNumber {...args} />
    </span>
  ),
};

/** 한 자리씩 올리고 내리면 그 자리만 굴러간다. 99 → 100처럼 자리가 늘면 새 자리가 펼쳐진다 */
export const Counter: Story = {
  render: function CounterStory() {
    const [value, setValue] = useState(98);
    return (
      <div className="ex-stack ex-gap-4 ex-items-center">
        <span className="ex-strong" style={{ fontSize: 'var(--nw-text-6xl)' }}>
          <SlidingNumber value={value} locale="ko-KR" />
        </span>
        <div className="ex-row">
          <Button size="sm" variant="surface" aria-label="1 빼기" onClick={() => setValue((v) => v - 1)}>
            −1
          </Button>
          <Button size="sm" variant="surface" aria-label="1 더하기" onClick={() => setValue((v) => v + 1)}>
            +1
          </Button>
          <Button size="sm" variant="surface" onClick={() => setValue((v) => v * 10)}>
            ×10
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setValue(98)}>
            처음으로
          </Button>
        </div>
      </div>
    );
  },
};

/** 소수와 부호가 있는 시세 — 바뀐 자리만 움직이고, 오르내림이 잠깐 색으로 보인다(trend) */
export const Ticker: Story = {
  parameters: { layout: 'padded' },
  render: function TickerStory() {
    const [price, setPrice] = useState(1342.5);
    const [change, setChange] = useState(0.82);

    useEffect(() => {
      const timer = setInterval(() => {
        const delta = Math.round((Math.random() - 0.48) * 600) / 100;
        setPrice((p) => Math.round((p + delta) * 100) / 100);
        setChange(Math.round((Math.random() - 0.5) * 400) / 100);
      }, 1600);
      return () => clearInterval(timer);
    }, []);

    return (
      <div className="ex-card ex-stack ex-gap-1" style={{ width: 'fit-content' }}>
        <span className="ex-caption">NWV · 실시간</span>
        <span className="ex-text-3xl ex-strong">
          <SlidingNumber trend value={price} locale="en-US" format={{ style: 'currency', currency: 'USD', minimumFractionDigits: 2 }} />
        </span>
        <span className="ex-note">
          <SlidingNumber value={change} locale="en-US" format={{ signDisplay: 'always', minimumFractionDigits: 2 }} />%
        </span>
      </div>
    );
  },
};

/** stagger — 자리마다 조금씩 늦게, 오른쪽 자리부터 굴러간다(주행 거리계) */
export const Staggered: Story = {
  parameters: { layout: 'padded' },
  render: function StaggeredStory() {
    const [visits, setVisits] = useState(128450);
    return (
      <div className="ex-stack ex-gap-3" style={{ width: 'fit-content' }}>
        <span className="ex-text-3xl ex-strong">
          <SlidingNumber stagger value={visits} locale="ko-KR" />
        </span>
        <div className="ex-row ex-gap-2">
          <Button size="sm" variant="surface" onClick={() => setVisits((n) => n + 9999)}>
            +9,999
          </Button>
          <Button size="sm" variant="surface" onClick={() => setVisits(128450)}>
            처음 값
          </Button>
        </div>
      </div>
    );
  },
};
