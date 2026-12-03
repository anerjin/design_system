import type { Meta, StoryObj } from '@storybook/react-vite';
import { TypingText } from './TypingText';

const meta: Meta<typeof TypingText> = {
  title: 'Effects/TypingText',
  component: TypingText,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '문구를 한 글자씩 쳐서 보여 준다. 배열이면 치고·머물고·지우며 돌아간다. 전체 문구가 스크린리더에 한 번 읽히고, reduced motion이면 통째로 보인다.',
      cssClass: 'nw-typing-text',
      props: [
        { name: 'text', type: 'string | string[]', description: '칠 문구. 배열이면 차례로 돌아간다' },
        { name: 'speed', type: 'number', defaultValue: '70', description: '한 글자 간격(ms), 지울 때는 절반' },
        { name: 'pause', type: 'number', defaultValue: '1800', description: '다 친 뒤 머무는 시간(ms)' },
        { name: 'delay', type: 'number', defaultValue: '0', description: '시작 전 지연(ms)' },
        { name: 'loop', type: 'boolean', description: '배열이면 기본 true, 문자열이면 false' },
        { name: 'caret', type: 'boolean', defaultValue: 'true', description: '캐럿 표시' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    speed: { control: { type: 'range', min: 20, max: 200, step: 10 } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { text: '모션이 기본인 디자인 시스템.' },
  render: (args) => (
    <span className="ex-text-2xl ex-strong">
      <TypingText {...args} />
    </span>
  ),
};

/** 문장 안에서 낱말을 바꿔 친다 */
export const Cycling: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <h2 className="ex-text-3xl ex-strong">
      NEOWAVE는{' '}
      <TypingText text={['디자이너를 위해', '개발자를 위해', '모두를 위해']} pause={1400} /> 만들었습니다
    </h2>
  ),
};

/** 고정폭 글꼴과 느린 속도 — 터미널 느낌 */
export const Terminal: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div data-theme="neowave-dark" className="ex-box ex-p-6 ex-mono ex-max-lg" style={{ background: 'var(--nw-canvas)' }}>
      <span className="ex-muted">$ </span>
      <TypingText text="npm install @neowave/core" speed={90} delay={400} />
    </div>
  ),
};
