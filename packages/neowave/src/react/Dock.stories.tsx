import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Dock } from './Dock';
import type { Size } from './utils';

const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Dock> = {
  title: 'Navigation/Dock',
  component: Dock,
  parameters: {
    layout: 'fullscreen',
    gallery: {
      description: '화면 아래에 고정되는 모바일 탭바. position: fixed가 이미 들어 있다. 항목에 개수 · 점(badge)을 달고, href를 주면 링크로 그린다.',
      cssClass: 'nw-dock',
      props: [
        { name: 'items', type: 'DockItem[]', description: 'icon · label · active · onClick · badge(수 | true) · badgeLabel · href' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'variant', type: "'bar' | 'floating'", defaultValue: "'bar'", description: 'floating은 가장자리에서 떠 있는 알약' },
        {
          name: 'labels',
          type: "'always' | 'active' | 'none'",
          defaultValue: "'always'",
          description: '아이콘 아래 글자 — 현재 항목만 · 숨김(화면 읽기에는 남음)',
        },
        { name: 'DockItem.primary', type: 'boolean', description: '가운데 주요 동작 — 주요 색 원 안 아이콘(글자는 화면 읽기에만)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: SIZES },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const baseItems = [
  { id: 'home', icon: <Icon name="house" size="1em" className="ex-text-xl" />, label: '홈' },
  { id: 'search', icon: <Icon name="search" size="1em" className="ex-text-xl" />, label: '검색' },
  { id: 'saved', icon: <Icon name="bookmark" size="1em" className="ex-text-xl" />, label: '저장됨' },
  { id: 'me', icon: <Icon name="user-round" size="1em" className="ex-text-xl" />, label: '내 정보' },
];

/**
 * `position: fixed`가 이미 들어 있어 화면 아래에 붙는다.
 * 본문 아래쪽에 그만큼 여백을 줘야 가려지지 않는다.
 */
export const Default: Story = {
  render: function DefaultStory() {
    const [active, setActive] = useState('home');

    return (
      <div className="ex-stage" style={{ height: '18rem' }}>
        <div className="ex-note ex-p-6" style={{ paddingBottom: 96 }}>본문 영역</div>
        <Dock
          className="ex-absolute"
          items={baseItems.map((item) => ({
            ...item,
            active: item.id === active,
            onClick: () => setActive(item.id),
          }))}
        />
      </div>
    );
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-p-4">
      {SIZES.map((size) => (
        <div key={size} className="ex-stage" style={{ height: '6rem', borderRadius: 'var(--nw-radius-lg)' }}>
          <span className="ex-absolute ex-caption" style={{ left: 12, top: 8 }}>{size}</span>
          <Dock
            size={size}
            className="ex-absolute"
            items={baseItems.map((item, i) => ({ ...item, active: i === 0 }))}
          />
        </div>
      ))}
    </div>
  ),
};

/** 글자 없이 아이콘만 */
export const IconsOnly: Story = {
  render: () => (
    <div className="ex-stage ex-h-40">
      <Dock
        className="ex-absolute"
        items={baseItems.map(({ id, icon }, i) => ({ id, icon, active: i === 0 }))}
      />
    </div>
  ),
};

/** 개수 · 점 표시와 링크 항목 — `badge`는 수 > 0이면 개수(99+), `true`면 점. 낭독기는 "채팅, 3개"로 읽습니다 */
export const Badges: Story = {
  render: function BadgesStory() {
    const [active, setActive] = useState('home');
    const [unread, setUnread] = useState(3);
    return (
      <div className="ex-stage" style={{ height: '12rem' }}>
        <div className="ex-row ex-gap-2 ex-p-4">
          <Button size="sm" variant="surface" onClick={() => setUnread((n) => n + 1)}>
            새 메시지
          </Button>
          <Button size="sm" variant="surface" onClick={() => setUnread(0)}>
            모두 읽음
          </Button>
        </div>
        <Dock
          className="ex-absolute"
          items={[
            { id: 'home', icon: <Icon name="house" size="1em" className="ex-text-xl" />, label: '홈' },
            { id: 'chat', icon: <Icon name="message-circle" size="1em" className="ex-text-xl" />, label: '채팅', badge: unread },
            { id: 'alerts', icon: <Icon name="bell" size="1em" className="ex-text-xl" />, label: '알림', badge: true },
            { id: 'me', icon: <Icon name="user-round" size="1em" className="ex-text-xl" />, label: '내 정보', href: '#me' },
          ].map((item) => ({
            ...item,
            active: item.id === active,
            onClick: item.href ? undefined : () => setActive(item.id),
          }))}
        />
      </div>
    );
  },
};

/** `DockItem.primary` — 가운데 주요 동작(새 글). 원 안 아이콘, 글자는 화면 읽기에만 */
export const PrimaryAction: Story = {
  render: function PrimaryActionStory() {
    const [active, setActive] = useState('home');
    const [posts, setPosts] = useState(0);
    const items = [baseItems[0], baseItems[1], { id: 'compose', icon: <Icon name="plus" size="1em" className="ex-text-xl" />, label: '새 글' }, baseItems[2], baseItems[3]];
    return (
      <div className="ex-stage" style={{ height: '18rem' }}>
        <div className="ex-note ex-p-6">새 글 {posts}개</div>
        <Dock
          className="ex-absolute"
          items={items.map((item) =>
            item.id === 'compose'
              ? { ...item, primary: true, onClick: () => setPosts((value) => value + 1) }
              : { ...item, active: item.id === active, onClick: () => setActive(item.id) },
          )}
        />
      </div>
    );
  },
};

/** `variant="floating"` · `labels="active"` — 떠 있는 알약, 글자는 현재 항목만 */
export const Floating: Story = {
  render: function FloatingStory() {
    const [active, setActive] = useState('home');
    return (
      <div className="ex-stage" style={{ height: '18rem' }}>
        <div className="ex-note ex-p-6">본문 영역</div>
        <Dock
          className="ex-absolute"
          variant="floating"
          labels="active"
          items={baseItems.map((item) => ({ ...item, active: item.id === active, onClick: () => setActive(item.id) }))}
        />
      </div>
    );
  },
};

