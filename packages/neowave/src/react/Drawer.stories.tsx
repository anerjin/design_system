import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Drawer } from './Drawer';
import { Menu } from './Menu';
import { Button } from './Button';
import { Navbar } from './Navbar';

const navItems = [
  { id: 'home', label: '홈', href: '#', icon: <Icon name="house" size="1em" />, active: true },
  { id: 'inbox', label: '받은편지함', href: '#', icon: <Icon name="mail" size="1em" /> },
  { id: 'settings', label: '설정', href: '#', icon: <Icon name="settings" size="1em" /> },
];

const meta: Meta<typeof Drawer> = {
  title: 'Layout/Drawer',
  component: Drawer,
  parameters: {
    layout: 'fullscreen',
    gallery: {
      description:
        '옆에서 나오는 서랍. 오버레이로 열리면 모달처럼 동작한다 — 포커스가 패널로 옮겨 가 Tab이 안에서 돌고, 본문은 inert, Esc로 닫히며 연 요소로 포커스가 돌아온다. 넓은 화면에서는 사이드바로 고정할 수 있다.',
      cssClass: 'nw-drawer',
      props: [
        { name: 'sidebar', type: 'ReactNode', description: '서랍 안 내용 (보통 Menu)' },
        { name: 'open', type: 'boolean', description: '제어 컴포넌트로 쓸 때' },
        { name: 'onOpenChange', type: '(open: boolean) => void' },
        {
          name: 'sidebarProps',
          type: 'HTMLAttributes<HTMLDivElement>',
          description: '패널 속성. 오버레이일 때 role=dialog가 되므로 aria-label 또는 aria-labelledby를 준다',
        },
        { name: 'side', type: 'start | end', defaultValue: 'start' },
        {
          name: 'size',
          type: 'sm | md | lg | xl',
          defaultValue: 'sm',
          description: '패널 폭 18 · 20 · 24 · 30rem. 좁으면 3rem을 남기고 줄어든다',
        },
        {
          name: 'alwaysOpenOnDesktop',
          type: 'boolean',
          defaultValue: 'false',
          description: 'lg 이상에서 펼쳐 둔다',
        },
        {
          name: 'fill',
          type: 'boolean',
          defaultValue: 'false',
          description: '부모 높이를 채운다 — 칸마다 스크롤하는 앱 화면(편집기·메신저)을 감쌀 때',
        },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    side: { control: 'select', options: ['start', 'end'] },
    size: { control: 'select', options: ['sm', 'md', 'lg', 'xl'] },
    alwaysOpenOnDesktop: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function DefaultStory(args) {
    const [open, setOpen] = useState(false);

    return (
      <div className="ex-h-96">
        <Drawer
          {...args}
          open={open}
          onOpenChange={setOpen}
          sidebarProps={{ 'aria-label': '메뉴' }}
          sidebar={<Menu items={navItems} style={{ padding: 16 }} />}
        >
          <div className="ex-h-96" style={{ display: 'grid', placeContent: 'center', gap: 16 }}>
            <Button color="primary" onClick={() => setOpen(true)}>
              메뉴 열기
            </Button>
            <p className="ex-note">배경을 누르면 닫힙니다.</p>
          </div>
        </Drawer>
      </div>
    );
  },
};

/** 오른쪽에서 나오는 서랍 */
export const FromEnd: Story = {
  render: function EndStory() {
    const [open, setOpen] = useState(false);

    return (
      <div className="ex-h-96">
        <Drawer
          side="end"
          open={open}
          onOpenChange={setOpen}
          sidebarProps={{ 'aria-label': '메뉴' }}
          sidebar={<Menu items={navItems} style={{ padding: 16 }} />}
        >
          <div className="ex-center ex-h-96">
            <Button color="primary" onClick={() => setOpen(true)}>
              오른쪽에서 열기
            </Button>
          </div>
        </Drawer>
      </div>
    );
  },
};

/** 넓은 화면에서는 항상 펼쳐 두는 사이드바 레이아웃 */
export const SidebarLayout: Story = {
  render: function SidebarStory() {
    const [open, setOpen] = useState(false);

    return (
      <div style={{ height: '30rem' }}>
        <Drawer
          alwaysOpenOnDesktop
          open={open}
          onOpenChange={setOpen}
          sidebarClassName="ex-w-64 ex-border-e"
          sidebarProps={{ 'aria-label': '메뉴' }}
          sidebar={<Menu items={navItems} title="메뉴" style={{ padding: 16 }} />}
        >
          <Navbar
            brand="NEOWAVE"
            collapsible={false}
            actions={
              <Button
                variant="ghost"
                shape="square"
                aria-label="메뉴 열기"
                onClick={() => setOpen(true)}
                className="ex-lg-hidden"
              >
                <Icon name="menu" size="1em" className="ex-text-xl" />
              </Button>
            }
          />
          <div className="ex-p-6">
            <p>넓은 화면에서는 사이드바가 항상 보이고, 좁아지면 서랍으로 바뀝니다.</p>
          </div>
        </Drawer>
      </div>
    );
  },
};
