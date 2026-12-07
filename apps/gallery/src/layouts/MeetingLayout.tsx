import './meeting.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Dropdown,
  EmptyState,
  Icon,
  Indicator,
  Join,
  Modal,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Rating,
  ShortcutList,
  Status,
  Swap,
  Tooltip,
  TooltipShortcut,
} from '@neowave/core';
import { DEFAULT_DEVICE_SETTINGS, DeviceCheckModule, type DeviceSettings } from '../modules/DeviceCheckModule';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { newId } from '../shared/ids';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { duration, durationText, useNow } from '../shared/time';
import { notify } from '../shared/toast';
import {
  CAPTIONS,
  CHAT_REPLIES,
  DEMO_CHAT,
  DEMO_PEOPLE,
  LATE_JOINER,
  ME,
  MEETING_TITLE,
  REACTIONS,
  nextSpeaker,
  type ChatLine,
  type Person,
} from './meeting-model';
import { MeetingPanel, type PanelTab } from './meeting-panel';
import { MeetingStage, type FloatingReaction, type StagePerson } from './meeting-stage';

type Phase = 'lobby' | 'call' | 'ended';

const NAMES = new Map([...DEMO_PEOPLE, LATE_JOINER].map((person) => [person.id, person.name]));
const GENERIC_CAPTIONS = ['네, 맞아요.', '좋은 의견이에요.', '그 부분은 제가 확인해 볼게요.'];
const INVITE_LINK = 'https://meet.example.com/weekly-product';

const SHORTCUTS = [
  {
    title: '회의',
    items: [
      { label: '마이크 켜고 끄기', keys: [['M']] },
      { label: '카메라 켜고 끄기', keys: [['V']] },
      { label: '손 들기 · 내리기', keys: [['H']] },
      { label: '격자 · 발표자 보기', keys: [['G']] },
    ],
  },
  {
    title: '패널',
    items: [
      { label: '참여자', keys: [['P']] },
      { label: '채팅', keys: [['C']] },
      { label: '패널 닫기(좁은 화면)', keys: [['Esc']] },
      { label: '단축키 보기', keys: [['?']] },
    ],
  },
];

/** 아이콘 버튼 + 이름 · 단축키 툴팁 */
function Control({
  label,
  keys,
  children,
}: {
  label: string;
  keys?: string[];
  children: ReactNode;
}) {
  return <Tooltip content={keys ? <TooltipShortcut label={label} keys={keys} /> : label}>{children}</Tooltip>;
}

/**
 * 화상 회의 — 들어가기 전 기기 확인(NW-M-DEVICE-CHECK) → 회의 → 끝.
 * 격자 · 발표자 보기, 말하는 사람 테두리, 고정, 화면 공유(가짜 발표 자료), 반응, 손 들기(순서대로), 자막, 녹화,
 * 참여자(주최자: 마이크 끄기 · 모두 음소거 · 내보내기) · 채팅 패널, 단축키. 좁으면 패널이 무대 위에 겹친다.
 * 카메라 · 마이크를 실제로 열지 않고, 다른 참여자 · 말하기 · 자막 · 채팅 답장은 시간에 따라 흉내 낸다.
 */
