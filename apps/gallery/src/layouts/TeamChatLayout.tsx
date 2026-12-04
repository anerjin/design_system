import './team-chat.css';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  Avatar,
  AvatarGroup,
  Button,
  Drawer,
  Dropdown,
  Highlight,
  Icon,
  Input,
  Modal,
  ShimmeringText,
  SlidingNumber,
  Toggle,
  Tooltip,
  type IconName,
} from '@neowave/core';
import {
  TC_ME,
  initialTcChannels,
  initialTcMessages,
  tcAmbient,
  tcCannedReplies,
  tcReactionLabel,
  tcUser,
  tcWorkspaces,
  type TcChannel,
  type TcFile,
  type TcMessage,
  type TcStatus,
} from './team-chat-data';
import { TcAvatar, TcMessageRow, dayLabel, mentionsMe, statusLabel } from './team-chat-message';
import { TcComposer, type TcComposerHandle } from './team-chat-composer';

/* ---- helpers ---------------------------------------------------------------------- */

const NARROW = 760;
const GROUP_GAP = 5 * 60_000;
let uid = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++uid}`;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Thread = { channelId: string; messageId: string } | null;
type Typing = { channelId: string; threadId?: string; userId: string } | null;

function useWidth(ref: React.RefObject<HTMLElement>) {
  const [width, setWidth] = useState(1200);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

function toggleReaction(message: TcMessage, icon: IconName): TcMessage {
  const existing = message.reactions.find((reaction) => reaction.icon === icon);
  let reactions;
  if (!existing) reactions = [...message.reactions, { icon, users: [TC_ME] }];
  else if (existing.users.includes(TC_ME)) {
    reactions = message.reactions
      .map((reaction) => (reaction.icon === icon ? { ...reaction, users: reaction.users.filter((id) => id !== TC_ME) } : reaction))
      .filter((reaction) => reaction.users.length > 0);
  } else {
    reactions = message.reactions.map((reaction) =>
      reaction.icon === icon ? { ...reaction, users: [...reaction.users, TC_ME] } : reaction,
    );
  }
  return { ...message, reactions };
}

/* ---- layout ------------------------------------------------------------------------ */

export function TeamChatLayout() {
  const baseId = useId();
  const root = useRef<HTMLDivElement>(null);
  const width = useWidth(root);
  const narrow = width < NARROW;

  const [workspace, setWorkspace] = useState('neowave');
  const [channels, setChannels] = useState<TcChannel[]>(initialTcChannels);
  const [messages, setMessages] = useState<Record<string, TcMessage[]>>(initialTcMessages);
  const [activeId, setActiveId] = useState('design-system');
  const [lastByWorkspace, setLastByWorkspace] = useState<Record<string, string>>({ lab: 'lab-general', oss: 'oss-general' });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [threadDrafts, setThreadDrafts] = useState<Record<string, string>>({});
  const [thread, setThread] = useState<Thread>(null);
  const [marker, setMarker] = useState<{ channelId: string; messageId: string } | null>(() => {
    const list = initialTcMessages['design-system'];
    const channel = initialTcChannels.find((item) => item.id === 'design-system');
    const target = channel && channel.unread ? list[list.length - channel.unread] : undefined;
    return target ? { channelId: 'design-system', messageId: target.id } : null;
  });
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [collapsed, setCollapsed] = useState({ channels: false, dms: false });
  const [typing, setTyping] = useState<Typing>(null);
  const [newCount, setNewCount] = useState(0);
  const [atBottom, setAtBottom] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [myStatus, setMyStatus] = useState<TcStatus>('online');
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrivate, setNewPrivate] = useState(false);
  const [newError, setNewError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<TcComposerHandle>(null);
  const threadComposer = useRef<TcComposerHandle>(null);
  const threadTrigger = useRef<HTMLElement | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const timers = useRef(new Set<number>());
  const atBottomRef = useRef(true);
  const forceBottom = useRef(false);
  const activeRef = useRef(activeId);
  activeRef.current = activeId;
  const replySeed = useRef(0);

  const channel = channels.find((item) => item.id === activeId) ?? channels[0];
  const list = messages[activeId] ?? [];
  const threadParent = thread ? messages[thread.channelId]?.find((message) => message.id === thread.messageId) : undefined;
  const threadChannel = thread ? channels.find((item) => item.id === thread.channelId) : undefined;
  const dmUser = channel.kind === 'dm' && channel.user ? tcUser(channel.user) : undefined;
  const channelLabel = channel.kind === 'dm' ? channel.name : `# ${channel.name}`;
  const wsChannels = channels.filter((item) => item.workspace === workspace);
  const filterText = sidebarFilter.trim().toLowerCase();
  const filtered = (kind: TcChannel['kind']) =>
    wsChannels.filter((item) => item.kind === kind && (!filterText || item.name.toLowerCase().includes(filterText)));
  const pinned = list.filter((message) => message.pinned);

  const schedule = (fn: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      fn();
    }, delay);
    timers.current.add(timer);
  };

  /* ---- effects ---- */
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 30_000);
    const pending = timers.current;
    tcAmbient.forEach((item) => {
      schedule(() => setTyping({ channelId: item.channelId, userId: item.author }), item.delay - 2400);
      schedule(() => {
        setTyping((current) => (current && current.channelId === item.channelId && !current.threadId ? null : current));
        deliver(item.channelId, { id: newId('m'), author: item.author, text: item.text, at: Date.now(), reactions: [], replies: [], fresh: true });
      }, item.delay);
    });
    return () => {
      window.clearInterval(tick);
      pending.forEach((timer) => window.clearTimeout(timer));
    };
    // 마운트할 때 한 번만 예약한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!narrow) setDrawerOpen(false);
  }, [narrow]);

  // 채널을 열면 읽지 않은 첫 메시지(또는 맨 아래)로 간다
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const divider = element.querySelector<HTMLElement>('.team-chat-unread');
    if (divider)
      element.scrollTop =
        element.scrollTop + divider.getBoundingClientRect().top - element.getBoundingClientRect().top - 96;
    else element.scrollTop = element.scrollHeight;
    const bottom = element.scrollHeight - element.scrollTop - element.clientHeight < 48;
    atBottomRef.current = bottom;
    setAtBottom(bottom);
    setNewCount(0);
  }, [activeId]);

  // 새 메시지: 맨 아래에 있었으면 따라 내려가고, 아니면 "새 메시지" 버튼을 띄운다
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (forceBottom.current || atBottomRef.current) {
      forceBottom.current = false;
      element.scrollTo({ top: element.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }, [list.length]);

  // 스레드가 열리면 입력창으로
  useEffect(() => {
    if (!thread) return;
    const frame = requestAnimationFrame(() => threadComposer.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [thread?.messageId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!(narrow && drawerOpen)) return;
    const frame = requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`#${CSS.escape(baseId)}-nav [aria-current="page"]`)?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [narrow, drawerOpen, baseId]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  /* ---- messages ---- */
  function deliver(channelId: string, message: TcMessage) {
    setMessages((current) => ({ ...current, [channelId]: [...(current[channelId] ?? []), message] }));
    const target = initialTcChannels.find((item) => item.id === channelId);
    if (channelId === activeRef.current) {
      if (!atBottomRef.current) setNewCount((count) => count + 1);
      setAnnouncement(`${tcUser(message.author).name}: ${message.text.replace(/[*_`~]/g, '')}`);
    } else {
      setChannels((current) =>
        current.map((item) =>
          item.id === channelId
            ? { ...item, unread: item.unread + 1, mentions: item.mentions + (mentionsMe(message.text) ? 1 : 0) }
            : item,
        ),
      );
      setAnnouncement(`${target?.kind === 'dm' ? target.name : `# ${target?.name ?? ''}`}에 새 메시지가 왔습니다.`);
    }
  }

  function simulateReply(channelId: string, threadId?: string) {
    const target = channels.find((item) => item.id === channelId);
    if (!target) return;
    const parent = threadId ? messages[channelId]?.find((message) => message.id === threadId) : undefined;
    const pool = target.members.filter((id) => id !== TC_ME && tcUser(id).status !== 'offline');
    const responder =
      target.kind === 'dm' ? target.user : parent && parent.author !== TC_ME ? parent.author : pool[replySeed.current % Math.max(1, pool.length)];
    if (!responder || tcUser(responder).status === 'offline') return;
    const text = tcCannedReplies[replySeed.current++ % tcCannedReplies.length];
    schedule(() => setTyping({ channelId, threadId, userId: responder }), 900);
    schedule(() => {
      setTyping(null);
      const reply: TcMessage = { id: newId('m'), author: responder, text, at: Date.now(), reactions: [], replies: [], fresh: true };
      if (threadId) {
        setMessages((current) => ({
          ...current,
          [channelId]: (current[channelId] ?? []).map((message) =>
            message.id === threadId ? { ...message, replies: [...message.replies, reply] } : message,
          ),
        }));
        setAnnouncement(`스레드에 ${tcUser(responder).name}님의 답글: ${text}`);
      } else deliver(channelId, reply);
    }, 3300);
  }

  function send(text: string, file: TcFile | undefined) {
    const id = newId('m');
    const message: TcMessage = { id, author: TC_ME, text, at: Date.now(), reactions: [], replies: [], file, fresh: true, pending: true };
    forceBottom.current = true;
    setMessages((current) => ({ ...current, [activeId]: [...(current[activeId] ?? []), message] }));
    setDrafts((current) => ({ ...current, [activeId]: '' }));
    setMarker(null);
    setNewCount(0);
    const channelId = activeId;
    schedule(() => {
      setMessages((current) => ({
        ...current,
        [channelId]: (current[channelId] ?? []).map((item) => (item.id === id ? { ...item, pending: false } : item)),
      }));
      setAnnouncement('메시지를 보냈습니다.');
    }, 450);
    simulateReply(channelId);
  }

  function sendThread(text: string, file: TcFile | undefined, alsoToChannel: boolean) {
    if (!thread) return;
    const { channelId, messageId } = thread;
    const reply: TcMessage = { id: newId('m'), author: TC_ME, text, at: Date.now(), reactions: [], replies: [], file, fresh: true };
    setMessages((current) => {
      const updated = (current[channelId] ?? []).map((message) =>
        message.id === messageId ? { ...message, replies: [...message.replies, reply] } : message,
      );
      return {
        ...current,
        [channelId]: alsoToChannel ? [...updated, { ...reply, id: newId('m'), text: `스레드에 답글: ${text}` }] : updated,
      };
    });
    if (alsoToChannel) forceBottom.current = true;
    setThreadDrafts((current) => ({ ...current, [messageId]: '' }));
    setAnnouncement('스레드에 답글을 보냈습니다.');
    simulateReply(channelId, messageId);
  }

  function react(channelId: string, message: TcMessage, icon: IconName, parentId?: string) {
    const mine = message.reactions.some((reaction) => reaction.icon === icon && reaction.users.includes(TC_ME));
    setMessages((current) => ({
      ...current,
      [channelId]: (current[channelId] ?? []).map((item) => {
        if (parentId) {
          return item.id === parentId
            ? { ...item, replies: item.replies.map((reply) => (reply.id === message.id ? toggleReaction(reply, icon) : reply)) }
            : item;
        }
        return item.id === message.id ? toggleReaction(item, icon) : item;
      }),
    }));
    setAnnouncement(`${tcReactionLabel(icon)} 반응을 ${mine ? '취소했습니다' : '남겼습니다'}.`);
  }

  function togglePin(message: TcMessage) {
    setMessages((current) => ({
      ...current,
      [activeId]: (current[activeId] ?? []).map((item) => (item.id === message.id ? { ...item, pinned: !item.pinned } : item)),
    }));
    setAnnouncement(message.pinned ? '고정을 해제했습니다.' : '메시지를 채널에 고정했습니다.');
  }

  function jumpTo(messageId: string) {
    setQuery('');
    requestAnimationFrame(() => {
      const element = document.getElementById(`team-chat-msg-${messageId}`);
      element?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
      setFlashId(null);
      requestAnimationFrame(() => setFlashId(messageId));
      schedule(() => setFlashId(null), 1600);
    });
  }

  function scrollToBottom() {
    const element = scroller.current;
    element?.scrollTo({ top: element.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
    setNewCount(0);
    composer.current?.focus();
  }

  /* ---- navigation ---- */
  function openChannel(id: string) {
    const target = channels.find((item) => item.id === id);
    if (!target) return;
    const items = messages[id] ?? [];
    const first = target.unread ? items[Math.max(0, items.length - target.unread)] : undefined;
    setMarker(first ? { channelId: id, messageId: first.id } : null);
    setChannels((current) => current.map((item) => (item.id === id ? { ...item, unread: 0, mentions: 0 } : item)));
    setActiveId(id);
    setLastByWorkspace((current) => ({ ...current, [target.workspace]: id }));
    setQuery('');
    setSearchOpen(false);
    if (thread && thread.channelId !== id) setThread(null);
    if (narrow && drawerOpen) setDrawerOpen(false);
    requestAnimationFrame(() => composer.current?.focus());
  }

  function switchWorkspace(id: string) {
    if (id === workspace) return;
    setWorkspace(id);
    setSidebarFilter('');
    const fallback = channels.find((item) => item.workspace === id)?.id;
    const next = id === 'neowave' ? 'design-system' : lastByWorkspace[id] ?? fallback;
    if (next) openChannel(next);
    setAnnouncement(`${tcWorkspaces.find((item) => item.id === id)?.name} 워크스페이스로 전환했습니다.`);
  }

  function openThread(channelId: string, message: TcMessage, trigger: HTMLElement) {
    threadTrigger.current = trigger;
    setThread({ channelId, messageId: message.id });
  }
  function closeThread() {
    setThread(null);
    requestAnimationFrame(() => threadTrigger.current?.focus());
  }

  function createChannel() {
    const name = newName.trim().replace(/\s+/g, '-').toLowerCase();
    if (!name) return setNewError('채널 이름을 입력하세요.');
    if (channels.some((item) => item.workspace === workspace && item.name === name)) return setNewError('같은 이름의 채널이 있습니다.');
    const id = newId('ch');
    setChannels((current) => [
      ...current,
      {
        id,
        workspace,
        name,
        kind: 'channel',
        isPrivate: newPrivate,
        topic: '주제를 정해 보세요',
        members: [TC_ME],
        unread: 0,
        mentions: 0,
        created: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }),
      },
    ]);
    setMessages((current) => ({ ...current, [id]: [] }));
    setCreateOpen(false);
    setNewName('');
    setNewPrivate(false);
    setNewError('');
    requestAnimationFrame(() => openChannel(id));
  }

  /* ---- grouped message list ---- */
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? list.filter((message) => `${message.text} ${message.file?.name ?? ''}`.toLowerCase().includes(needle))
    : list;
  const groups = useMemo(() => {
    const result: { key: string; label: string; items: { message: TcMessage; compact: boolean; unread: boolean }[] }[] = [];
    visible.forEach((message, index) => {
      const label = dayLabel(message.at);
      let group = result[result.length - 1];
      if (!group || group.label !== label) {
        group = { key: `${label}-${message.id}`, label, items: [] };
        result.push(group);
      }
      const previous = visible[index - 1];
      const unread = !needle && marker?.channelId === activeId && marker.messageId === message.id;
      const compact =
        !needle &&
        !unread &&
        group.items.length > 0 &&
        previous?.author === message.author &&
        message.at - previous.at < GROUP_GAP;
      group.items.push({ message, compact, unread });
    });
    return result;
  }, [visible, marker, activeId, needle]);

  const typingHere = typing && typing.channelId === activeId && !typing.threadId ? tcUser(typing.userId) : undefined;
  const typingThread =
    typing && thread && typing.channelId === thread.channelId && typing.threadId === thread.messageId ? tcUser(typing.userId) : undefined;

  /* ---- render: navigation ---- */
  const channelItem = (item: TcChannel, index: number) => {
    const active = item.id === activeId;
    const user = item.user ? tcUser(item.user) : undefined;
    const unreadText = item.unread ? `, 읽지 않은 메시지 ${item.unread}개` : '';
    const mentionText = item.mentions ? `, 멘션 ${item.mentions}개` : '';
    return (
      <li key={item.id} style={{ '--i': index } as CSSProperties}>
        <button
          type="button"
          className="team-chat-nav-item"
          data-unread={(item.unread > 0 && !item.muted) || undefined}
          data-muted={item.muted || undefined}
          aria-current={active ? 'page' : undefined}
          aria-label={`${item.kind === 'dm' ? `${item.name}, ${statusLabel(user?.status ?? 'offline')}` : `${item.name} 채널${item.isPrivate ? ', 비공개' : ''}`}${unreadText}${mentionText}`}
          onClick={() => openChannel(item.id)}
        >
          {item.kind === 'dm' && user ? (
            <TcAvatar userId={user.id} className="team-chat-mini-avatar team-chat-nav-avatar" />
          ) : (
            <span className="team-chat-nav-glyph" aria-hidden="true">
              {item.isPrivate ? <Icon name="lock" size={14} /> : '#'}
            </span>
          )}
          <span className="team-chat-nav-name">{item.name}</span>
          {item.mentions > 0 ? (
            <span key={`m${item.mentions}`} className="team-chat-nav-badge" data-kind="mention" aria-hidden="true">
              @{item.mentions}
            </span>
          ) : item.unread > 0 && !item.muted ? (
            <span className="team-chat-nav-badge" aria-hidden="true">
              <SlidingNumber value={item.unread} />
            </span>
          ) : null}
        </button>
      </li>
    );
  };

  const section = (kind: 'channels' | 'dms', title: string, items: TcChannel[], addLabel: string, onAdd: () => void) => {
    const open = !collapsed[kind] || Boolean(filterText);
    const shown = open ? items : items.filter((item) => item.id === activeId || (item.unread > 0 && !item.muted));
    const unreadTotal = items.reduce((sum, item) => sum + (item.muted ? 0 : item.unread), 0);
    return (
      <section className="team-chat-section" aria-labelledby={`${baseId}-${kind}`}>
        <div className="team-chat-section-head">
          <button
            type="button"
            id={`${baseId}-${kind}`}
            className="team-chat-section-toggle"
            aria-expanded={open}
            onClick={() => setCollapsed((current) => ({ ...current, [kind]: !current[kind] }))}
          >
            <Icon name="chevron-right" size={14} aria-hidden="true" className="team-chat-section-chevron" />
            {title}
            {!open && unreadTotal > 0 && <span className="team-chat-section-dot" aria-label={`읽지 않은 메시지 ${unreadTotal}개`} />}
          </button>
          <Tooltip content={addLabel} placement="left">
            <Button variant="ghost" size="xs" shape="square" aria-label={addLabel} onClick={onAdd}>
              <Icon name="plus" size={14} />
            </Button>
          </Tooltip>
        </div>
        {shown.length ? (
          <Highlight mode="hover" itemSelector=".team-chat-nav-item" activeSelector='[aria-current="page"]' className="team-chat-nav-highlight">
            <ul className="team-chat-nav-list">{shown.map(channelItem)}</ul>
          </Highlight>
        ) : filterText ? (
          <p className="team-chat-nav-empty">일치하는 항목이 없습니다</p>
        ) : null}
      </section>
    );
  };

  const me = tcUser(TC_ME);
  const rail = (
    <nav className="team-chat-rail" aria-label="워크스페이스">
      <ul>
        {tcWorkspaces.map((item) => {
          const unread = channels.some((ch) => ch.workspace === item.id && ch.unread > 0 && !ch.muted);
          const active = item.id === workspace;
          return (
            <li key={item.id}>
              <Tooltip content={item.name} placement="right">
                <button
                  type="button"
                  className="team-chat-ws"
                  aria-current={active ? 'true' : undefined}
                  aria-label={`${item.name} 워크스페이스${unread && !active ? ', 읽지 않은 메시지 있음' : ''}`}
                  onClick={() => switchWorkspace(item.id)}
                >
                  <span className="team-chat-ws-tile" aria-hidden="true">
                    {item.initials}
                  </span>
                  {unread && !active && <span className="team-chat-ws-dot" aria-hidden="true" />}
                </button>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      <div className="team-chat-rail-foot">
        <Dropdown
          placement="top"
          size="sm"
          menuClassName="team-chat-status-menu"
          trigger={
            <span role="button" tabIndex={0} className="team-chat-me" aria-haspopup="menu" aria-label={`내 상태: ${statusLabel(myStatus)}`}>
              <Avatar
                size="xs"
                initials={me.initials}
                color={me.color}
                status={myStatus === 'online' ? 'online' : 'offline'}
                className="team-chat-me-avatar"
                data-presence={myStatus}
              />
            </span>
          }
          items={[
            { key: 'title', type: 'title', label: `${me.name} · ${me.title}` },
            { key: 'online', label: '온라인', icon: <span className="team-chat-status-swatch" data-status="online" />, active: myStatus === 'online', onClick: () => setMyStatus('online') },
            { key: 'away', label: '자리 비움', icon: <span className="team-chat-status-swatch" data-status="away" />, active: myStatus === 'away', onClick: () => setMyStatus('away') },
          ]}
        />
      </div>
    </nav>
  );

  const sidebar = (
    <nav id={`${baseId}-nav`} className="team-chat-sidebar" aria-label="채널과 다이렉트 메시지">
      <header className="team-chat-sidebar-head">
        <strong>{tcWorkspaces.find((item) => item.id === workspace)?.name}</strong>
        {narrow && (
          <Button
            variant="ghost"
            size="sm"
            shape="square"
            aria-label="메뉴 닫기"
            onClick={() => {
              setDrawerOpen(false);
              menuButton.current?.focus();
            }}
          >
            <Icon name="x" size={18} />
          </Button>
        )}
      </header>
      <Input
        size="sm"
        type="search"
        value={sidebarFilter}
        aria-label="채널·사람 찾기"
        placeholder="채널·사람 찾기"
        leftIcon={<Icon name="search" size={16} />}
        onChange={(event) => setSidebarFilter(event.target.value)}
      />
      <div className="team-chat-sidebar-scroll">
        {section('channels', '채널', filtered('channel'), '채널 만들기', () => setCreateOpen(true))}
        {filtered('dm').length > 0 || !filterText
          ? section('dms', '다이렉트 메시지', filtered('dm'), '새 메시지', () => setSidebarFilter(''))
          : null}
      </div>
    </nav>
  );

  const navigation = (
    <div
      className="team-chat-nav"
      {...(narrow ? { role: 'dialog', 'aria-modal': true, 'aria-label': '워크스페이스와 채널' } : {})}
      onKeyDown={(event) => {
        if (narrow && event.key === 'Escape') {
          event.stopPropagation();
          setDrawerOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      {rail}
      {sidebar}
    </div>
  );

  /* ---- render: thread ---- */
  const threadPanel = thread && threadParent && threadChannel && (
    <aside
      className="team-chat-thread"
      aria-labelledby={`${baseId}-thread-title`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation();
          closeThread();
        }
      }}
    >
      <header className="team-chat-thread-head">
        <div>
          <h3 id={`${baseId}-thread-title`}>스레드</h3>
          <span>{threadChannel.kind === 'dm' ? threadChannel.name : `# ${threadChannel.name}`}</span>
        </div>
        <Button variant="ghost" size="sm" shape="square" aria-label="스레드 닫기" onClick={closeThread}>
          <Icon name="x" size={18} />
        </Button>
      </header>
      <div className="team-chat-thread-scroll">
        <TcMessageRow
          message={threadParent}
          compact={false}
          query=""
          now={now}
          flash={false}
          inThread
          onReact={(message, icon) => react(thread.channelId, message, icon)}
        />
        <div className="team-chat-thread-count" role="separator">
          <span>답글 {threadParent.replies.length}개</span>
        </div>
        <ol className="team-chat-thread-replies" aria-label="답글">
          {threadParent.replies.map((reply, index) => {
            const previous = threadParent.replies[index - 1];
            return (
              <li key={reply.id}>
                <TcMessageRow
                  message={reply}
                  compact={Boolean(previous && previous.author === reply.author && reply.at - previous.at < GROUP_GAP)}
                  query=""
                  now={now}
                  flash={false}
                  inThread
                  onReact={(message, icon) => react(thread.channelId, message, icon, threadParent.id)}
                />
              </li>
            );
          })}
        </ol>
      </div>
      <div className="team-chat-typing" aria-hidden={!typingThread}>
        {typingThread && (
          <>
            <span className="team-chat-typing-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <ShimmeringText>{typingThread.name} 님이 입력 중</ShimmeringText>
          </>
        )}
      </div>
      <TcComposer
        ref={threadComposer}
        thread
        label="스레드에 답글 쓰기"
        placeholder="답글 쓰기…"
        members={threadChannel.members}
        draft={threadDrafts[thread.messageId] ?? ''}
        onDraft={(value) => setThreadDrafts((current) => ({ ...current, [thread.messageId]: value }))}
        onSend={sendThread}
        onAnnounce={setAnnouncement}
      />
    </aside>
  );

  /* ---- render ---- */
  const members = channel.members.map((id) => tcUser(id));
  const onlineCount = members.filter((user) => user.status === 'online').length;

  return (
    <div ref={root} className="team-chat" data-narrow={narrow || undefined} data-thread={thread ? true : undefined}>
      <Drawer
        className="team-chat-drawer"
        open={narrow && drawerOpen}
        onOpenChange={setDrawerOpen}
        sidebar={narrow ? navigation : null}
        sidebarClassName="team-chat-drawer-panel"
      >
        <div className="team-chat-shell">
          {!narrow && navigation}
          <div className="team-chat-main" {...(narrow && drawerOpen ? { inert: '' } : {})}>
            <section className="team-chat-conversation" aria-labelledby={`${baseId}-title`}>
              <header className="team-chat-header">
                {narrow && (
                  <Button
                    ref={menuButton}
                    variant="ghost"
                    size="sm"
                    shape="square"
                    aria-label="채널 목록 열기"
                    aria-expanded={drawerOpen}
                    onClick={() => setDrawerOpen(true)}
                    className="team-chat-menu-button"
                  >
                    <Icon name="menu" size={18} />
                    {channels.some((item) => item.id !== activeId && item.unread > 0 && !item.muted) && (
                      <span className="team-chat-menu-dot" aria-hidden="true" />
                    )}
                  </Button>
                )}
                <div className="team-chat-title">
                  <h2 id={`${baseId}-title`}>
                    {dmUser ? (
                      <TcAvatar userId={dmUser.id} className="team-chat-mini-avatar" />
                    ) : (
                      <span className="team-chat-title-glyph" aria-hidden="true">
                        {channel.isPrivate ? <Icon name="lock" size={16} /> : '#'}
                      </span>
                    )}
                    <span>{channel.name}</span>
                  </h2>
                  <p className="team-chat-topic">
                    {dmUser ? `${dmUser.title} · ${statusLabel(dmUser.status)}` : channel.topic}
                  </p>
                </div>
                <div className="team-chat-header-actions">
                  {channel.kind === 'channel' && (
                    <Dropdown
                      align="end"
                      size="sm"
                      menuClassName="team-chat-members-menu"
                      trigger={
                        <span
                          role="button"
                          tabIndex={0}
                          className="team-chat-members"
                          aria-haspopup="menu"
                          aria-label={`멤버 ${members.length}명, ${onlineCount}명 접속 중`}
                        >
                          <AvatarGroup size="xs" max={3}>
                            {members.map((user) => (
                              <Avatar key={user.id} initials={user.initials} color={user.color} />
                            ))}
                          </AvatarGroup>
                          <span className="team-chat-members-count">{members.length}</span>
                        </span>
                      }
                      items={[
                        { key: 'title', type: 'title', label: `멤버 ${members.length}명 · ${onlineCount}명 접속 중` },
                        ...members.map((user) => ({
                          key: user.id,
                          icon: <span className="team-chat-status-swatch" data-status={user.status} />,
                          label: (
                            <span className="team-chat-member-item">
                              {user.name}
                              {user.id === TC_ME ? ' (나)' : ''}
                              <small>{user.title}</small>
                            </span>
                          ),
                          onClick: () => {
                            const dm = channels.find((item) => item.kind === 'dm' && item.user === user.id);
                            if (dm) openChannel(dm.id);
                          },
                          disabled: user.id === TC_ME || !channels.some((item) => item.kind === 'dm' && item.user === user.id),
                        })),
                      ]}
                    />
                  )}
                  <Dropdown
                    align="end"
                    size="sm"
                    menuClassName="team-chat-pinned-menu"
                    trigger={
                      <span
                        role="button"
                        tabIndex={0}
                        className="team-chat-icon-button"
                        aria-haspopup="menu"
                        aria-label={`고정된 메시지 ${pinned.length}개`}
                        title="고정된 메시지"
                      >
                        <Icon name="bookmark" size={16} aria-hidden="true" />
                        {pinned.length > 0 && <span className="team-chat-icon-count">{pinned.length}</span>}
                      </span>
                    }
                    items={
                      pinned.length
                        ? [
                            { key: 'title', type: 'title', label: '고정된 메시지' },
                            ...pinned.map((message) => ({
                              key: message.id,
                              label: (
                                <span className="team-chat-pinned-item">
                                  <strong>{tcUser(message.author).name}</strong>
                                  <span>{message.text.replace(/[*_`~]|```/g, '').slice(0, 60)}</span>
                                </span>
                              ),
                              onClick: () => jumpTo(message.id),
                            })),
                          ]
                        : [{ key: 'empty', label: '고정된 메시지가 없습니다', disabled: true }]
                    }
                  />
                  <div className="team-chat-search" data-open={searchOpen || undefined}>
                    <Input
                      ref={searchInput}
                      size="sm"
                      type="search"
                      value={query}
                      aria-label={`${channelLabel}에서 검색`}
                      placeholder="이 대화에서 검색"
                      leftIcon={<Icon name="search" size={16} />}
                      onChange={(event) => setQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          event.stopPropagation();
                          setQuery('');
                          setSearchOpen(false);
                        }
                      }}
                    />
                  </div>
                  <Button
                    variant={searchOpen ? 'soft' : 'ghost'}
                    size="sm"
                    shape="square"
                    className="team-chat-search-toggle"
                    aria-label="검색"
                    aria-pressed={searchOpen}
                    onClick={() => {
                      setSearchOpen(!searchOpen);
                      if (searchOpen) setQuery('');
                    }}
                  >
                    <Icon name="search" size={16} />
                  </Button>
                </div>
              </header>

              {needle && (
                <div className="team-chat-search-bar" role="status">
                  <span>
                    ‘{query.trim()}’ 검색 결과 <strong>{visible.length}개</strong>
                  </span>
                  <Button size="xs" variant="ghost" onClick={() => setQuery('')}>
                    지우기
                  </Button>
                </div>
              )}

              <div className="team-chat-viewport">
              <div
                ref={scroller}
                className="team-chat-scroll"
                onScroll={(event) => {
                  const element = event.currentTarget;
                  const bottom = element.scrollHeight - element.scrollTop - element.clientHeight < 48;
                  atBottomRef.current = bottom;
                  if (bottom !== atBottom) setAtBottom(bottom);
                  if (bottom && newCount) setNewCount(0);
                }}
              >
                <div key={activeId} className="team-chat-log">
                  {!needle && (
                    <div className="team-chat-intro">
                      {dmUser ? (
                        <>
                          <TcAvatar userId={dmUser.id} size="sm" />
                          <h3>{dmUser.name}</h3>
                          <p>
                            {dmUser.title} · {statusLabel(dmUser.status)}. {dmUser.name} 님과 나눈 대화의 시작입니다.
                          </p>
                        </>
                      ) : (
                        <>
                          <span className="team-chat-intro-mark" aria-hidden="true">
                            {channel.isPrivate ? <Icon name="lock" size={22} /> : '#'}
                          </span>
                          <h3>{channel.name}</h3>
                          <p>
                            {channel.created}에 만든 {channel.isPrivate ? '비공개 ' : ''}채널입니다. {channel.topic}
                          </p>
                        </>
                      )}
                      {list.length === 0 && (
                        <div className="team-chat-empty">
                          <p>아직 메시지가 없습니다. 첫 인사를 남겨 보세요.</p>
                          <div>
                            {['안녕하세요! 오늘부터 함께해요.', '질문이 있어요.'].map((text) => (
                              <Button
                                key={text}
                                size="xs"
                                variant="outline"
                                onClick={() => {
                                  setDrafts((current) => ({ ...current, [activeId]: text }));
                                  composer.current?.focus();
                                }}
                              >
                                {text}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {needle && visible.length === 0 && (
                    <div className="team-chat-empty team-chat-empty-search">
                      <Icon name="search" size={22} aria-hidden="true" />
                      <p>‘{query.trim()}’와 일치하는 메시지가 없습니다.</p>
                    </div>
                  )}
                  {groups.map((group) => (
                    <section key={group.key} className="team-chat-day-group" aria-label={group.label}>
                      <h3 className="team-chat-day">
                        <span>{group.label}</span>
                      </h3>
                      <ol className="team-chat-messages">
                        {group.items.map(({ message, compact, unread }) => (
                          <li key={message.id}>
                            {unread && (
                              <div className="team-chat-unread" role="separator" aria-label="여기부터 새 메시지">
                                <span>새 메시지</span>
                              </div>
                            )}
                            <TcMessageRow
                              message={message}
                              compact={compact}
                              query={query}
                              now={now}
                              flash={flashId === message.id}
                              onReact={(target, icon) => react(activeId, target, icon)}
                              onOpenThread={(target, trigger) => openThread(activeId, target, trigger)}
                              onTogglePin={togglePin}
                            />
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                </div>
              </div>

              {(!atBottom || newCount > 0) && !needle && (
                <Button
                  size="sm"
                  color={newCount ? 'primary' : undefined}
                  variant={newCount ? 'solid' : 'surface'}
                  className="team-chat-jump"
                  rightIcon={<Icon name="chevrons-down" size={16} />}
                  onClick={scrollToBottom}
                >
                  {newCount ? `새 메시지 ${newCount}개` : '최근 메시지로'}
                </Button>
              )}
              </div>

              <div className="team-chat-typing" aria-hidden={!typingHere}>
                {typingHere && (
                  <>
                    <span className="team-chat-typing-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <ShimmeringText>{typingHere.name} 님이 입력 중</ShimmeringText>
                  </>
                )}
              </div>
              <TcComposer
                ref={composer}
                label={`${channelLabel}에 메시지 보내기`}
                placeholder={`${channelLabel}에 메시지 보내기`}
                members={channel.members}
                draft={drafts[activeId] ?? ''}
                onDraft={(value) => setDrafts((current) => ({ ...current, [activeId]: value }))}
                onSend={(text, file) => send(text, file)}
                onAnnounce={setAnnouncement}
              />
            </section>
            {threadPanel}
          </div>
        </div>
      </Drawer>

      <Modal
        open={createOpen}
        size="sm"
        title="채널 만들기"
        onClose={() => {
          setCreateOpen(false);
          setNewError('');
        }}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              취소
            </Button>
            <Button color="primary" onClick={createChannel}>
              만들기
            </Button>
          </>
        }
      >
        <form
          className="team-chat-create"
          onSubmit={(event) => {
            event.preventDefault();
            createChannel();
          }}
        >
          <label htmlFor={`${baseId}-new`}>이름</label>
          <Input
            id={`${baseId}-new`}
            value={newName}
            placeholder="예: 디자인-리뷰"
            leftIcon={<span className="team-chat-create-hash">#</span>}
            color={newError ? 'error' : undefined}
            aria-invalid={Boolean(newError)}
            aria-describedby={newError ? `${baseId}-new-error` : `${baseId}-new-hint`}
            onChange={(event) => {
              setNewName(event.target.value);
              setNewError('');
            }}
          />
          {newError ? (
            <p id={`${baseId}-new-error`} className="team-chat-create-error" role="alert">
              {newError}
            </p>
          ) : (
            <p id={`${baseId}-new-hint`} className="team-chat-create-hint">
              띄어쓰기는 하이픈(-)으로 바뀝니다.
            </p>
          )}
          <Toggle
            size="sm"
            label="비공개 채널 — 초대한 사람만 볼 수 있습니다"
            checked={newPrivate}
            onChange={(event) => setNewPrivate(event.target.checked)}
          />
        </form>
      </Modal>

      <p className="nw-sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
