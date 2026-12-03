import type { CSSProperties } from 'react';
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
const PANEL = 'ex-card';
const PANEL_STYLE: CSSProperties = { width: 420, maxWidth: '100%', padding: 24, color: 'var(--nw-ink)' };

/** 표시를 바탕에서 떼어 보이게 하는 카드색 테두리 (3px 링) */
const SEPARATED: CSSProperties = { boxShadow: '0 0 0 3px var(--nw-card)' };

/** 1열에서 시작해 폭이 넉넉하면 2열이 되는 격자 (미디어 쿼리 없이) */
const TWO_UP: CSSProperties = { gridTemplateColumns: 'repeat(auto-fit, minmax(max(16rem, calc((100% - 20px) / 2)), 1fr))' };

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
      <section className={PANEL} style={PANEL_STYLE} aria-label="알림 수 예제">
        <h2 className="ex-text-base ex-strong" style={{ marginBottom: '8px' }}>받은편지함</h2>
        <p className="ex-note">새 메시지를 숫자 배지로 표시합니다.</p>
        <div className="ex-row ex-gap-0 ex-nowrap ex-items-center ex-justify-center ex-p-6" style={{ minHeight: '132px' }}>
          <Indicator
            {...args}
            item={
              unread > 0 ? (
                <Badge color="primary" size="sm" style={SEPARATED}>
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
              <Icon name="mail" size="1em" className="ex-text-lg" aria-hidden="true" />
              {unread > 0 ? '메시지 확인' : '알림 다시 표시'}
            </Button>
          </Indicator>
        </div>
        <p className="ex-note ex-center-text" style={{ borderTop: '1px solid var(--nw-line)', paddingTop: '16px' }} role="status">
          {unread > 0 ? '읽지 않은 메시지 12개' : '모든 메시지를 확인했습니다.'}
        </p>
      </section>
    );
  },
};

export const Placements: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-grid ex-grid--3" style={{ width: 640, maxWidth: '100%', columnGap: 20, rowGap: 24, color: 'var(--nw-ink)' }}>
      {PLACEMENTS.map((placement, index) => (
        <figure className="ex-center-text ex-p-3" style={{ margin: 0, minWidth: 0 }} key={placement}>
          <Indicator
            placement={placement}
            className="ex-w-full" style={{ maxWidth: '144px' }}
            item={
              <span
                style={{ display: 'block', width: 14, height: 14, borderRadius: 9999, background: 'var(--nw-accent)', ...SEPARATED }}
                aria-hidden="true"
              />
            }
          >
            <div className="ex-grid ex-gap-0 ex-text-2xl ex-w-full" style={{ background: 'var(--nw-card)', border: '1px solid var(--nw-line)', height: '84px', placeItems: 'center', borderRadius: 'var(--nw-radius-lg)', color: 'var(--nw-ink-subtle)' }}>
              <Icon name="layout-grid" size="1em" aria-hidden="true" />
            </div>
          </Indicator>
          <figcaption style={{ marginTop: '20px' }}>
            <strong className="ex-text-sm" style={{ fontWeight: 500, display: 'block' }}>{POSITION_LABELS[index]}</strong>
            <code className="ex-caption" style={{ display: 'block', marginTop: '6px' }}>{placement}</code>
          </figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const OnAvatar: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <section className={PANEL} style={PANEL_STYLE} aria-label="멤버 상태 예제">
      <h2 className="ex-text-base ex-strong" style={{ marginBottom: '8px' }}>팀 멤버</h2>
      <p className="ex-note">상태 점과 설명을 함께 표시합니다.</p>
      {[
        { name: '김서준', initials: '김', status: '활동 중', online: true },
        { name: '이하린', initials: '이', status: '오프라인', online: false },
      ].map((member) => (
        <div className="ex-row ex-gap-4 ex-nowrap ex-items-center" style={{ borderTop: '1px solid var(--nw-line)', marginTop: '20px', paddingTop: '20px' }} key={member.name}>
          {/* 둥근 아바타라 점을 모서리에서 원 쪽으로 조금 당긴다 */}
          <Indicator
            placement="bottom-end"
            item={
              <Status
                color={member.online ? 'success' : undefined}
                size="md"
                label={member.status}
                style={{ translate: '-4px -4px', ...SEPARATED }}
              />
            }
          >
            <Avatar initials={member.initials} size="sm" />
          </Indicator>
          <div>
            <strong className="ex-text-sm" style={{ fontWeight: 500, display: 'block' }}>{member.name}</strong>
            <span className="ex-note" style={{ display: 'block', marginTop: '4px' }}>{member.status}</span>
          </div>
        </div>
      ))}
    </section>
  ),
};

export const OnButton: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-grid" style={{ ...TWO_UP, width: 600, maxWidth: '100%', gap: 20, color: 'var(--nw-ink)' }}>
      <figure className="ex-card ex-center-text" style={{ margin: 0, paddingBottom: '24px', paddingTop: '12px', paddingInline: '16px' }}>
        <div className="ex-row ex-gap-0 ex-nowrap ex-items-center ex-justify-center ex-p-6" style={{ minHeight: '132px' }}>
          <Indicator
            item={
              <Badge color="primary" size="sm" style={SEPARATED}>
                99+
              </Badge>
            }
          >
            <Button variant="surface" shape="square" size="lg" aria-label="알림 99개 이상">
              <Icon name="bell" size="1em" className="ex-text-xl" aria-hidden="true" />
            </Button>
          </Indicator>
        </div>
        <figcaption>
          <strong className="ex-text-sm" style={{ fontWeight: 500, display: 'block' }}>알림 수</strong>
          <span className="ex-caption" style={{ display: 'block', marginTop: '6px' }}>많은 알림은 99+로 축약</span>
        </figcaption>
      </figure>
      <figure className="ex-card ex-center-text" style={{ margin: 0, paddingBottom: '24px', paddingTop: '12px', paddingInline: '16px' }}>
        <div className="ex-row ex-gap-0 ex-nowrap ex-items-center ex-justify-center ex-p-6" style={{ minHeight: '132px' }}>
          <Indicator
            item={
              <Badge color="secondary" size="sm" style={SEPARATED}>
                2
              </Badge>
            }
          >
            <Button variant="surface" aria-label="장바구니, 상품 2개">
              <Icon name="shopping-bag" size="1em" className="ex-text-lg" aria-hidden="true" />
              장바구니
            </Button>
          </Indicator>
        </div>
        <figcaption>
          <strong className="ex-text-sm" style={{ fontWeight: 500, display: 'block' }}>상품 수</strong>
          <span className="ex-caption" style={{ display: 'block', marginTop: '6px' }}>보조 강조에는 옅은 회색(secondary)</span>
        </figcaption>
      </figure>
    </div>
  ),
};
