import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MockupPhone } from './Mockup';
import { Dock } from './Dock';
import { ChatBubble } from './ChatBubble';
import { Avatar } from './Avatar';
import { Progress } from './Progress';

const meta: Meta<typeof MockupPhone> = {
  title: 'Mockup/Phone',
  component: MockupPhone,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '휴대폰 틀. 모바일 화면을 그대로 넣어 보여준다. 너비에 맞춰 비율이 유지된다. 상태 표시줄 · 홈 막대 · 카메라 모양 · 가로 방향을 고른다.',
      cssClass: 'nw-mockup--phone',
      props: [
        { name: 'children', type: 'ReactNode', description: '화면 내용. 상태 표시줄 · 홈 막대를 켜면 그 사이에 들어간다' },
        { name: 'statusBar / time', type: 'boolean · string', defaultValue: "false · '9:41'", description: '위 상태 표시줄(시각 · 신호 · 와이파이 · 배터리, 장식)' },
        { name: 'homeIndicator', type: 'boolean', defaultValue: 'false', description: '아래 홈 막대(장식)' },
        { name: 'camera', type: "'island' | 'notch' | 'punch' | 'none'", defaultValue: 'island', description: '전면 카메라 — 가운데 알약 · 위 가장자리 홈 · 작은 구멍 · 없음' },
        { name: 'orientation', type: "'portrait' | 'landscape'", defaultValue: 'portrait', description: '가로 방향은 최대 46rem, 카메라가 왼쪽' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    camera: { control: 'inline-radio', options: ['island', 'notch', 'punch', 'none'] },
    orientation: { control: 'inline-radio', options: ['portrait', 'landscape'] },
  },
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

/** 상태 표시줄 · 홈 막대 — 내용은 그 사이에 들어가고, 크기는 화면 폭을 따른다 */
export const StatusBar: Story = {
  render: () => (
    <MockupPhone statusBar homeIndicator>
      <div className="ex-stack ex-gap-3 ex-p-4" style={{ height: '100%', background: 'var(--nw-canvas)' }}>
        <strong className="ex-text-lg">오늘</strong>
        <div className="ex-stack ex-gap-2 ex-p-4" style={{ borderRadius: 'var(--nw-radius-box)', background: 'var(--nw-card)' }}>
          <span className="ex-note">걸음 수</span>
          <strong className="ex-text-lg">6,240걸음</strong>
          <Progress size="sm" value={62} aria-label="목표 10,000걸음 중 62%" />
        </div>
      </div>
    </MockupPhone>
  ),
};

/** 카메라 모양 — 가운데 알약(기본) · 위 가장자리 홈 · 작은 구멍 · 없음 */
export const Cameras: Story = {
  render: () => (
    <div className="ex-row ex-items-end">
      {(['island', 'notch', 'punch', 'none'] as const).map((camera) => (
        <div key={camera} className="ex-stack ex-gap-2 ex-items-center" style={{ width: '9.5rem' }}>
          <MockupPhone camera={camera} statusBar time="10:24">
            <div style={{ height: '100%', background: 'var(--nw-elevated)' }} />
          </MockupPhone>
          <span className="ex-caption">{camera}</span>
        </div>
      ))}
    </div>
  ),
};

/** 가로 방향 — 영상 · 게임처럼 눕혀 쓰는 화면 */
export const Landscape: Story = {
  render: () => (
    <MockupPhone orientation="landscape" className="ex-max-xl">
      <div className="ex-center" style={{ height: '100%', background: 'var(--nw-elevated)' }}>
        <Icon name="play" size={40} aria-hidden="true" />
      </div>
    </MockupPhone>
  ),
};

/** 안에 실제 컴포넌트를 넣어 화면을 보여준다 */
export const WithChat: Story = {
  render: () => (
    <MockupPhone statusBar homeIndicator>
      <div className="ex-stack ex-gap-0" style={{ height: '100%', background: 'var(--nw-card)' }}>
        <div className="ex-center-text ex-strong" style={{ borderBottom: '1px solid var(--nw-line)', paddingInline: 16, paddingBlock: 12 }}>대화</div>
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
