import { useEffect, useRef, useState } from 'react';
import { Avatar, Badge, Button, ChatBubble, Composer, Dropdown, EmptyState, Icon, Input, Tabs } from '@neowave/core';
import { initialsOf } from '../modules/video-tile';
import { clock } from '../shared/time';
import { ME, matches, sortPeople, type ChatLine, type Person } from './meeting-model';

export type PanelTab = 'people' | 'chat';

export interface MeetingPanelProps {
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onClose: () => void;
  people: Person[];
  chat: ChatLine[];
  unread: number;
  nameOf: (id: string) => string;
  onSend: (text: string) => void;
  onMute: (id: string) => void;
  onMuteAll: () => void;
  onLowerHand: (id: string) => void;
  onPin: (id: string) => void;
  onRemove: (id: string) => void;
  onInvite: () => void;
}

function PeopleList({
  people,
  onMute,
  onMuteAll,
  onLowerHand,
  onPin,
  onRemove,
  onInvite,
}: Pick<MeetingPanelProps, 'people' | 'onMute' | 'onMuteAll' | 'onLowerHand' | 'onPin' | 'onRemove' | 'onInvite'>) {
  const [query, setQuery] = useState('');
  const shown = sortPeople(people).filter((person) => matches(person, query));
  const hands = people.filter((person) => person.hand !== null).length;
  const speaking = people.filter((person) => person.id !== ME && person.mic).length;

  return (
    <div className="meeting-people">
      <div className="meeting-people-tools">
        <Input
          size="sm"
          type="search"
          placeholder="이름으로 찾기"
          aria-label="참여자 찾기"
          leftIcon={<Icon name="search" size={14} />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="meeting-people-actions">
          <Button size="sm" variant="surface" leftIcon={<Icon name="link" size={14} />} onClick={onInvite}>
            초대 링크
          </Button>
          <Button size="sm" variant="surface" leftIcon={<Icon name="mic-off" size={14} />} disabled={!speaking} onClick={onMuteAll}>
            모두 음소거
          </Button>
        </div>
        {hands > 0 && (
          <p className="module-small meeting-people-note">
            <Icon name="hand" size={13} /> {hands}명이 손을 들었어요 — 먼저 든 순서로 위에 있어요.
          </p>
        )}
      </div>

      {shown.length ? (
        <ul className="meeting-people-list">
          {shown.map((person) => {
            const me = person.id === ME;
            return (
              <li key={person.id} className="meeting-person" data-hand={person.hand !== null || undefined}>
                <Avatar size="sm" initials={initialsOf(person.name)} />
                <span className="meeting-person-name">
                  <span className="meeting-person-label">{person.name}</span>
                  {(me || person.host) && (
                    <span className="meeting-person-tag">{me ? '나 · 주최자' : '주최자'}</span>
                  )}
                </span>
                <span className="meeting-person-state">
                  {person.hand !== null && (
                    <Badge size="sm" color="warning" variant="soft">
                      <Icon name="hand" size={12} />
                      <span className="nw-sr-only">손 듦</span>
                    </Badge>
                  )}
                  <Icon name={person.mic ? 'mic' : 'mic-off'} size={15} data-off={!person.mic || undefined} className="meeting-person-icon" aria-label={person.mic ? '마이크 켜짐' : '마이크 꺼짐'} />
                  <Icon name={person.cam ? 'video' : 'video-off'} size={15} data-off={!person.cam || undefined} className="meeting-person-icon" aria-label={person.cam ? '카메라 켜짐' : '카메라 꺼짐'} />
                </span>
                {person.hand !== null && (
                  <Button size="xs" variant="ghost" onClick={() => onLowerHand(person.id)}>
                    손 내리기
                  </Button>
                )}
                <Dropdown
                  align="end"
                  size="sm"
                  trigger={
                    <Button size="xs" variant="ghost" shape="circle" aria-label={`${person.name} 작업`}>
                      <Icon name="ellipsis" size={14} />
                    </Button>
                  }
                  items={[
                    { key: 'pin', label: '크게 고정', icon: <Icon name="pin" size={14} />, onClick: () => onPin(person.id) },
                    ...(me
                      ? []
                      : [
                          {
                            key: 'mute',
                            label: '마이크 끄기',
                            icon: <Icon name="mic-off" size={14} />,
                            disabled: !person.mic,
                            onClick: () => onMute(person.id),
                          },
                          { key: 'divider', type: 'divider' as const },
                          {
                            key: 'remove',
                            label: '회의에서 내보내기',
                            icon: <Icon name="user-x" size={14} />,
                            onClick: () => onRemove(person.id),
                          },
                        ]),
                  ]}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState size="sm" titleAs="p" icon={<Icon name="search" />} title="찾는 사람이 없어요" description={`‘${query}’ 이름의 참여자가 없습니다.`} />
      )}
    </div>
  );
}

function ChatList({ chat, nameOf, onSend }: Pick<MeetingPanelProps, 'chat' | 'nameOf' | 'onSend'>) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat.length]);

  return (
    <div className="meeting-chat">
      <ol ref={listRef} className="meeting-chat-list" aria-label="채팅 메시지" tabIndex={0}>
        {chat.map((line) =>
          line.kind === 'system' ? (
            <li key={line.id} className="meeting-chat-system">
              {line.text}
            </li>
          ) : (
            <li key={line.id}>
              <ChatBubble
                side={line.from === ME ? 'end' : 'start'}
                size="sm"
                avatar={line.from === ME ? undefined : <Avatar size="xs" initials={initialsOf(nameOf(line.from))} />}
                header={
                  <>
                    {line.from === ME ? '나' : nameOf(line.from)} <time className="meeting-chat-time">{clock(line.at)}</time>
                  </>
                }
              >
                {line.text}
              </ChatBubble>
            </li>
          ),
        )}
      </ol>
      <Composer
        className="meeting-chat-composer"
        placeholder="모두에게 메시지 보내기"
        aria-label="채팅 메시지"
        maxRows={4}
        onSubmit={(text) => text && onSend(text)}
      />
    </div>
  );
}

/** 오른쪽 패널 — 참여자 · 채팅 탭. 좁은 화면에서는 무대 위에 겹친다(meeting.css). */
export function MeetingPanel(props: MeetingPanelProps) {
  const { tab, onTab, onClose, people, chat, unread, nameOf, onSend } = props;
  return (
    <aside className="meeting-panel" aria-label={tab === 'people' ? '참여자' : '채팅'}>
      <div className="meeting-panel-head">
        <Tabs
          size="sm"
          variant="border"
          activeKey={tab}
          onChange={(key) => onTab(key as PanelTab)}
          panels={false}
          listLabel="패널"
          items={[
            { key: 'people', label: '참여자', count: people.length },
            { key: 'chat', label: '채팅', count: unread || undefined },
          ]}
        />
        <Button size="xs" variant="ghost" shape="circle" aria-label="패널 닫기" onClick={onClose}>
          <Icon name="x" size={14} />
        </Button>
      </div>
      {tab === 'people' ? (
        <PeopleList {...props} />
      ) : (
        <ChatList chat={chat} nameOf={nameOf} onSend={onSend} />
      )}
    </aside>
  );
}
