import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stack } from './Stack';
import type { StackAlign } from './Stack';

const ALIGNS: StackAlign[] = ['top', 'bottom', 'start', 'end'];

const meta: Meta<typeof Stack> = {
  title: 'Layout/Stack',
  component: Stack,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '자식들을 같은 자리에 겹쳐 쌓아 카드 더미처럼 보이게 한다.',
      cssClass: 'nw-stack',
      props: [
        { name: 'align', type: 'top | bottom | start | end', defaultValue: 'bottom', description: '쌓이는 방향' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    align: { control: 'select', options: ALIGNS },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <Stack {...args}  style={{ height: '96px', width: '256px' }}>
      <div className="ex-grid ex-gap-0" style={{ background: 'var(--nw-card)', border: '1px solid var(--nw-line)', placeContent: 'center', borderRadius: 'var(--nw-radius-lg)', boxShadow: 'var(--nw-shadow-md)' }}>
        맨 앞
      </div>
      <div className="ex-grid ex-gap-0" style={{ background: 'var(--nw-elevated)', border: '1px solid var(--nw-line)', placeContent: 'center', borderRadius: 'var(--nw-radius-lg)', boxShadow: 'var(--nw-shadow-sm)' }}>
        가운데
      </div>
      <div className="ex-grid ex-gap-0" style={{ background: 'var(--nw-surface)', border: '1px solid var(--nw-line)', placeContent: 'center', borderRadius: 'var(--nw-radius-lg)', boxShadow: 'var(--nw-shadow-sm)' }}>
        맨 뒤
      </div>
    </Stack>
  ),
};

export const Alignments: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-items-stretch" style={{ gap: '48px' }}>
      {ALIGNS.map((align) => (
        <div key={align} className="ex-stack ex-gap-2 ex-items-center">
          <Stack align={align}  style={{ height: '80px', width: '160px' }}>
            <div className="ex-grid ex-gap-0" style={{ background: 'var(--nw-primary)', placeContent: 'center', borderRadius: 'var(--nw-radius-lg)', color: 'var(--nw-primary-content)' }}>1</div>
            <div className="ex-grid ex-gap-0" style={{ background: 'var(--nw-secondary)', placeContent: 'center', borderRadius: 'var(--nw-radius-lg)', color: 'var(--nw-secondary-content)' }}>2</div>
            <div className="ex-grid ex-gap-0" style={{ background: 'var(--nw-accent)', placeContent: 'center', borderRadius: 'var(--nw-radius-lg)', color: 'var(--nw-accent-content)' }}>3</div>
          </Stack>
          <span className="ex-caption">{align}</span>
        </div>
      ))}
    </div>
  ),
};

/** 알림이 쌓인 모습을 표현할 때 쓴다 */
export const NotificationPile: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Stack className="ex-max-xs">
      <div className="ex-p-4" style={{ background: 'var(--nw-card)', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-lg)', boxShadow: 'var(--nw-shadow-md)' }}>
        <div className="ex-strong">새 메시지 3건</div>
        <div className="ex-note">방금 전</div>
      </div>
      <div className="ex-card">
        <div className="ex-strong">배포 완료</div>
      </div>
      <div className="ex-card">
        <div className="ex-strong">리뷰 요청</div>
      </div>
    </Stack>
  ),
};
