import './mail.css';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  Highlight,
  Icon,
  Input,
  Kbd,
  Select,
  Textarea,
  Tooltip,
  toast,
} from '@neowave/core';
import {
  FOLDERS,
  LABELS,
  ME,
  createMails,
  fullTimeLabel,
  timeLabel,
  type Mail,
  type MailFolder,
  type MailLabel,
} from './MailData';

/** React 18·19 어느 쪽에서도 inert가 걸리도록 속성 문자열 대신 DOM 프로퍼티로 건다 */
const inertWhen = (on: boolean) => (node: HTMLElement | null) => {
  if (node) node.inert = on;
};

const PAGE_SIZE = 20;
/** mail.css .mail-row: 퇴장(.12s) 뒤 높이 접기(--nw-transition-height .3s)가 끝난 다음에 행을 뺀다 */
const LEAVE_MS = 420;

type ReplyMode = 'reply' | 'forward';
interface Compose {
  open: boolean;
  minimized: boolean;
  to: string;
  subject: string;
  body: string;
}
const EMPTY_COMPOSE: Compose = { open: false, minimized: false, to: '', subject: '', body: '' };

const latest = (mail: Mail) => mail.thread[mail.thread.length - 1];
const inFolder = (mail: Mail, folder: MailFolder) =>
  folder === 'starred' ? mail.starred && mail.folder !== 'trash' && mail.folder !== 'spam' : mail.folder === folder;

/** 글자를 입력하는 중에는 한 글자 단축키를 받지 않는다 (체크박스·버튼에 포커스가 있을 때는 받는다) */
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !!target.closest(
    'textarea, select, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
  );

/** 단축키는 자판 배열과 상관없이 물리 키로 받는다 (한글 자판에서 j가 'ㅓ'로 들어와도 동작하게) */
const SHORTCUT: Record<string, 'j' | 'k' | 'e' | 'r' | 'c' | '/'> = {
  KeyJ: 'j',
  KeyK: 'k',
  KeyE: 'e',
  KeyR: 'r',
  KeyC: 'c',
  Slash: '/',
};

