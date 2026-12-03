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

/** 강조 상자 안에서 — 상자 너비가 낱말을 따라간다 */
export const Boxed: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <p className="ex-text-2xl ex-strong">
      우리는{' '}
      <RotatingText
        words={['Design', 'Motion', 'Accessibility', 'Tokens']}
        interval={1800}
        style={{
          padding: '0 0.35em',
          borderRadius: 'var(--nw-radius-sm)',
          background: 'var(--nw-primary)',
          color: 'var(--nw-primary-content)',
          boxSizing: 'content-box',
        }}
      />
      을 다룹니다
    </p>
  ),
};
