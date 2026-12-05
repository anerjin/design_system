/**
 * 게시판 글쓰기 — 본문 편집기. owner: 54
 *
 * 작성 / 미리보기 탭(core Tabs). 작성: 서식 도구 막대(굵게 · 제목 · 목록 · 인용 · 링크 · 그림, ←→로 옮겨 다니는
 * 한 탭 정지) + 마크다운 칸(core Textarea 글자 수). Ctrl/⌘+B 굵게, Ctrl/⌘+K 링크(한글 조합 중에는 무시).
 * 미리보기: 보기 페이지와 같은 BoardBody. 그림 버튼은 부르는 쪽이 파일을 받아 insertBlock으로 넣는다.
 */
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { EmptyState, Icon, Tabs, Textarea, Tooltip, type IconName } from '@neowave/core';
import { BoardBody } from './board-shared';
import type { BoardAttachment } from './board-data';

export type BoardFormat = 'bold' | 'heading' | 'list' | 'quote' | 'link';

/** 글자에 서식을 입히고 새 글자와 고를 범위를 돌려준다(순수 함수) */
export function applyFormat(text: string, start: number, end: number, kind: BoardFormat): { text: string; from: number; to: number } {
  const selected = text.slice(start, end);
  if (kind === 'bold') {
    const inner = selected || '굵은 글씨';
    return { text: `${text.slice(0, start)}**${inner}**${text.slice(end)}`, from: start + 2, to: start + 2 + inner.length };
  }
  if (kind === 'link') {
    const label = selected || '링크 글자';
    const url = 'https://';
    const from = start + label.length + 3;
    return { text: `${text.slice(0, start)}[${label}](${url})${text.slice(end)}`, from, to: from + url.length };
  }
  // 줄 앞에 붙이는 서식 — 고른 줄 모두에 있으면 뗀다
  const prefix = kind === 'heading' ? '## ' : kind === 'list' ? '- ' : '> ';
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const tail = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const found = text.indexOf('\n', tail);
  const lineEnd = found < 0 ? text.length : found;
  const lines = text.slice(lineStart, lineEnd).split('\n');
  const strip = (line: string) => (kind === 'heading' ? line.replace(/^#{1,6} /, '') : line.slice(prefix.length));
  const on = lines.every((line) => line.startsWith(prefix));
  const block = lines.map((line) => (on ? strip(line) : `${prefix}${kind === 'heading' ? line.replace(/^#{1,6} /, '') : line}`)).join('\n');
  const next = text.slice(0, lineStart) + block + text.slice(lineEnd);
  // 빈 줄 하나면 접두사 뒤에 커서, 아니면 바꾼 줄 전체를 고른다
  return lines.length === 1 && !lines[0].trim()
    ? { text: next, from: lineStart + block.length, to: lineStart + block.length }
    : { text: next, from: lineStart, to: lineStart + block.length };
}

/** 커서 자리에 한 줄 덩어리(그림)를 앞뒤 빈 줄과 함께 넣는다 */
export function insertBlockAt(text: string, at: number, snippet: string): { text: string; caret: number } {
  const before = text.slice(0, at);
  const after = text.slice(at);
  const lead = !before ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const trail = !after ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const inserted = `${lead}${snippet}${trail}`;
  return { text: before + inserted + after, caret: before.length + inserted.length };
}

const TOOLS: { kind: BoardFormat | 'image'; label: string; icon: IconName; keys?: string }[] = [
  { kind: 'bold', label: '굵게', icon: 'bold', keys: 'Ctrl+B' },
  { kind: 'heading', label: '소제목', icon: 'heading' },
  { kind: 'list', label: '목록', icon: 'list' },
  { kind: 'quote', label: '인용', icon: 'quote' },
  { kind: 'link', label: '링크', icon: 'link', keys: 'Ctrl+K' },
  { kind: 'image', label: '그림 넣기', icon: 'image' },
];

export interface BoardEditorHandle {
  /** 커서 자리에 한 줄 덩어리를 넣는다(그림 `![설명](attachment:id)`) */
  insertBlock: (snippet: string) => void;
  focus: () => void;
}

export interface BoardEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  attachments: BoardAttachment[];
  /** 그림 버튼 — 파일을 고르게 한다 */
  onPickImage: () => void;
  maxLength?: number;
  invalid?: boolean;
  describedBy?: string;
}

export const BoardEditor = forwardRef<BoardEditorHandle, BoardEditorProps>(
  ({ id, value, onChange, attachments, onPickImage, maxLength = 10000, invalid, describedBy }, ref) => {
    const area = useRef<HTMLTextAreaElement>(null);
    const [tab, setTab] = useState('write');
    const [toolIndex, setToolIndex] = useState(0);
    const tools = useRef<(HTMLButtonElement | null)[]>([]);
    /** 값을 바꾼 뒤 고를 범위 — 그린 다음에 맞춘다 */
    const pending = useRef<[number, number] | null>(null);

    useLayoutEffect(() => {
      const range = pending.current;
      const element = area.current;
      if (!range || !element) return;
      pending.current = null;
      element.focus();
      element.setSelectionRange(range[0], range[1]);
    }, [value]);

    const format = (kind: BoardFormat) => {
      const element = area.current;
      if (!element) return;
      const result = applyFormat(value, element.selectionStart, element.selectionEnd, kind);
      pending.current = [result.from, result.to];
      onChange(result.text);
    };

    useImperativeHandle(ref, () => ({
      insertBlock: (snippet) => {
        const at = area.current?.selectionEnd ?? value.length;
        const result = insertBlockAt(value, at, snippet);
        setTab('write');
        pending.current = [result.caret, result.caret];
        onChange(result.text);
      },
      focus: () => {
        setTab('write');
        requestAnimationFrame(() => area.current?.focus());
      },
    }));

    const onToolKey = (event: KeyboardEvent<HTMLDivElement>) => {
      const last = TOOLS.length - 1;
      const next =
        event.key === 'ArrowRight' ? (toolIndex === last ? 0 : toolIndex + 1)
        : event.key === 'ArrowLeft' ? (toolIndex === 0 ? last : toolIndex - 1)
        : event.key === 'Home' ? 0
        : event.key === 'End' ? last
        : null;
      if (next === null) return;
      event.preventDefault();
      setToolIndex(next);
      tools.current[next]?.focus();
    };

    const onAreaKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key === 'b' || key === 'k') {
        // 본문에서는 서식 — 갤러리 전역 Ctrl+K(컴포넌트 검색)까지 가지 않게
        event.preventDefault();
        event.stopPropagation();
        format(key === 'b' ? 'bold' : 'link');
      }
    };

    const write = (
      <div className="board-write-editor">
        <div className="board-write-tools" role="toolbar" aria-label="서식" aria-controls={id} onKeyDown={onToolKey}>
          {TOOLS.map((tool, index) => (
            <Tooltip key={tool.kind} content={tool.keys ? `${tool.label} · ${tool.keys}` : tool.label}>
              <button
                ref={(node) => {
                  tools.current[index] = node;
                }}
                type="button"
                className="board-write-tool"
                tabIndex={index === toolIndex ? 0 : -1}
                aria-label={tool.label}
                aria-keyshortcuts={tool.keys?.replace('Ctrl', 'Control')}
                // 눌러도 본문 칸의 고른 범위가 남게
                onMouseDown={(event) => event.preventDefault()}
                onFocus={() => setToolIndex(index)}
                onClick={() => (tool.kind === 'image' ? onPickImage() : format(tool.kind))}
              >
                <Icon name={tool.icon} size={16} aria-hidden="true" />
              </button>
            </Tooltip>
          ))}
        </div>
        <Textarea
          ref={area}
          id={id}
          className="board-write-area"
          aria-label="본문"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          placeholder={'내용을 입력하세요.\n\n## 소제목, - 목록, > 인용, **굵게**, [링크](https://…) 를 쓸 수 있어요.'}
          rows={14}
          maxLength={maxLength}
          showCount
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onAreaKey}
        />
      </div>
    );

    const preview = value.trim() ? (
      <div className="board-write-preview">
        <BoardBody text={value} attachments={attachments} headingLevel={3} />
      </div>
    ) : (
      <EmptyState size="sm" variant="dashed" icon={<Icon name="eye" />} title="미리 볼 내용이 없어요" description="작성 탭에서 본문을 쓰면 여기에서 보기 화면처럼 보여요." />
    );

    return (
      <Tabs
        className="board-write-tabs"
        variant="border"
        size="sm"
        listLabel="본문 편집"
        activeKey={tab}
        onChange={setTab}
        panelSpacing="sm"
        items={[
          { key: 'write', label: '작성', content: write },
          { key: 'preview', label: '미리보기', content: preview },
        ]}
      />
    );
  },
);
BoardEditor.displayName = 'BoardEditor';
