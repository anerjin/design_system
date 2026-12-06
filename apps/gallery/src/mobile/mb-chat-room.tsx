import { forwardRef, useRef, type ChangeEvent } from 'react';
import { Alert, Button, Composer, FileInput, Icon } from '@neowave/core';
import { ChatMessages } from '../modules/chat-parts';
import type { ChatConversation, ChatMessage } from '../modules/chatData';

/* NW-MB-CHAT 대화방 — 메시지는 문서가 스크롤하고(안쪽 스크롤 상자 없음), 입력창은 MobileApp bottomBar에 붙는다. */

/** 이전 메시지 불러오기: idle 버튼 · loading 진행 · error 다시 시도 · done 대화의 처음 */
export type OlderState = 'idle' | 'loading' | 'error' | 'done';

export interface ChatRoomProps {
  conversation: ChatConversation;
  typing?: string;
  older: OlderState;
  onOlder: () => void;
  onRetry: (message: ChatMessage) => void;
  onGreet: () => void;
}

export const ChatRoom = forwardRef<HTMLDivElement, ChatRoomProps>(({ conversation, typing, older, onOlder, onRetry, onGreet }, ref) => (
  <div className="mb-chat-room">
    {conversation.messages.length > 0 && (
      <div className="mb-chat-older">
        {older === 'done' ? (
          <p className="mb-chat-start">{conversation.name}님과 나눈 대화의 처음이에요</p>
        ) : older === 'error' ? (
          <Alert
            className="mb-chat-older-alert"
            color="error"
            variant="soft"
            title="이전 메시지를 불러오지 못했어요"
            description="연결을 확인한 뒤 다시 시도해 주세요."
            actions={
              <Button size="sm" onClick={onOlder}>
                다시 시도
              </Button>
            }
          />
        ) : (
          <Button variant="ghost" size="lg" leftIcon={<Icon name="chevron-up" size={16} />} loading={older === 'loading'} onClick={onOlder}>
            {older === 'loading' ? '불러오는 중…' : '이전 메시지 보기'}
          </Button>
        )}
      </div>
    )}
    <div ref={ref} className="mb-chat-log" role="log" aria-label={`${conversation.name}와(과)의 메시지`}>
      <ChatMessages conversation={conversation} typing={typing} onRetry={onRetry} onGreet={onGreet} />
    </div>
  </div>
));
ChatRoom.displayName = 'ChatRoom';

export interface ChatRoomComposerProps {
  conversation: ChatConversation;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  onFile: (file: { name: string; size: number }) => void;
  /** Enter로 보내기(끄면 Ctrl+Enter, Enter는 줄바꿈) */
  enterSends: boolean;
}

/** 아래에 붙는 입력창 — core Composer 한 줄 배치 + 파일 보내기 */
export function ChatRoomComposer({ conversation, value, onChange, onSubmit, onFile, enterSends }: ChatRoomComposerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="mb-chat-composer">
      <Composer
        layout="inline"
        aria-label={`${conversation.name}에게 메시지`}
        placeholder="메시지 보내기"
        maxRows={4}
        maxLength={1000}
        submitKey={enterSends ? 'enter' : 'mod-enter'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onSubmit={onSubmit}
        tools={
          <>
            <FileInput
              ref={fileRef}
              hidden
              aria-label="보낼 파일"
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                const file = event.target.files?.[0];
                if (file) onFile({ name: file.name, size: file.size });
                event.target.value = '';
              }}
            />
            <Button type="button" size="md" shape="circle" variant="ghost" aria-label="파일 보내기" title="파일 보내기" onClick={() => fileRef.current?.click()}>
              <Icon name="paperclip" size={18} />
            </Button>
          </>
        }
      />
    </div>
  );
}
