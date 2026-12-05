import { forwardRef, useId, useImperativeHandle, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  Attachment,
  AutoHeight,
  Checkbox,
  Composer,
  Dropdown,
  Icon,
  Suggestions,
  suggestionId,
  suggestionsKeyDown,
  type IconName,
  type SuggestionItem,
} from '@neowave/core';
import { TC_MAX_UPLOAD, TC_ME, tcRecentFiles, tcUser, type TcFile } from './team-chat-data';
import { TcAvatar, fileIcon, fileTone, statusLabel } from './team-chat-message';
import { fileSize } from '../shared/format';
import { applyTextFormat, type TextFormat } from '../shared/textFormat';
import { useUploads } from '../shared/upload';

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

type Format = Extract<TextFormat, 'bold' | 'italic' | 'strike' | 'code' | 'link' | 'list'>;

const kindOf = (name: string): TcFile['kind'] => {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'mp4', 'mov'].includes(ext)) return 'image';
  if (['zip', 'gz'].includes(ext)) return 'zip';
  if (ext === 'fig') return 'fig';
  return 'doc';
};

/**
 * 메시지 입력창 — core Composer에 서식 도구 막대, @멘션 자동 완성, 파일 첨부(업로드 흉내)를 얹는다.
 * Enter 보내기·자동 높이·한글 조합은 Composer가 한다.
 * 채널과 스레드가 같은 컴포넌트를 쓴다.
 */
