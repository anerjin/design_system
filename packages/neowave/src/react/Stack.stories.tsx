import { useId, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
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
        {
          name: 'variant',
          type: "'pile' | 'scatter'",
          defaultValue: "'pile'",
          description: '가장자리로 비죽 나옴 · 비스듬히 흩어진 사진 더미(hover면 조금 더 벌어진다)',
        },
        {
          name: 'expanded',
          type: 'boolean',
          defaultValue: 'false',
          description: '세로 목록으로 펼친다 — 뒤 장부터 차례로 내려앉는다. 펼치는 버튼은 쓰는 쪽이',
        },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    align: { control: 'select', options: ALIGNS },
    variant: { control: 'inline-radio', options: ['pile', 'scatter'] },
    expanded: { control: 'boolean' },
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

const PHOTOS = [
  { caption: '제주 · 성산', tone: 'var(--nw-cat-1)' },
  { caption: '부산 · 광안리', tone: 'var(--nw-cat-3)' },
  { caption: '강릉 · 안목', tone: 'var(--nw-cat-5)' },
];

/** `variant="scatter"` — 뒤 장들이 비스듬히 돌아 흩어진 사진 더미. hover면 조금 더 벌어진다 */
export const Scatter: Story = {
  render: () => (
    <Stack variant="scatter" style={{ width: 200 }} aria-label="여행 사진 3장">
      {PHOTOS.map((photo) => (
        <figure
          key={photo.caption}
          style={{
            display: 'grid',
            gap: 8,
            margin: 0,
            padding: '10px 10px 12px',
            background: 'var(--nw-card)',
            border: '1px solid var(--nw-line)',
            borderRadius: 'var(--nw-radius-sm)',
            boxShadow: 'var(--nw-shadow-md)',
          }}
        >
          <div
            aria-hidden="true"
            style={{ aspectRatio: '4 / 3', borderRadius: 'var(--nw-radius-xs)', background: `color-mix(in srgb, ${photo.tone} 35%, var(--nw-elevated))` }}
          />
          <figcaption className="ex-caption">{photo.caption}</figcaption>
        </figure>
      ))}
    </Stack>
  ),
};

const ALERTS: { title: string; time: string; icon: IconName }[] = [
  { title: '새 메시지 3건', time: '방금 전', icon: 'message-circle' },
  { title: '배포 완료 · web-app', time: '5분 전', icon: 'cloud-upload' },
  { title: '리뷰 요청 · 결제 화면', time: '12분 전', icon: 'git-branch' },
];

/** `expanded` — 알림 묶음. 누르면 세로로 풀리고 뒤 알림부터 차례로 내려앉는다 */
export const Expandable: Story = {
  parameters: { layout: 'padded' },
  render: function ExpandableStory() {
    const [open, setOpen] = useState(false);
    const id = useId();
    return (
      <div className="ex-stack ex-gap-3 ex-max-xs">
        <div className="ex-row" style={{ justifyContent: 'space-between' }}>
          <span className="ex-strong">알림 {ALERTS.length}개</span>
          <Button size="xs" variant="ghost" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
            {open ? '접기' : '모두 보기'}
          </Button>
        </div>
        <Stack id={id} expanded={open} style={{ width: '100%' }}>
          {ALERTS.map((alert) => (
            <div
              key={alert.title}
              className="ex-row ex-p-4"
              style={{ gap: 12, background: 'var(--nw-card)', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-lg)', boxShadow: 'var(--nw-shadow-sm)' }}
            >
              <Icon name={alert.icon} size={18} aria-hidden="true" />
              <div className="ex-stack ex-gap-1">
                <span className="ex-strong">{alert.title}</span>
                <span className="ex-note">{alert.time}</span>
              </div>
            </div>
          ))}
        </Stack>
      </div>
    );
  },
};

