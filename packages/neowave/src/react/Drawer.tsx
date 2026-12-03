import React, { forwardRef, useId, useRef } from 'react';
import { resetSwipe, useSwipeDismiss, type SwipeDirection } from './motion';
import { cx } from './utils';

export type DrawerSide = 'start' | 'end';

export interface DrawerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 열림 여부 (제어). 주지 않으면 비제어로 동작한다 */
  open?: boolean;

  /** 열림 상태가 바뀔 때 호출된다 */
  onOpenChange?: (open: boolean) => void;

  /**
   * 숨은 토글 체크박스(`nw-drawer__toggle`)의 id. 비제어 Drawer를 바깥에서 열 때
   * `<label htmlFor={toggleId}>`로 가리킨다. 생략하면 내부에서 만든 id를 쓴다.
   * (`id`는 루트 `<div>`에 붙는다.)
   */
  toggleId?: string;

  /**
   * 서랍이 나오는 쪽
   * @default 'start'
   */
  side?: DrawerSide;

  /**
   * 넓은 화면에서 항상 펼쳐 둔다 (`lg` 이상).
   * 사이드바 레이아웃을 만들 때 쓴다.
   * @default false
   */
  alwaysOpenOnDesktop?: boolean;

  /** 서랍 안에 들어갈 내용 (보통 `Menu`) */
  sidebar: React.ReactNode;

  /** 서랍에 적용할 추가 클래스 (폭 지정 등) */
  sidebarClassName?: string;

  /** 본문 내용 */
  children: React.ReactNode;
}

/**
 * NEOWAVE Drawer — `nw-drawer`
 *
 * 서랍은 숨은 체크박스(`nw-drawer__toggle`)로 열고 닫는다. React에서는 그 체크박스를
 * 제어 컴포넌트로 다뤄 `open` / `onOpenChange`로 노출한다.
 *
 * 제어형(`open` + `onOpenChange`)이면 여는 버튼에서 `open`을 `true`로 바꾸면 된다.
 * 비제어형이면 `toggleId`를 주고 `<label htmlFor={toggleId}>`로 토글을 가리킨다.
 * 라벨은 페이지 어디에 있어도 되고, 눌리면 `onOpenChange`도 호출된다.
 *
 * @example
 * ```tsx
 * // 제어형
 * const [open, setOpen] = useState(false);
 *
 * <Drawer
 *   open={open}
 *   onOpenChange={setOpen}
 *   sidebar={<Menu items={navItems} />}
 * >
 *   <Button onClick={() => setOpen(true)}>메뉴 열기</Button>
 * </Drawer>
 *
 * // 비제어형
 * <Drawer toggleId="app-drawer" sidebar={<Menu items={navItems} />}>
 *   <Button as="label" htmlFor="app-drawer">메뉴 열기</Button>
 * </Drawer>
 * ```
 */
export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(({
  open,
  onOpenChange,
  toggleId: toggleIdProp,
  side = 'start',
  alwaysOpenOnDesktop = false,
  sidebar,
  sidebarClassName,
  className,
  children,
  ...props
}, ref) => {
  const generatedId = useId();
  const toggleId = toggleIdProp ?? generatedId;
  const isControlled = open !== undefined;

  // 패널을 닫는 쪽으로 끌어 닫는다. 열린 오버레이일 때만(넓은 화면에 붙은 사이드바는 제외).
  const toggleRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useSwipeDismiss(panelRef, {
    direction: (panel): SwipeDirection => {
      const rtl = getComputedStyle(panel).direction === 'rtl';
      return (side === 'end') !== rtl ? 'right' : 'left';
    },
    canStart: () => {
      const sideLayer = panelRef.current?.parentElement;
      return !!toggleRef.current?.checked && !!sideLayer && getComputedStyle(sideLayer).position === 'fixed';
    },
    onDismiss: () => {
      const panel = panelRef.current;
      const toggle = toggleRef.current;
      if (!panel || !toggle) return;
      // 체크박스를 누른 것처럼 닫는다 — onChange → onOpenChange(false)
      toggle.click();
      requestAnimationFrame(() => {
        // 제어형에서 부모가 닫지 않았다 → 끈 거리를 지워 제자리로 돌아온다
        if (toggle.checked) {
          resetSwipe(panel);
          return;
        }
        // 닫히는 동안은 놓은 자리에서 이어서 나가고, 다 닫힌 뒤에 끈 거리를 지운다
        let done = false;
        const clear = () => {
          if (done) return;
          done = true;
          panel.removeEventListener('transitionend', onEnd);
          resetSwipe(panel);
        };
        const onEnd = (event: TransitionEvent) => {
          if (event.target === panel && event.propertyName !== 'transform') clear();
        };
        panel.addEventListener('transitionend', onEnd);
        window.setTimeout(clear, 600);
      });
    },
  });

  return (
    <div
      ref={ref}
      className={cx(
        'nw-drawer',
        side === 'end' && 'nw-drawer--end',
        alwaysOpenOnDesktop && 'nw-drawer--open-lg',
        className,
      )}
      {...props}
    >
      <input
        ref={toggleRef}
        id={toggleId}
        type="checkbox"
        className="nw-drawer__toggle"
        checked={isControlled ? open : undefined}
        onChange={(event) => onOpenChange?.(event.target.checked)}
      />

      <div className="nw-drawer__content">{children}</div>

      <div className="nw-drawer__side">
        {/* 배경을 누르면 닫힌다 */}
        <label htmlFor={toggleId} aria-label="닫기" className="nw-drawer__overlay" />
        <div ref={panelRef} className={cx('nw-drawer__panel', sidebarClassName)}>
          {sidebar}
        </div>
      </div>
    </div>
  );
});

Drawer.displayName = 'Drawer';

export default Drawer;