export const TcComposer = forwardRef<TcComposerHandle, TcComposerProps>(
  ({ label, placeholder, members, draft, onDraft, onSend, thread = false, onAnnounce }, ref) => {
    const baseId = useId();
    const area = useRef<HTMLTextAreaElement>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    // 첨부 하나 — 새로 고르면 바꾼다. 시작·끝·실패 알림은 훅이 onAnnounce로
    const uploads = useUploads({ max: 1, replace: true, maxBytes: TC_MAX_UPLOAD, onAnnounce });
    /** 보이는 크기 — 최근 파일은 데이터에 적힌 글자 그대로 */
    const sizeLabels = useRef(new Map<string, string>());
    const upload = uploads.files[0];
    const attachment: TcAttachment | null = upload
      ? {
          id: upload.id,
          name: upload.name,
          size: sizeLabels.current.get(upload.id) ?? fileSize(upload.size),
          kind: kindOf(upload.name),
          progress: upload.progress,
          error: upload.error,
        }
      : null;
    const [mention, setMention] = useState<{ start: number; query: string; index: number } | null>(null);
    const [alsoToChannel, setAlsoToChannel] = useState(false);

    useImperativeHandle(ref, () => ({ focus: () => area.current?.focus() }), []);

    const candidates = mention
      ? [
          ...members
            .filter((id) => id !== TC_ME)
            .map((id) => tcUser(id))
            .filter((user) => `${user.name}${user.handle}`.toLowerCase().includes(mention.query.toLowerCase())),
          ...('here'.startsWith(mention.query.toLowerCase()) ? [null] : []),
        ].slice(0, 6)
      : [];
    const mentionItems: SuggestionItem[] = candidates.map((user) =>
      user
        ? {
            key: user.id,
            label: user.name,
            description: `${user.title} · ${statusLabel(user.status)}`,
            icon: <TcAvatar userId={user.id} size="2xs" />,
          }
        : {
            key: 'here',
            label: 'here',
            description: '지금 접속한 모든 멤버에게 알림',
            icon: (
              <span className="team-chat-mention-here">
                <Icon name="at-sign" size={14} />
              </span>
            ),
          },
    );
    const pickMention = (index: number) => {
      const user = candidates[index];
      insertMention(user ? user.name : 'here');
    };
    const uploading = Boolean(attachment && !attachment.error && attachment.progress < 100);
    const canSend = Boolean((draft.trim() || (attachment && attachment.progress >= 100 && !attachment.error)) && !uploading);

    // open: 입력으로 새로 열 수 있다. 캐럿 이동(onSelect)은 열린 목록을 따라가거나 닫기만 한다 —
    // React의 onSelect는 Escape keydown과 같은 이벤트에서도 불려, 막 닫은 목록을 다시 열 수 있다
    function detectMention(value: string, caret: number, open = true) {
      const match = /(^|\s)@([^\s@]{0,20})$/.exec(value.slice(0, caret));
      if (match) {
        const start = caret - match[2].length - 1;
        setMention((current) =>
          current || open
            ? {
                start,
                query: match[2],
                // 검색어가 바뀌면 후보가 바뀌므로 첫 항목으로 (같을 때만 — 캐럿 이동 — 자리를 지킨다)
                index: current && current.start === start && current.query === match[2] ? current.index : 0,
              }
            : null,
        );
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
      const { text, from, to } = applyTextFormat(draft, element.selectionStart, element.selectionEnd, kind);
      onDraft(text);
      requestAnimationFrame(() => {
        element.focus();
        element.setSelectionRange(from, to);
      });
    }

    /** 최근 파일(이름 · 보이는 크기 · 바이트)이나 고른 파일 — 크기 초과는 오류 줄로 남는다 */
    function attach(file: { name: string; size: string; bytes: number }) {
      const [added] = uploads.add([{ name: file.name, size: file.bytes }]);
      if (added) sizeLabels.current.set(added.id, file.size);
      // 드롭다운이 항목을 고른 뒤 포커스를 풀므로 한 프레임 뒤에 돌려준다
      requestAnimationFrame(() => area.current?.focus());
    }

    function onPick(event: ChangeEvent<HTMLInputElement>) {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) attach({ name: file.name, size: fileSize(file.size), bytes: file.size });
    }

    function send() {
      if (!canSend) return;
      const file = attachment && !attachment.error ? { name: attachment.name, size: attachment.size, kind: attachment.kind } : undefined;
      onSend(draft.trim(), file, alsoToChannel);
      uploads.clear();
      setMention(null);
    }

    function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      if (event.nativeEvent.isComposing) return;
      if (
        mention &&
        suggestionsKeyDown(event, {
          items: mentionItems,
          activeIndex: mention.index,
          onActiveIndexChange: (index) => setMention({ ...mention, index }),
          onSelect: (_, index) => pickMention(index),
          onClose: () => setMention(null),
        })
      )
        return;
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
      // Enter 보내기는 Composer가 한다(멘션 목록이 Enter를 쓰면 preventDefault로 건너뛴다)
    }

    const listId = `${baseId}-mentions`;
    const activeMention = mention ? mentionItems[mention.index] : undefined;
    const tools: { kind: Format; label: string; icon: IconName; keys?: string }[] = [
      { kind: 'bold', label: '굵게', icon: 'bold', keys: 'Ctrl+B' },
      { kind: 'italic', label: '기울임', icon: 'italic', keys: 'Ctrl+I' },
      { kind: 'strike', label: '취소선', icon: 'strikethrough' },
      { kind: 'code', label: '코드', icon: 'code-xml' },
      { kind: 'link', label: '링크', icon: 'link' },
      { kind: 'list', label: '글머리 목록', icon: 'list' },
    ];

    return (
      <div className="team-chat-composer" data-thread={thread || undefined}>
        {mention && (
          <Suggestions
            id={listId}
            className="team-chat-mentions"
            placement="top"
            label="멘션할 사람"
            heading={mention.query ? `‘${mention.query}’ 찾기` : '이 채널의 멤버'}
            empty="일치하는 멤버가 없습니다"
            items={mentionItems}
            activeIndex={mention.index}
            onActiveIndexChange={(index) => setMention({ ...mention, index })}
            onSelect={(_, index) => pickMention(index)}
          />
        )}
        <Composer
          ref={area}
          className="team-chat-composer-box"
          maxRows={7}
          value={draft}
          aria-label={label}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-controls={mention ? listId : undefined}
          aria-activedescendant={activeMention ? suggestionId(listId, activeMention.key) : undefined}
          onChange={(event) => {
            onDraft(event.target.value);
            detectMention(event.target.value, event.target.selectionStart);
          }}
          onSelect={(event) => {
            const target = event.currentTarget;
            if (mention) detectMention(target.value, target.selectionStart, false);
          }}
          onBlur={() => window.setTimeout(() => setMention(null), 120)}
          onKeyDown={onKeyDown}
          canSubmit={canSend}
          onSubmit={send}
          attachments={
            <AutoHeight>
              {attachment && (
                <Attachment
                  className="team-chat-attachment"
                  name={attachment.name}
                  icon={<Icon name={fileIcon(attachment.kind)} size={18} />}
                  tone={fileTone(attachment.kind)}
                  progress={attachment.progress}
                  error={attachment.error}
                  meta={
                    <>
                      <Icon name="circle-check" size={12} className="team-chat-uploaded" aria-hidden="true" /> 업로드됨 · {attachment.size}
                    </>
                  }
                  onRemove={() => {
                    uploads.clear();
                    area.current?.focus();
                  }}
                />
              )}
            </AutoHeight>
          }
          tools={
            <>
              <div className="team-chat-tools" role="toolbar" aria-label="서식">
                {tools.map((tool) => (
                  <button
                    key={tool.kind}
                    type="button"
                    className="team-chat-tool"
                    aria-label={tool.keys ? `${tool.label} (${tool.keys})` : tool.label}
                    title={tool.keys ? `${tool.label} · ${tool.keys}` : tool.label}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => format(tool.kind)}
                  >
                    <Icon name={tool.icon} size={16} aria-hidden="true" />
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
                  <Icon name="at-sign" size={16} aria-hidden="true" />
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
            </>
          }
        />
        {thread && (
          <Checkbox
            size="xs"
            className="team-chat-also"
            label="채널에도 보내기"
            checked={alsoToChannel}
            onChange={(event) => setAlsoToChannel(event.target.checked)}
          />
        )}
      </div>
    );
  },
);
TcComposer.displayName = 'TcComposer';
