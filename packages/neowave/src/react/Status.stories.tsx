import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from './Button';
import { Status } from './Status';
import type { Color, Size } from './utils';

const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Status> = {
  title: 'Data Display/Status',
  component: Status,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '점 하나로 상태를 나타낸다. 글자를 곁들이려면 Badge를 쓴다.',
      cssClass: 'nw-status',
      props: [
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'pulse', type: 'boolean', defaultValue: 'false', description: '깜박이게 한다' },
        { name: 'fill', type: 'string', description: '역할 이름이 아닌 CSS 색(분류 · 계열 색). color보다 앞선다' },
        { name: 'variant', type: "'solid' | 'outline'", defaultValue: "'solid'", description: 'outline = 속이 빈 고리(멈춤 · 꺼짐)' },
        { name: 'label', type: 'string', description: '스크린리더용 설명' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    color: { control: 'select', options: COLORS },
    size: { control: 'select', options: SIZES },
    pulse: { control: 'boolean' },
    variant: { control: 'inline-radio', options: ['solid', 'outline'] },
    fill: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { color: 'success', label: '온라인' },
};

/**
 * 점은 가장 큰 것도 12px이라 그것만 늘어놓으면 무엇이 무엇인지 알 수 없다.
 * 예제에서는 이름을 함께 적는다 — `label`은 스크린리더용이라 화면에 나오지 않는다.
 */
export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-5">
      {(['기본', ...COLORS] as const).map((color) => (
        <div key={color} className="ex-stack ex-items-center" style={{ gap: 6 }}>
          <Status color={color === '기본' ? undefined : color} label={color} />
          <span className="ex-caption">{color}</span>
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-items-end ex-gap-5">
      {SIZES.map((size) => (
        <div key={size} className="ex-stack ex-items-center" style={{ gap: 6 }}>
          <Status size={size} color="success" label={size} />
          <span className="ex-caption">{size}</span>
        </div>
      ))}
    </div>
  ),
};

/** 진행 중임을 나타낼 때 깜박이게 한다 */
export const Pulse: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-5">
      {([['success', '연결됨'], ['warning', '배포 중'], ['error', '장애']] as const).map(
        ([color, text]) => (
          <div key={text} className="ex-row ex-nowrap ex-gap-2 ex-text-sm">
            <Status color={color} pulse label={text} />
            {text}
          </div>
        ),
      )}
    </div>
  ),
};

/** 글자와 함께 쓰는 것이 보통이다 */
export const WithText: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <ul className="ex-stack ex-gap-2 ex-text-sm">
      {([
        ['success', '운영 중', false],
        ['warning', '배포 중', true],
        ['error', '장애 발생', true],
        ['neutral', '중지됨', false],
      ] as const).map(([color, text, pulse]) => (
        <li key={text} className="ex-row ex-nowrap ex-gap-2">
          <Status color={color} pulse={pulse} label={text} />
          {text}
        </li>
      ))}
    </ul>
  ),
};

/**
 * 분류 · 차트 계열처럼 역할 이름이 없는 색은 `fill`에 CSS 색으로 준다.
 * 쉬는 상태(일시 중지 · 꺼짐)는 `variant="outline"` — 바꾸면 고리와 속이 짧게 옮겨 간다.
 */
export const FillAndOutline: Story = {
  parameters: { layout: 'padded' },
  render: function Render() {
    const [running, setRunning] = useState(true);
    return (
      <div className="ex-stack ex-gap-4 ex-text-sm">
        <ul className="ex-row ex-gap-4">
          {(['var(--nw-cat-1)', 'var(--nw-cat-2)', 'var(--nw-cat-3)', 'var(--nw-cat-4)'] as const).map((fill, i) => (
            <li key={fill} className="ex-row ex-nowrap ex-gap-2">
              <Status fill={fill} aria-hidden="true" />
              계열 {i + 1}
            </li>
          ))}
        </ul>
        <div className="ex-row ex-nowrap ex-gap-3">
          <Status color={running ? 'success' : undefined} fill={running ? undefined : 'var(--nw-ink-muted)'} variant={running ? 'solid' : 'outline'} aria-hidden="true" />
          {running ? '운영 중' : '일시 중지'}
          <Button size="xs" variant="surface" onClick={() => setRunning(!running)}>
            {running ? '멈추기' : '다시 시작'}
          </Button>
        </div>
      </div>
    );
  },
};
