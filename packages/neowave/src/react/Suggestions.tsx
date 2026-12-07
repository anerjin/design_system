import React, { forwardRef, useLayoutEffect } from 'react';
import { Highlight } from './Highlight';
import { Loading } from './Loading';
import { cx } from './utils';

export interface SuggestionItem {
  /** 고유 키. 항목의 id(`${id}-${key}`)도 이것으로 만든다 */
  key: string;
  /** 항목 이름 */
  label: React.ReactNode;
  /** 이름 아래 설명 한 줄 */
  description?: React.ReactNode;
  /** 앞쪽 아이콘·아바타 (장식) */
  icon?: React.ReactNode;
  /** 고를 수 없는 항목. 방향키가 건너뛴다 */
  disabled?: boolean;
  /** 줄 끝의 작은 글자 — 바로 쓰는 단축 입력(`#`, `/h1`), 사람 수, 아이디 같은 보조 정보 */
  meta?: React.ReactNode;
}

export type SuggestionsPlacement = 'bottom' | 'top';
export type SuggestionsIconStyle = 'plain' | 'tile';

const ICON_STYLE: Record<SuggestionsIconStyle, string> = {
  plain: '',
  tile: 'nw-suggestions--icon-tile',
};

const PLACEMENT: Record<SuggestionsPlacement, string> = {
  bottom: 'nw-suggestions--bottom',
  top: 'nw-suggestions--top',
};

/** 항목의 DOM id. 입력 필드의 `aria-activedescendant`에 넣는다 */
export function suggestionId(listId: string, key: string): string {
  return `${listId}-${key}`;
}

export interface SuggestionsKeyOptions {
  items: readonly SuggestionItem[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onSelect: (item: SuggestionItem, index: number) => void;
  onClose: () => void;
}

/**
 * 제안 목록이 열려 있는 동안 입력 필드의 keydown에서 부른다. 처리했으면 `true`(기본 동작을 막았다).
 *
 * - ↑/↓: 고를 수 있는 항목 사이를 돌며 이동(끝에서 처음으로)
 * - Enter/Tab: 활성 항목을 고른다. 활성 항목이 없으면(범위 밖·disabled) 첫 고를 수 있는 항목으로 옮기기만 한다.
 *   고를 수 있는 항목이 하나도 없을 때만 목록을 닫고 `false` — 줄바꿈·보내기는 필드가 한다
 * - Escape: 목록만 닫는다(바깥 대화상자까지 닫히지 않게 전파를 멈춘다)
 * - 한글 조합 중에는 아무것도 하지 않는다
 */
export function suggestionsKeyDown(event: React.KeyboardEvent, options: SuggestionsKeyOptions): boolean {
  if (event.nativeEvent.isComposing || event.keyCode === 229) return false;
  const { items, activeIndex, onActiveIndexChange, onSelect, onClose } = options;
  const enabled = items.flatMap((item, index) => (item.disabled ? [] : [index]));
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp': {
      if (!enabled.length) return false;
      event.preventDefault();
      const at = enabled.indexOf(activeIndex);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = at < 0 ? (step > 0 ? 0 : enabled.length - 1) : (at + step + enabled.length) % enabled.length;
      onActiveIndexChange(enabled[next]);
      return true;
    }
    case 'Enter':
    case 'Tab': {
      if (!enabled.length) {
        onClose();
        return false;
      }
      event.preventDefault();
      const item = items[activeIndex];
      if (item && !item.disabled) onSelect(item, activeIndex);
      // 활성 항목이 어긋났다(쓰는 쪽이 목록을 거른 뒤 순서를 되돌리지 않았다): 고르지도, 필드에 넘기지도 않는다
      else onActiveIndexChange(enabled[0]);
      return true;
    }
    case 'Escape':
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return true;
    default:
      return false;
  }
}

export interface SuggestionsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> {
  /** 목록(listbox)의 id. 필드의 `aria-controls`가 가리킨다 */
  id: string;

  /** 보여 줄 항목 (거르는 일은 쓰는 쪽이 한다) */
  items: readonly SuggestionItem[];

  /** 활성(하이라이트된) 항목의 순서 */
  activeIndex: number;

  /** 포인터가 항목 위를 지나갈 때 */
  onActiveIndexChange?: (index: number) => void;

  /** 항목을 눌렀을 때 */
  onSelect: (item: SuggestionItem, index: number) => void;

  /** 목록의 접근 이름(aria-label), 예: '멘션할 사람' */
  label: string;

  /** 목록 위의 작은 제목 (보이기만 한다, 예: ‘ab’ 찾기) */
  heading?: React.ReactNode;

  /**
   * 항목이 없을 때의 문구
   * @default '일치하는 항목이 없습니다'
   */
  empty?: React.ReactNode;

