import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Card, CardBody, CardTitle } from './Card';
import { Tilt } from './Tilt';

const meta: Meta<typeof Tilt> = {
  title: 'Effects/Tilt',
  component: Tilt,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '포인터 위치를 따라 내용이 살짝(최대 6°) 기울고, 떠나면 스프링으로 돌아온다. 마우스·펜에서만 동작하고 reduced motion이면 기울지 않는다.',
      cssClass: 'nw-tilt',
      props: [
        { name: 'max', type: 'number', defaultValue: '6', description: '최대 기울기(도), 0~6' },
        { name: 'perspective', type: 'number', defaultValue: '800', description: '원근 거리(px)' },
        { name: 'glare', type: 'boolean', defaultValue: 'false', description: '포인터 쪽 반사광 — 어두운 면(사진 · 어두운 카드)에서 보인다' },
        { name: 'lift', type: 'boolean', defaultValue: 'false', description: '포인터가 올라오면 3% 커지며 떠오른다' },
        { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'xl'", defaultValue: "'lg'", description: '반사광을 자를 모서리 — 감싼 요소의 라운드와 맞춘다' },
        { name: 'children', type: 'ReactNode', description: '기울일 내용' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    max: { control: { type: 'range', min: 0, max: 6, step: 0.5 } },
    perspective: { control: { type: 'range', min: 300, max: 1600, step: 50 } },
    glare: { control: 'boolean' },
    lift: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 카드 위에서 포인터를 움직여 보세요 */
export const Default: Story = {
  args: { max: 6 },
  render: (args) => (
    <Tilt {...args} className="ex-max-xs">
      <Card variant="border">
        <CardBody>
          <Badge style={{ alignSelf: 'flex-start' }}>NEW</Badge>
          <CardTitle>모션 토큰</CardTitle>
          <p className="ex-note">스프링·이징·거리를 토큰 하나로 맞춥니다.</p>
        </CardBody>
      </Card>
    </Tilt>
  ),
};

/** 큰 면과 약한 기울기 — 원근을 멀리 두면 더 차분하다 */
export const Subtle: Story = {
  render: () => (
    <Tilt max={3} perspective={1400}>
      <div
        className="ex-center ex-stack ex-gap-1"
        style={{
          width: '20rem',
          height: '12rem',
          borderRadius: 'var(--nw-radius-xl)',
          background: 'var(--nw-primary)',
          color: 'var(--nw-primary-content)',
          boxShadow: 'var(--nw-shadow-lg)',
        }}
      >
        <span className="ex-text-2xl ex-strong">NEOWAVE</span>
        <span className="ex-caption" style={{ color: 'inherit', opacity: 0.7 }}>
          Monochrome · Motion
        </span>
      </div>
    </Tilt>
  ),
};

/** glare + lift — 어두운 카드 위로 반사광이 포인터를 따라가고, 카드가 살짝 떠오른다 */
export const Glare: Story = {
  render: () => (
    <Tilt glare lift radius="xl">
      <div
        data-theme="neowave-dark"
        className="ex-stack ex-gap-2"
        style={{
          width: '20rem',
          padding: '1.5rem',
          borderRadius: 'var(--nw-radius-xl)',
          background: 'var(--nw-canvas)',
          color: 'var(--nw-ink)',
          boxShadow: 'var(--nw-shadow-lg)',
        }}
      >
        <span className="ex-caption">MEMBERSHIP</span>
        <span className="ex-text-2xl ex-strong">NEOWAVE Pro</span>
        <span className="ex-note">2027. 12. 31.까지</span>
      </div>
    </Tilt>
  ),
};

/** lift만 — 기울기를 줄이고 떠오름으로 고르는 카드 목록 */
export const Lift: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-4">
      {['베이직', '프로', '팀'].map((plan) => (
        <Tilt key={plan} lift max={3}>
          <Card variant="border" style={{ width: '11rem' }}>
            <CardBody>
              <CardTitle>{plan}</CardTitle>
              <p className="ex-note">포인터를 올려 보세요.</p>
            </CardBody>
          </Card>
        </Tilt>
      ))}
    </div>
  ),
};
