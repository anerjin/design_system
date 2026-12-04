import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { AutoHeight, Button, Checkbox, Dropdown, Icon, Progress, Textarea } from '@neowave/core';
import { TC_MAX_UPLOAD, TC_ME, tcRecentFiles, tcUser, type TcFile } from './team-chat-data';
import { TcAvatar, fileIcon, statusLabel } from './team-chat-message';

export interface TcAttachment extends TcFile {
  id: string;
  progress: number;
  error?: string;
}

export interface TcComposerHandle {
  focus: () => void;
}

interface TcComposerProps {
  label: string;
  placeholder: string;
  members: string[];
  draft: string;
  onDraft: (value: string) => void;
  onSend: (text: string, file: TcFile | undefined, alsoToChannel: boolean) => void;
  thread?: boolean;
  onAnnounce: (text: string) => void;
}

type Format = 'bold' | 'italic' | 'strike' | 'code' | 'link' | 'list';
const WRAP: Record<Exclude<Format, 'link' | 'list'>, string> = { bold: '**', italic: '_', strike: '~', code: '`' };

let attachmentSeed = 0;
const kindOf = (name: string): TcFile['kind'] => {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'mp4', 'mov'].includes(ext)) return 'image';
  if (['zip', 'gz'].includes(ext)) return 'zip';
  if (ext === 'fig') return 'fig';
  return 'doc';
};
const sizeOf = (bytes: number) =>
  bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;

/**
 * 메시지 입력창 — 서식 도구 막대, @멘션 자동 완성, 파일 첨부(업로드 흉내), Enter로 보내기.
 * 채널과 스레드가 같은 컴포넌트를 쓴다.
 */
