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
        { name: 'variant', type: "'sweep' | 'border' | 'spotlight'", defaultValue: "'sweep'", description: '사선 빛 띠 · 테두리를 도는 빛줄기 · 포인터 아래 은은한 빛(trigger 없음)' },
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

/** variant="border" — 테두리를 따라 빛줄기가 돈다(loop는 계속, hover는 올렸을 때만) */
export const Border: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-4">
      <Shine variant="border" trigger="loop" radius="lg">
        <div className="ex-card ex-p-4 ex-text-sm" style={{ width: '14rem' }}>
          <strong>새 기능</strong>
          <p className="ex-note">테두리를 따라 빛이 돌며 눈길을 끈다.</p>
        </div>
      </Shine>
      <Shine variant="border" radius="pill">
        <Button variant="surface">올려 보세요</Button>
      </Shine>
    </div>
  ),
};

/** variant="spotlight" — 포인터 아래가 은은하게 밝아지는 카드 묶음 */
export const Spotlight: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-grid ex-gap-3" style={{ gridTemplateColumns: 'repeat(3, 12rem)' }}>
      {['토큰', '모션', '테마'].map((label) => (
        <Shine key={label} variant="spotlight" radius="lg">
          <div className="ex-card ex-p-4" style={{ width: '100%' }}>
            <strong className="ex-text-sm">{label}</strong>
            <p className="ex-note">포인터를 움직여 보세요.</p>
          </div>
        </Shine>
      ))}
    </div>
  ),
};
