import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Indicator } from './Indicator';
import type { IndicatorPlacement } from './Indicator';
import { Badge } from './Badge';
import { Button } from './Button';
import { Avatar } from './Avatar';
import { Status } from './Status';

const PLACEMENTS: IndicatorPlacement[] = [
  'top-start',
  'top-center',
  'top-end',
  'middle-start',
  'middle-center',
  'middle-end',
  'bottom-start',
  'bottom-center',
  'bottom-end',
];

const POSITION_LABELS = [
  '왼쪽 위',
  '위 가운데',
  '오른쪽 위',
  '왼쪽 가운데',
  '정중앙',
  '오른쪽 가운데',
  '왼쪽 아래',
  '아래 가운데',
  '오른쪽 아래',
];

/** 예제 카드. 겹쳐 놓은 표시가 잘 보이도록 흰 카드 위에 올린다 */
const PANEL = 'w-[420px] max-w-full rounded-box border border-line bg-card p-6 text-ink shadow-sm';

/** 표시를 바탕에서 떼어 보이게 하는 카드색 테두리 */
const SEPARATED = 'ring-3 ring-card';

const meta: Meta<typeof Indicator> = {
  title: 'Layout/Indicator',
  component: Indicator,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '버튼과 아바타 위에 알림 수나 상태를 표시합니다. 무채색 표면 위에서 필요한 정보만 강조합니다.',
      cssClass: 'nw-indicator',
      props: [
        { name: 'item', type: 'ReactNode', description: '모서리에 띄울 내용' },
        { name: 'placement', type: 'top-start … bottom-end', defaultValue: 'top-end', description: '9방향' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    placement: { control: 'select', options: PLACEMENTS },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function InboxStory(args) {
    const [unread, setUnread] = useState(12);
    return (
      <section className={PANEL} aria-label="알림 수 예제">
        <h2 className="mb-2 text-base font-semibold">받은편지함</h2>
        <p className="text-sm text-ink-muted">새 메시지를 숫자 배지로 표시합니다.</p>
        <div className="flex min-h-33 items-center justify-center p-6">
          <Indicator
            {...args}
            item={
              unread > 0 ? (
                <Badge color="primary" size="sm" className={SEPARATED}>
                  {unread}
                </Badge>
              ) : undefined
            }
          >
            <Button
              variant="surface"
              aria-label={`받은편지함, 읽지 않은 메시지 ${unread}개`}
              onClick={() => setUnread((count) => (count > 0 ? 0 : 12))}
            >
              <Icon name="mail" size="1em" className="text-lg" aria-hidden="true" />
              {unread > 0 ? '메시지 확인' : '알림 다시 표시'}
            </Button>
          </Indicator>
        </div>
        <p className="border-t border-line pt-4 text-center text-sm text-ink-muted" role="status">
          {unread > 0 ? '읽지 않은 메시지 12개' : '모든 메시지를 확인했습니다.'}
        </p>
      </section>
    );
  },
};

export const Placements: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="grid w-[640px] max-w-full grid-cols-2 gap-x-3 gap-y-5 text-ink sm:grid-cols-3 sm:gap-x-5 sm:gap-y-6">
      {PLACEMENTS.map((placement, index) => (
        <figure className="m-0 min-w-0 p-3 text-center" key={placement}>
          <Indicator
            placement={placement}
            className="w-full max-w-36"
            item={<span className={`block size-3.5 rounded-full bg-accent ${SEPARATED}`} aria-hidden="true" />}
          >
            <div className="grid h-21 w-full place-items-center rounded-box border border-line bg-card text-2xl text-ink-subtle">
              <Icon name="layout-grid" size="1em" aria-hidden="true" />
            </div>
          </Indicator>
          <figcaption className="mt-5">
            <strong className="block text-sm font-medium">{POSITION_LABELS[index]}</strong>
            <code className="mt-1.5 block text-xs text-ink-muted">{placement}</code>
          </figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const OnAvatar: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <section className={PANEL} aria-label="멤버 상태 예제">
      <h2 className="mb-2 text-base font-semibold">팀 멤버</h2>
      <p className="text-sm text-ink-muted">상태 점과 설명을 함께 표시합니다.</p>
      {[
        { name: '김서준', initials: '김', status: '활동 중', online: true },
        { name: '이하린', initials: '이', status: '오프라인', online: false },
      ].map((member) => (
        <div className="mt-5 flex items-center gap-4 border-t border-line pt-5" key={member.name}>
          {/* 둥근 아바타라 점을 모서리에서 원 쪽으로 조금 당긴다 */}
          <Indicator
            placement="bottom-end"
            item={
              <Status
                color={member.online ? 'success' : undefined}
                size="md"
                label={member.status}
                className={`-translate-x-1 -translate-y-1 ${SEPARATED}`}
              />
            }
          >
            <Avatar initials={member.initials} size="sm" />
          </Indicator>
          <div>
            <strong className="block text-sm font-medium">{member.name}</strong>
            <span className="mt-1 block text-sm text-ink-muted">{member.status}</span>
          </div>
        </div>
      ))}
    </section>
  ),
};

export const OnButton: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="grid w-[600px] max-w-full grid-cols-1 gap-5 text-ink sm:grid-cols-2">
      <figure className="m-0 rounded-box border border-line bg-card px-4 pt-3 pb-6 text-center shadow-sm">
        <div className="flex min-h-33 items-center justify-center p-6">
          <Indicator
            item={
              <Badge color="primary" size="sm" className={SEPARATED}>
                99+
              </Badge>
            }
          >
            <Button variant="surface" shape="square" size="lg" aria-label="알림 99개 이상">
              <Icon name="bell" size="1em" className="text-xl" aria-hidden="true" />
            </Button>
          </Indicator>
        </div>
        <figcaption>
          <strong className="block text-sm font-medium">알림 수</strong>
          <span className="mt-1.5 block text-xs text-ink-muted">많은 알림은 99+로 축약</span>
        </figcaption>
      </figure>
      <figure className="m-0 rounded-box border border-line bg-card px-4 pt-3 pb-6 text-center shadow-sm">
        <div className="flex min-h-33 items-center justify-center p-6">
          <Indicator
            item={
              <Badge color="secondary" size="sm" className={SEPARATED}>
                2
              </Badge>
            }
          >
            <Button variant="surface" aria-label="장바구니, 상품 2개">
              <Icon name="shopping-bag" size="1em" className="text-lg" aria-hidden="true" />
              장바구니
            </Button>
          </Indicator>
        </div>
        <figcaption>
          <strong className="block text-sm font-medium">상품 수</strong>
          <span className="mt-1.5 block text-xs text-ink-muted">보조 강조에는 옅은 회색(secondary)</span>
        </figcaption>
      </figure>
    </div>
  ),
};
