/**
 * 메모 — 편집 칸(NW-L-NOTES). owner: 54
 *
 * 머리줄: (좁으면) 목록으로 · 폴더 옮기기 · 고정 · 편집/보기 · 저장 표시 · 더 보기(복제 · .md 내려받기 · 휴지통).
 * 제목 → 태그(Enter·쉼표로 추가, 빈 칸에서 Backspace로 마지막 태그 빼기) → 서식 도구 막대(←→ 한 탭 정지) → 본문.
 * 본문 단축키: Ctrl/⌘+B 굵게 · I 기울임 · K 링크, Enter는 목록·체크리스트를 잇는다(shared/textFormat).
 * 보기: 게시판 본문(BoardBody)과 같은 마크다운 — 체크리스트를 눌러 바로 체크한다.
 * 휴지통의 메모는 읽기 전용 + 복원 · 영구 삭제.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Dropdown,
  EmptyState,
  Icon,
  Input,
  Join,
  Loading,
  Select,
  Textarea,
  Tooltip,
  type IconName,
} from '@neowave/core';
import { applyTextFormat, continueList, toggleTask, type TextFormat } from '../shared/textFormat';
import { clock } from '../shared/time';
import { BoardBody } from './board-shared';
import { cleanTag, type Note, type NoteFolder } from './notes-data';

type Tool = Extract<TextFormat, 'bold' | 'italic' | 'heading' | 'list' | 'task' | 'quote' | 'code' | 'link'>;

const TOOLS: { kind: Tool; label: string; icon: IconName; keys?: string }[] = [
  { kind: 'bold', label: '굵게', icon: 'bold', keys: 'Ctrl+B' },
  { kind: 'italic', label: '기울임', icon: 'italic', keys: 'Ctrl+I' },
  { kind: 'heading', label: '소제목', icon: 'heading' },
  { kind: 'list', label: '목록', icon: 'list' },
  { kind: 'task', label: '체크리스트', icon: 'square-check' },
  { kind: 'quote', label: '인용', icon: 'quote' },
  { kind: 'code', label: '코드', icon: 'code-xml' },
  { kind: 'link', label: '링크', icon: 'link', keys: 'Ctrl+K' },
];

/** 자동 저장 표시 — 그 메모(id)를 열었을 때만 보인다 */
export type SaveState = { state: 'saving'; id: string } | { state: 'saved'; id: string; at: number } | { state: 'idle' };

export interface NotesEditorProps {
  note: Note;
  folders: NoteFolder[];
  save: SaveState;
  narrow: boolean;
  onChange: (patch: Partial<Pick<Note, 'title' | 'body' | 'tags' | 'folderId' | 'pinned'>>) => void;
  onBack: () => void;
  onDuplicate: () => void;
  onDownload: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDeleteForever: () => void;
  /** 새로 만든 메모면 제목 칸에 포커스 */
  focusTitle: boolean;
}

