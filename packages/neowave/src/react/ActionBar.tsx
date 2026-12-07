import React, { forwardRef, useId, useRef } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { SlidingNumber } from './SlidingNumber';
import { cx } from './utils';

export type ActionBarPosition = 'sticky-bottom' | 'inline' | 'floating' | 'embedded';

const POSITION: Record<ActionBarPosition, string> = {
  'sticky-bottom': 'nw-action-bar--sticky-bottom',
  inline: 'nw-action-bar--inline',
  floating: 'nw-action-bar--floating',
  embedded: 'nw-action-bar--embedded',
};

/** 막대 안에서 화살표로 오갈 수 있는 것 */
const FOCUSABLE =
  'button:not(:disabled), a[href], [role="button"]:not([aria-disabled="true"]), select:not(:disabled), input:not(:disabled)';

/** 화살표가 제 할 일(글자 커서·값 고르기)을 하는 곳 — 막대가 가로채지 않는다 */
const OWNS_ARROWS = 'input, select, textarea, [role="menu"], [role="listbox"], [role="slider"]';

export interface ActionBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 보이기. 닫으면 바로 사라지고 포커스·보조기기에서도 빠진다 */
  open: boolean;

  /** 고른 개수 — 숫자 알약으로 굴러가며 바뀐다. 닫히는 동안에는 마지막 개수를 보인다 */
  count?: number;

  /** 개수 뒤의 글(“명 선택됨”), 개수가 없으면 막대의 요약 글 */
  label?: React.ReactNode;

  /**
   * 저장을 마친 상태(저장 바). 개수·label 대신 성공 아이콘과 `savedLabel`을 보이고 그 글을 화면 낭독기에 알린다(aria-live).
   * 버튼(actions)은 비켜나니 그 안에 있던 포커스는 화면이 옮긴다
   */
  saved?: boolean;

  /**
   * `saved`일 때의 글
   * @default '저장했습니다'
   */
  savedLabel?: React.ReactNode;

  /** 오른쪽 버튼들 */
  actions?: React.ReactNode;

  /** 주면 끝에 ✕ 버튼이 생기고 Escape로도 부른다 */
  onClear?: () => void;

  /**
   * ✕ 버튼 이름
   * @default '선택 해제'
   */
  clearLabel?: string;

  /**
   * 놓는 방식. sticky-bottom = 스크롤 영역 아래에 붙어 떠오르는 막대(그림자),
   * inline = 제자리에서 높이를 열며 내려오는 납작한 막대,
   * floating = 화면(뷰포트) 아래 가운데에 떠 있는 내용 폭의 막대 — 페이지 전체가 목록일 때(사진 · 파일),
   * embedded = 이미 있는 도구 줄 안에 테두리 · 바탕 없이 들어가 그 자리의 도구를 대신한다(메일 목록 위 줄)
   * @default 'sticky-bottom'
   */
  position?: ActionBarPosition;
}

/**
 * NEOWAVE ActionBar — `nw-action-bar`
 *
 * 고른 항목에 대한 일괄 작업(“3명 선택됨 · 역할 변경 · 삭제 · ✕”)이나 저장하지 않은 변경(“변경 2개 · 되돌리기 · 저장”)을
 * 담는 막대. `role="toolbar"`이고 이름은 요약 글(개수 + label)이 된다(aria-label로 바꿀 수 있다).
 * ←→·Home·End로 버튼 사이를 오가고, `onClear`가 있으면 Escape가 선택을 지운다.
 * 열 때는 떠오르고 닫을 때는 바로 사라진다. 닫힌 막대에 포커스가 있었다면 옮기는 것은 화면 몫이다.
 * 놓는 곳(`position`)은 스크롤 영역 아래 · 제자리 · 화면 아래 가운데 · 다른 도구 줄 안.
 *
 * @example
 * ```tsx
 * <ActionBar
 *   open={selected.length > 0}
 *   count={selected.length}
 *   label="명 선택됨"
 *   onClear={() => setSelected([])}
 *   actions={<Button size="sm" variant="soft" color="error">삭제</Button>}
 * />
 * <ActionBar open={dirty > 0 || saved} saved={saved} label={`저장하지 않은 변경 ${dirty}개`} actions={<Button size="sm" color="primary">저장</Button>} />
 * ```
 */
export const ActionBar = forwardRef<HTMLDivElement, ActionBarProps>(({
  open,
  count,
  label,
  saved = false,
  savedLabel = '저장했습니다',
  actions,
  onClear,
  clearLabel = '선택 해제',
  position = 'sticky-bottom',
  className,
  style,
  onKeyDown,
  ...props
}, ref) => {
  const summaryId = useId();
  // 닫히는 동안에는 열려 있던 마지막 모습(개수 또는 저장 완료)을 보인다 — 닫는 순간 개수가 0이 되어도
  const lastCount = useRef(count);
  const lastSaved = useRef(saved);
  if (open) {
    lastSaved.current = saved;
    if (!saved && count !== undefined) lastCount.current = count;
  }
  const shownSaved = open ? saved : lastSaved.current;
  const shownCount = shownSaved ? undefined : open ? count : lastCount.current;
  const hasSummary = shownSaved || shownCount !== undefined || label !== undefined;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    const target = event.target as HTMLElement;
    if (event.key === 'Escape' && onClear) {
      event.preventDefault();
      onClear();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || target.closest(OWNS_ARROWS)) return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (item) => !item.closest(OWNS_ARROWS),
    );
    const index = items.indexOf(target);
    if (index < 0 || items.length < 2) return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : (index + step + items.length) % items.length;
    event.preventDefault();
    items[next].focus();
  };

  return (
    <div className={cx('nw-action-bar', POSITION[position], open && 'is-open', className)} style={style}>
      <div className="nw-action-bar__clip">
        <div
          ref={ref}
          role="toolbar"
          aria-labelledby={props['aria-label'] || !hasSummary ? undefined : summaryId}
          className="nw-action-bar__bar"
          onKeyDown={handleKeyDown}
          {...props}
        >
          {hasSummary && (
            <span id={summaryId} className="nw-action-bar__summary">
              {shownSaved ? (
                <span className="nw-action-bar__saved">
                  <Icon name="circle-check" size={16} className="nw-action-bar__saved-icon" />
                  {savedLabel}
                </span>
              ) : (
                <>
                  {shownCount !== undefined && (
                    <span className="nw-action-bar__count">
                      <SlidingNumber value={shownCount} />
                    </span>
                  )}
                  {label}
                </>
              )}
            </span>
          )}
          {actions && !shownSaved && <div className="nw-action-bar__actions">{actions}</div>}
          {onClear && (
            <Button
              size="sm"
              variant="ghost"
              shape="square"
              className="nw-action-bar__clear"
              aria-label={clearLabel}
              title={`${clearLabel} (Esc)`}
              onClick={onClear}
            >
              <Icon name="x" size={16} />
            </Button>
          )}
        </div>
      </div>
      <span className="nw-sr-only" aria-live="polite">
        {open && saved ? savedLabel : ''}
      </span>
    </div>
  );
});

ActionBar.displayName = 'ActionBar';

export default ActionBar;
