import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { resetSwipe, useSwipeDismiss, type SwipeDirection } from './motion';
import { cx } from './utils';

export type DrawerSide = 'start' | 'end';

/** 서랍 패널 폭 — sm 18rem(목록 · 메뉴) · md 20rem(사이드바 · 정보 칸) · lg 24rem(장바구니 · 필터 · 상세) · xl 30rem(편집 폼) */
export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl';

/** 패널 모양 — 화면 가장자리에 붙음 · 가장자리에서 조금 떨어져 네 모서리가 둥근 카드 */
export type DrawerVariant = 'attached' | 'floating';

const VARIANT: Record<DrawerVariant, string> = {
  attached: 'nw-drawer--attached',
  floating: 'nw-drawer--floating',
};

const SIZE: Record<DrawerSize, string> = {
  sm: 'nw-drawer--sm',
  md: 'nw-drawer--md',
  lg: 'nw-drawer--lg',
  xl: 'nw-drawer--xl',
};

export interface DrawerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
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

  /**
   * 부모 높이를 꽉 채운다. 사이드바·여러 칸이 각자 스크롤하는 앱 화면(편집기·메신저)을 감쌀 때 —
   * 본문 행이 부모 높이로 고정되고, 서랍 패널도 그 높이를 채워 안쪽 목록이 스크롤한다.
   * @default false
   */
  fill?: boolean;

  /**
   * 패널 폭. 화면이 좁으면 어느 크기든 3rem을 남기고 줄어든다.
   * @default 'sm'
   */
  size?: DrawerSize;

  /**
   * 패널 모양. floating은 화면 가장자리에서 조금 떨어져 네 모서리가 둥근 카드로 뜬다
   * @default 'attached'
   */
  variant?: DrawerVariant;

  /**
   * 패널 머리의 제목. 주면 머리(제목 + 닫기 버튼) · 스크롤하는 본문 · `footer`로 짜이고, 패널 이름이 이 제목이 된다
   * (장바구니 · 필터 · 상세). 넓은 화면에 붙은 사이드바(`alwaysOpenOnDesktop`)에서는 닫기 버튼이 숨는다
   */
  title?: React.ReactNode;

  /** 패널 아래에 붙는 버튼 줄(본문만 스크롤한다) — `title`과 함께 쓰거나 혼자 써도 된다 */
  footer?: React.ReactNode;

  /**
   * 머리의 닫기 버튼 이름
   * @default '닫기'
   */
  closeLabel?: string;

  /** 서랍 안에 들어갈 내용 (보통 `Menu`). `title` · `footer`가 있으면 그 사이의 스크롤 본문 */
  sidebar: React.ReactNode;

  /** 서랍 패널에 적용할 추가 클래스 (안쪽 배치 등 — 폭은 `size`) */
  sidebarClassName?: string;

  /**
   * 서랍 패널(`nw-drawer__panel`)에 붙일 속성. 오버레이로 열리면 패널이 `role="dialog"`가 되므로
   * 이름을 준다: `{ 'aria-label': '메뉴' }` 또는 `{ 'aria-labelledby': titleId }`.
   */
  sidebarProps?: React.HTMLAttributes<HTMLDivElement>;

  /** 본문 내용 */
  children: React.ReactNode;
}

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',');

