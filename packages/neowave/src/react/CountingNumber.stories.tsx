import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { CountingNumber } from './CountingNumber';

const meta: Meta<typeof CountingNumber> = {
  title: 'Effects/CountingNumber',
  component: CountingNumber,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '숫자가 목표값까지 세어 올라간다(ease-out-expo). 값이 바뀌면 지금 값에서 이어 센다. 스크린리더에는 최종값만 읽히고, reduced motion이면 바로 최종값이다.',
      cssClass: 'nw-counting-number',
      props: [
        { name: 'value', type: 'number', description: '최종 값' },
        { name: 'format', type: 'Intl.NumberFormatOptions', description: '통화·퍼센트·소수 자릿수 …' },
        { name: 'locale', type: 'string | string[]', description: 'Intl.NumberFormat 로캘' },
        { name: 'duration', type: 'number', defaultValue: '1200', description: '세는 시간(ms)' },
        { name: 'start', type: "'mount' | 'visible'", defaultValue: "'mount'", description: 'visible이면 30% 보일 때 센다' },
        { name: 'from', type: 'number', defaultValue: '0', description: '처음 셀 때 출발 값' },
        { name: 'prefix', type: 'ReactNode', description: '숫자 앞 단위(₩ · +) — 작고 옅은 글자' },
        { name: 'suffix', type: 'ReactNode', description: '숫자 뒤 단위(원 · 건 · % · 명) — 작고 옅은 글자' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    value: { control: { type: 'number' } },
    duration: { control: { type: 'range', min: 200, max: 4000, step: 100 } },
    start: { control: 'inline-radio', options: ['mount', 'visible'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { value: 12840, locale: 'ko-KR' },
  render: (args) => (
    <span className="ex-strong" style={{ fontSize: 'var(--nw-text-5xl)', lineHeight: 'var(--nw-text-5xl-leading)' }}>
      <CountingNumber {...args} />
    </span>
  ),
};

/** Intl.NumberFormat 옵션으로 통화·퍼센트·축약을 그대로 쓴다 */
export const Formats: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-grid ex-grid--3">
      <div className="ex-card ex-stack ex-gap-1">
        <span className="ex-caption">이번 달 매출</span>
        <span className="ex-text-3xl ex-strong">
          <CountingNumber value={48250000} locale="ko-KR" format={{ style: 'currency', currency: 'KRW' }} />
        </span>
      </div>
      <div className="ex-card ex-stack ex-gap-1">
        <span className="ex-caption">전환율</span>
        <span className="ex-text-3xl ex-strong">
          <CountingNumber value={0.874} locale="ko-KR" format={{ style: 'percent', maximumFractionDigits: 1 }} />
        </span>
      </div>
      <div className="ex-card ex-stack ex-gap-1">
        <span className="ex-caption">월간 사용자</span>
        <span className="ex-text-3xl ex-strong">
          <CountingNumber value={1280000} locale="en-US" format={{ notation: 'compact', maximumFractionDigits: 1 }} />
        </span>
      </div>
    </div>
  ),
};

/** 값이 바뀌면 지금 보이는 값에서 새 값까지 이어 센다 — 세는 중에 바꿔도 끊기지 않는다 */
export const Retarget: Story = {
  render: function RetargetStory() {
    const [value, setValue] = useState(2400);
    return (
      <div className="ex-stack ex-gap-4 ex-items-center">
        <span className="ex-strong" style={{ fontSize: 'var(--nw-text-5xl)', lineHeight: 'var(--nw-text-5xl-leading)' }}>
          <CountingNumber value={value} locale="ko-KR" duration={900} />
        </span>
        <div className="ex-row">
          <Button size="sm" variant="surface" onClick={() => setValue((v) => Math.max(0, v - 1000))}>
            −1,000
          </Button>
          <Button size="sm" variant="surface" onClick={() => setValue((v) => v + 1000)}>
            +1,000
          </Button>
          <Button size="sm" onClick={() => setValue(Math.round(Math.random() * 99999))}>
            무작위
          </Button>
        </div>
      </div>
    );
  },
};

/** start="visible" — 스크롤해서 30% 보일 때 센다 */
export const OnVisible: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-box ex-max-md" style={{ height: '16rem', overflowY: 'auto' }}>
      <p className="ex-note" style={{ height: '20rem' }}>아래로 스크롤하세요 ↓</p>
      <div className="ex-card ex-stack ex-gap-1">
        <span className="ex-caption">누적 다운로드</span>
        <span className="ex-text-3xl ex-strong">
          <CountingNumber value={982431} locale="ko-KR" start="visible" />
        </span>
      </div>
      <div style={{ height: '6rem' }} />
    </div>
  ),
};

/** prefix · suffix — 대시보드 지표처럼 숫자 옆에 작고 옅은 단위 */
export const Units: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-6">
      {[
        { label: '이번 달 매출', value: 4280, suffix: '만원' },
        { label: '새 가입', value: 1284, prefix: '+', suffix: '명' },
        { label: '전환율', value: 12.4, suffix: '%', format: { maximumFractionDigits: 1 } },
      ].map((kpi) => (
        <div key={kpi.label} className="ex-stack ex-gap-1">
          <span className="ex-caption">{kpi.label}</span>
          <span className="ex-text-3xl ex-strong">
            <CountingNumber value={kpi.value} prefix={kpi.prefix} suffix={kpi.suffix} format={kpi.format} locale="ko-KR" />
          </span>
        </div>
      ))}
    </div>
  ),
};
