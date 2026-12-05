import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Countdown, CountdownTimer } from './Countdown';

const meta: Meta<typeof Countdown> = {
  title: 'Data Display/Countdown',
  component: Countdown,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '숫자가 굴러가며 바뀌는 카운터. 목표 시각까지 세는 타이머도 함께 제공한다.',
      cssClass: 'nw-countdown',
      props: [
        { name: 'value', type: 'number', description: '0~99만 표현할 수 있다' },
        { name: 'label', type: 'string', description: '스크린리더용 설명' },
        { name: 'variant', type: 'default | inline', defaultValue: 'default', description: 'inline = 문장 속 숫자(재전송 대기 등)' },
        { name: 'live', type: 'boolean', defaultValue: 'inline이면 false · 아니면 true (CountdownTimer는 false)', description: '바뀔 때마다 화면 낭독기가 읽는다. 매초 읽으면 다른 안내를 덮는다' },
        { name: 'target', type: 'Date', description: 'CountdownTimer가 세는 목표 시각' },
        { name: 'showDays', type: 'boolean', defaultValue: 'true', description: 'CountdownTimer 전용' },
        { name: 'size', type: 'sm | md', defaultValue: 'md', description: 'CountdownTimer 전용. sm = 글과 나란한 한 줄(2일 03:12:09)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 99 } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { value: 42 },
  render: (args) => <span className="ex-mono" style={{ fontSize: 'var(--nw-text-5xl)', lineHeight: 'var(--nw-text-5xl-leading)' }}><Countdown {...args} /></span>,
};

/** `variant="inline"` — 문장 속 숫자. 본문 크기 그대로, 고정폭·진한 글자로 둘레 글자와 구분한다 */
export const Inline: Story = {
  render: function InlineStory() {
    const [wait, setWait] = useState(30);
    useEffect(() => {
      const timer = setInterval(() => setWait((n) => (n > 0 ? n - 1 : 30)), 1000);
      return () => clearInterval(timer);
    }, []);
    return (
      <p className="ex-caption" style={{ margin: 0 }}>
        <Countdown variant="inline" value={wait} label={`${wait}초`} />초 뒤에 다시 보낼 수 있습니다
      </p>
    );
  },
};

/** 숫자가 바뀔 때 굴러가는 애니메이션이 붙는다 */
export const Ticking: Story = {
  render: function TickingStory() {
    const [n, setN] = useState(10);

    useEffect(() => {
      const timer = setInterval(() => setN((v) => (v === 0 ? 60 : v - 1)), 1000);
      return () => clearInterval(timer);
    }, []);

    return (
      <span className="ex-mono" style={{ fontSize: 'var(--nw-text-6xl)', lineHeight: 'var(--nw-text-6xl-leading)' }}>
        <Countdown value={n} label={`${n}초 남음`} />
      </span>
    );
  },
};

/** 목표 시각까지 남은 시간을 센다 */
export const Timer: StoryObj<typeof CountdownTimer> = {
  parameters: { layout: 'padded' },
  render: function TimerStory() {
    const [target] = useState(() => new Date(Date.now() + 2 * 86400_000 + 3 * 3600_000 + 725_000));
    return <CountdownTimer target={target} />;
  },
};

/** sm — 글과 나란한 한 줄. 시·분·초는 두 자리에 쌍점, 단위 이름은 화면 낭독기만 읽는다 */
export const TimerSmall: StoryObj<typeof CountdownTimer> = {
  parameters: { layout: 'padded' },
  render: function TimerSmallStory() {
    const [sale] = useState(() => new Date(Date.now() + 2 * 86400_000 + 3 * 3600_000 + 725_000));
    const [due] = useState(() => new Date(Date.now() + 5 * 3600_000 + 130_000));
    return (
      <div className="ex-stack ex-text-sm">
        <div className="ex-row" style={{ alignItems: 'baseline', gap: '6px' }}>
          <span>할인 마감까지</span>
          <CountdownTimer size="sm" target={sale} />
        </div>
        <div className="ex-row" style={{ alignItems: 'baseline', gap: '6px' }}>
          <span>답변 마감까지 남은 시간</span>
          <CountdownTimer size="sm" target={due} showDays={false} />
        </div>
      </div>
    );
  },
};

export const TimerWithoutDays: StoryObj<typeof CountdownTimer> = {
  parameters: { layout: 'padded' },
  render: function TimerStory() {
    const [target] = useState(() => new Date(Date.now() + 3 * 3600_000 + 725_000));
    return <CountdownTimer target={target} showDays={false} />;
  },
};

/** 배경 위에 올린 구성 */
export const Styled: Story = {
  parameters: { layout: 'padded' },
  render: function StyledStory() {
    const [target] = useState(() => new Date(Date.now() + 5 * 3600_000));

    return (
      <div className="ex-p-6" style={{ background: 'var(--nw-neutral)', borderRadius: 'var(--nw-radius-lg)', color: 'var(--nw-neutral-content)', width: 'fit-content' }}>
        <p className="ex-text-sm" style={{ marginBottom: '12px', opacity: 0.7 }}>할인 종료까지</p>
        <CountdownTimer target={target} showDays={false} />
      </div>
    );
  },
};
