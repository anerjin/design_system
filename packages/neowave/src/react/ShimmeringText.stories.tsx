import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShimmeringText } from './ShimmeringText';

const meta: Meta<typeof ShimmeringText> = {
  title: 'Effects/ShimmeringText',
  component: ShimmeringText,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '글자 위로 옅은 빛 띠가 계속 지나간다. "생각하는 중…" 같은 진행 상태 문구에 쓴다. reduced motion이면 움직이지 않는 보조 글자색으로 보인다.',
      cssClass: 'nw-shimmering-text',
      props: [
        { name: 'children', type: 'ReactNode', description: '문구' },
        { name: 'duration', type: 'number', defaultValue: '2000', description: '빛이 한 번 지나가는 시간(ms)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    duration: { control: { type: 'range', min: 600, max: 5000, step: 100 } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: '답변을 만드는 중…' },
  render: (args) => (
    <span className="ex-text-lg ex-strong">
      <ShimmeringText {...args} />
    </span>
  ),
};

/** 크기와 속도 */
export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-4">
      <span className="ex-text-sm">
        <ShimmeringText duration={1400}>파일을 분석하는 중</ShimmeringText>
      </span>
      <span className="ex-text-xl ex-strong">
        <ShimmeringText>디자인 토큰을 불러오는 중</ShimmeringText>
      </span>
      <span className="ex-strong" style={{ fontSize: 'var(--nw-text-5xl)', lineHeight: 'var(--nw-text-5xl-leading)' }}>
        <ShimmeringText duration={3200}>NEOWAVE</ShimmeringText>
      </span>
    </div>
  ),
};

/** 어두운 테마에서도 같은 역할 토큰(ink → ink-subtle)으로 그린다 */
export const OnDark: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div data-theme="neowave-dark" className="ex-box ex-p-6" style={{ background: 'var(--nw-canvas)' }}>
      <span className="ex-text-xl ex-strong">
        <ShimmeringText>모델이 생각하는 중…</ShimmeringText>
      </span>
    </div>
  ),
};