export function NotesEditor({
  note,
  folders,
  save,
  narrow,
  onChange,
  onBack,
  onDuplicate,
  onDownload,
  onTrash,
  onRestore,
  onDeleteForever,
  focusTitle,
}: NotesEditorProps) {
  const trashed = note.trashedAt !== null;
  const [mode, setMode] = useState<'edit' | 'view'>('edit');
  const [tagDraft, setTagDraft] = useState('');
  const [toolIndex, setToolIndex] = useState(0);
  const area = useRef<HTMLTextAreaElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const tools = useRef<(HTMLButtonElement | null)[]>([]);
  const pending = useRef<[number, number] | null>(null);

  useEffect(() => {
    if (focusTitle) titleInput.current?.focus();
  }, [focusTitle, note.id]);

  // 값을 바꾼 다음 고를 범위 — 그린 뒤에 맞춘다
  useLayoutEffect(() => {
    const range = pending.current;
    const element = area.current;
    if (!range || !element) return;
    pending.current = null;
    element.focus();
    element.setSelectionRange(range[0], range[1]);
  }, [note.body]);

  const format = (kind: Tool) => {
    const element = area.current;
    if (!element) return;
    const result = applyTextFormat(note.body, element.selectionStart, element.selectionEnd, kind);
    pending.current = [result.from, result.to];
    onChange({ body: result.text });
  };

  const onBodyKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const element = event.currentTarget;
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
      const kind = ({ b: 'bold', i: 'italic', k: 'link' } as const)[event.key.toLowerCase() as 'b' | 'i' | 'k'];
      if (kind) {
        event.preventDefault();
        format(kind);
      }
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      const next = continueList(note.body, element.selectionStart, element.selectionEnd);
      if (next) {
        event.preventDefault();
        pending.current = [next.caret, next.caret];
        onChange({ body: next.text });
      }
    }
  };

  const onToolKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? TOOLS.length - 1 : (toolIndex + step + TOOLS.length) % TOOLS.length;
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    setToolIndex(to);
    tools.current[to]?.focus();
  };

  const addTag = (raw: string) => {
    const tag = cleanTag(raw);
    setTagDraft('');
    if (!tag || note.tags.includes(tag)) return;
    onChange({ tags: [...note.tags, tag] });
  };

  const saveText =
    save.state === 'idle' || save.id !== note.id ? null : save.state === 'saving' ? (
      <span className="notes-save" data-state="saving">
        <Loading variant="dots" size="xs" aria-hidden="true" /> <span className="notes-hide-narrow">저장 중</span>
      </span>
    ) : (
      <span className="notes-save" data-state="saved" key={save.at}>
        <Icon name="circle-check" size={13} /> <span className="notes-hide-narrow">저장됨 · {clock(save.at)}</span>
      </span>
    );

  return (
    <article className="notes-editor" aria-label={note.title || '제목 없음'}>
      <header className="notes-editor-bar">
        {narrow && (
          <Button size="sm" variant="ghost" shape="square" aria-label="메모 목록으로" onClick={onBack}>
            <Icon name="arrow-left" size={16} />
          </Button>
        )}
        {!trashed && (
          <>
            <Select
              size="sm"
              className="notes-folder-select"
              aria-label="폴더"
              value={note.folderId}
              onChange={(event) => onChange({ folderId: event.target.value })}
              options={folders.map((folder) => ({
                value: folder.id,
                label: folder.name,
              }))}
            />
            <Tooltip content={note.pinned ? '고정 풀기' : '목록 위에 고정'}>
              <Button
                size="sm"
                variant="ghost"
                shape="square"
                className="notes-pin"
                aria-label="고정"
                aria-pressed={note.pinned}
                onClick={() => onChange({ pinned: !note.pinned })}
              >
                <Icon name={note.pinned ? 'pin' : 'pin-off'} size={16} />
              </Button>
            </Tooltip>
            <Join segmented aria-label="보기 방식" className="notes-mode">
              <Button size="sm" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')} leftIcon={<Icon name="pencil" size={13} />}>
                <span className="notes-hide-narrow">편집</span>
              </Button>
              <Button size="sm" aria-pressed={mode === 'view'} onClick={() => setMode('view')} leftIcon={<Icon name="eye" size={13} />}>
                <span className="notes-hide-narrow">보기</span>
              </Button>
            </Join>
          </>
        )}
        <span className="notes-editor-bar-end">
          <span role="status" className="notes-save-slot">
            {saveText}
          </span>
          {!trashed && (
            <Dropdown
              align="end"
              trigger={
                <Button as="div" role="button" tabIndex={0} size="sm" variant="ghost" shape="square" aria-label="메모 더 보기">
                  <Icon name="ellipsis" size={16} />
                </Button>
              }
              items={[
                {
                  key: 'dup',
                  label: '복제',
                  icon: <Icon name="copy" size={14} />,
                  onClick: onDuplicate,
                },
                {
                  key: 'md',
                  label: '마크다운으로 내려받기',
                  icon: <Icon name="download" size={14} />,
                  onClick: onDownload,
                },
                { key: 'd', type: 'divider' },
                {
                  key: 'trash',
                  label: '휴지통으로',
                  icon: <Icon name="trash-2" size={14} />,
                  onClick: onTrash,
                },
              ]}
            />
          )}
        </span>
      </header>

      {trashed && (
        <div className="notes-trash-alert">
          <Alert
            color="warning"
            title="휴지통에 있는 메모예요"
            description="고치려면 먼저 복원해 주세요."
            actions={
              <>
                <Button size="sm" variant="surface" leftIcon={<Icon name="undo-2" size={14} />} onClick={onRestore}>
                  복원
                </Button>
                <Button size="sm" color="error" variant="ghost" onClick={onDeleteForever}>
                  영구 삭제
                </Button>
              </>
            }
          />
        </div>
      )}

      <div key={note.id} className="notes-editor-body">
        <Input
          ref={titleInput}
          size="lg"
          className="notes-title"
          aria-label="제목"
          placeholder="제목 없음"
          value={note.title}
          maxLength={80}
          readOnly={trashed}
          onChange={(event) => onChange({ title: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              area.current?.focus();
            }
          }}
        />

        <div className="notes-tags" role="group" aria-label="태그">
          {note.tags.map((tag) => (
            <Badge
              key={tag}
              size="sm"
              variant="soft"
              closable={!trashed}
              closeLabel={`${tag} 태그 빼기`}
              onClose={() => onChange({ tags: note.tags.filter((t) => t !== tag) })}
            >
              #{tag}
            </Badge>
          ))}
          {!trashed && (
            <Input
              size="sm"
              className="notes-tag-input"
              aria-label="태그 추가"
              placeholder={note.tags.length ? '태그 추가' : '#태그 추가'}
              value={tagDraft}
              maxLength={24}
              onChange={(event) => {
                const value = event.target.value;
                if (/[,\s]$/.test(value) && value.trim()) addTag(value);
                else setTagDraft(value);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addTag(tagDraft);
                } else if (event.key === 'Backspace' && !tagDraft && note.tags.length) {
                  onChange({ tags: note.tags.slice(0, -1) });
                }
              }}
              onBlur={() => tagDraft.trim() && addTag(tagDraft)}
            />
          )}
        </div>

        {mode === 'edit' && !trashed ? (
          <>
            <div className="notes-tools" role="toolbar" aria-label="서식" aria-controls={`${note.id}-body`}>
              {TOOLS.map((tool, index) => (
                <Tooltip key={tool.kind} content={tool.keys ? `${tool.label} (${tool.keys})` : tool.label}>
                  <button
                    ref={(element) => {
                      tools.current[index] = element;
                    }}
                    type="button"
                    className="notes-tool"
                    aria-label={tool.label}
                    aria-keyshortcuts={tool.keys?.replace('Ctrl', 'Control')}
                    tabIndex={index === toolIndex ? 0 : -1}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setToolIndex(index);
                      format(tool.kind);
                    }}
                    onKeyDown={onToolKeyDown}
                  >
                    <Icon name={tool.icon} size={15} />
                  </button>
                </Tooltip>
              ))}
            </div>
            <Textarea
              ref={area}
              id={`${note.id}-body`}
              className="notes-body"
              aria-label="본문"
              placeholder={'메모를 적어 보세요.\n- [ ] 로 시작하면 체크리스트가 돼요.'}
              value={note.body}
              onChange={(event) => onChange({ body: event.target.value })}
              onKeyDown={onBodyKeyDown}
            />
          </>
        ) : note.body.trim() ? (
          <BoardBody
            className="notes-view"
            text={note.body}
            headingLevel={3}
            onToggleTask={trashed ? undefined : (line, done) => onChange({ body: toggleTask(note.body, line, done) })}
          />
        ) : (
          <EmptyState
            size="sm"
            variant="dashed"
            icon={<Icon name="file-text" size={22} />}
            title="본문이 비어 있어요"
            description={trashed ? undefined : '편집으로 바꿔 적어 보세요.'}
            actions={
              trashed ? undefined : (
                <Button size="sm" variant="surface" leftIcon={<Icon name="pencil" size={14} />} onClick={() => setMode('edit')}>
                  편집
                </Button>
              )
            }
          />
        )}
      </div>
    </article>
  );
}