export function MailLayout() {
  const id = useId();
  const [mails, setMails] = useState(createMails);
  const [folder, setFolder] = useState<MailFolder>('inbox');
  const [label, setLabel] = useState<MailLabel | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>('mail-0');
  const [checked, setChecked] = useState<string[]>([]);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [view, setView] = useState<'list' | 'read'>('list');
  // 처음 열린 메일은 마지막 메시지가 펼쳐진 채로 시작한다
  const [expanded, setExpanded] = useState<string[]>(() => {
    const first = mails.find((mail) => mail.id === 'mail-0');
    return first ? [latest(first).id] : [];
  });
  const [reply, setReply] = useState<{ mode: ReplyMode; text: string } | null>(null);
  const [compose, setCompose] = useState<Compose>(EMPTY_COMPOSE);
  const [status, setStatus] = useState('');
  // 같은 문구가 이어지면 role=status가 다시 읽지 않으므로, 그때는 끝에 보이지 않는 공백을 번갈아 붙인다
  const announce = (message: string) => setStatus((current) => (current === message ? `${message}\u00a0` : message));
  // 별표 pop은 사용자가 누른 그 별에서만 (행이 다시 그려질 때마다 재생되지 않게)
  const [poppedStar, setPoppedStar] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const composeToRef = useRef<HTMLInputElement>(null);
  const readerRef = useRef<HTMLHeadingElement>(null);
  const replyButtonRef = useRef<HTMLElement>(null);
  /** 새 메일 창을 연 요소 — 닫으면 포커스를 돌려준다 */
  const composeOpenerRef = useRef<HTMLElement | null>(null);
  /** 보관·삭제 뒤 포커스를 옮길 메일 id (undefined = 할 일 없음) */
  const refocusRef = useRef<string | null | undefined>(undefined);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mails
      .filter((mail) => inFolder(mail, folder))
      .filter((mail) => !label || mail.labels.includes(label))
      .filter((mail) => {
        if (!q) return true;
        const last = latest(mail);
        return `${mail.subject} ${last.from} ${last.email} ${mail.thread.map((m) => m.body.join(' ')).join(' ')}`.toLowerCase().includes(q);
      })
      .sort((a, b) => latest(b).at - latest(a).at);
  }, [mails, folder, label, query]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageItems = visible.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const selected = mails.find((mail) => mail.id === selectedId) ?? null;
  const allChecked = pageItems.length > 0 && pageItems.every((mail) => checked.includes(mail.id));

  const counts = useMemo(() => {
    const result: Partial<Record<MailFolder, number>> = {};
    result.inbox = mails.filter((mail) => mail.folder === 'inbox' && mail.unread).length;
    result.spam = mails.filter((mail) => mail.folder === 'spam' && mail.unread).length;
    result.drafts = mails.filter((mail) => mail.folder === 'drafts').length;
    return result;
  }, [mails]);

  // 폴더·검색·라벨이 바뀌면 첫 페이지와 선택 해제
  useEffect(() => {
    setPage(0);
    setChecked([]);
  }, [folder, label, query]);

  // 보관·삭제로 포커스가 있던 행·읽기 창 버튼·선택 도구 막대가 사라지면 포커스가 body로 빠져 단축키가 끊긴다.
  // 그때만 선택된 메일의 행 → 읽기 창 제목 → 첫 행 → 검색창 순으로 보이는 곳에 옮긴다.
  useEffect(() => {
    const target = refocusRef.current;
    if (target === undefined) return;
    refocusRef.current = undefined;
    if (document.activeElement && document.activeElement !== document.body) return;
    [
      target ? document.getElementById(`${id}-row-${target}`) : null,
      readerRef.current,
      pageItems[0] ? document.getElementById(`${id}-row-${pageItems[0].id}`) : null,
      searchRef.current,
    ].some((element) => {
      element?.focus();
      return !!element && document.activeElement === element;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mails]);

  const open = (mail: Mail, focusReader = false) => {
    setSelectedId(mail.id);
    setExpanded([latest(mail).id]);
    setReply(null);
    setView('read');
    if (mail.unread) setMails((list) => list.map((m) => (m.id === mail.id ? { ...m, unread: false } : m)));
    if (focusReader) requestAnimationFrame(() => readerRef.current?.focus());
  };

  /** 목록에서 빠지는 동작(보관·삭제·스팸) — 행이 접힌 뒤 폴더를 바꾼다 */
  /** to가 null이면 영구 삭제(휴지통에서의 삭제) */
  const move = (ids: string[], to: Mail['folder'] | null, message: string) => {
    if (!ids.length) return;
    // 지금 보는 목록에서 실제로 빠지는 메일만 접는다 — 별표 보기에서 보관하면 목록에 남는다
    const gone = ids.filter((mailId) => {
      const mail = mails.find((m) => m.id === mailId);
      return !!mail && (to === null || !inFolder({ ...mail, folder: to }, folder));
    });
    const order = visible.map((mail) => mail.id);
    let target = selectedId;
    if (selectedId && gone.includes(selectedId)) {
      const next = order.slice(order.indexOf(selectedId) + 1).find((mailId) => !gone.includes(mailId));
      setSelectedId(next ?? null);
      if (next) {
        setExpanded([latest(mails.find((m) => m.id === next)!).id]);
        // 다음 메일이 저절로 열리므로 읽음으로 처리한다
        setMails((list) => list.map((m) => (m.id === next ? { ...m, unread: false } : m)));
      }
      else setView('list'); // 좁은 화면에서 빈 읽기 창에 갇히지 않게 (목록 버튼은 메일이 있을 때만 있다)
      setReply(null);
      target = next ?? null;
    }
    refocusRef.current = target;
    setLeaving((list) => [...list, ...gone]);
    window.setTimeout(() => {
      setMails((list) =>
        to === null ? list.filter((mail) => !ids.includes(mail.id)) : list.map((mail) => (ids.includes(mail.id) ? { ...mail, folder: to } : mail)),
      );
      setLeaving((list) => list.filter((mailId) => !gone.includes(mailId)));
      setChecked((list) => list.filter((mailId) => !ids.includes(mailId)));
      announce(message);
    }, LEAVE_MS);
  };

  const markRead = (ids: string[], unread: boolean) => {
    setMails((list) => list.map((mail) => (ids.includes(mail.id) ? { ...mail, unread } : mail)));
    announce(`${ids.length}통을 ${unread ? '읽지 않음' : '읽음'}으로 표시했습니다.`);
  };

  /** 삭제 — 휴지통에서는 영구 삭제, 그 밖에서는 휴지통으로 */
  const remove = (ids: string[]) =>
    folder === 'trash'
      ? move(ids, null, `${ids.length}통을 영구 삭제했습니다.`)
      : move(ids, 'trash', ids.length > 1 ? `${ids.length}통을 휴지통으로 옮겼습니다.` : '휴지통으로 옮겼습니다.');

  const toggleStar = (mailId: string) => {
    setPoppedStar(mailId);
    setMails((list) => list.map((mail) => (mail.id === mailId ? { ...mail, starred: !mail.starred } : mail)));
  };

  const startReply = (mode: ReplyMode) => {
    if (!selected) return;
    // r 단축키는 답장 창이 열려 있어도 불린다 — 쓰던 내용을 지우지 않고 포커스만 옮긴다
    setReply((current) => current ?? { mode, text: '' });
    requestAnimationFrame(() => replyRef.current?.focus());
  };

  /** 답장 창을 닫고 포커스를 답장 버튼으로 돌린다 — 창 안에 있던 포커스가 body로 빠지지 않게 */
  const closeReply = () => {
    setReply(null);
    requestAnimationFrame(() => replyButtonRef.current?.focus());
  };

  const sendReply = () => {
    if (!selected || !reply?.text.trim()) return;
    const last = latest(selected);
    const message = {
      id: `${selected.id}-r${Date.now()}`,
      from: ME.name,
      email: ME.email,
      to: reply.mode === 'reply' ? last.from : '받는 사람 미정',
      at: Date.now(),
      body: reply.text.trim().split('\n'),
    };
    setMails((list) => list.map((mail) => (mail.id === selected.id ? { ...mail, thread: [...mail.thread, message] } : mail)));
    setExpanded((list) => [...list, message.id]);
    closeReply();
    toast.success(reply.mode === 'reply' ? `${last.from}님께 답장을 보냈습니다.` : '전달했습니다.', { placement: 'bottom-start', autoClose: 2500 });
  };

  const openCompose = () => {
    if (!compose.open) composeOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setCompose((current) => ({ ...current, open: true, minimized: false }));
    requestAnimationFrame(() => composeToRef.current?.focus());
  };

  const closeCompose = (send: boolean) => {
    const hasContent = compose.to || compose.subject || compose.body;
    if (send || hasContent) {
      const mail: Mail = {
        id: `${send ? 'sent' : 'draft'}-${Date.now()}`,
        folder: send ? 'sent' : 'drafts',
        subject: compose.subject || '(제목 없음)',
        unread: false,
        starred: false,
        labels: [],
        thread: [{ id: `c${Date.now()}`, from: ME.name, email: ME.email, to: compose.to || '(받는 사람 없음)', at: Date.now(), body: compose.body ? compose.body.split('\n') : [''] }],
      };
      setMails((list) => [mail, ...list]);
      toast[send ? 'success' : 'info'](send ? '메일을 보냈습니다.' : '임시보관함에 저장했습니다.', { placement: 'bottom-start', autoClose: 2500 });
    }
    setCompose(EMPTY_COMPOSE);
    // 창 안의 닫기·보내기 버튼이 사라지므로 연 자리로 포커스를 돌린다
    requestAnimationFrame(() => composeOpenerRef.current?.focus());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey || typing(event.target)) return;
    const index = selectedId ? pageItems.findIndex((mail) => mail.id === selectedId) : -1;
    const key = SHORTCUT[event.code] ?? event.key.toLowerCase();
    if (key === 'j' || key === 'k') {
      event.preventDefault();
      const next = pageItems[key === 'j' ? Math.min(pageItems.length - 1, index + 1) : Math.max(0, index - 1)];
      if (next) {
        open(next);
        // 좁은 화면에서는 목록이 숨고 읽기 창만 보인다 — 숨은 행 대신 읽기 창 제목으로 보낸다
        const row = document.getElementById(`${id}-row-${next.id}`);
        if (row?.offsetParent) row.focus();
        else requestAnimationFrame(() => readerRef.current?.focus());
      }
    } else if (key === 'e' && selected && selected.folder !== 'archive') {
      event.preventDefault();
      move([selected.id], 'archive', `‘${selected.subject}’을(를) 보관했습니다.`);
    } else if (key === 'r' && selected) {
      event.preventDefault();
      startReply('reply');
    } else if (key === 'c') {
      event.preventDefault();
      openCompose();
    } else if (key === '/') {
      event.preventDefault();
      searchRef.current?.focus();
    }
  };

  const folderLabel = FOLDERS.find((f) => f.id === folder)?.label ?? '';
  const rangeLabel = visible.length
    ? `${safePage * PAGE_SIZE + 1}–${Math.min(visible.length, (safePage + 1) * PAGE_SIZE)} / ${visible.length}`
    : '0';

  return (
    <div className="mail-layout" data-view={view} onKeyDown={onKeyDown}>
      {/* ---- 폴더 레일 ---- */}
      <nav className="mail-rail" aria-label="메일함">
        <Button color="primary" className="mail-compose-button" leftIcon={<Icon name="pen-tool" size={16} />} onClick={openCompose}>
          <span className="mail-rail-text">새 메일</span>
        </Button>
        <ul className="mail-folders">
          {FOLDERS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="mail-folder"
                aria-current={folder === item.id && !label ? 'page' : undefined}
                onClick={() => {
                  setFolder(item.id);
                  setLabel(null);
                  setView('list');
                }}
              >
                <Icon name={item.icon} size={16} />
                <span className="mail-rail-text">{item.label}</span>
                {!!counts[item.id] && (
                  <>
                    <span className="mail-folder-count" aria-hidden="true">
                      {counts[item.id]}
                    </span>
                    <span className="mail-sr">, {item.id === 'drafts' ? '' : '읽지 않은 메일 '}{counts[item.id]}통</span>
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="mail-labels">
          <span className="mail-rail-heading mail-rail-text">라벨</span>
          <ul className="mail-folders">
            {LABELS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="mail-folder"
                  aria-current={label === item.id ? 'page' : undefined}
                  onClick={() => {
                    setLabel(label === item.id ? null : item.id);
                    setView('list');
                  }}
                >
                  <span className="mail-label-dot" data-label={item.id} aria-hidden="true" />
                  <span className="mail-rail-text">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* ---- 목록 ---- */}
      <section className="mail-list" aria-labelledby={`${id}-list-title`}>
        <header className="mail-list-head">
          <div className="mail-list-title-row">
            <h2 id={`${id}-list-title`} className="mail-list-title">
              {label ? LABELS.find((l) => l.id === label)?.label : folderLabel}
            </h2>
            <Select
              size="sm"
              className="mail-folder-select"
              aria-label="메일함 선택"
              value={folder}
              onChange={(event) => {
                setFolder(event.target.value as MailFolder);
                setLabel(null);
              }}
              options={FOLDERS.map((item) => ({ value: item.id, label: item.label }))}
            />
            <Button size="sm" variant="ghost" shape="circle" className="mail-compose-mini" aria-label="새 메일" onClick={openCompose}>
              <Icon name="pen-tool" size={16} />
            </Button>
          </div>
          <Input
            ref={searchRef}
            size="sm"
            type="search"
            className="module-fill"
            leftIcon={<Icon name="search" size={14} />}
            placeholder="메일 검색 ( / )"
            aria-label="메일 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="mail-toolbar">
            <Checkbox
              aria-label="이 페이지 모두 선택"
              checked={allChecked}
              indeterminate={!allChecked && pageItems.some((mail) => checked.includes(mail.id))}
              onChange={(event) =>
                setChecked(event.target.checked ? pageItems.map((mail) => mail.id) : [])
              }
            />
            {checked.length > 0 ? (
              <div className="mail-bulk" role="group" aria-label={`${checked.length}통 선택됨`}>
                <span className="mail-bulk-count">{checked.length}통 선택</span>
                <Tooltip content="보관">
                  <Button size="xs" variant="ghost" shape="circle" aria-label="선택한 메일 보관" onClick={() => move(checked, 'archive', `${checked.length}통을 보관했습니다.`)}>
                    <Icon name="box" size={15} />
                  </Button>
                </Tooltip>
                <Tooltip content="읽음으로 표시">
                  <Button size="xs" variant="ghost" shape="circle" aria-label="선택한 메일 읽음으로 표시" onClick={() => markRead(checked, false)}>
                    <Icon name="mail-check" size={15} />
                  </Button>
                </Tooltip>
                <Tooltip content="삭제">
                  <Button size="xs" variant="ghost" shape="circle" aria-label={folder === 'trash' ? '선택한 메일 영구 삭제' : '선택한 메일 삭제'} onClick={() => remove(checked)}>
                    <Icon name="trash-2" size={15} />
                  </Button>
                </Tooltip>
              </div>
            ) : (
              <span className="mail-range">{rangeLabel}</span>
            )}
            <div className="mail-pager">
              <Button size="xs" variant="ghost" shape="circle" aria-label="이전 페이지" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
                <Icon name="chevron-left" size={15} />
              </Button>
              <Button size="xs" variant="ghost" shape="circle" aria-label="다음 페이지" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>
                <Icon name="chevron-right" size={15} />
              </Button>
            </div>
          </div>
        </header>

        {pageItems.length ? (
          <Highlight mode="active" activeSelector="[data-active]" className="mail-rows">
            <ul className="mail-rows-list" aria-label={`${folderLabel} 메일`}>
              {pageItems.map((mail) => {
                const last = latest(mail);
                const first = mail.thread[0];
                const hasFiles = mail.thread.some((m) => m.attachments?.length);
                const active = mail.id === selectedId;
                return (
                  <li
                    key={mail.id}
                    className="mail-row"
                    data-active={active || undefined}
                    data-unread={mail.unread || undefined}
                    data-leaving={leaving.includes(mail.id) || undefined}
                  >
                    <Checkbox
                      size="sm"
                      aria-label={`${mail.subject} 선택`}
                      checked={checked.includes(mail.id)}
                      onChange={(event) =>
                        setChecked((list) => (event.target.checked ? [...list, mail.id] : list.filter((x) => x !== mail.id)))
                      }
                    />
                    <button
                      type="button"
                      className="mail-star"
                      aria-pressed={mail.starred}
                      aria-label={`${mail.subject} 별표`}
                      data-pop={poppedStar === mail.id || undefined}
                      onClick={() => toggleStar(mail.id)}
                    >
                      <Icon name="star" size={15} fill={mail.starred ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      id={`${id}-row-${mail.id}`}
                      className="mail-row-open"
                      aria-current={active || undefined}
                      onClick={() => open(mail, true)}
                    >
                      <span className="mail-row-from">
                        {folder === 'sent' || folder === 'drafts' ? `받는 사람: ${first.to}` : first.from}
                        {mail.thread.length > 1 && <span className="mail-row-count">{mail.thread.length}</span>}
                      </span>
                      <span className="mail-row-text">
                        <span className="mail-row-subject">{mail.subject}</span>
                        <span className="mail-row-snippet"> — {last.body.join(' ')}</span>
                      </span>
                      <span className="mail-row-meta">
                        {hasFiles && (
                          <>
                            <Icon name="paperclip" size={13} aria-hidden="true" />
                            <span className="mail-sr">첨부 있음, </span>
                          </>
                        )}
                        <time dateTime={new Date(last.at).toISOString()}>{timeLabel(last.at)}</time>
                      </span>
                      {mail.unread && <span className="mail-sr">, 읽지 않음</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Highlight>
        ) : (
          <div className="mail-empty">
            <Icon name={query ? 'search' : 'mail'} size={28} />
            <strong>{query ? `‘${query}’에 맞는 메일이 없습니다` : '메일이 없습니다'}</strong>
            {query && (
              <Button size="xs" variant="surface" onClick={() => setQuery('')}>
                검색어 지우기
              </Button>
            )}
          </div>
        )}
        <footer className="mail-keys" aria-label="단축키">
          <span>
            <Kbd size="xs">j</Kbd>
            <Kbd size="xs">k</Kbd> 이동
          </span>
          <span>
            <Kbd size="xs">e</Kbd> 보관
          </span>
          <span>
            <Kbd size="xs">r</Kbd> 답장
          </span>
          <span>
            <Kbd size="xs">c</Kbd> 새 메일
          </span>
        </footer>
        <p className="mail-sr" role="status">
          {status}
        </p>
      </section>

      {/* ---- 읽기 창 ---- */}
      <article className="mail-reader" aria-labelledby={selected ? `${id}-subject` : undefined} aria-label={selected ? undefined : '메일 읽기'}>
        {selected ? (
          <div key={selected.id} className="mail-reader-inner">
            <div className="mail-reader-bar" role="group" aria-label="메일 작업">
              <Button
                size="sm"
                variant="ghost"
                className="mail-back"
                leftIcon={<Icon name="arrow-left" size={16} />}
                onClick={() => {
                  setView('list');
                  // 읽기 창이 숨으면 이 버튼의 포커스가 사라진다 — 읽던 메일의 행으로 돌린다
                  requestAnimationFrame(() => document.getElementById(`${id}-row-${selected.id}`)?.focus());
                }}
              >
                목록
              </Button>
              <div className="mail-reader-actions">
                {selected.folder !== 'archive' && (
                  <Button size="sm" variant="ghost" aria-label="보관" leftIcon={<Icon name="box" size={15} />} onClick={() => move([selected.id], 'archive', `‘${selected.subject}’을(를) 보관했습니다.`)}>
                    <span className="mail-action-text">보관</span>
                  </Button>
                )}
                <Button size="sm" variant="ghost" aria-label={folder === 'trash' ? '영구 삭제' : '삭제'} leftIcon={<Icon name="trash-2" size={15} />} onClick={() => remove([selected.id])}>
                  <span className="mail-action-text">{folder === 'trash' ? '영구 삭제' : '삭제'}</span>
                </Button>
                <Button size="sm" variant="ghost" aria-label="읽지 않음으로 표시" leftIcon={<Icon name="mail" size={15} />} onClick={() => markRead([selected.id], true)}>
                  <span className="mail-action-text">읽지 않음</span>
                </Button>
                <button type="button" className="mail-star" aria-pressed={selected.starred} aria-label="별표" data-pop={poppedStar === selected.id || undefined} onClick={() => toggleStar(selected.id)}>
                  <Icon name="star" size={16} fill={selected.starred ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
            <div className="mail-reader-scroll">
              <h2 id={`${id}-subject`} ref={readerRef} tabIndex={-1} className="mail-subject">
                {selected.subject}
              </h2>
              <div className="mail-subject-labels">
                {selected.labels.map((item) => (
                  <Badge key={item} size="sm" variant="soft">
                    {LABELS.find((l) => l.id === item)?.label}
                  </Badge>
                ))}
                <span className="module-small">메시지 {selected.thread.length}개</span>
              </div>
              <ol className="mail-thread">
                {selected.thread.map((message) => {
                  const isOpen = expanded.includes(message.id);
                  return (
                    <li key={message.id} className="mail-message" data-open={isOpen || undefined}>
                      <button
                        type="button"
                        className="mail-message-head"
                        aria-expanded={isOpen}
                        onClick={() => setExpanded((list) => (isOpen ? list.filter((x) => x !== message.id) : [...list, message.id]))}
                      >
                        <Avatar size="xs" initials={message.from.slice(-2)} color={message.from === ME.name ? 'secondary' : 'primary'} />
                        <span className="mail-message-from">
                          <strong>{message.from}</strong>
                          <span className="module-small">
                            {isOpen ? `${message.email} → ${message.to}` : message.body.join(' ')}
                          </span>
                        </span>
                        <time className="module-small" dateTime={new Date(message.at).toISOString()}>
                          {fullTimeLabel(message.at)}
                        </time>
                      </button>
                      {isOpen && (
                        <div className="mail-message-body">
                          {message.body.map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                          {message.attachments && (
                            <ul className="mail-attachments" aria-label="첨부 파일">
                              {message.attachments.map((file) => (
                                <li key={file.name}>
                                  <button
                                    type="button"
                                    className="mail-attachment"
                                    onClick={() => toast.info(`${file.name} 다운로드 (데모)`, { placement: 'bottom-start', autoClose: 2000 })}
                                  >
                                    <Icon name={file.kind === 'image' ? 'image' : 'file'} size={18} />
                                    <span>
                                      <strong>{file.name}</strong>
                                      <span className="module-small">{file.size}</span>
                                    </span>
                                    <Icon name="download" size={14} />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>

              {reply ? (
                <form
                  className="mail-reply"
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendReply();
                  }}
                >
                  <span className="module-small">
                    {reply.mode === 'reply' ? `${latest(selected).from}님께 답장` : '전달'}
                  </span>
                  <Textarea
                    ref={replyRef}
                    className="module-fill"
                    rows={4}
                    aria-label={reply.mode === 'reply' ? '답장 내용' : '전달 메모'}
                    placeholder={reply.mode === 'reply' ? '답장을 쓰세요…' : '함께 보낼 메모 (선택)'}
                    value={reply.text}
                    onChange={(event) => setReply({ ...reply, text: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing) return; // 한글 조합 중의 Enter·Esc는 IME 몫
                      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) sendReply();
                      if (event.key === 'Escape') closeReply();
                    }}
                  />
                  <div className="mail-reply-actions">
                    <span className="module-small">Ctrl+Enter로 보내기 · Esc 취소</span>
                    <Button type="button" variant="ghost" size="sm" onClick={closeReply}>
                      취소
                    </Button>
                    <Button type="submit" size="sm" color="primary" disabled={!reply.text.trim()} leftIcon={<Icon name="send" size={14} />}>
                      보내기
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="mail-reply-start">
                  <Button ref={replyButtonRef} variant="surface" leftIcon={<Icon name="arrow-left" size={15} />} onClick={() => startReply('reply')}>
                    답장
                  </Button>
                  <Button variant="surface" rightIcon={<Icon name="arrow-right" size={15} />} onClick={() => startReply('forward')}>
                    전달
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mail-reader-empty">
            <Icon name="mail" size={32} />
            <strong>메일을 고르세요</strong>
            <span className="module-small">
              <Kbd size="xs">j</Kbd> <Kbd size="xs">k</Kbd>로 목록을 오갈 수 있습니다.
            </span>
          </div>
        )}
      </article>

      {/* ---- 새 메일 (도킹 창) ---- */}
      {compose.open && (
        <section className="mail-compose" data-minimized={compose.minimized || undefined} aria-labelledby={`${id}-compose-title`}>
          <header className="mail-compose-head">
            <h2 id={`${id}-compose-title`} className="mail-compose-title">
              {compose.subject || '새 메일'}
            </h2>
            <Button
              size="xs"
              variant="ghost"
              shape="circle"
              aria-label={compose.minimized ? '새 메일 펼치기' : '새 메일 최소화'}
              aria-expanded={!compose.minimized}
              onClick={() => setCompose({ ...compose, minimized: !compose.minimized })}
            >
              <Icon name={compose.minimized ? 'chevron-up' : 'minus'} size={14} />
            </Button>
            <Button size="xs" variant="ghost" shape="circle" aria-label="닫고 임시보관함에 저장" onClick={() => closeCompose(false)}>
              <Icon name="x" size={14} />
            </Button>
          </header>
          {/* 최소화하면 본문 줄이 0fr로 접힌다(mail.css). 접힌 동안은 inert로 탭 순서에서 뺀다 */}
          <div className="mail-compose-fold" aria-hidden={compose.minimized || undefined} ref={inertWhen(compose.minimized)}>
          <form
            className="mail-compose-body"
            onSubmit={(event) => {
              event.preventDefault();
              closeCompose(true);
            }}
          >
            <Input ref={composeToRef} size="sm" className="module-fill" type="email" required aria-label="받는 사람" placeholder="받는 사람" value={compose.to} onChange={(event) => setCompose({ ...compose, to: event.target.value })} />
            <Input size="sm" className="module-fill" aria-label="제목" placeholder="제목" value={compose.subject} onChange={(event) => setCompose({ ...compose, subject: event.target.value })} />
            <Textarea className="module-fill mail-compose-text" rows={7} aria-label="본문" value={compose.body} onChange={(event) => setCompose({ ...compose, body: event.target.value })} />
            <div className="mail-reply-actions">
              <Button type="submit" size="sm" color="primary" leftIcon={<Icon name="send" size={14} />}>
                보내기
              </Button>
            </div>
          </form>
          </div>
        </section>
      )}
    </div>
  );
}