  /**
   * 필드의 어느 쪽에 뜨는지. 나타나는 방향과 크기 변화의 기준점이 따라간다.
   * 위치(top/left/bottom)는 쓰는 쪽이 className이나 style로 준다.
   * @default 'bottom'
   */
  placement?: SuggestionsPlacement;

  /**
   * 아이콘 모양 — plain은 글자색 아이콘, tile은 테두리 있는 네모 칸(블록 넣기 · 슬래시 명령 메뉴)
   * @default 'plain'
   */
  iconStyle?: SuggestionsIconStyle;

  /** 항목을 불러오는 중(서버에서 사람 · 문서 찾기) — 목록 아래(비었으면 빈 문구 대신) 진행 줄을 보인다 */
  loading?: boolean;

  /**
   * 불러오는 중 문구
   * @default '찾는 중…'
   */
  loadingLabel?: string;
}

/**
 * NEOWAVE Suggestions — `nw-suggestions`
 *
 * 입력 필드에 붙는 제안 목록 — `@`멘션, `/`명령처럼 글을 쓰다가 고르는 목록.
 * 포커스는 필드에 그대로 두고(`aria-activedescendant`), 필드의 keydown에서 `suggestionsKeyDown`을 부른다.
 * 목록 안을 눌러도 필드가 포커스를 잃지 않는다. 활성 항목은 늘 보이게 스크롤하고,
 * 배경 하나가 항목 사이를 미끄러진다(Highlight, Command와 같은 모양).
 * 블록 넣기 메뉴처럼 아이콘을 네모 칸에 담으려면 `iconStyle="tile"`, 줄 끝 단축 입력 · 보조 정보는 항목의 `meta`,
 * 서버에서 찾는 동안은 `loading`.
 *
 * @example
 * ```tsx
 * <Textarea
 *   aria-autocomplete="list"
 *   aria-controls={open ? 'mentions' : undefined}
 *   aria-activedescendant={open && items[index] ? suggestionId('mentions', items[index].key) : undefined}
 *   onKeyDown={(e) => open && suggestionsKeyDown(e, { items, activeIndex: index, onActiveIndexChange: setIndex, onSelect, onClose })}
 * />
 * {open && <Suggestions id="mentions" label="멘션할 사람" items={items} activeIndex={index} onActiveIndexChange={setIndex} onSelect={onSelect} />}
 * ```
 */
export const Suggestions = forwardRef<HTMLDivElement, SuggestionsProps>(({
  id,
  items,
  activeIndex,
  onActiveIndexChange,
  onSelect,
  label,
  heading,
  empty = '일치하는 항목이 없습니다',
  placement = 'bottom',
  iconStyle = 'plain',
  loading = false,
  loadingLabel = '찾는 중…',
  className,
  onMouseDown,
  ...props
}, ref) => {
  const activeKey = items[activeIndex]?.key;

  // 활성 항목이 목록 밖으로 나가지 않게 (목록만 스크롤한다)
  useLayoutEffect(() => {
    if (activeKey === undefined) return;
    document.getElementById(suggestionId(id, activeKey))?.scrollIntoView?.({ block: 'nearest' });
  }, [id, activeKey]);

  return (
    <div
      ref={ref}
      className={cx('nw-suggestions', PLACEMENT[placement], ICON_STYLE[iconStyle], className)}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        // 필드의 포커스(와 캐럿)를 지킨다
        event.preventDefault();
      }}
      {...props}
    >
      {heading && (
        <div className="nw-suggestions__heading" aria-hidden="true">
          {heading}
        </div>
      )}
      <Highlight mode="active" id={id} role="listbox" aria-label={label} className="nw-suggestions__list">
        {items.map((item, index) => (
          <div
            key={item.key}
            id={suggestionId(id, item.key)}
            role="option"
            aria-selected={index === activeIndex}
            aria-disabled={item.disabled || undefined}
            className="nw-suggestions__item"
            onPointerMove={() => {
              if (!item.disabled && index !== activeIndex) onActiveIndexChange?.(index);
            }}
            onClick={() => {
              if (!item.disabled) onSelect(item, index);
            }}
          >
            {item.icon && (
              <span className="nw-suggestions__icon" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span className="nw-suggestions__text">
              <span className="nw-suggestions__label">{item.label}</span>
              {item.description && <span className="nw-suggestions__description">{item.description}</span>}
            </span>
            {item.meta != null && <span className="nw-suggestions__meta">{item.meta}</span>}
          </div>
        ))}
      </Highlight>
      {loading ? (
        <Loading size="xs" label={loadingLabel} labelPosition="right" className="nw-suggestions__loading" />
      ) : (
        !items.length && (
          <div className="nw-suggestions__empty" role="status">
            {empty}
          </div>
        )
      )}
    </div>
  );
});

Suggestions.displayName = 'Suggestions';

export default Suggestions;
