import './mb-chat.css';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  AppBar,
  AppBarAction,
  Avatar,
  BottomSheet,
  Button,
  EmptyState,
  Icon,
  Input,
  Join,
  List,
  Modal,
  SettingRow,
  SwipeActions,
  Toggle,
  type DockItem,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { scrollBehavior } from '../shared/motion';
import { notify } from '../shared/toast';
import { ChatContactRow, useChatThreads } from '../modules/chat-parts';
import { olderChatMessages, type ChatConversation } from '../modules/chatData';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';
import { ChatRoom, ChatRoomComposer, type OlderState } from './mb-chat-room';

/**
 * NW-MB-CHAT — 채팅. 탭바(채팅 · 친구 · 설정), 대화 목록 → 대화방(push), 보내는 중 → 전송됨 → 읽음,
 * 불안정한 대화의 첫 전송 실패 → 다시 보내기, 입력 중 → 답장, 파일 보내기, 이전 메시지 불러오기(처음 한 번 실패하는 대화 있음).
 * 대화 상태 · 목록 줄 · 말풍선은 메신저 모듈(NW-M-CHAT)과 같은 조각(modules/chat-parts).
 */

type Tab = 'chats' | 'friends' | 'settings';
type Page = { kind: 'home' } | { kind: 'room'; id: string };
type Sort = 'recent' | 'unread';

/** 아직 대화가 없는 친구 — 친구 탭에서 누르면 대화가 생긴다 */
const NEW_FRIENDS: ChatConversation[] = [
  {
    id: 'jiho',
    name: '한지호',
    initials: '지호',
    color: 'neutral',
    subtitle: '백엔드 개발',
    online: true,
    unread: 0,
    replies: [{ from: '한지호', text: '안녕하세요! 반가워요. 무엇이든 편하게 물어보세요.' }],
    messages: [],
  },
  {
    id: 'serin',
    name: '오세린',
    initials: '세린',
    color: 'accent',
    subtitle: '콘텐츠 기획',
    online: false,
    unread: 0,
    replies: [{ from: '오세린', text: '늦게 봤어요! 내일 오전에 이야기 나눠요.' }],
    messages: [],
  },
];

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recent', label: '최근 대화순' },
  { value: 'unread', label: '안 읽은 대화 먼저' },
];

const lastAt = (item: ChatConversation) => item.messages[item.messages.length - 1]?.at ?? 0;

interface BarSpec {
  title: string;
  subtitle?: ReactNode;
  onBack?: () => void;
  actions?: ReactNode;
  large?: boolean;
}