export function MeetingLayout() {
  const [phase, setPhase] = useState<Phase>('lobby');
  const [me, setMe] = useState<DeviceSettings>(DEFAULT_DEVICE_SETTINGS);
  const [myHand, setMyHand] = useState<number | null>(null);
  const [others, setOthers] = useState<Person[]>(DEMO_PEOPLE);
  const [view, setView] = useState<'grid' | 'speaker'>('grid');
  const [pinned, setPinned] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [panel, setPanel] = useState<PanelTab | null>(null);
  const [chat, setChat] = useState<ChatLine[]>(() => DEMO_CHAT(Date.now()));
  const [unread, setUnread] = useState(0);
  const [captions, setCaptions] = useState(false);
  const [recording, setRecording] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [speaking, setSpeaking] = useState<string | null>('jihun');
  const [captionTurn, setCaptionTurn] = useState(0);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [removing, setRemoving] = useState<Person | null>(null);
  const [ended, setEnded] = useState<{ seconds: number; people: number; forAll: boolean } | null>(null);
  const [rating, setRating] = useState(0);
  const [announcement, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const micRef = useRef<HTMLButtonElement>(null);
  const rejoinRef = useRef<HTMLButtonElement>(null);
  const handSeq = useRef(0);
  const replyTurn = useRef(0);
  const timers = useRef<number[]>([]);
  const width = useElementWidth(rootRef);
  const narrow = width < 760;
  const tiny = width < 480;
  const now = useNow(1000, phase === 'call');

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const mePerson: StagePerson = {
    id: ME,
    name: me.name || '나',
    tone: 2,
    mic: me.micOn,
    cam: me.cameraOn,
    hand: myHand,
    host: true,
    blur: me.blur,
  };
  const everyone: StagePerson[] = [mePerson, ...others];
  const everyoneRef = useRef(everyone);
  everyoneRef.current = everyone;
  const nameOf = (id: string) => (id === ME ? me.name || '나' : (NAMES.get(id) ?? '참여자'));

  const panelRef = useRef(panel);
  panelRef.current = panel;
  const addLine = (line: ChatLine) => {
    setChat((current) => [...current, line]);
    if (line.kind === 'message' && line.from !== ME && panelRef.current !== 'chat') setUnread((count) => count + 1);
  };
  const system = (text: string) => addLine({ id: newId('sys'), kind: 'system', text, at: Date.now() });

  // ---- 회의 흉내: 말하는 사람이 바뀌고, 한 명이 늦게 들어오고, 한 명이 손을 든다 ----------------------
  useEffect(() => {
    if (phase !== 'call') return undefined;
    const turn = window.setInterval(() => {
      setSpeaking((current) => nextSpeaker(everyoneRef.current, current));
      setCaptionTurn((count) => count + 1);
    }, 3200);
    const join = window.setTimeout(() => {
      setOthers((current) => (current.some((person) => person.id === LATE_JOINER.id) ? current : [...current, LATE_JOINER]));
      system(`${LATE_JOINER.name} 님이 들어왔습니다.`);
      announce(`${LATE_JOINER.name} 님이 들어왔습니다.`);
    }, 9000);
    const hand = window.setTimeout(() => {
      handSeq.current += 1;
      const order = handSeq.current;
      setOthers((current) => current.map((person) => (person.id === 'seoyeon' ? { ...person, hand: order } : person)));
      announce('박서연 님이 손을 들었습니다.');
    }, 14000);
    return () => {
      window.clearInterval(turn);
      window.clearTimeout(join);
      window.clearTimeout(hand);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ---- 들어가기 · 나가기 --------------------------------------------------------------------
  const join = (settings: DeviceSettings) => {
    setMe(settings);
    setStartedAt(Date.now());
    setPhase('call');
    system(`${settings.name} 님이 들어왔습니다.`);
    announce(`${MEETING_TITLE}에 참여했습니다. 참여자 ${everyone.length}명. 단축키는 물음표 키.`);
    requestAnimationFrame(() => micRef.current?.focus());
  };

  const leave = (forAll: boolean) => {
    setLeaving(false);
    setEnded({ seconds: (Date.now() - startedAt) / 1000, people: everyone.length, forAll });
    setPhase('ended');
    setPanel(null);
    setSharing(false);
    setRecording(null);
    setPinned(null);
    setReactions([]);
    setRating(0);
    announce(forAll ? '모두에게 회의를 끝냈습니다.' : '회의에서 나왔습니다.');
    requestAnimationFrame(() => rejoinRef.current?.focus());
  };

  const rejoin = () => {
    setOthers(DEMO_PEOPLE);
    setChat(DEMO_CHAT(Date.now()));
    setUnread(0);
    setMyHand(null);
    setSpeaking('jihun');
    setCaptions(false);
    setView('grid');
    setPhase('lobby');
  };

  // ---- 내 기기 · 동작 -----------------------------------------------------------------------
  const toggleMic = () => {
    const next = !me.micOn;
    setMe((current) => ({ ...current, micOn: next }));
    announce(next ? '마이크를 켰습니다.' : '마이크를 껐습니다.');
  };
  const toggleCamera = () => {
    const next = !me.cameraOn;
    setMe((current) => ({ ...current, cameraOn: next }));
    announce(next ? '카메라를 켰습니다.' : '카메라를 껐습니다.');
  };
  const toggleHand = () => {
    if (myHand === null) {
      handSeq.current += 1;
      setMyHand(handSeq.current);
      announce('손을 들었습니다.');
    } else {
      setMyHand(null);
      announce('손을 내렸습니다.');
    }
  };
  const toggleShare = () => {
    const next = !sharing;
    setSharing(next);
    if (next) setPinned(null);
    system(next ? `${nameOf(ME)} 님이 화면 공유를 시작했습니다.` : `${nameOf(ME)} 님이 화면 공유를 멈췄습니다.`);
    announce(next ? '화면 공유를 시작했습니다. 발표자 보기로 바꿨습니다.' : '화면 공유를 멈췄습니다.');
  };
  const toggleCaptions = () => {
    const next = !captions;
    setCaptions(next);
    announce(next ? '자막을 켰습니다.' : '자막을 껐습니다.');
  };
  const toggleRecording = () => {
    if (recording === null) {
      setRecording(Date.now());
      system('녹화를 시작했습니다. 모든 참여자에게 알렸습니다.');
      notify.info('녹화를 시작했어요.');
    } else {
      const seconds = (Date.now() - recording) / 1000;
      setRecording(null);
      system(`녹화를 마쳤습니다 (${durationText(seconds, { precise: true })}).`);
      notify.success('녹화 파일을 저장했어요.');
    }
  };
  /** 실제로 보이는 보기 — 공유 중이거나 누군가를 고정하면 발표자 보기 */
  const speakerView = view === 'speaker' || sharing || pinned !== null;
  const showView = (next: 'grid' | 'speaker') => {
    if (next === 'grid' && sharing) {
      announce('화면을 공유하는 동안에는 발표자 보기로 보여요.');
      return;
    }
    setView(next);
    if (next === 'grid') setPinned(null);
    announce(next === 'grid' ? '격자 보기' : '발표자 보기');
  };
  const toggleView = () => showView(speakerView ? 'grid' : 'speaker');
  const openPanel = (tab: PanelTab) => {
    setPanel((current) => (current === tab ? null : tab));
    if (tab === 'chat') setUnread(0);
  };
  const react = (emoji: string) => {
    const id = newId('react');
    setReactions((current) => [...current, { id, emoji, x: 0.06 + Math.random() * 0.3, by: '나' }]);
    later(() => setReactions((current) => current.filter((item) => item.id !== id)), 2600);
    announce(`${emoji} 반응을 보냈습니다.`);
  };
  const pin = (id: string | null) => {
    setPinned(id);
    if (id) setSharing(false);
    announce(id ? `${nameOf(id)} 님을 크게 고정했습니다.` : '고정을 풀었습니다.');
  };

  // ---- 주최자 동작 ---------------------------------------------------------------------------
  const mute = (id: string) => {
    setOthers((current) => current.map((person) => (person.id === id ? { ...person, mic: false } : person)));
    system(`${nameOf(id)} 님의 마이크를 껐습니다.`);
    announce(`${nameOf(id)} 님의 마이크를 껐습니다.`);
  };
  const muteAll = () => {
    setOthers((current) => current.map((person) => ({ ...person, mic: false })));
    system('주최자가 모두의 마이크를 껐습니다.');
    announce('나를 뺀 모두의 마이크를 껐습니다.');
  };
  const lowerHand = (id: string) => {
    if (id === ME) setMyHand(null);
    else setOthers((current) => current.map((person) => (person.id === id ? { ...person, hand: null } : person)));
    announce(`${nameOf(id)} 님의 손을 내렸습니다.`);
  };
  const remove = (person: Person) => {
    setRemoving(null);
    setOthers((current) => current.filter((item) => item.id !== person.id));
    if (pinned === person.id) setPinned(null);
    if (speaking === person.id) setSpeaking(null);
    system(`${person.name} 님을 회의에서 내보냈습니다.`);
    announce(`${person.name} 님을 내보냈습니다.`);
  };

  const send = (text: string) => {
    addLine({ id: newId('msg'), kind: 'message', from: ME, text, at: Date.now() });
    const repliers = others.filter((person) => person.id !== ME);
    if (!repliers.length) return;
    const turn = replyTurn.current++;
    const from = repliers[turn % repliers.length];
    later(() => {
      addLine({ id: newId('msg'), kind: 'message', from: from.id, text: CHAT_REPLIES[turn % CHAT_REPLIES.length], at: Date.now() });
      if (panelRef.current !== 'chat') announce(`${from.name} 님의 새 메시지`);
    }, 1800);
  };

  // ---- 단축키 -------------------------------------------------------------------------------
  const keysRef = useRef<(event: KeyboardEvent) => void>(() => {});
  keysRef.current = (event: KeyboardEvent) => {
    if (phase !== 'call' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const actions: Record<string, () => void> = {
      m: toggleMic,
      v: toggleCamera,
      h: toggleHand,
      g: toggleView,
      p: () => openPanel('people'),
      c: () => openPanel('chat'),
      '?': () => setHelpOpen(true),
      Escape: () => (narrow && panel ? setPanel(null) : undefined),
    };
    const action = actions[key];
    if (!action || (key === 'Escape' && !(narrow && panel))) return;
    event.preventDefault();
    action();
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keysRef.current(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- 화면 --------------------------------------------------------------------------------
  const elapsed = startedAt ? (now - startedAt) / 1000 : 0;
  const captionLines = speaking ? (CAPTIONS[speaking] ?? GENERIC_CAPTIONS) : null;
  const caption =
    captions && speaking && captionLines
      ? { name: nameOf(speaking), text: captionLines[captionTurn % captionLines.length] }
      : null;

  if (phase === 'lobby') {
    return (
      <div ref={rootRef} className="meeting" data-phase="lobby">
        <div className="meeting-lobby">
          <div className="meeting-lobby-card">
            <DeviceCheckModule
              mode="join"
              meetingTitle={MEETING_TITLE}
              attendees={DEMO_PEOPLE.map((person) => person.name)}
              defaultSettings={me}
              tone={2}
              onSubmit={join}
            />
          </div>
        </div>
        <LiveRegion message={announcement} />
      </div>
    );
  }

  if (phase === 'ended' && ended) {
    return (
      <div ref={rootRef} className="meeting" data-phase="ended">
        <div className="meeting-ended">
          <EmptyState
            icon={<Icon name="phone-off" />}
            titleAs="h2"
            title={ended.forAll ? '모두에게 회의를 끝냈어요' : '회의에서 나왔어요'}
            description={`${MEETING_TITLE} · ${durationText(ended.seconds)} · ${ended.people}명 참여`}
            actions={
              <Button ref={rejoinRef} color="primary" onClick={rejoin}>
                {ended.forAll ? '새로 시작하기' : '다시 참여'}
              </Button>
            }
          />
          <div className="meeting-rate">
            <p id="meeting-rate-label" className="meeting-rate-label">
              통화 품질은 어땠나요?
            </p>
            <Rating value={rating} onChange={setRating} aria-labelledby="meeting-rate-label" />
            {rating > 0 && (
              <p className="module-small" role="status">
                의견 감사합니다. 더 나은 통화를 만드는 데 쓸게요.
              </p>
            )}
          </div>
        </div>
        <LiveRegion message={announcement} />
      </div>
    );
  }

  const peopleCount = everyone.length;
  const moreItems = [
    {
      key: 'record',
      label: recording === null ? '녹화 시작' : '녹화 중지',
      icon: <Icon name="circle-dot" size={14} />,
      onClick: toggleRecording,
    },
    ...(tiny
      ? [
          { key: 'share', label: sharing ? '화면 공유 중지' : '화면 공유', icon: <Icon name="monitor-up" size={14} />, onClick: toggleShare },
          { key: 'captions', label: captions ? '자막 끄기' : '자막 켜기', icon: <Icon name="captions" size={14} />, onClick: toggleCaptions },
        ]
      : []),
    { key: 'view', label: speakerView ? '격자 보기' : '발표자 보기', icon: <Icon name={speakerView ? 'layout-grid' : 'presentation'} size={14} />, disabled: sharing && speakerView, onClick: toggleView },
    { key: 'divider', type: 'divider' as const },
    { key: 'settings', label: '기기 설정', icon: <Icon name="settings" size={14} />, onClick: () => setSettingsOpen(true) },
    { key: 'help', label: '단축키', icon: <Icon name="info" size={14} />, onClick: () => setHelpOpen(true) },
  ];

  return (
    <div ref={rootRef} className="meeting" data-phase="call" data-narrow={narrow || undefined}>
      <header className="meeting-bar">
        <div className="meeting-bar-title">
          <h2 className="meeting-title">{MEETING_TITLE}</h2>
          <span className="meeting-bar-time">
            <time aria-label={`진행 ${durationText(elapsed, { precise: true })}`}>{duration(elapsed)}</time>
          </span>
          {recording !== null && (
            <Badge color="error" variant="soft" className="meeting-recording">
              <Status color="error" size="xs" pulse aria-hidden="true" />
              녹화 중 {duration((now - recording) / 1000)}
            </Badge>
          )}
        </div>
        <Join segmented role="group" aria-label="보기 방식" className="meeting-view">
          <Button size="sm" aria-pressed={!speakerView} disabled={sharing} onClick={() => showView('grid')}>
            <Icon name="layout-grid" size={14} />
            <span className="meeting-view-label">격자</span>
          </Button>
          <Button size="sm" aria-pressed={speakerView} onClick={() => showView('speaker')}>
            <Icon name="presentation" size={14} />
            <span className="meeting-view-label">발표자</span>
          </Button>
        </Join>
      </header>

      <div className="meeting-body">
        <MeetingStage
          people={everyone}
          view={view}
          narrow={narrow}
          pinned={pinned}
          speaking={speaking}
          sharing={sharing}
          reactions={reactions}
          caption={caption}
          onPin={pin}
          onStopShare={toggleShare}
        />
        {panel && (
          <MeetingPanel
            tab={panel}
            onTab={(tab) => {
              setPanel(tab);
              if (tab === 'chat') setUnread(0);
            }}
            onClose={() => setPanel(null)}
            people={everyone}
            chat={chat}
            unread={unread}
            nameOf={nameOf}
            onSend={send}
            onMute={mute}
            onMuteAll={muteAll}
            onLowerHand={lowerHand}
            onPin={pin}
            onRemove={(id) => setRemoving(others.find((person) => person.id === id) ?? null)}
            onInvite={() => void copyWithToast(INVITE_LINK, { ok: '초대 링크를 복사했어요.' })}
          />
        )}
      </div>

      <div className="meeting-controls" role="group" aria-label="회의 도구">
        <div className="meeting-controls-side">
          <span>{MEETING_TITLE}</span>
        </div>
        <div className="meeting-controls-main">
          <Control label={me.micOn ? '마이크 끄기' : '마이크 켜기'} keys={['M']}>
            <Button
              ref={micRef}
              shape="circle"
              variant={me.micOn ? 'surface' : 'solid'}
              color={me.micOn ? undefined : 'error'}
              pressed={!me.micOn}
              aria-label="마이크 끄기"
              onClick={toggleMic}
            >
              <Swap interactive={false} checked={!me.micOn} on={<Icon name="mic-off" size={18} />} off={<Icon name="mic" size={18} />} />
            </Button>
          </Control>
          <Control label={me.cameraOn ? '카메라 끄기' : '카메라 켜기'} keys={['V']}>
            <Button
              shape="circle"
              variant={me.cameraOn ? 'surface' : 'solid'}
              color={me.cameraOn ? undefined : 'error'}
              pressed={!me.cameraOn}
              aria-label="카메라 끄기"
              onClick={toggleCamera}
            >
              <Swap interactive={false} checked={!me.cameraOn} on={<Icon name="video-off" size={18} />} off={<Icon name="video" size={18} />} />
            </Button>
          </Control>
          {!tiny && (
            <Control label={sharing ? '화면 공유 중지' : '화면 공유'}>
              <Button shape="circle" variant="surface" pressed={sharing} aria-label="화면 공유" onClick={toggleShare}>
                <Icon name="monitor-up" size={18} />
              </Button>
            </Control>
          )}
          <Popover>
            <PopoverTrigger render={<Button shape="circle" variant="surface" aria-label="반응 보내기" />}>
              <Icon name="smile-plus" size={18} />
            </PopoverTrigger>
            <PopoverContent size="auto" side="top" aria-label="반응">
              <div className="meeting-reaction-picker">
                {REACTIONS.map((emoji) => (
                  <PopoverClose
                    key={emoji}
                    render={<Button size="sm" variant="ghost" shape="square" />}
                    aria-label={`${emoji} 반응`}
                    onClick={() => react(emoji)}
                  >
                    {emoji}
                  </PopoverClose>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <Control label={myHand === null ? '손 들기' : '손 내리기'} keys={['H']}>
            <Button shape="circle" variant="surface" pressed={myHand !== null} aria-label="손 들기" onClick={toggleHand}>
              <Icon name="hand" size={18} />
            </Button>
          </Control>
          {!tiny && (
            <Control label={captions ? '자막 끄기' : '자막 켜기'}>
              <Button shape="circle" variant="surface" pressed={captions} aria-label="자막" onClick={toggleCaptions}>
                <Icon name="captions" size={18} />
              </Button>
            </Control>
          )}
          <Dropdown
            placement="top"
            align="center"
            size="sm"
            trigger={
              <Button shape="circle" variant="surface" aria-label="더 보기">
                <Icon name="ellipsis" size={18} />
              </Button>
            }
            items={moreItems}
          />
        </div>
        <div className="meeting-controls-side meeting-controls-end">
          <Control label="참여자" keys={['P']}>
            <Indicator item={<Badge size="sm" className="meeting-count">{peopleCount}</Badge>}>
              <Button shape="circle" variant="ghost" pressed={panel === 'people'} aria-label={`참여자 ${peopleCount}명`} onClick={() => openPanel('people')}>
                <Icon name="users" size={18} />
              </Button>
            </Indicator>
          </Control>
          <Control label="채팅" keys={['C']}>
            <Indicator item={unread > 0 ? <Badge size="sm" color="primary" className="meeting-count">{unread}</Badge> : undefined}>
              <Button
                shape="circle"
                variant="ghost"
                pressed={panel === 'chat'}
                aria-label={unread ? `채팅, 읽지 않은 메시지 ${unread}개` : '채팅'}
                onClick={() => openPanel('chat')}
              >
                <Icon name="message-circle" size={18} />
              </Button>
            </Indicator>
          </Control>
          <Button color="error" leftIcon={<Icon name="phone-off" size={16} />} onClick={() => setLeaving(true)} aria-label="나가기">
            <span className="meeting-leave-label">나가기</span>
          </Button>
        </div>
      </div>

      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        size="sm"
        title="회의에서 나갈까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setLeaving(false)}>
              취소
            </Button>
            <Button variant="surface" onClick={() => leave(false)}>
              나만 나가기
            </Button>
            <Button color="error" onClick={() => leave(true)}>
              모두에게 회의 종료
            </Button>
          </>
        }
      >
        <p className="module-muted">주최자라서 모두에게 회의를 끝낼 수도 있어요. 나만 나가면 회의는 계속됩니다.</p>
      </Modal>

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        size="sm"
        title={removing ? `${removing.name} 님을 내보낼까요?` : ''}
        footer={
          <>
            <Button variant="surface" onClick={() => setRemoving(null)}>
              취소
            </Button>
            <Button color="error" onClick={() => removing && remove(removing)}>
              내보내기
            </Button>
          </>
        }
      >
        <p className="module-muted">내보낸 사람은 초대 링크로 다시 들어올 수 있어요.</p>
      </Modal>

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} size="lg" title="기기 설정">
        {settingsOpen && (
          <DeviceCheckModule
            mode="settings"
            meetingTitle={MEETING_TITLE}
            defaultSettings={me}
            tone={2}
            onCancel={() => setSettingsOpen(false)}
            onSubmit={(settings) => {
              setMe((current) => ({ ...settings, name: current.name }));
              setSettingsOpen(false);
              announce('기기 설정을 저장했습니다.');
            }}
          />
        )}
      </Modal>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} size="sm" title="단축키">
        <ShortcutList size="sm" groups={SHORTCUTS} />
      </Modal>

      <LiveRegion message={announcement} />
    </div>
  );
}
