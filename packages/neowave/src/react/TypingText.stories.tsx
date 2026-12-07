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
        { name: 'caretShape', type: "'bar' | 'block' | 'underline'", defaultValue: 'bar', description: '세로 막대 · 글자 칸 상자(터미널) · 밑줄' },
        { name: 'unit', type: "'char' | 'word'", defaultValue: 'char', description: '한 번에 치는 단위 — word면 speed는 낱말 간격' },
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

/** 고정폭 글꼴 · 느린 속도 · 상자 커서(caretShape="block") — 터미널 느낌 */
export const Terminal: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div data-theme="neowave-dark" className="ex-box ex-p-6 ex-mono ex-max-lg" style={{ background: 'var(--nw-canvas)' }}>
      <span className="ex-muted">$ </span>
      <TypingText text="npm install @neowave/core" speed={90} delay={400} caretShape="block" />
    </div>
  ),
};

/** unit="word" — 긴 문장은 낱말 단위로 쳐서 읽기 편하게(AI 답변 흐름) */
export const ByWord: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <p className="ex-max-lg ex-text-lg" style={{ margin: 0 }}>
      <TypingText
        unit="word"
        speed={140}
        loop
        pause={2600}
        text="NEOWAVE는 회색 바탕 위에 상태 네 가지 색만 얹은 디자인 시스템이에요. 모든 컴포넌트에 움직임이 있어요."
      />
    </p>
  ),
};

/** caretShape — 세로 막대(기본) · 상자 · 밑줄 */
export const CaretShapes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3 ex-text-xl">
      {(['bar', 'block', 'underline'] as const).map((shape) => (
        <span key={shape}>
          <TypingText caretShape={shape} text={`커서 모양 ${shape}`} delay={300} />
        </span>
      ))}
    </div>
  ),
};
