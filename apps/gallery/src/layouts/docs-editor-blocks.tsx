import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Avatar,
  Checkbox,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  Icon,
  toast,
} from '@neowave/core';
import { docsBlockLabels, type DocsBlock, type DocsBlockType, type DocsMember } from './docs-editor-data';
import { COPY_FAIL_MESSAGE, copyText, TOAST_PLACEMENT } from '../shared/clipboard';

/* ---- Caret helpers (contentEditable="plaintext-only") ------------------------------ */

/** 요소 안에서 캐럿까지의 글자 수. 캐럿이 요소 밖이면 null */
export function caretOffset(element: HTMLElement): number | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer)) return null;
  const before = range.cloneRange();
  before.selectNodeContents(element);
  before.setEnd(range.startContainer, range.startOffset);
  return before.toString().length;
}

export function selectionCollapsed() {
  const selection = window.getSelection();
  return !selection || selection.isCollapsed;
}

/** 캐럿을 글자 위치(또는 처음·끝)에 놓고 포커스한다 */
export function placeCaret(element: HTMLElement, at: number | 'start' | 'end', preventScroll = false) {
  element.focus({ preventScroll });
  const selection = window.getSelection();
  if (!selection) return;
  const total = element.textContent?.length ?? 0;
  let remaining = at === 'end' ? total : at === 'start' ? 0 : Math.max(0, Math.min(at, total));
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  if (!node) range.setStart(element, 0);
  while (node) {
    const length = node.textContent?.length ?? 0;
    if (remaining <= length) {
      range.setStart(node, remaining);
      break;
    }
    remaining -= length;
    const next = walker.nextNode();
    if (!next) {
      range.setStart(node, length);
      break;
    }
    node = next;
  }
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** 캐럿이 첫 줄(또는 마지막 줄)에 있는가 — 위·아래 화살표로 블록 사이를 옮길 때 쓴다 */
export function caretOnEdgeLine(element: HTMLElement, edge: 'first' | 'last') {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return true;
  const range = selection.getRangeAt(0).cloneRange();
  range.collapse(edge === 'first');
  const rect = range.getClientRects()[0];
  if (!rect) return true;
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  const line = parseFloat(style.lineHeight) || 24;
  return edge === 'first'
    ? rect.top - (box.top + parseFloat(style.paddingTop)) < line * 0.75
    : box.bottom - parseFloat(style.paddingBottom) - rect.bottom < line * 0.75;
}

/** 캐럿 위치(없으면 요소)의 화면 좌표 */
export function caretRect(element: HTMLElement) {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0 && element.contains(selection.anchorNode)) {
    const rect = selection.getRangeAt(0).getClientRects()[0];
    if (rect) return rect;
  }
  return element.getBoundingClientRect();
}

/* ---- Slash commands ------------------------------------------------------------------ */

export interface SlashCommand {
  type: DocsBlockType;
  label: string;
  hint: string;
  keywords: string;
}

export const slashCommands: SlashCommand[] = [
  { type: 'p', label: '텍스트', hint: '일반 문단으로 쓰기', keywords: 'text p 텍스트 본문 문단' },
  { type: 'h1', label: '제목 1', hint: '큰 섹션 제목', keywords: 'h1 heading 제목1 큰제목' },
  { type: 'h2', label: '제목 2', hint: '중간 섹션 제목', keywords: 'h2 heading 제목2 중제목' },
  { type: 'h3', label: '제목 3', hint: '작은 섹션 제목', keywords: 'h3 heading 제목3 소제목' },
  { type: 'todo', label: '할 일 목록', hint: '체크박스로 진행 관리', keywords: 'todo check 할일 체크 체크박스' },
  { type: 'bullet', label: '글머리 기호 목록', hint: '간단한 목록', keywords: 'bullet list ul 목록 글머리' },
  { type: 'quote', label: '인용', hint: '인용문 강조', keywords: 'quote blockquote 인용' },
  { type: 'code', label: '코드', hint: '고정폭 코드 조각', keywords: 'code pre 코드' },
  { type: 'callout', label: '콜아웃', hint: '눈에 띄는 안내 상자', keywords: 'callout info 콜아웃 안내 강조' },
  { type: 'divider', label: '구분선', hint: '구역 나누기', keywords: 'divider hr line 구분선 선' },
];

export function filterSlashCommands(query: string) {
  const needle = query.trim().toLowerCase().replace(/\s+/g, '');
  if (!needle) return slashCommands;
  return slashCommands.filter((command) =>
    `${command.label}${command.keywords}`.toLowerCase().replace(/\s+/g, '').includes(needle),
  );
}

