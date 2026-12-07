import React, { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from './utils';
import { AutoHeight } from './AutoHeight';
import { Loading } from './Loading';
import { Highlight } from './Highlight';
import { Icon } from './Icon';
import { Input } from './Input';
import { Kbd, KbdGroup } from './Kbd';
import { Modal, type ModalSize } from './Modal';

export interface CommandItem {
  /** 팔레트 안에서 하나뿐인 값. `onSelect`로 넘어간다. 같은 항목을 두 그룹에 두려면 id를 다르게 준다 */
  id: string;

  /** 이름. 항목의 접근 이름이고, 내장 거르기가 찾는 글자다 */
  label: string;

  /** 이름 아래의 보조 설명 */
  description?: React.ReactNode;

  /** 앞쪽 아이콘 */
  icon?: React.ReactNode;

  /** 단축키. 키 하나씩 `KbdGroup`으로 그린다 */
  shortcut?: readonly React.ReactNode[];

  /** 거르기에만 쓰는 다른 이름(영문 이름, 동의어) */
  keywords?: string | readonly string[];

  /** 고를 수 없다. 키보드 이동에서 건너뛴다 */
  disabled?: boolean;

  /**
   * 이름 자리를 직접 그린다. `filter={false}`로 직접 거를 때 맞은 글자를 표시하는 데 쓴다.
   * 주면 내장 강조는 하지 않는다. 접근 이름은 그대로 `label`이다.
   */
  content?: React.ReactNode;

  /** 단축키 앞, 오른쪽 끝에 붙는 내용(상태 태그 등) */
  trailing?: React.ReactNode;

  /**
   * 이름 바로 뒤, 같은 줄의 흐린 작은 글 — 파일의 폴더 · 현재 위치(VS Code 빠르게 열기).
   * 두 줄로 놓을 설명은 `description`. 글이면 거르기에도 쓴다
   */
  detail?: React.ReactNode;
}

export interface CommandGroup {
  /** 그룹 키 */
  id: string;

  /** 그룹 제목. 없으면 제목 없이 묶는다 */
  heading?: React.ReactNode;

  items: readonly CommandItem[];
}

export interface CommandProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'> {
  /** 그룹과 항목. 빈 그룹은 그리지 않는다 */
  groups: readonly CommandGroup[];

  /** 항목을 고르면(Enter·클릭) 호출된다 */
  onSelect?: (id: string, item: CommandItem) => void;

  /** 검색어 (제어) */
  query?: string;

  /** 처음 검색어 (비제어) */
  defaultQuery?: string;

  /** 검색어가 바뀔 때 호출된다 */
  onQueryChange?: (query: string) => void;

  /**
   * 내장 거르기. 이름·설명(글자일 때)·keywords에서 부분 일치로 찾고, 이름에서 맞은 글자를 강조한다.
   * `false`면 `groups`를 그대로 그린다 — 직접 거를 때(퍼지 검색, 접두어 모드) `onQueryChange`와 함께 쓴다.
   * @default true
   */
  filter?: boolean;

  /** 하이라이트된 항목 id (제어). 주지 않으면 검색어가 바뀔 때마다 첫 항목으로 돌아간다 */
  active?: string | null;

  /** 하이라이트가 옮겨 갈 때 호출된다 */
  onActiveChange?: (id: string | null) => void;

  /** 입력란 자리표시 글자 */
  placeholder?: string;

  /**
   * 입력란의 접근 이름
   * @default placeholder 또는 '명령 검색'
   */
  inputLabel?: string;

  /**
   * 목록의 접근 이름
   * @default '결과'
   */
  listLabel?: string;

  /** 입력란 앞 아이콘. 기본은 돋보기 */
  icon?: React.ReactNode;

  /** 고를 항목이 없을 때 보여 줄 내용. 함수면 지금 검색어를 받는다 */
  empty?: React.ReactNode | ((query: string) => React.ReactNode);

  /** 아래쪽 내용(키 안내 등) */
  footer?: React.ReactNode;

  /** 입력란 ref (포커스용) */
  inputRef?: React.Ref<HTMLInputElement>;

  /**
   * 입력란 keydown. 내장 키 처리보다 먼저 불리고, `event.preventDefault()`하면 내장 처리를 건너뛴다
   */
  onInputKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;

  /**
   * 결과를 불러오는 중(서버 검색) — 입력의 아이콘이 도는 표시로 바뀌고 목록에 aria-busy.
   * 결과가 아직 없으면 빈 안내 대신 `loadingLabel`
   * @default false
   */
  loading?: boolean;

  /**
   * @default '찾는 중…'
   */
  loadingLabel?: React.ReactNode;
}

const keywordsOf = (item: CommandItem) =>
  typeof item.keywords === 'string' ? item.keywords : (item.keywords ?? []).join(' ');

