import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatBubble } from './ChatBubble';
import { Avatar } from './Avatar';
import { Button } from './Button';
import type { Color } from './utils';

const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];

const meta: Meta<typeof ChatBubble> = {
  title: 'Data Display/ChatBubble',
  component: ChatBubble,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '대화 말풍선. 아바타·머리말·꼬리말을 붙일 수 있다.',
      cssClass: 'nw-chat-bubble',
      props: [
        { name: 'side', type: 'start | end', defaultValue: 'start', description: '상대는 start, 나는 end' },
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'avatar', type: 'ReactNode' },
        { name: 'header', type: 'ReactNode', description: '이름·시각' },
        { name: 'footer', type: 'ReactNode', description: '읽음·전송 상태' },
        { name: 'size', type: 'sm | md', defaultValue: 'md', description: 'sm = 본문 14px(카드·패널 안)' },
        { name: 'variant', type: 'bubble | plain', defaultValue: 'bubble', description: 'plain = 말풍선 없이 글만(AI 답변)' },
        {
          name: 'position',
          type: 'single | first | middle | last',
          defaultValue: 'single',
          description: '잇단 메시지 묶음 — 꼬리·아바타는 last에만',
        },
        { name: 'status', type: 'sent | sending | failed', defaultValue: 'sent', description: '보내는 중(흐림)·실패(오류 톤)' },
        { name: 'headerHidden', type: 'boolean', defaultValue: 'false', description: '머리를 화면 읽기 프로그램에만(자리 없음) — 이어 보낸 둘째 줄부터 · 내 말풍선' },
        { name: 'narrow', type: 'boolean', defaultValue: 'false', description: '말풍선 최대 폭 min(80%, 30rem) — 메신저 · 질문 말풍선' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    side: { control: 'select', options: ['start', 'end'] },
    color: { control: 'select', options: COLORS },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: '안녕하세요!' },
};

export const Conversation: Story = {
  render: () => (
    <div className="ex-w-full ex-max-lg">
      <ChatBubble
        side="start"
        avatar={<Avatar initials="서준" size="xs" color="primary" />}
        header={<>김서준 <time className="ex-muted" style={{ fontWeight: 400 }}>12:45</time></>}
        footer="전달됨"
      >
        배포 준비 다 됐나요?
      </ChatBubble>

      <ChatBubble
        side="end"
        color="primary"
        avatar={<Avatar initials="나" size="xs" color="accent" />}
        header={<>나 <time className="ex-muted" style={{ fontWeight: 400 }}>12:46</time></>}
        footer="읽음"
      >
        네, 테스트까지 통과했습니다.
      </ChatBubble>

      <ChatBubble
        side="start"
        avatar={<Avatar initials="서준" size="xs" color="primary" />}
        header={<>김서준 <time className="ex-muted" style={{ fontWeight: 400 }}>12:46</time></>}
      >
        좋아요, 바로 올릴게요.
      </ChatBubble>
    </div>
  ),
};

export const Colors: Story = {
  render: () => (
    <div className="ex-w-full ex-max-lg">
      {COLORS.map((color, i) => (
        <ChatBubble key={color} side={i % 2 === 0 ? 'start' : 'end'} color={color}>
          {color}
        </ChatBubble>
      ))}
    </div>
  ),
};

/** 아바타·머리말 없이 말풍선만 */
export const BubbleOnly: Story = {
  render: () => (
    <div className="ex-w-full ex-max-lg">
      <ChatBubble side="start">이것도 되나요?</ChatBubble>
      <ChatBubble side="end" color="primary">네, 됩니다.</ChatBubble>
    </div>
  ),
};

