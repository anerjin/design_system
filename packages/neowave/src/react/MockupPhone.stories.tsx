import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MockupPhone } from './Mockup';
import { Dock } from './Dock';
import { ChatBubble } from './ChatBubble';
import { Avatar } from './Avatar';

const meta: Meta<typeof MockupPhone> = {
  title: 'Mockup/Phone',
  component: MockupPhone,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '휴대폰 틀. 모바일 화면을 그대로 넣어 보여준다. 너비에 맞춰 비율이 유지된다.',
      cssClass: 'nw-mockup--phone',
      props: [{ name: 'children', type: 'ReactNode', description: 'nw-mockup__display 안에 들어간다' }],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <MockupPhone>
      <div className="ex-center" style={{ height: '100%', background: 'var(--nw-elevated)' }}>앱 화면</div>
    </MockupPhone>
  ),
};

/** 안에 실제 컴포넌트를 넣어 화면을 보여준다 */
export const WithChat: Story = {
  render: () => (
    <MockupPhone>
      <div className="ex-stack ex-gap-0" style={{ height: '100%', background: 'var(--nw-card)' }}>
        <div className="ex-center-text ex-strong" style={{ borderBottom: '1px solid var(--nw-line)', paddingInline: 16, paddingTop: 48, paddingBottom: 12 }}>대화</div>
        <div className="ex-grow ex-p-3" style={{ overflowY: 'auto' }}>
          <ChatBubble side="start" avatar={<Avatar initials="서준" size="xs" color="primary" />}>
            지금 어디세요?
          </ChatBubble>
          <ChatBubble side="end" color="primary">
            거의 도착했어요!
          </ChatBubble>
          <ChatBubble side="start" avatar={<Avatar initials="서준" size="xs" color="primary" />}>
            네 천천히 오세요.
          </ChatBubble>
        </div>
      </div>
    </MockupPhone>
  ),
};

export const WithDock: Story = {
  render: () => (
    <MockupPhone>
      <div className="ex-stage ex-h-full">
        <div className="ex-note" style={{ paddingInline: 24, paddingTop: 56 }}>본문 영역</div>
        <Dock
          size="sm"
          className="ex-absolute"
          items={[
            {
              id: 'home',
              icon: <Icon name="house" size="1em" className="ex-text-lg" />,
              label: '홈',
              active: true,
            },
            { id: 'search', icon: <Icon name="search" size="1em" className="ex-text-lg" />, label: '검색' },
            { id: 'me', icon: <Icon name="user-round" size="1em" className="ex-text-lg" />, label: '내 정보' },
          ]}
        />
      </div>
    </MockupPhone>
  ),
};