export const convertibleTypes: DocsBlockType[] = ['p', 'h1', 'h2', 'h3', 'todo', 'bullet', 'quote', 'code', 'callout'];

const placeholders: Partial<Record<DocsBlockType, string>> = {
  p: "글을 쓰거나 '/'로 블록을 넣으세요",
  h1: '제목 1',
  h2: '제목 2',
  h3: '제목 3',
  todo: '할 일',
  bullet: '목록',
  quote: '인용문',
  code: '코드를 입력하세요',
  callout: '안내 문구',
};

export type DocsBlockAction = 'up' | 'down' | 'duplicate' | 'delete' | 'comment';

/** 블록 메뉴를 연다 — 핸들(ContextMenuTrigger)에 contextmenu 이벤트를 보낸다 */
export function openBlockMenu(handle: HTMLElement | null) {
  if (!handle) return;
  const rect = handle.getBoundingClientRect();
  handle.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: rect.left,
      clientY: rect.bottom + 4,
    }),
  );
}

export interface DocsBlockRowProps {
  block: DocsBlock;
  first: boolean;
  last: boolean;
  flash: boolean;
  comments: number;
  presence?: DocsMember;
  slash?: { menuId: string; activeId?: string };
  registerEditable: (id: string, element: HTMLElement | null) => void;
  registerHandle: (id: string, element: HTMLElement | null) => void;
  onText: (block: DocsBlock, element: HTMLElement) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>, block: DocsBlock) => void;
  onFocusBlock: (id: string) => void;
  onToggle: (id: string, checked: boolean) => void;
  onAction: (id: string, action: DocsBlockAction) => void;
  onConvert: (id: string, type: DocsBlockType) => void;
  onAddBelow: (id: string) => void;
  onShowComments: (id: string) => void;
}

/**
 * 블록 한 줄. 왼쪽 거터에 + (아래에 블록 추가)와 핸들(블록 메뉴)이 있고,
 * 본문은 contentEditable 텍스트다. DOM 글자는 상태와 다를 때만 덮어써 캐럿이 튀지 않게 한다.
 */
