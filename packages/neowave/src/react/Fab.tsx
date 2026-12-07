import React, { forwardRef } from 'react';
import { cx } from './utils';

export interface FabAction {
  /** 고유 식별자 */
  id: string;

  /** 버튼 안 아이콘 */
  icon: React.ReactNode;

  /** 버튼 옆에 붙는 설명 */
  label?: React.ReactNode;

  /** 클릭 핸들러 */
  onClick?: () => void;
}

export interface FabProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 접혀 있을 때 보이는 메인 버튼의 아이콘 */
  icon: React.ReactNode;

  /** 펼쳤을 때 나오는 버튼들 */
  actions?: FabAction[];

  /**
   * 펼쳤을 때 메인 버튼 자리에 놓일 주요 동작.
   * 주면 그 자리에서 바로 실행할 수 있다.
   */
  mainAction?: FabAction;

  /** 펼쳤을 때 메인 버튼 자리에 놓일 닫기 버튼 */
  closeIcon?: React.ReactNode;

  /**
   * 부채꼴로 펼친다
   * @default false
   */
  flower?: boolean;

  /** 스크린리더용 설명 — `text`가 없을 때 버튼 이름 */
  label?: string;
  /**
   * 버튼 안 글자 — 넓은(extended) FAB('+ 새 글'). 주면 글자가 버튼 이름이 된다
   */
  text?: React.ReactNode;
  /**
   * `text`가 있을 때 글자를 접어 동그란 버튼만 남긴다(목록을 내릴 때). 글자는 폭이 줄며 사라지고 이름은 그대로다
   * @default false
   */
  collapsed?: boolean;
}

/** 렌더할 내용이 있는 라벨인지 (null·undefined·boolean·빈 문자열은 그리지 않는다) */
function hasContent(node: React.ReactNode): boolean {
  return node !== undefined && node !== null && typeof node !== 'boolean' && node !== '';
}

/**
 * NEOWAVE Fab — `nw-fab`
 *
 * `:focus-within`으로 펼쳐지므로 JS 상태가 없다.
 * `actions` · `mainAction`이 없으면 한 가지 동작만 하는 버튼이다 — 진짜 `<button>`이고 `onClick` · `aria-*`가 그 버튼에 붙는다.
 * `text`를 주면 글자가 붙은 넓은 버튼, `collapsed`면 글자를 접는다.
 * 위치는 스스로 잡지 않으니 `style`이나 소비자 CSS로 `position: fixed` 등을 준다.
 *
 * @example
 * ```tsx
 * <Fab
 *   style={{ position: 'fixed', insetBlockEnd: '1.5rem', insetInlineEnd: '1.5rem' }}
 *   label="빠른 작업"
 *   icon={<Icon name="plus" size={24} />}
 *   closeIcon={<Icon name="x" size={24} />}
 *   actions={[
 *     { id: 'note', icon: <Icon name="sticky-note" size="1em"  />, label: '메모' },
 *     { id: 'photo', icon: <Icon name="image" size="1em"  />, label: '사진' },
 *   ]}
 * />
 *
 * // 한 가지 동작 · 넓은 버튼
 * <Fab icon={<Icon name="plus" size={22} />} text="새 글" collapsed={scrolledDown} onClick={compose} />
 * ```
 */
export const Fab = forwardRef<HTMLDivElement, FabProps>(({
  icon,
  actions = [],
  mainAction,
  closeIcon,
  flower = false,
  label,
  text,
  collapsed = false,
  className,
  onClick,
  'aria-haspopup': ariaHaspopup,
  'aria-expanded': ariaExpanded,
  'aria-controls': ariaControls,
  ...props
}, ref) => {
  const single = actions.length === 0 && !mainAction;
  const extended = hasContent(text);
  const face = (
    <>
      {icon}
      {extended && (
        <span className="nw-fab__text">
          <span>{text}</span>
        </span>
      )}
    </>
  );
  const triggerClass = cx(
    'nw-fab__trigger nw-fab__button nw-fab__button--lg nw-fab__button--primary',
    extended && 'nw-fab__button--extended',
  );

  if (single) {
    return (
      <div
        ref={ref}
        className={cx('nw-fab', 'nw-fab--single', collapsed && 'nw-fab--collapsed', className)}
        {...props}
      >
        <button
          type="button"
          className={triggerClass}
          aria-label={extended ? undefined : label}
          aria-haspopup={ariaHaspopup}
          aria-expanded={ariaExpanded}
          aria-controls={ariaControls}
          onClick={onClick as React.MouseEventHandler<HTMLElement> | undefined}
        >
          {face}
        </button>
      </div>
    );
  }

  return (
  <div
    ref={ref}
    className={cx('nw-fab', flower && 'nw-fab--flower', collapsed && 'nw-fab--collapsed', className)}
    onClick={onClick}
    aria-haspopup={ariaHaspopup}
    aria-expanded={ariaExpanded}
    aria-controls={ariaControls}
    {...props}
  >
    {/* 트리거는 포커스를 받아야 `:focus-within`으로 펼쳐진다 */}
    <div
      tabIndex={0}
      role="button"
      aria-label={extended ? undefined : label}
      className={triggerClass}
    >
      {face}
    </div>
    {/* 포커스를 받지 않는 요소라 누르면 포커스가 빠져나가며 닫힌다 */}
    {closeIcon && (
      <div className="nw-fab__close">
        <span className="nw-fab__button nw-fab__button--lg nw-fab__button--error">{closeIcon}</span>
      </div>
    )}
    {mainAction && (
      <div className="nw-fab__main">
        <button
          type="button"
          className="nw-fab__button nw-fab__button--lg nw-fab__button--primary"
          aria-label={typeof mainAction.label === 'string' ? mainAction.label : undefined}
          onClick={mainAction.onClick}
        >
          {mainAction.icon}
        </button>
      </div>
    )}
    {actions.map((action) => (
      <div key={action.id} className="nw-fab__action">
        {hasContent(action.label) && <span className="nw-fab__label">{action.label}</span>}
        <button
          type="button"
          className="nw-fab__button"
          aria-label={typeof action.label === 'string' ? action.label : undefined}
          onClick={action.onClick}
        >
          {action.icon}
        </button>
      </div>
    ))}
  </div>
  );
});

Fab.displayName = 'Fab';

export default Fab;