/** 새 메시지는 꼬리 쪽 모서리에서 떠오르며 나타난다 */
export const NewMessages: Story = {
  name: '새 메시지 진입',
  render: function NewMessagesChat() {
    const [messages, setMessages] = useState<{ id: number; side: 'start' | 'end' }[]>([]);
    const add = (side: 'start' | 'end') => setMessages((list) => [...list, { id: list.length + 1, side }]);
    return (
      <div className="ex-stack ex-w-full ex-max-lg">
        <div className="ex-row ex-gap-2">
          <Button size="sm" variant="surface" onClick={() => add('start')}>
            받기
          </Button>
          <Button size="sm" color="primary" onClick={() => add('end')}>
            보내기
          </Button>
        </div>
        <div>
          {messages.map(({ id, side }) => (
            <ChatBubble key={id} side={side} color={side === 'end' ? 'primary' : undefined}>
              {side === 'end' ? `보낸 메시지 ${id}` : `받은 메시지 ${id}`}
            </ChatBubble>
          ))}
        </div>
      </div>
    );
  },
};

/** 잇단 메시지 묶음 — `position`. 꼬리와 아바타는 마지막에만, 이름은 첫 메시지에만. `size="sm"`은 카드 안 대화 크기 */
export const Grouped: Story = {
  parameters: { layout: 'padded' },
  render: () => {
    const avatar = <Avatar size="xs" name="김서준" color="primary" />;
    return (
      <div className="ex-stack" style={{ maxWidth: 420, gap: 0 }}>
        <ChatBubble size="sm" position="first" avatar={avatar} header="김서준">
          회의 자료 올려 두었어요.
        </ChatBubble>
        <ChatBubble size="sm" position="middle" avatar={avatar}>
          {'슬라이드 12쪽 숫자만\n한 번 확인해 주세요.'}
        </ChatBubble>
        <ChatBubble size="sm" position="last" avatar={avatar}>
          고마워요!
        </ChatBubble>
        <ChatBubble size="sm" side="end" color="primary" position="first">
          네, 지금 볼게요.
        </ChatBubble>
        <ChatBubble size="sm" side="end" color="primary" position="last" status="sending" footer="보내는 중…">
          숫자 고쳐서 다시 올릴게요.
        </ChatBubble>
        <ChatBubble size="sm" side="end" color="primary" status="failed" footer="보내지 못했습니다">
          파일이 너무 커요.
        </ChatBubble>
      </div>
    );
  },
};

/** 말풍선 없이 — `variant="plain"`. AI 답변처럼 폭을 다 쓰는 긴 글 */
export const Plain: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack" style={{ maxWidth: 520 }}>
      <ChatBubble size="sm" side="end" color="primary">
        이번 주 배포 일정을 요약해 줘.
      </ChatBubble>
      <ChatBubble
        variant="plain"
        size="sm"
        header="NEOWAVE"
        avatar={<Avatar size="xs" initials="AI" color="accent" />}
        footer="방금"
      >
        {'이번 주에는 배포가 두 번 있습니다.\n\n· 화요일 — 결제 화면 개선\n· 목요일 — 알림 설정 이전\n\n목요일 배포 전에 QA 확인이 하나 남아 있어요.'}
      </ChatBubble>
    </div>
  ),
};

/** 메신저 — 좁은 말풍선(narrow), 둘째 줄부터는 이름 · 시각을 화면 읽기 프로그램에만(headerHidden) */
export const Messenger: Story = {
  parameters: { layout: 'padded' },
  render: () => {
    const avatar = <Avatar size="xs" name="이하은" color="secondary" />;
    return (
      <div className="ex-stack ex-max-md" style={{ gap: 0 }}>
        <ChatBubble size="sm" narrow position="first" avatar={avatar} header="이하은 오후 3:02">
          내일 발표 순서 정해졌어요?
        </ChatBubble>
        <ChatBubble size="sm" narrow position="last" avatar={avatar} header="이하은, 오후 3:02" headerHidden>
          저는 마지막이 좋을 것 같아요. 데모가 길어서 앞 순서를 잡아먹을까 봐요.
        </ChatBubble>
        <ChatBubble size="sm" narrow side="end" color="primary" header="나, 오후 3:04" headerHidden footer="읽음">
          좋아요, 그렇게 올려 둘게요.
        </ChatBubble>
      </div>
    );
  },
};