function matches(item: CommandItem, needle: string) {
  if (!needle) return true;
  const description = typeof item.description === 'string' ? item.description : '';
  const detail = typeof item.detail === 'string' ? item.detail : '';
  return `${item.label} ${description} ${detail} ${keywordsOf(item)}`.toLowerCase().includes(needle);
}

/** 이름에서 검색어와 맞은 부분을 <mark>로 */
function Marked({ text, needle }: { text: string; needle: string }) {
  const at = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="nw-command__match">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

/**
 * NEOWAVE Command — `nw-command`
 *
 * 검색 입력(combobox) + 결과 목록(listbox). 포커스는 입력에 둔 채 ↑↓ Home End로 고르고 Enter로 실행한다
 * (`aria-activedescendant`). 끝에서 처음으로 돌아가고, 고를 수 없는 항목은 건너뛴다. 한글 조합 중에는 키를 받지 않는다.
 * 하이라이트 배경은 Highlight가 항목 사이를 미끄러뜨린다(README 모션 규칙 9). 목록 높이는 AutoHeight가 따라간다.
 * 대화상자로 띄우려면 `CommandDialog`를 쓴다.
 *
 * @example
 * ```tsx
 * <Command
 *   groups={[{ id: 'pages', heading: '페이지', items: [{ id: 'home', label: '홈', icon: <Icon name="house" /> }] }]}
 *   onSelect={(id) => go(id)}
 * />
 * ```
 */
export const Command = forwardRef<HTMLDivElement, CommandProps>(
  (
    {
      groups,
      onSelect,
      query: queryProp,
      defaultQuery = '',
      onQueryChange,
      filter = true,
      active: activeProp,
      onActiveChange,
      placeholder,
      inputLabel,
      listLabel = '결과',
      icon,
      empty,
      footer,
      inputRef,
      onInputKeyDown,
      loading = false,
      loadingLabel = '찾는 중…',
      className,
      ...props
    },
    ref,
  ) => {
    const baseId = useId();
    const listId = `${baseId}-list`;
    const listRef = useRef<HTMLDivElement>(null);

    const [innerQuery, setInnerQuery] = useState(defaultQuery);
    const query = queryProp ?? innerQuery;
    const needle = filter ? query.trim().toLowerCase() : '';

    const shown = useMemo(
      () =>
        groups
          .map((group) => ({ ...group, items: filter ? group.items.filter((item) => matches(item, needle)) : group.items }))
          .filter((group) => group.items.length > 0),
      [groups, filter, needle],
    );
    const flat = useMemo(() => shown.flatMap((group) => group.items), [shown]);
    const selectable = useMemo(() => flat.filter((item) => !item.disabled), [flat]);

    const [innerActive, setInnerActive] = useState<string | null>(null);
    const wanted = activeProp !== undefined ? activeProp : innerActive;
    const current = selectable.find((item) => item.id === wanted) ?? selectable[0];
    const optionId = (item: CommandItem) => `${baseId}-o${flat.indexOf(item)}`;

    const moveTo = (item: CommandItem | undefined) => {
      if (!item || item.id === current?.id) return;
      if (activeProp === undefined) setInnerActive(item.id);
      onActiveChange?.(item.id);
    };

    // 검색어가 바뀌면 (비제어일 때) 첫 항목으로
    useEffect(() => {
      if (activeProp === undefined) setInnerActive(null);
    }, [query, activeProp]);

    // 하이라이트가 목록 밖으로 나가지 않게
    useLayoutEffect(() => {
      if (!current) return;
      const option = listRef.current?.querySelector<HTMLElement>(`[id="${optionId(current)}"]`);
      option?.scrollIntoView?.({ block: 'nearest' });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current?.id]);

    const setQuery = (next: string) => {
      if (queryProp === undefined) setInnerQuery(next);
      onQueryChange?.(next);
    };

    const choose = (item: CommandItem | undefined) => {
      if (!item || item.disabled) return;
      onSelect?.(item.id, item);
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      onInputKeyDown?.(event);
      if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
      const at = current ? selectable.indexOf(current) : -1;
      const last = selectable.length - 1;
      switch (event.key) {
        case 'ArrowDown':
          if (!selectable.length) return;
          event.preventDefault();
          moveTo(selectable[at >= last ? 0 : at + 1]);
          break;
        case 'ArrowUp':
          if (!selectable.length) return;
          event.preventDefault();
          moveTo(selectable[at <= 0 ? last : at - 1]);
          break;
        case 'Home':
          if (!selectable.length) return;
          event.preventDefault();
          moveTo(selectable[0]);
          break;
        case 'End':
          if (!selectable.length) return;
          event.preventDefault();
          moveTo(selectable[last]);
          break;
        case 'Enter':
          if (!current) return;
          event.preventDefault();
          choose(current);
          break;
        default:
      }
    };

    const emptyContent =
      typeof empty === 'function' ? empty(query.trim()) : empty ?? (query.trim() ? `‘${query.trim()}’에 맞는 결과가 없습니다` : '항목이 없습니다');

    return (
      <div ref={ref} className={cx('nw-command', loading && 'nw-command--loading', className)} aria-busy={loading || undefined} {...props}>
        <Input
          ref={inputRef}
          className="nw-command__input"
          leftIcon={loading ? <Loading variant="spinner" size="xs" aria-hidden="true" /> : (icon ?? <Icon name="search" size="1em" />)}
          placeholder={placeholder}
          aria-label={inputLabel ?? placeholder ?? '명령 검색'}
          role="combobox"
          aria-expanded={selectable.length > 0}
          aria-controls={flat.length ? listId : undefined}
          aria-activedescendant={current ? optionId(current) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <AutoHeight className="nw-command__body">
          {flat.length ? (
            <Highlight
              ref={listRef}
              mode="active"
              id={listId}
              role="listbox"
              aria-label={listLabel}
              className="nw-command__list"
            >
              {shown.map((group) => {
                const headingId = `${baseId}-g-${group.id}`;
                return (
                  <div
                    key={group.id}
                    role="group"
                    aria-labelledby={group.heading ? headingId : undefined}
                    className="nw-command__group"
                  >
                    {group.heading && (
                      <div id={headingId} className="nw-command__heading">
                        {group.heading}
                      </div>
                    )}
                    {group.items.map((item) => {
                      const selected = item === current;
                      return (
                        <div
                          key={item.id}
                          id={optionId(item)}
                          role="option"
                          aria-selected={selected}
                          aria-disabled={item.disabled || undefined}
                          className="nw-command__item"
                          onPointerMove={() => !item.disabled && moveTo(item)}
                          // 입력의 포커스를 지킨다
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => choose(item)}
                        >
                          {item.icon && (
                            <span className="nw-command__icon" aria-hidden="true">
                              {item.icon}
                            </span>
                          )}
                          <span className="nw-command__text">
                            <span className="nw-command__label">
                              {item.detail != null && item.detail !== false ? (
                                <>
                                  <span className="nw-command__name">{item.content ?? <Marked text={item.label} needle={needle} />}</span>
                                  <span className="nw-command__detail">{item.detail}</span>
                                </>
                              ) : (
                                (item.content ?? <Marked text={item.label} needle={needle} />)
                              )}
                            </span>
                            {item.description && <span className="nw-command__description">{item.description}</span>}
                          </span>
                          {item.trailing && <span className="nw-command__trailing">{item.trailing}</span>}
                          {item.shortcut && <KbdGroup keys={[...item.shortcut]} size="xs" className="nw-command__shortcut" />}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </Highlight>
          ) : (
            <div className="nw-command__empty" role="status">
              {loading ? loadingLabel : emptyContent}
            </div>
          )}
        </AutoHeight>
        {footer && <div className="nw-command__footer">{footer}</div>}
      </div>
    );
  },
);

Command.displayName = 'Command';

export interface CommandDialogProps extends CommandProps {
  /** 열림 여부 */
  open: boolean;

  /** 닫기를 요청할 때(Escape, 배경 클릭, 항목 선택) 호출된다. 여기서 `open`을 false로 바꾼다 */
  onClose: () => void;

  /**
   * 대화상자의 접근 이름
   * @default '명령 팔레트'
   */
  label?: string;

  /**
   * 대화상자 너비
   * @default 'sm'
   */
  size?: ModalSize;

  /**
   * 항목을 고르면 닫는다(`onClose` 다음에 `onSelect`)
   * @default true
   */
  closeOnSelect?: boolean;

  /** 대화상자 상자(`nw-modal__box`)에 더할 클래스 */
  boxClassName?: string;
}

/** CommandDialog의 기본 키 안내 */
export const COMMAND_DIALOG_KEYS = (
  <>
    <span>
      <KbdGroup keys={['↑', '↓']} size="xs" separator="" /> 이동
    </span>
    <span>
      <Kbd size="xs">Enter</Kbd> 실행
    </span>
    <span>
      <Kbd size="xs">Esc</Kbd> 닫기
    </span>
  </>
);

/**
 * NEOWAVE CommandDialog — Modal(위쪽) 안의 Command
 *
 * Escape·배경 클릭·포커스 가두기와 되돌리기는 Modal이 맡는다. 열릴 때마다 입력에 포커스를 두고,
 * 비제어 검색어·하이라이트는 처음으로 돌아간다. `footer`를 주지 않으면 키 안내를 보여 준다(`null`이면 숨김).
 *
 * @example
 * ```tsx
 * <CommandDialog open={open} onClose={() => setOpen(false)} groups={groups} onSelect={run} />
 * ```
 */
export const CommandDialog = forwardRef<HTMLDivElement, CommandDialogProps>(
  (
    { open, onClose, label = '명령 팔레트', size = 'sm', closeOnSelect = true, boxClassName, onSelect, footer, inputRef, ...props },
    ref,
  ) => {
    const input = useRef<HTMLInputElement | null>(null);
    const setInput = (node: HTMLInputElement | null) => {
      input.current = node;
      if (typeof inputRef === 'function') inputRef(node);
      else if (inputRef) (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
    };
    // 열 때마다 새 Command — 비제어 상태(검색어·하이라이트)를 처음으로
    const [session, setSession] = useState(0);
    const wasOpen = useRef(open);
    useLayoutEffect(() => {
      if (open && !wasOpen.current) setSession((value) => value + 1);
      wasOpen.current = open;
    }, [open]);

    return (
      <Modal
        open={open}
        onClose={onClose}
        header={false}
        placement="top"
        size={size}
        aria-label={label}
        boxClassName={cx('nw-command-dialog', boxClassName)}
        onOpen={() => requestAnimationFrame(() => input.current?.focus())}
      >
        <Command
          key={session}
          ref={ref}
          inputRef={setInput}
          footer={footer === undefined ? COMMAND_DIALOG_KEYS : footer}
          onSelect={(id, item) => {
            if (closeOnSelect) onClose();
            onSelect?.(id, item);
          }}
          {...props}
        />
      </Modal>
    );
  },
);

CommandDialog.displayName = 'CommandDialog';

/** 단축키 글자 → aria-keyshortcuts 이름 */
const KEY_NAME: Record<string, string> = {
  Ctrl: 'Control',
  '⌃': 'Control',
  Cmd: 'Meta',
  '⌘': 'Meta',
  Alt: 'Alt',
  Option: 'Alt',
  '⌥': 'Alt',
  Shift: 'Shift',
  '⇧': 'Shift',
};

const TRIGGER_SIZE: Record<'sm' | 'md', string> = {
  sm: 'nw-command-trigger--sm',
  md: 'nw-command-trigger--md',
};

export interface CommandTriggerProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /**
   * 칸 안의 흐린 안내(버튼 이름이 된다)
   * @default '검색'
   */
  children?: React.ReactNode;
  /**
   * 오른쪽 끝 단축키 안내. `null`이면 숨긴다. 글자면 `aria-keyshortcuts`도 채운다(Ctrl → Control, ⌘ → Meta).
   * 단축키를 실제로 받는 것은 쓰는 쪽이다
   * @default ['Ctrl', 'K']
   */
  shortcut?: readonly React.ReactNode[] | null;
  /** 앞 아이콘. 기본은 돋보기 */
  icon?: React.ReactNode;
  /**
   * 높이 — Input의 sm · md와 같다
   * @default 'md'
   */
  size?: 'sm' | 'md';
}

/**
 * NEOWAVE CommandTrigger — `nw-command-trigger`
 *
 * 검색칸처럼 보이는 버튼 — 누르면 `CommandDialog`를 연다(`aria-haspopup="dialog"`). 돋보기 · 흐린 안내 · 단축키(Kbd).
 * 부모 폭을 채운다. 단축키 안내는 보이기만 하고 읽지 않으며(`aria-keyshortcuts`로 알린다), 키를 받는 것은 쓰는 쪽이다.
 *
 * @example
 * ```tsx
 * <CommandTrigger onClick={() => setOpen(true)}>페이지나 작업 찾기…</CommandTrigger>
 * <CommandDialog open={open} onClose={() => setOpen(false)} groups={groups} onSelect={run} />
 * ```
 */
export const CommandTrigger = forwardRef<HTMLButtonElement, CommandTriggerProps>(
  ({ children = '검색', shortcut = ['Ctrl', 'K'], icon, size = 'md', className, ...props }, ref) => {
    const keys = shortcut?.every((key) => typeof key === 'string')
      ? (shortcut as readonly string[]).map((key) => KEY_NAME[key] ?? key).join('+')
      : undefined;
    return (
      <button
        ref={ref}
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts={keys}
        className={cx('nw-command-trigger', TRIGGER_SIZE[size], className)}
        {...props}
      >
        <span className="nw-command-trigger__icon" aria-hidden="true">
          {icon ?? <Icon name="search" size="1em" />}
        </span>
        <span className="nw-command-trigger__text">{children}</span>
        {shortcut && shortcut.length > 0 && (
          <KbdGroup keys={[...shortcut]} size="xs" className="nw-command-trigger__keys" aria-hidden="true" />
        )}
      </button>
    );
  },
);

CommandTrigger.displayName = 'CommandTrigger';

export default Command;