/** 패널 안에서 Tab으로 갈 수 있는 요소 (문서 순서) */
function tabbables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((element) => {
    if (element.tabIndex < 0 || element.closest('[hidden], [inert]')) return false;
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

/** 닫힌 뒤 포커스를 돌려줄 수 있는 요소인가 — 사라졌거나 막혔으면 건드리지 않는다 */
function canRestoreFocus(element: HTMLElement | null): element is HTMLElement {
  return !!element && element.isConnected && !element.closest('[inert]') && !element.matches(':disabled');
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
 * **오버레이로 열린 동안**(좁은 화면, 또는 `alwaysOpenOnDesktop`이 아닌 서랍) 모달처럼 동작한다.
 * 패널이 `role="dialog"` · `aria-modal="true"`가 되고, 본문(`nw-drawer__content`)은 `inert`가 되며,
 * 포커스가 패널 안 첫 요소로 옮겨 가 Tab·Shift+Tab이 패널 안에서 돈다. Esc로 닫히고, 닫히면 연 요소로
 * 포커스가 돌아간다(그 요소가 사라졌으면 그대로 둔다). 넓은 화면에 붙은 사이드바는 해당하지 않는다.
 * 소비자는 포커스·inert·Esc를 따로 처리하지 않는다. 패널 이름은 `sidebarProps`로 준다(`title`을 주면 그 제목).
 *
 * `title` · `footer`를 주면 패널이 머리(제목 + 닫기) · 스크롤하는 본문 · 아래 버튼 줄로 짜인다(장바구니 · 필터).
 * `variant="floating"`은 가장자리에서 떨어진 카드로 뜬다.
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
 *   sidebarProps={{ 'aria-label': '메뉴' }}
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
  fill = false,
  size = 'sm',
  variant = 'attached',
  title,
  footer,
  closeLabel = '닫기',
  sidebar,
  sidebarClassName,
  sidebarProps,
  className,
  children,
  ...props
}, ref) => {
  const generatedId = useId();
  const toggleId = toggleIdProp ?? generatedId;
  const titleId = `${generatedId}-title`;
  const hasTitle = title !== undefined && title !== null && title !== false;
  const hasFooter = footer !== undefined && footer !== null && footer !== false;
  const composed = hasTitle || hasFooter;
  /** 패널 이름 — 쓰는 쪽이 준 이름이 먼저, 없으면 제목 */
  const named = !!(sidebarProps?.['aria-label'] || sidebarProps?.['aria-labelledby']);
  const isControlled = open !== undefined;
  // 비제어에서도 열림을 알아야 포커스를 옮길 수 있다 — 체크박스 변경을 따라간다
  const [innerOpen, setInnerOpen] = useState(false);
  const isOpen = isControlled ? !!open : innerOpen;
  // 열린 오버레이(모달)인가 — 측정해야 알 수 있어 효과에서 정한다
  const [modal, setModal] = useState(false);

  const toggleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /** 오버레이로 떠 있는가 — 넓은 화면에 붙은 사이드바(`alwaysOpenOnDesktop`)는 아니다 */
  const isOverlay = () => {
    const sideLayer = panelRef.current?.parentElement;
    return !!sideLayer && getComputedStyle(sideLayer).position === 'fixed';
  };

  /** 체크박스를 누른 것처럼 닫는다 — onChange → onOpenChange(false), 비제어면 체크 해제 */
  const requestClose = () => {
    const toggle = toggleRef.current;
    if (toggle?.checked) toggle.click();
  };

  // 패널을 닫는 쪽으로 끌어 닫는다. 열린 오버레이일 때만(넓은 화면에 붙은 사이드바는 제외).
  useSwipeDismiss(panelRef, {
    direction: (panel): SwipeDirection => {
      const rtl = getComputedStyle(panel).direction === 'rtl';
      return (side === 'end') !== rtl ? 'right' : 'left';
    },
    canStart: () => !!toggleRef.current?.checked && isOverlay(),
    onDismiss: () => {
      const panel = panelRef.current;
      const toggle = toggleRef.current;
      if (!panel || !toggle) return;
      requestClose();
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

  // 열린 오버레이 = 모달: 포커스 이동, 본문 inert, Tab 순환, Esc 닫기, 닫으면 포커스 복귀
  useEffect(() => {
    if (!isOpen) return undefined;
    const content = contentRef.current;
    const panel = panelRef.current;
    if (!content || !panel) return undefined;

    const active = document.activeElement;
    const opener = active instanceof HTMLElement && active !== document.body && !panel.contains(active) ? active : null;
    let engaged = false;
    let frame = 0;

    const engage = () => {
      if (engaged) return;
      engaged = true;
      content.setAttribute('inert', '');
      setModal(true);
      // 패널이 보이는 다음 프레임에 옮긴다 (닫힌 동안 visibility: hidden이라 포커스를 받지 못한다)
      frame = requestAnimationFrame(() => {
        if (!panel.contains(document.activeElement)) (tabbables(panel)[0] ?? panel).focus();
      });
    };
    const release = () => {
      if (!engaged) return;
      engaged = false;
      cancelAnimationFrame(frame);
      content.removeAttribute('inert');
      setModal(false);
    };
    // 창 폭이 바뀌어 붙은 사이드바가 되면(alwaysOpenOnDesktop) 모달을 푼다, 다시 좁아지면 건다
    const sync = () => (isOverlay() ? engage() : release());

    const onKeyDown = (event: KeyboardEvent) => {
      if (!engaged || event.defaultPrevented) return;
      const target = event.target instanceof Element ? event.target : null;
      // 패널 안에 열린 다른 대화상자가 있으면 그쪽 몫이다
      if (target?.closest('dialog[open]')) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = tabbables(panel);
      const current = document.activeElement;
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!(current instanceof Node) || !panel.contains(current)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && (current === first || current === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    sync();
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', sync);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', sync);
      const wasModal = engaged;
      release();
      // 포커스가 패널 안(또는 body로 빠진 채)일 때만 연 요소로 돌린다 — 그사이 사용자가 옮긴 포커스는 건드리지 않는다
      const now = document.activeElement;
      const lost = !now || now === document.body || panel.contains(now);
      if (wasModal && lost && canRestoreFocus(opener)) opener.focus();
    };
    // isOverlay·requestClose는 ref만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <div
      ref={ref}
      className={cx(
        'nw-drawer',
        side === 'end' && 'nw-drawer--end',
        alwaysOpenOnDesktop && 'nw-drawer--open-lg',
        fill && 'nw-drawer--fill',
        SIZE[size],
        VARIANT[variant],
        className,
      )}
      {...props}
    >
      {/* 상태를 들고 있을 뿐인 체크박스 — 탭 순서와 보조 기술에서 뺀다 (label htmlFor로는 여전히 열린다) */}
      <input
        ref={toggleRef}
        id={toggleId}
        type="checkbox"
        className="nw-drawer__toggle"
        tabIndex={-1}
        aria-hidden="true"
        checked={isControlled ? !!open : undefined}
        onChange={(event) => {
          if (!isControlled) setInnerOpen(event.target.checked);
          onOpenChange?.(event.target.checked);
        }}
      />

      <div ref={contentRef} className="nw-drawer__content">
        {children}
      </div>

      <div className="nw-drawer__side">
        {/* 배경을 누르면 닫힌다 */}
        <label htmlFor={toggleId} aria-label="닫기" className="nw-drawer__overlay" />
        <div
          {...sidebarProps}
          ref={panelRef}
          className={cx('nw-drawer__panel', composed && 'nw-drawer__panel--composed', sidebarClassName, sidebarProps?.className)}
          role={modal ? 'dialog' : sidebarProps?.role}
          aria-modal={modal ? true : undefined}
          aria-labelledby={hasTitle && !named ? titleId : sidebarProps?.['aria-labelledby']}
          tabIndex={modal ? -1 : sidebarProps?.tabIndex}
        >
          {composed ? (
            <>
              {hasTitle && (
                <div className="nw-drawer__header">
                  <h2 id={titleId} className="nw-drawer__title">
                    {title}
                  </h2>
                  <Button
                    size="sm"
                    variant="ghost"
                    shape="circle"
                    className="nw-drawer__close"
                    aria-label={closeLabel}
                    onClick={requestClose}
                  >
                    <Icon name="x" size={16} />
                  </Button>
                </div>
              )}
              <div className="nw-drawer__body">{sidebar}</div>
              {hasFooter && <div className="nw-drawer__footer">{footer}</div>}
            </>
          ) : (
            sidebar
          )}
        </div>
      </div>
    </div>
  );
});

Drawer.displayName = 'Drawer';

export default Drawer;
