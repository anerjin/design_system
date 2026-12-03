import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Shine } from './Shine';

const meta: Meta<typeof Shine> = {
  title: 'Effects/Shine',
  component: Shine,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '감싼 요소 위로 사선의 빛이 한 번 쓸고 지나간다. hover·키보드 포커스 또는 일정 간격(loop)으로 켜고, reduced motion이면 꺼진다.',
      cssClass: 'nw-shine',
      props: [
        { name: 'trigger', type: "'hover' | 'loop'", defaultValue: "'hover'", description: 'hover는 포인터·focus-visible, loop는 interval마다' },
        { name: 'interval', type: 'number', defaultValue: '5000', description: 'loop 간격(ms)' },
        { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'xl' | 'pill'", defaultValue: "'lg'", description: '감싼 요소의 라운드와 맞춘다' },
        { name: 'children', type: 'ReactNode', description: '빛을 얹을 요소' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    trigger: { control: 'inline-radio', options: ['hover', 'loop'] },
    radius: { control: 'select', options: ['none', 'sm', 'md', 'lg', 'xl', 'pill'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 버튼에 포인터를 올리거나 Tab으로 포커스해 보세요 */
export const Default: Story = {
  args: { radius: 'pill' },
  render: (args) => (
    <Shine {...args}>
      <Button color="primary" size="lg">
        지금 시작하기
      </Button>
    </Shine>
  ),
};

/** trigger="loop" — 눈길을 끌어야 하는 곳에만, 긴 간격으로 */
export const Loop: Story = {
  render: () => (
    <Shine trigger="loop" interval={3000} radius="xl">
      <div
        className="ex-stack ex-gap-1 ex-p-6"
        style={{ width: '18rem', background: 'var(--nw-primary)', color: 'var(--nw-primary-content)' }}
      >
        <span className="ex-caption" style={{ color: 'inherit', opacity: 0.7 }}>
          PRO
        </span>
        <span className="ex-text-2xl ex-strong">₩9,900 / 월</span>
      </div>
    </Shine>
  ),
};

/** 어두운 테마 — 같은 빛이 어두운 면을 밝힌다 */
export const OnDark: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div data-theme="neowave-dark" className="ex-row ex-gap-4 ex-p-6" style={{ background: 'var(--nw-canvas)', borderRadius: 'var(--nw-radius-lg)' }}>
      <Shine radius="pill">
        <Button variant="surface">hover</Button>
      </Shine>
      <Shine trigger="loop" interval={2500} radius="lg">
        <div className="ex-card ex-p-4 ex-text-sm">loop 카드</div>
      </Shine>
    </div>
  ),
};