export function ChatScreen() {
  const stack = useMobileStack<Page>({ kind: 'home' });
  const room = stack.top.kind === 'room' ? stack.top.id : '';
  const [tab, setTab] = useState<Tab>('chats');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [showPreview, setShowPreview] = useState(true);
  const [enterSends, setEnterSends] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [older, setOlder] = useState<Record<string, OlderState>>({});
  const [confirmClear, setConfirmClear] = useState(false);
  /** 알림을 끈 대화 */
  const [muted, setMuted] = useState<Record<string, boolean>>({});
  /** ⋯ 메뉴를 연 대화 · 나가기를 확인하는 대화 */
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [leaveFor, setLeaveFor] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const olderFailed = useRef<Record<string, boolean>>({});
  const opened = useRef('');
  const barRef = useRef<HTMLElement>(null);
  const homeRef = useRef<HTMLDivElement>(null);

  const { conversations, setConversations, patch, typing, send, retry, totalUnread } = useChatThreads({
    viewing: room,
    onFailed: () => announce('메시지를 보내지 못했어요. 다시 보내기를 눌러 주세요.'),
  });
  const active = conversations.find((item) => item.id === room);
  const typer = room ? typing[room] : undefined;

  /* ---- 스크롤: 대화방은 문서 맨 아래(새 메시지), 이전 메시지를 앞에 붙이면 보던 자리 그대로 ---- */
  const lastId = active?.messages[active.messages.length - 1]?.id ?? '';
  const seen = useRef({ room: '', lastId: '', typer: '' as string | undefined });
  const anchor = useRef<{ height: number; y: number } | null>(null);
  // useMobileStack의 스크롤 되살리기 다음에 돈다(같은 컴포넌트, 선언 순서)
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!room) {
      seen.current = { room: '', lastId: '', typer: undefined };
      return;
    }
    if (anchor.current) {
      window.scrollTo({ top: anchor.current.y + root.scrollHeight - anchor.current.height });
      anchor.current = null;
    }
    const before = seen.current;
    const entered = before.room !== room;
    if (entered || before.lastId !== lastId || (typer && before.typer !== typer))
      window.scrollTo({ top: root.scrollHeight, behavior: entered ? 'auto' : scrollBehavior() });
    seen.current = { room, lastId, typer };
  }, [room, lastId, typer, active?.messages.length]);

  // 페이지가 바뀌면 제목으로(대화방), 목록으로 돌아오면 방금 연 대화 줄로 포커스
  useLayoutEffect(() => {
    if (room) {
      // 대화방에 들어오면 머리(AppBar)의 제목으로 — 낭독기가 누구와의 대화인지 먼저 읽는다
      const heading = barRef.current?.querySelector<HTMLElement>('h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
    else if (opened.current) homeRef.current?.querySelector<HTMLElement>(`[data-chat-id="${opened.current}"]`)?.querySelector<HTMLElement>('.chat-contact')?.focus({ preventScroll: true });
  }, [room]);

  const open = (id: string) => {
    opened.current = id;
    stack.push({ kind: 'room', id });
  };
  const openFriend = (friend: ChatConversation) => {
    if (!conversations.some((item) => item.id === friend.id)) setConversations((current) => [friend, ...current]);
    open(friend.id);
  };
  const switchTab = (next: Tab) => {
    setTab(next);
    stack.reset();
    window.scrollTo({ top: 0 });
  };

  const loadOlder = (conversation: ChatConversation) => {
    const id = conversation.id;
    setOlder((current) => ({ ...current, [id]: 'loading' }));
    window.setTimeout(() => {
      // 데모: 마케팅팀은 처음 한 번 연결이 끊긴다
      if (id === 'marketing' && !olderFailed.current[id]) {
        olderFailed.current[id] = true;
        setOlder((current) => ({ ...current, [id]: 'error' }));
        announce('이전 메시지를 불러오지 못했어요.');
        return;
      }
      const list = olderChatMessages(conversation);
      const root = document.documentElement;
      anchor.current = { height: root.scrollHeight, y: window.scrollY };
      if (list.length) patch(id, (item) => ({ ...item, messages: [...list, ...item.messages] }));
      setOlder((current) => ({ ...current, [id]: 'done' }));
      announce(list.length ? `이전 메시지 ${list.length}개를 불러왔어요.` : '더 이전 메시지가 없어요.');
    }, 700);
  };

  const readAll = () => {
    setConversations((current) => current.map((item) => ({ ...item, unread: 0 })));
    notify.success('모든 대화를 읽음으로 표시했어요.');
  };
  const clearAll = () => {
    setConversations((current) => current.map((item) => ({ ...item, unread: 0, messages: [] })));
    setOlder(Object.fromEntries(conversations.map((item) => [item.id, 'done' as const])));
    setDrafts({});
    setConfirmClear(false);
    notify.success('대화 기록을 모두 지웠어요.');
  };

  /* ---- 목록 ---- */
  const q = query.trim();
  const chats = conversations
    // 메시지가 있는 대화만 — 비어 있는 상대는 친구 탭에서 연다
    .filter((item) => item.messages.length > 0 && (!q || item.name.includes(q)))
    .sort((a, b) => (sort === 'unread' ? Number(b.unread > 0) - Number(a.unread > 0) : 0) || lastAt(b) - lastAt(a));
  const friends = [
    ...conversations.filter((item) => !item.members),
    ...NEW_FRIENDS.filter((friend) => !conversations.some((item) => item.id === friend.id)),
  ].sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, 'ko'));
  const onlineCount = friends.filter((item) => item.online).length;

  /* ---- 대화 한 줄의 동작 — 밀기(SwipeActions)와 ⋯ 메뉴가 같은 일을 한다 ---- */
  /** 다음 칠(paint)에 그 대화 줄(없으면 검색칸)로 포커스 — 누른 단추가 사라지거나 대화상자가 닫힌 뒤 */
  const focusRow = (id: string | undefined) =>
    requestAnimationFrame(() => {
      const row = id ? homeRef.current?.querySelector<HTMLElement>(`[data-chat-id="${id}"] .chat-contact`) : null;
      (row ?? homeRef.current?.querySelector<HTMLElement>('input'))?.focus({ preventScroll: true });
    });
  const toggleMute = (item: ChatConversation) => {
    const next = !muted[item.id];
    setMuted((current) => ({ ...current, [item.id]: next }));
    notify.success(next ? `${item.name} 대화 알림을 껐어요.` : `${item.name} 대화 알림을 켰어요.`);
  };
  const leave = (item: ChatConversation) => {
    const at = chats.findIndex((entry) => entry.id === item.id);
    const nextRow = chats[at + 1] ?? chats[at - 1];
    // 단체 대화는 목록에서 빠지고, 1:1 대화는 내용만 지워진다(친구 탭에서 다시 시작)
    setConversations((current) =>
      item.members ? current.filter((entry) => entry.id !== item.id) : current.map((entry) => (entry.id === item.id ? { ...entry, unread: 0, messages: [] } : entry)),
    );
    setOlder((current) => ({ ...current, [item.id]: 'done' }));
    setDrafts(({ [item.id]: _gone, ...rest }) => rest);
    setMuted(({ [item.id]: _off, ...rest }) => rest);
    setLeaveFor(null);
    notify.success(`${item.name} 대화방에서 나왔어요.`);
    focusRow(nextRow?.id);
  };

  // 머리(core AppBar) — 탭 첫 화면은 큰 제목, 대화방은 이름 · 상태와 뒤로
  const bar: BarSpec = active
    ? {
        title: active.name,
        subtitle: typer
          ? `${active.members ? `${typer}님이 ` : ''}입력 중…`
          : active.members
            ? `${active.subtitle} · ${active.members.join(', ')}`
            : `${active.online ? '온라인' : '자리 비움'} · ${active.subtitle}`,
        onBack: stack.pop,
      }
    : tab === 'chats'
      ? {
          title: '채팅',
          large: true,
          actions: (
            <AppBarAction icon={<Icon name="square-pen" size={22} />} label="새 대화" onClick={() => switchTab('friends')} />
          ),
        }
      : tab === 'friends'
        ? { title: '친구', subtitle: `${friends.length}명 · 온라인 ${onlineCount}명`, large: true }
        : { title: '설정', large: true };

  // 탭 배지는 알림을 켠 대화만 센다
  const alertUnread = conversations.reduce((sum, item) => sum + (muted[item.id] ? 0 : item.unread), 0);
  const menuItem = conversations.find((item) => item.id === menuFor);
  const leaving = conversations.find((item) => item.id === leaveFor);
  const tabBar: DockItem[] | undefined = active
    ? undefined
    : [
        {
          id: 'chats',
          icon: <Icon name="message-circle" size="1em" />,
          label: '채팅',
          active: tab === 'chats',
          badge: alertUnread > 0 ? alertUnread : undefined,
          badgeLabel: alertUnread > 0 ? `안 읽은 메시지 ${alertUnread}개` : undefined,
          onClick: () => switchTab('chats'),
        },
        { id: 'friends', icon: <Icon name="users" size="1em" />, label: '친구', active: tab === 'friends', onClick: () => switchTab('friends') },
        { id: 'settings', icon: <Icon name="settings" size="1em" />, label: '설정', active: tab === 'settings', onClick: () => switchTab('settings') },
      ];

  return (
    <MobileApp
      className="mb-chat"
      appBar={<AppBar ref={barRef} {...bar} />}
      tabBar={tabBar}
      tabBarLabel="채팅 메뉴"
      bottomBar={
        active && (
          <ChatRoomComposer
            conversation={active}
            value={drafts[active.id] ?? ''}
            onChange={(value) => setDrafts((current) => ({ ...current, [active.id]: value }))}
            onSubmit={(text) => {
              send(active.id, { text });
              setDrafts((current) => ({ ...current, [active.id]: '' }));
              announce('');
            }}
            onFile={(file) => {
              send(active.id, { file });
              announce(`${file.name} 파일을 보내고 있어요.`);
            }}
            enterSends={enterSends}
          />
        )
      }
    >
      <MobilePage stack={stack}>
        {active ? (
          <ChatRoom
            conversation={active}
            typing={typer}
            older={older[active.id] ?? 'idle'}
            onOlder={() => loadOlder(active)}
            onRetry={(message) => {
              retry(active.id, message);
              announce('');
            }}
            onGreet={() => send(active.id, { text: '안녕하세요! 👋' })}
          />
        ) : (
          <div ref={homeRef} key={tab} className="mb-chat-home">
            <MobileBody>
              {tab === 'chats' && (
                <>
                  <Input block
                    size="lg"
                    type="search"
                    aria-label="대화 검색"
                    placeholder="이름으로 대화 찾기"
                    leftIcon={<Icon name="search" size={16} />}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    clearable
                    clearLabel="검색어 지우기"
                    onClear={() => setQuery('')}
                  />
                  {chats.length ? (
                    <MobileSection title={q ? `검색 결과 ${chats.length}` : '대화'} description={totalUnread ? `안 읽은 메시지 ${totalUnread}개` : '모두 읽었어요'} box="flush">
                      <ul className="mb-chat-list" aria-label="대화 목록">
                        {chats.map((item) => (
                          <li key={item.id} data-chat-id={item.id}>
                            {/* 오른쪽으로 밀면 알림 끄기 · 켜기, 왼쪽으로 밀면 나가기(확인을 묻는다). 같은 동작이 ⋯ 메뉴에도 있다 */}
                            <SwipeActions
                              className="mb-chat-swipe"
                              startActions={[
                                {
                                  id: 'mute',
                                  label: muted[item.id] ? '알림 켜기' : '알림 끄기',
                                  icon: <Icon name={muted[item.id] ? 'bell' : 'bell-off'} size={18} />,
                                  color: 'primary',
                                  onAction: () => toggleMute(item),
                                },
                              ]}
                              actions={[{ id: 'leave', label: '나가기', icon: <Icon name="log-out" size={18} />, color: 'error', onAction: () => setLeaveFor(item.id) }]}
                            >
                              <div className="mb-chat-row">
                                <ChatContactRow
                                  conversation={item}
                                  typing={typing[item.id]}
                                  showPreview={showPreview}
                                  size="md"
                                  muted={muted[item.id]}
                                  onOpen={() => open(item.id)}
                                />
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  shape="circle"
                                  className="mb-chat-more"
                                  aria-label={`${item.name} 대화 더보기`}
                                  aria-haspopup="dialog"
                                  onClick={() => setMenuFor(item.id)}
                                >
                                  <Icon name="ellipsis" size={18} />
                                </Button>
                              </div>
                            </SwipeActions>
                          </li>
                        ))}
                      </ul>
                    </MobileSection>
                  ) : q ? (
                    <MobileSection>
                      <EmptyState
                        size="sm"
                        icon={<Icon name="search" size={22} />}
                        title="찾는 대화가 없어요"
                        description={`‘${q}’와(과) 이름이 맞는 대화가 없어요.`}
                        actions={
                          <Button variant="surface" onClick={() => setQuery('')}>
                            검색어 지우기
                          </Button>
                        }
                      />
                    </MobileSection>
                  ) : (
                    <MobileSection>
                      <EmptyState
                        size="sm"
                        icon={<Icon name="message-circle" size={22} />}
                        title="아직 대화가 없어요"
                        description="친구 탭에서 대화를 시작해 보세요."
                        actions={<Button onClick={() => switchTab('friends')}>친구 보기</Button>}
                      />
                    </MobileSection>
                  )}
                </>
              )}

              {tab === 'friends' && (
                <MobileSection title="친구" description="눌러서 대화를 시작해요" box="flush">
                  <List
                    variant="plain"
                    aria-label="친구 목록"
                    items={friends.map((friend) => ({
                      id: friend.id,
                      leading: <Avatar size="sm" initials={friend.initials} color={friend.color} status={friend.online ? 'online' : 'offline'} />,
                      content: (
                        <span className="mb-chat-person" data-chat-id={friend.id}>
                          <span className="mb-chat-person-name">{friend.name}</span>
                          <span className="mb-chat-person-sub">
                            {friend.online ? '온라인' : '자리 비움'} · {friend.subtitle}
                          </span>
                        </span>
                      ),
                      trailing: <Icon name="message-circle" size={20} className="mb-chat-person-go" aria-hidden="true" />,
                      label: `${friend.name}와(과) 대화하기, ${friend.online ? '온라인' : '자리 비움'}`,
                      onClick: () => openFriend(friend),
                    }))}
                  />
                </MobileSection>
              )}

              {tab === 'settings' && (
                <>
                  <MobileSection title="대화 목록">
                    <div className="mb-chat-settings-group">
                      <SettingRow label="메시지 미리보기" description="목록에 마지막 메시지 내용을 보여요" icon={<Icon name="message-circle" size={16} />}>
                        <Toggle checked={showPreview} onChange={(event) => setShowPreview(event.target.checked)} />
                      </SettingRow>
                      <div className="mb-chat-sort">
                        <span className="mb-chat-sort-label" id="mb-chat-sort">
                          정렬
                        </span>
                        <Join segmented fill role="group" aria-labelledby="mb-chat-sort">
                          {SORTS.map((item) => (
                            <Button key={item.value} aria-pressed={sort === item.value} onClick={() => setSort(item.value)}>
                              {item.label}
                            </Button>
                          ))}
                        </Join>
                      </div>
                    </div>
                  </MobileSection>
                  <MobileSection title="보내기">
                    <SettingRow label="Enter로 보내기" description="끄면 Enter는 줄바꿈, Ctrl+Enter로 보내요" icon={<Icon name="pencil" size={16} />}>
                      <Toggle checked={enterSends} onChange={(event) => setEnterSends(event.target.checked)} />
                    </SettingRow>
                  </MobileSection>
                  <MobileSection title="기록" box="flush">
                    <List
                      variant="plain"
                      items={[
                        {
                          id: 'read-all',
                          leading: <Icon name="check-check" size={18} />,
                          content: '모두 읽음으로 표시',
                          trailing: totalUnread ? <span className="mb-chat-person-sub">{totalUnread}개</span> : undefined,
                          disabled: !totalUnread,
                          onClick: readAll,
                        },
                        {
                          id: 'clear',
                          leading: <Icon name="trash-2" size={18} />,
                          content: '대화 기록 모두 지우기',
                          tone: 'error',
                          onClick: () => setConfirmClear(true),
                        },
                      ]}
                    />
                  </MobileSection>
                </>
              )}
            </MobileBody>
          </div>
        )}
      </MobilePage>
      <LiveRegion message={typer ? `${typer}님이 입력 중입니다.` : announcement} />
      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        size="sm"
        title="대화 기록을 모두 지울까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirmClear(false)}>
              취소
            </Button>
            <Button color="error" onClick={clearAll}>
              모두 지우기
            </Button>
          </>
        }
      >
        모든 대화방의 메시지가 지워지고 되돌릴 수 없어요. 대화 상대는 그대로 남아요.
      </Modal>

      <BottomSheet open={!!menuItem} onClose={() => setMenuFor(null)} title={menuItem?.name ?? ''}>
        {menuItem && (
          <List
            variant="plain"
            items={[
              {
                id: 'mute',
                leading: <Icon name={muted[menuItem.id] ? 'bell' : 'bell-off'} size={18} />,
                content: muted[menuItem.id] ? '알림 켜기' : '알림 끄기',
                onClick: () => {
                  toggleMute(menuItem);
                  setMenuFor(null);
                },
              },
              {
                id: 'leave',
                leading: <Icon name="log-out" size={18} />,
                content: '대화방 나가기',
                tone: 'error',
                onClick: () => {
                  setMenuFor(null);
                  setLeaveFor(menuItem.id);
                },
              },
            ]}
          />
        )}
      </BottomSheet>

      <Modal
        open={!!leaving}
        onClose={() => {
          setLeaveFor(null);
          focusRow(leaving?.id);
        }}
        size="sm"
        title={leaving ? `${leaving.name} 대화방에서 나갈까요?` : ''}
        footer={
          <>
            <Button
              variant="surface"
              onClick={() => {
                setLeaveFor(null);
                focusRow(leaving?.id);
              }}
            >
              취소
            </Button>
            <Button color="error" onClick={() => leaving && leave(leaving)}>
              나가기
            </Button>
          </>
        }
      >
        {leaving?.members
          ? '대화 내용이 지워지고 목록에서 사라져요. 다시 들어오려면 초대를 받아야 해요.'
          : '대화 내용이 지워지고 목록에서 사라져요. 친구 탭에서 다시 대화를 시작할 수 있어요.'}
      </Modal>
    </MobileApp>
  );
}
