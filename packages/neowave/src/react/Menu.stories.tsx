import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Menu } from './Menu';
import { Badge } from './Badge';
import type { MenuItem, MenuProps } from './Menu';
import type { Size } from './utils';

const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const items: MenuItem[] = [
  { id: 'home', label: '홈', href: '#', icon: <Icon name="house" size="1em" />, active: true },
  {
    id: 'inbox',
    label: '받은편지함',
    icon: <Icon name="mail" size="1em" />,
    trailing: <span className="nw-menu__count">12</span>,
  },
  { id: 'files', label: '파일', href: '#', icon: <Icon name="folder" size="1em" /> },
  { id: 'settings', label: '설정', href: '#', icon: <Icon name="settings" size="1em" />, disabled: true },
];

const meta: Meta<typeof Menu> = {
  title: 'Navigation/Menu',
  component: Menu,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '사이드바·드롭다운·가로 메뉴에 두루 쓰인다. 하위 항목은 details로 접히고, 현재 항목은 짙은 회색 강조색으로 표시된다.',
      cssClass: 'nw-menu',
      props: [
        { name: 'items', type: 'MenuItem[]', description: 'label · href · icon · trailing · children · active · current(aria-current 값, 기본 page)' },
        { name: 'direction', type: 'vertical | horizontal', defaultValue: 'vertical' },
        { name: 'variant', type: 'card | plain', defaultValue: 'card', description: 'plain: 바탕·여백 없음(사이드바)' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'truncate', type: 'boolean', defaultValue: 'false', description: '이름 한 줄, 넘치면 …' },
        { name: 'rail', type: 'boolean', defaultValue: 'false', description: '폭 5rem 이하면 아이콘만(접히는 레일)' },
        { name: 'title', type: 'ReactNode', description: '목록 맨 위 제목' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'select', options: ['vertical', 'horizontal'] },
    variant: { control: 'select', options: ['card', 'plain'] },
    size: { control: 'select', options: SIZES },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function activeItem(source: MenuItem[]): string | undefined {
  for (const item of source) {
    if (item.active) return item.id;
    const nested = item.children && activeItem(item.children);
    if (nested) return nested;
  }
  return undefined;
}

function DemoMenu({
  items: source = items,
  onItemChange,
  ...props
}: MenuProps & {
  onItemChange?: (item: MenuItem) => void;
}) {
  const [selected, setSelected] = useState(() => activeItem(source));
  const connect = (list: MenuItem[]): MenuItem[] =>
    list.map((item) => ({
      ...item,
      href: undefined,
      active: selected === item.id,
      children: item.children && connect(item.children),
      onClick: () => {
        setSelected(item.id);
        onItemChange?.(item);
      },
    }));
  return <Menu {...props} items={connect(source)} />;
}

export const Default: Story = {
  args: { items, title: '워크스페이스', className: 'ex-outline', style: { width: '20rem' } },
  render: (args) => <DemoMenu {...args} />,
};

export const Horizontal: Story = {
  args: { items, direction: 'horizontal', className: 'ex-outline', style: { width: 'fit-content' } },
  render: (args) => <DemoMenu {...args} />,
};

/** 바탕이 이미 있는 사이드바 — variant="plain"은 카드 바탕·여백 없이 놓이고, 개수는 Badge count */
export const Plain: Story = {
  render: () => (
    <div style={{ width: '16rem', padding: '0.75rem', borderRadius: 'var(--nw-radius-lg)', background: 'var(--nw-elevated)' }}>
      <DemoMenu
        variant="plain"
        size="sm"
        items={[
          { id: 'inbox', label: '받은편지함', icon: <Icon name="mail" size="1em" />, trailing: <Badge count={12} size="sm" />, active: true },
          { id: 'starred', label: '별표', icon: <Icon name="star" size="1em" />, trailing: <Badge count={3} size="sm" /> },
          { id: 'sent', label: '보낸편지함', icon: <Icon name="send" size="1em" /> },
          { id: 'spam', label: '스팸', icon: <Icon name="triangle-alert" size="1em" />, trailing: <Badge count={128} size="sm" /> },
        ]}
      />
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-row ex-items-start ex-gap-4">
      {SIZES.map((size) => (
        <DemoMenu
          key={size}
          size={size}
          title={size}
          items={items.slice(0, 3)}
          className="ex-outline" style={{ width: '16rem' }}
        />
      ))}
    </div>
  ),
};

/** 하위 항목은 `<details>`로 접히므로 JS 없이 동작한다 */
export const Nested: Story = {
  render: () => (
    <DemoMenu
      title="문서 탐색"
      className="ex-outline" style={{ width: '20rem' }}
      items={[
        { id: 'home', label: '홈', href: '#' },
        {
          id: 'docs',
          label: '문서',
          icon: <Icon name="book" size="1em" />,
          defaultOpen: true,
          children: [
            { id: 'start', label: '시작하기', href: '#' },
            { id: 'components', label: '컴포넌트', href: '#', active: true },
            {
              id: 'themes',
              label: '테마',
              children: [
                { id: 'builtin', label: '내장 테마', href: '#' },
                { id: 'custom', label: '커스텀 테마', href: '#' },
              ],
            },
          ],
        },
        { id: 'about', label: '소개', href: '#' },
      ]}
    />
  ),
};

/**
 * 강조 배경 하나가 마우스·키보드 포커스를 따라 항목 사이를 미끄러지고, 목록을 떠나면 현재 항목으로 돌아간다.
 * 현재 항목이 없으면(왼쪽, 항목을 누르기 전) 그 자리에서 사라진다. 펼친 하위 항목도 따라가고, 비활성 항목은 건너뛴다.
 * 가로 메뉴에서 떠 있는 하위 패널의 항목은 자기 배경을 쓴다. 터치 기기에서는 현재 항목에만 머물고,
 * 동작 줄이기 설정에서는 미끄러지지 않고 바로 옮겨 간다.
 */
export const SlidingHighlight: Story = {
  render: () => (
    <div className="ex-row ex-items-start ex-gap-4">
      <DemoMenu
        title="현재 항목 없음"
        className="ex-outline" style={{ width: '16rem' }}
        items={[
          { id: 'overview', label: '개요', icon: <Icon name="house" size="1em" /> },
          {
            id: 'projects',
            label: '프로젝트',
            icon: <Icon name="folder" size="1em" />,
            defaultOpen: true,
            children: [
              { id: 'alpha', label: '알파' },
              { id: 'beta', label: '베타' },
            ],
          },
          { id: 'locked', label: '잠긴 항목', icon: <Icon name="settings" size="1em" />, disabled: true },
          { id: 'help', label: '도움말', icon: <Icon name="mail" size="1em" /> },
        ]}
      />
      <DemoMenu
        direction="horizontal"
        className="ex-outline" style={{ width: 'fit-content' }}
        items={[
          { id: 'home', label: '홈', active: true },
          { id: 'products', label: '제품' },
          {
            id: 'more',
            label: '더 보기',
            children: [
              { id: 'blog', label: '블로그' },
              { id: 'careers', label: '채용' },
            ],
          },
          { id: 'contact', label: '문의' },
        ]}
      />
    </div>
  ),
};

export const WithSectionTitles: Story = {
  render: () => (
    <DemoMenu
      className="ex-outline" style={{ width: '20rem' }}
      items={[
        { id: 't1', type: 'title', label: '개인' },
        { id: 'profile', label: '프로필', href: '#', icon: <Icon name="user-round" size="1em" /> },
        { id: 'billing', label: '결제', href: '#', icon: <Icon name="credit-card" size="1em" /> },
        { id: 't2', type: 'title', label: '팀' },
        { id: 'members', label: '멤버', href: '#', icon: <Icon name="users" size="1em" /> },
        { id: 'invites', label: '초대', href: '#', icon: <Icon name="user-round-plus" size="1em" /> },
      ]}
    />
  ),
};

/** 사이드바로 쓰는 구성 */
export const AsSidebar: Story = {
  render: function WorkspaceStory() {
    const [current, setCurrent] = useState(items[0]);
    return (
      <div className="ex-stack ex-sm-row ex-gap-0 ex-items-stretch ex-w-full ex-outline"
        style={{ minHeight: '21.25rem', maxWidth: '50rem', overflow: 'hidden', borderRadius: 'var(--nw-radius-lg)', background: 'var(--nw-card)' }}>
        <DemoMenu
          items={items}
          title="워크스페이스"
          onItemChange={setCurrent}
          className="ex-w-full ex-shrink-0 ex-border-b ex-sm-sidebar"
          style={{ borderRadius: 0 }}
        />
        <section className="ex-grow ex-p-5 ex-sm-p-7" aria-label="선택한 메뉴 내용">
          <span className="ex-caption">내 작업 공간</span>
          <h2 className="ex-text-lg ex-strong" style={{ marginBlock: 8 }}>{current.label}</h2>
          <p role="status" className="ex-note">
            선택한 메뉴의 내용을 이 영역에서 확인할 수 있습니다.
          </p>
          <div
            className="ex-center"
            style={{ marginTop: 24, minHeight: '7.5rem', borderRadius: 'var(--nw-radius-md)', border: '1px dashed var(--nw-line)', background: 'var(--nw-elevated)', fontSize: 28, color: 'var(--nw-ink-subtle)' }}
            aria-hidden="true"
          >
            <Icon name="folder-open" size="1em" />
          </div>
        </section>
      </div>
    );
  },
};

const DOCS: MenuItem[] = [
  { id: 'd1', label: '2026 하반기 디자인 시스템 로드맵과 우선순위 정리', icon: <Icon name="file-text" size="1em" />, active: true },
  { id: 'd2', label: '컴포넌트 접근성 점검표(키보드 · 화면 낭독기 · 대비)', icon: <Icon name="file-text" size="1em" /> },
  { id: 'd3', label: '회의록', icon: <Icon name="file-text" size="1em" /> },
];

/** truncate — 긴 문서 이름을 한 줄로 두고 …로 줄인다 */
export const Truncate: Story = {
  render: () => (
    <div style={{ width: '15rem', padding: '0.75rem', borderRadius: 'var(--nw-radius-lg)', background: 'var(--nw-elevated)' }}>
      <DemoMenu variant="plain" size="sm" truncate title="문서" items={DOCS} />
    </div>
  ),
};

/** rail — 메뉴 폭이 5rem 이하면 아이콘만 남는다(이름은 화면 낭독기가 읽는다). 왼쪽은 접힌 레일, 오른쪽은 펼친 사이드바 */
export const Rail: Story = {
  render: () => (
    <div className="ex-row ex-gap-6 ex-items-start">
      {['4rem', '14rem'].map((width) => (
        <div key={width} style={{ width, padding: '0.5rem', borderRadius: 'var(--nw-radius-lg)', background: 'var(--nw-elevated)' }}>
          <DemoMenu variant="plain" size="sm" rail title="워크스페이스" items={items} />
        </div>
      ))}
    </div>
  ),
};