export function DocsBlockRow({
  block,
  first,
  last,
  flash,
  comments,
  presence,
  slash,
  registerEditable,
  registerHandle,
  onText,
  onKeyDown,
  onFocusBlock,
  onToggle,
  onAction,
  onConvert,
  onAddBelow,
  onShowComments,
}: DocsBlockRowProps) {
  const editable = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);
  const label = docsBlockLabels[block.type];

  useLayoutEffect(() => {
    const element = editable.current;
    if (element && element.textContent !== block.text) element.textContent = block.text;
  });

  const setEditable = (element: HTMLElement | null) => {
    editable.current = element;
    registerEditable(block.id, element);
  };

  const editableProps = {
    ref: setEditable,
    className: 'docs-editor-editable',
    contentEditable: 'plaintext-only' as const,
    suppressContentEditableWarning: true,
    role: 'textbox',
    'aria-multiline': block.type === 'code' || undefined,
    'aria-label': label,
    'aria-keyshortcuts': 'Shift+F10',
    'aria-controls': slash?.menuId,
    'aria-activedescendant': slash?.activeId,
    'data-placeholder': placeholders[block.type],
    'data-empty': block.text === '' || undefined,
    spellCheck: block.type !== 'code',
    onInput: (event: FormEvent<HTMLElement>) => onText(block, event.currentTarget),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => onKeyDown(event, block),
    onFocus: () => onFocusBlock(block.id),
  };

  let body: React.ReactNode;
  switch (block.type) {
    case 'h1':
      body = <h3 {...editableProps} />;
      break;
    case 'h2':
      body = <h4 {...editableProps} />;
      break;
    case 'h3':
      body = <h5 {...editableProps} />;
      break;
    case 'todo':
      body = (
        <div className="docs-editor-todo" data-checked={block.checked || undefined}>
          <Checkbox
            size="sm"
            checked={Boolean(block.checked)}
            aria-label={`완료: ${block.text || '할 일'}`}
            onChange={(event) => onToggle(block.id, event.target.checked)}
          />
          <div {...editableProps} />
        </div>
      );
      break;
    case 'bullet':
      body = (
        <div className="docs-editor-bullet">
          <div {...editableProps} />
        </div>
      );
      break;
    case 'quote':
      body = <blockquote {...editableProps} />;
      break;
    case 'callout':
      body = (
        <div className="docs-editor-callout">
          <Icon name="lightbulb" size={18} aria-hidden="true" />
          <div {...editableProps} />
        </div>
      );
      break;
    case 'code':
      body = (
        <div className="docs-editor-code">
          <div className="docs-editor-code-bar">
            <span>CSS</span>
            <button
              type="button"
              className="docs-editor-code-copy"
              data-copied={copied || undefined}
              onClick={async () => {
                if (!(await copyText(block.text))) {
                  toast.error(COPY_FAIL_MESSAGE, { placement: TOAST_PLACEMENT, autoClose: 3500 });
                  return;
                }
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              }}
            >
              <Icon name={copied ? 'check' : 'copy'} size={14} aria-hidden="true" />
              <span>{copied ? '복사됨' : '복사'}</span>
            </button>
          </div>
          <pre {...editableProps} />
        </div>
      );
      break;
    case 'divider':
      body = <div className="docs-editor-divider" role="separator" />;
      break;
    default:
      body = <p {...editableProps} />;
  }

  return (
    <div className="docs-editor-block" data-type={block.type} data-block-id={block.id} data-flash={flash || undefined}>
      <div className="docs-editor-gutter">
        <button
          type="button"
          className="docs-editor-gutter-button"
          tabIndex={-1}
          aria-label="아래에 블록 추가"
          title="아래에 블록 추가"
          onClick={() => onAddBelow(block.id)}
        >
          <Icon name="plus" size={16} aria-hidden="true" />
        </button>
        <ContextMenu>
          <ContextMenuTrigger
            ref={(element) => registerHandle(block.id, element)}
            className="docs-editor-gutter-button docs-editor-handle"
            role="button"
            tabIndex={-1}
            aria-label={`${label} 블록 메뉴`}
            aria-haspopup="menu"
            title="블록 메뉴 · Shift+F10"
            onClick={(event) => openBlockMenu(event.currentTarget)}
          >
            <Icon name="grip-vertical" size={16} aria-hidden="true" />
          </ContextMenuTrigger>
          <ContextMenuContent
            finalFocus={block.type === 'divider' ? undefined : editable}
            className="docs-editor-block-menu"
          >
            <ContextMenuItem disabled={first} onClick={() => onAction(block.id, 'up')}>
              <Icon name="chevron-up" size={16} aria-hidden="true" />
              위로 이동
              <ContextMenuShortcut>Ctrl+Shift+↑</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem disabled={last} onClick={() => onAction(block.id, 'down')}>
              <Icon name="chevron-down" size={16} aria-hidden="true" />
              아래로 이동
              <ContextMenuShortcut>Ctrl+Shift+↓</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onClick={() => onAction(block.id, 'duplicate')}>
              <Icon name="copy" size={16} aria-hidden="true" />
              복제
              <ContextMenuShortcut>Ctrl+D</ContextMenuShortcut>
            </ContextMenuItem>
            {block.type !== 'divider' && (
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <Icon name="refresh-cw" size={16} aria-hidden="true" />
                  변환
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  <ContextMenuRadioGroup
                    value={block.type}
                    onValueChange={(value) => onConvert(block.id, value as DocsBlockType)}
                  >
                    {convertibleTypes.map((type) => (
                      <ContextMenuRadioItem key={type} value={type}>
                        {docsBlockLabels[type]}
                      </ContextMenuRadioItem>
                    ))}
                  </ContextMenuRadioGroup>
                </ContextMenuSubContent>
              </ContextMenuSub>
            )}
            {block.type !== 'divider' && (
              <ContextMenuItem onClick={() => onAction(block.id, 'comment')}>
                <Icon name="message-square-more" size={16} aria-hidden="true" />
                댓글 달기
              </ContextMenuItem>
            )}
            <ContextMenuSeparator />
            <ContextMenuItem variant="destructive" onClick={() => onAction(block.id, 'delete')}>
              <Icon name="trash-2" size={16} aria-hidden="true" />
              삭제
              <ContextMenuShortcut>Ctrl+Shift+⌫</ContextMenuShortcut>
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </div>
      <div className="docs-editor-block-body">{body}</div>
      {(comments > 0 || presence) && (
        <div className="docs-editor-block-aside">
          {presence && (
            <span className="docs-editor-presence-tag" title={`${presence.name} 님이 보고 있습니다`}>
              <Avatar size="xs" initials={presence.initials} color={presence.color} aria-hidden="true" />
              <span className="nw-sr-only">{presence.name} 님이 이 블록을 보고 있습니다</span>
            </span>
          )}
          {comments > 0 && (
            <button
              type="button"
              className="docs-editor-comment-chip"
              aria-label={`이 블록의 댓글 ${comments}개 보기`}
              onClick={() => onShowComments(block.id)}
            >
              <Icon name="message-circle" size={14} aria-hidden="true" />
              {comments}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
