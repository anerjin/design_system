import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Dock } from './Dock';
import type { Size } from './utils';

const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Dock> = {
  title: 'Navigation/Dock',
  component: Dock,
  parameters: {
    layout: 'fullscreen',
    gallery: {
      description: '화면 아래에 고정되는 모바일 탭바. position: fixed가 이미 들어 있다.',
      cssClass: 'nw-dock',
      props: [
        { name: 'items', type: 'DockItem[]', description: 'icon · label · active · onClick' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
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