export const TcComposer = forwardRef<TcComposerHandle, TcComposerProps>(
  ({ label, placeholder, members, draft, onDraft, onSend, thread = false, onAnnounce }, ref) => {
    const baseId = useId();
    const area = useRef<HTMLTextAreaElement>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const timers = useRef(new Set<number>());
    const [attachment, setAttachment] = useState<TcAttachment | null>(null);
    const [mention, setMention] = useState<{ start: number; query: string; index: number } | null>(null);
    const [alsoToChannel, setAlsoToChannel] = useState(false);

    useImperativeHandle(ref, () => ({ focus: () => area.current?.focus() }), []);
    useEffect(() => {
      const pending = timers.current;
      return () => pending.forEach((timer) => window.clearInterval(timer));
    }, []);

    const uploaded = attachment && !attachment.error && attachment.progress >= 100 ? attachment.name : '';
    useEffect(() => {
      if (uploaded) onAnnounce(`${uploaded} 업로드를 마쳤습니다.`);
      // 업로드가 끝난 순간 한 번만 알린다
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uploaded]);

    // 내용에 맞춰 높이가 자란다(최대 높이는 CSS). 폭이 바뀌어도 다시 잰다.
    const fit = () => {
      const element = area.current;
      if (!element) return;
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight + 2}px`;
    };
    useLayoutEffect(fit, [draft]);
    useEffect(() => {
      const element = area.current;
      if (!element) return;
      let width = element.clientWidth;
      const observer = new ResizeObserver(() => {
        if (element.clientWidth === width) return;
        width = element.clientWidth;
        fit();
      });
      observer.observe(element);
      return () => observer.disconnect();
    }, []);

    const candidates = mention
      ? [
          ...members
            .filter((id) => id !== TC_ME)
            .map((id) => tcUser(id))
            .filter((user) => `${user.name}${user.handle}`.toLowerCase().includes(mention.query.toLowerCase())),
          ...('here'.startsWith(mention.query.toLowerCase()) ? [null] : []),
        ].slice(0, 6)
      : [];
    const uploading = Boolean(attachment && !attachment.error && attachment.progress < 100);
    const canSend = Boolean((draft.trim() || (attachment && attachment.progress >= 100 && !attachment.error)) && !uploading);

    function detectMention(value: string, caret: number) {
      const match = /(^|\s)@([^\s@]{0,20})$/.exec(value.slice(0, caret));
      if (match) {
        const start = caret - match[2].length - 1;
        setMention((current) => ({ start, query: match[2], index: current && current.start === start ? Math.min(current.index, 5) : 0 }));
      } else setMention(null);
    }

    function insertMention(name: string) {
      if (!mention) return;
      const element = area.current;
      const caret = element?.selectionStart ?? draft.length;
      const next = `${draft.slice(0, mention.start)}@${name} ${draft.slice(caret)}`;
      const position = mention.start + name.length + 2;
      onDraft(next);
      setMention(null);
      requestAnimationFrame(() => {
        element?.focus();
        element?.setSelectionRange(position, position);
      });
    }

    function format(kind: Format) {
      const element = area.current;
      if (!element) return;
      const { selectionStart: start, selectionEnd: end } = element;
      const selected = draft.slice(start, end);
      let next: string;
      let from: number;
      let to: number;
      if (kind === 'link') {
        const text = selected || '링크 텍스트';
        const insert = `[${text}](https://)`;
        next = draft.slice(0, start) + insert + draft.slice(end);
        from = start + text.length + 3;
        to = from + 8;
      } else if (kind === 'list') {
        const lineStart = draft.lastIndexOf('\n', start - 1) + 1;
        const block = draft.slice(lineStart, end) || '';
        const listed = block
          .split('\n')
          .map((line) => (line.startsWith('- ') ? line : `- ${line}`))
          .join('\n');
        next = draft.slice(0, lineStart) + listed + draft.slice(end);
        from = to = lineStart + listed.length;
      } else {
        const mark = WRAP[kind];
        const text = selected || (kind === 'code' ? '코드' : '텍스트');
        next = `${draft.slice(0, start)}${mark}${text}${mark}${draft.slice(end)}`;
        from = start + mark.length;
        to = from + text.length;
      }
      onDraft(next);
      requestAnimationFrame(() => {
        element.focus();
        element.setSelectionRange(from, to);
      });
    }

    function attach(file: { name: string; size: string; kind: TcFile['kind']; bytes: number }) {
      const id = `att-${++attachmentSeed}`;
      if (file.bytes > TC_MAX_UPLOAD) {
        setAttachment({ id, name: file.name, size: file.size, kind: file.kind, progress: 0, error: '100MB를 넘는 파일은 올릴 수 없습니다.' });
        onAnnounce(`${file.name} 업로드 실패: 100MB를 넘는 파일은 올릴 수 없습니다.`);
        requestAnimationFrame(() => area.current?.focus());
        return;
      }
      setAttachment({ id, name: file.name, size: file.size, kind: file.kind, progress: 0 });
      onAnnounce(`${file.name} 업로드를 시작했습니다.`);
      const timer = window.setInterval(() => {
        setAttachment((current) => {
          if (!current || current.id !== id) {
            window.clearInterval(timer);
            return current;
          }
          const progress = Math.min(100, current.progress + 9 + Math.round(Math.random() * 14));
          if (progress >= 100) {
            window.clearInterval(timer);
            timers.current.delete(timer);
          }
          return { ...current, progress };
        });
      }, 140);
      timers.current.add(timer);
      // 드롭다운이 항목을 고른 뒤 포커스를 풀므로 한 프레임 뒤에 돌려준다
      requestAnimationFrame(() => area.current?.focus());
    }

    function onPick(event: ChangeEvent<HTMLInputElement>) {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) attach({ name: file.name, size: sizeOf(file.size), kind: kindOf(file.name), bytes: file.size });
    }

    function send() {
      if (!canSend) return;
      const file = attachment && !attachment.error ? { name: attachment.name, size: attachment.size, kind: attachment.kind } : undefined;
      onSend(draft.trim(), file, alsoToChannel);
      setAttachment(null);
      setMention(null);
    }

    function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      if (event.nativeEvent.isComposing) return;
      if (mention && candidates.length) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const step = event.key === 'ArrowDown' ? 1 : -1;
          setMention({ ...mention, index: (mention.index + step + candidates.length) % candidates.length });
          return;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          event.preventDefault();
          const picked = candidates[mention.index];
          insertMention(picked ? picked.name : 'here');
          return;
        }
      }
      if (mention && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setMention(null);
        return;
      }
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        format('bold');
        return;
      }
      if (mod && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        format('italic');
        return;
      }
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        send();
      }
    }

    const listId = `${baseId}-mentions`;
    const optionId = (index: number) => `${baseId}-mention-${index}`;
    const tools: { kind: Format; label: string; glyph?: string; icon?: 'code-xml' | 'link' | 'list'; keys?: string }[] = [
      { kind: 'bold', label: '굵게', glyph: 'B', keys: 'Ctrl+B' },
      { kind: 'italic', label: '기울임', glyph: 'I', keys: 'Ctrl+I' },
      { kind: 'strike', label: '취소선', glyph: 'S' },
      { kind: 'code', label: '코드', icon: 'code-xml' },
      { kind: 'link', label: '링크', icon: 'link' },
      { kind: 'list', label: '글머리 목록', icon: 'list' },
    ];

    return (
      <form
        className="team-chat-composer"
        data-thread={thread || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        {mention && (
          <div className="team-chat-mentions" id={listId} role="listbox" aria-label="멘션할 사람">
            <p className="team-chat-mentions-label" aria-hidden="true">
              {mention.query ? `‘${mention.query}’ 찾기` : '이 채널의 멤버'}
            </p>
            {candidates.length ? (
              candidates.map((user, index) => (
                <div
                  key={user?.id ?? 'here'}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === mention.index}
                  className="team-chat-mention-option"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => mention.index !== index && setMention({ ...mention, index })}
                  onClick={() => insertMention(user ? user.name : 'here')}
                >
                  {user ? (
                    <>
                      <TcAvatar userId={user.id} className="team-chat-mini-avatar team-chat-mention-avatar" />
                      <strong>{user.name}</strong>
                      <small>
                        {user.title} · {statusLabel(user.status)}
                      </small>
                    </>
                  ) : (
                    <>
                      <span className="team-chat-mention-here" aria-hidden="true">
                        @
                      </span>
                      <strong>here</strong>
                      <small>지금 접속한 모든 멤버에게 알림</small>
                    </>
                  )}
                </div>
              ))
            ) : (
              <p className="team-chat-mentions-empty">일치하는 멤버가 없습니다</p>
            )}
          </div>
        )}
        <div className="team-chat-composer-box">
          <AutoHeight>
            {attachment && (
              <div className="team-chat-attachment" data-error={attachment.error ? true : undefined}>
                <span className="team-chat-file-icon" data-kind={attachment.kind} aria-hidden="true">
                  <Icon name={attachment.error ? 'triangle-alert' : fileIcon(attachment.kind)} size={18} />
                </span>
                <span className="team-chat-attachment-meta">
                  <strong>{attachment.name}</strong>
                  {attachment.error ? (
                    <small role="alert">{attachment.error}</small>
                  ) : attachment.progress < 100 ? (
                    <Progress
                      size="xs"
                      value={attachment.progress}
                      max={100}
                      color="accent"
                      aria-label={`${attachment.name} 업로드 ${attachment.progress}%`}
                    />
                  ) : (
                    <small>
                      <Icon name="circle-check" size={12} aria-hidden="true" /> 업로드됨 · {attachment.size}
                    </small>
                  )}
                </span>
                <button
                  type="button"
                  className="team-chat-attachment-remove"
                  aria-label={`${attachment.name} 첨부 취소`}
                  onClick={() => {
                    setAttachment(null);
                    area.current?.focus();
                  }}
                >
                  <Icon name="x" size={14} aria-hidden="true" />
                </button>
              </div>
            )}
          </AutoHeight>
          <Textarea
            ref={area}
            rows={1}
            value={draft}
            aria-label={label}
            placeholder={placeholder}
            className="team-chat-input"
            aria-autocomplete="list"
            aria-controls={mention ? listId : undefined}
            aria-activedescendant={mention && candidates.length ? optionId(mention.index) : undefined}
            onChange={(event) => {
              onDraft(event.target.value);
              detectMention(event.target.value, event.target.selectionStart);
            }}
            onSelect={(event) => {
              const target = event.currentTarget;
              if (mention) detectMention(target.value, target.selectionStart);
            }}
            onBlur={() => window.setTimeout(() => setMention(null), 120)}
            onKeyDown={onKeyDown}
          />
          <div className="team-chat-composer-bar">
            <div className="team-chat-tools" role="toolbar" aria-label="서식">
              {tools.map((tool) => (
                <button
                  key={tool.kind}
                  type="button"
                  className="team-chat-tool"
                  data-glyph={tool.kind}
                  aria-label={tool.keys ? `${tool.label} (${tool.keys})` : tool.label}
                  title={tool.keys ? `${tool.label} · ${tool.keys}` : tool.label}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => format(tool.kind)}
                >
                  {tool.glyph ? <span aria-hidden="true">{tool.glyph}</span> : <Icon name={tool.icon!} size={16} aria-hidden="true" />}
                </button>
              ))}
              <span className="team-chat-tools-sep" aria-hidden="true" />
              <button
                type="button"
                className="team-chat-tool"
                aria-label="멘션"
                title="멘션 · @"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  const element = area.current;
                  const caret = element?.selectionStart ?? draft.length;
                  const spacer = caret > 0 && !/\s/.test(draft[caret - 1]) ? ' ' : '';
                  const next = `${draft.slice(0, caret)}${spacer}@${draft.slice(caret)}`;
                  onDraft(next);
                  setMention({ start: caret + spacer.length, query: '', index: 0 });
                  requestAnimationFrame(() => {
                    element?.focus();
                    element?.setSelectionRange(caret + spacer.length + 1, caret + spacer.length + 1);
                  });
                }}
              >
                <span aria-hidden="true">@</span>
              </button>
              <Dropdown
                placement="top"
                size="sm"
                menuClassName="team-chat-attach-menu"
                trigger={
                  <span role="button" tabIndex={0} className="team-chat-tool" aria-label="파일 첨부" aria-haspopup="menu" title="파일 첨부">
                    <Icon name="paperclip" size={16} aria-hidden="true" />
                  </span>
                }
                items={[
                  { key: 'title', type: 'title', label: '최근 파일' },
                  ...tcRecentFiles.map((file) => ({
                    key: file.name,
                    icon: <Icon name={fileIcon(file.kind)} size={16} aria-hidden="true" />,
                    label: (
                      <span className="team-chat-attach-item">
                        {file.name}
                        <small>{file.size}</small>
                      </span>
                    ),
                    onClick: () => attach(file),
                  })),
                  { key: 'divider', type: 'divider' },
                  {
                    key: 'computer',
                    icon: <Icon name="upload" size={16} aria-hidden="true" />,
                    label: '컴퓨터에서 선택…',
                    onClick: () => fileInput.current?.click(),
                  },
                ]}
              />
              <input ref={fileInput} type="file" hidden onChange={onPick} />
            </div>
            <span className="team-chat-composer-hint" aria-hidden="true">
              Enter 보내기 · Shift+Enter 줄바꿈
            </span>
            <Button
              type="submit"
              size="sm"
              shape="square"
              color="primary"
              className="team-chat-send"
              disabled={!canSend}
              aria-label="보내기"
            >
              <Icon name="send" size={16} />
            </Button>
          </div>
        </div>
        {thread && (
          <Checkbox
            size="xs"
            className="team-chat-also"
            label="채널에도 보내기"
            checked={alsoToChannel}
            onChange={(event) => setAlsoToChannel(event.target.checked)}
          />
        )}
      </form>
    );
  },
);
TcComposer.displayName = 'TcComposer';
