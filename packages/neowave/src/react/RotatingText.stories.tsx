import type { Meta, StoryObj } from '@storybook/react-vite';
import { RotatingText } from './RotatingText';

const meta: Meta<typeof RotatingText> = {
  title: 'Effects/RotatingText',
  component: RotatingText,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '낱말을 일정 간격으로 바꾼다. 새 낱말은 아래에서 올라오며 흐림이 걷히고, 상자 너비가 새 낱말에 맞춰진다. reduced motion이면 겹쳐 바뀌기만 한다.',
      cssClass: 'nw-rotating-text',
      props: [
        { name: 'words', type: 'string[]', description: '차례로 보여 줄 낱말' },
        { name: 'interval', type: 'number', defaultValue: '2500', description: '한 낱말이 머무는 시간(ms)' },
        { name: 'effect', type: "'rise' | 'drop' | 'fade' | 'flip'", defaultValue: 'rise', description: '아래에서 올라옴 · 위에서 내려옴 · 겹쳐 바뀜 · 위아래로 뒤집힘' },
        { name: 'emphasis', type: "'none' | 'box' | 'marker'", defaultValue: 'none', description: '주요 색 상자(폭이 낱말을 따라간다) · 형광펜 띠' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    interval: { control: { type: 'range', min: 800, max: 6000, step: 100 } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { words: ['빠르게', '가볍게', '아름답게', '접근 가능하게'] },
  render: (args) => (
    <h2 className="ex-strong" style={{ fontSize: 'var(--nw-text-4xl)', lineHeight: 'var(--nw-text-4xl-leading)' }}>
      더 <RotatingText {...args} /> 만드세요
    </h2>
  ),
};

/** emphasis="box" — 주요 색 상자 안에서, 상자 너비가 낱말을 따라간다 */
export const Boxed: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <p className="ex-text-2xl ex-strong">
      우리는{' '}
      <RotatingText
        words={['Design', 'Motion', 'Accessibility', 'Tokens']}
        interval={1800}
        emphasis="box"
      />
      을 다룹니다
    </p>
  ),
};

/** emphasis="marker" — 랜딩 제목처럼 바뀌는 낱말에 형광펜 띠 */
export const Marker: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <h2 className="ex-text-3xl ex-strong" style={{ margin: 0 }}>
      팀의 하루를 <RotatingText emphasis="marker" words={['가볍게', '빠르게', '함께']} interval={2200} /> 만드세요
    </h2>
  ),
};

/** effect — 아래에서 올라옴(기본) · 위에서 내려옴 · 겹쳐 바뀜 · 뒤집힘 */
export const Effects: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3 ex-text-xl ex-strong">
      {(['rise', 'drop', 'fade', 'flip'] as const).map((effect) => (
        <p key={effect} className="ex-row ex-gap-2" style={{ margin: 0 }}>
          <span className="ex-caption" style={{ width: '3.5rem' }}>{effect}</span>
          <span>
            더 <RotatingText effect={effect} words={['빠르게', '가볍게', '아름답게']} interval={2000} /> 만드세요
          </span>
        </p>
      ))}
    </div>
  ),
};
