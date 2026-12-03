import { Icon } from './Icon';
import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button';
import { cx } from './utils';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen';
export type ModalPlacement = 'top' | 'middle' | 'bottom' | 'start' | 'end';

/** 모달 상자의 최대 폭. `fullscreen`은 화면 전체를 덮는다 */
const SIZE: Record<ModalSize, string> = {
  sm: 'nw-modal--sm',
  md: 'nw-modal--md',
  lg: 'nw-modal--lg',
  xl: 'nw-modal--xl',
  fullscreen: 'nw-modal--fullscreen',
};

/** `bottom` · `start` · `end`는 화면 가장자리에 붙는 시트 형태다 */
const PLACEMENT: Record<ModalPlacement, string> = {
  top: 'nw-modal--top',
  middle: 'nw-modal--middle',
  bottom: 'nw-modal--bottom',
  start: 'nw-modal--start',
  end: 'nw-modal--end',
};

export interface ModalProps extends Omit<React.DialogHTMLAttributes<HTMLDialogElement>, 'title' | 'onClose'> {
  /** 열림 여부 */
  open?: boolean;

  /**
   * 모달 크기
   * @default 'md'
   */
  size?: ModalSize;

  /**
   * 화면 안에서의 위치
   * @default 'middle'
   */
  placement?: ModalPlacement;

  /** 제목. `header`를 주면 무시된다 */
  title?: React.ReactNode;

  /** 헤더의 제목 영역. 닫기 버튼은 별도로 배치된다. false 또는 null이면 헤더 전체를 숨긴다. */
  header?: React.ReactNode;

  /** 하단 액션 영역. 생략하거나 false/null을 주면 푸터를 숨긴다. */
  footer?: React.ReactNode;

  /**
   * 헤더 안의 닫기 버튼 표시. 헤더가 없으면 표시되지 않는다.
   * @default true
   */
  closable?: boolean;

  /**
   * 배경을 눌러도 닫히지 않게 한다
   * @default false
   */
  staticBackdrop?: boolean;

  /**
   * ESC로 닫기를 막는다
   * @default false
   */
  disableEscapeKeyDown?: boolean;

  /**
   * 닫기를 요청할 때 호출된다 — 닫기 버튼, 배경 클릭, ESC, 본문의 `<form method="dialog">`.
   * 모달은 스스로 닫히지 않는다. 여기서 `open`을 `false`로 바꿔야 닫힌다.
   * 부모가 `open`을 직접 `false`로 바꿔 닫을 때는 호출되지 않는다.
   */
  onClose?: () => void;

  /** 열릴 때 호출된다 */
  onOpen?: () => void;

  /** 모달 상자(`nw-modal__box`)에 적용할 추가 클래스 */
  boxClassName?: string;

  children: React.ReactNode;
}

/**
 * NEOWAVE Modal — `nw-modal`, 네이티브 `<dialog>` + `showModal()` 기반
 *
 * 포커스 트랩·배경(`::backdrop`)은 브라우저가 처리한다.
 *
 * 열림 상태는 `open` prop만 정한다. 닫기 버튼·배경 클릭·ESC는 `<dialog>`를 직접 닫지 않고
 * `onClose`만 호출하므로, 부모가 `onClose`에서 `open`을 `false`로 바꿔야 닫힌다.
 * 브라우저가 강제로 닫은 경우(ESC 연타 등)에도 `open`이 `true`로 남아 있으면 다시 연다.
 * (`ref`로 `showModal()`을 직접 부른 경우에는 예전처럼 브라우저가 닫고 `onClose`를 부른다.)
 *
 * header / body / footer 중 body만 스크롤된다.
 * header={false}로 헤더를 숨기고, footer를 생략하면 푸터 없이 사용할 수 있다.
 *
 * @example
 * ```tsx
 * <Modal
 *   open={open}
 *   title="정말 삭제할까요?"
 *   onClose={() => setOpen(false)}
 *   footer={<Button color="primary" onClick={remove}>삭제</Button>}
 * >
 *   이 작업은 되돌릴 수 없습니다.
 * </Modal>
 * ```
 */
const Modal = forwardRef<HTMLDialogElement, ModalProps>(
  (
    {
      open = false,
      size = 'md',
      placement = 'middle',
      title,
      header,
      footer,
      closable = true,
      staticBackdrop = false,
      disableEscapeKeyDown = false,
      onClose,
      onOpen,
      onCancel,
      className,
      boxClassName,
      children,
      ...props
    },
    ref,
  ) => {
    const innerRef = useRef<HTMLDialogElement | null>(null);
    const titleId = useId();
    // Existing compound sections become siblings instead of nesting inside the body.
    const sections = React.Children.toArray(children);
    const composedTitle = sections.find((child) => React.isValidElement(child) && child.type === ModalTitle);
    const composedActions = sections.find(
      (child) => React.isValidElement(child) && child.type === ModalActions,
    );
    const body = sections.filter(
      (child) => !React.isValidElement(child) || (child.type !== ModalTitle && child.type !== ModalActions),
    );
    const heading = header !== undefined ? header : (title ?? composedTitle);
    const hasHeading = heading !== undefined && heading !== null && heading !== false;
    const hasHeader = header !== false && header !== null && (hasHeading || closable);
    const actions = footer !== undefined ? footer : composedActions;
    const hasFooter = actions !== undefined && actions !== null && actions !== false;

    const setRefs = (node: HTMLDialogElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLDialogElement | null>).current = node;
    };

    /** prop 효과가 dialog.close()를 불렀다 — 뒤따르는 close 이벤트는 닫기 요청이 아니다 */
    const closingByProp = useRef(false);
    /** 막아 둔 ESC를 브라우저가 강제로 닫았다 — 뒤따르는 close 이벤트에서 onClose를 부르지 않는다 */
    const blockedEscape = useRef(false);
    const wasOpen = useRef(false);
    // 브라우저가 dialog를 닫았는데 open이 그대로면 아래 효과를 다시 돌려 다시 연다
    const [resync, setResync] = useState(0);

    // <dialog>는 open prop만 따른다. open prop으로 쓰면 열고 닫는 곳은 여기뿐이다.
    useEffect(() => {
      const dialog = innerRef.current;
      if (!dialog) return;

      if (open && !dialog.open) {
        dialog.showModal();
      } else if (!open && dialog.open) {
        closingByProp.current = true;
        dialog.close();
      }
      if (open && !wasOpen.current) onOpen?.();
      wasOpen.current = open;
    }, [open, onOpen, resync]);

    /** 닫기 버튼·배경 클릭. open prop으로 열었으면 부모에게 요청만 한다 */
    const requestClose = () => {
      if (open) onClose?.();
      else innerRef.current?.close(); // ref로 직접 연 경우 → close 이벤트에서 onClose
    };

    return (
      <dialog
        ref={setRefs}
        className={cx('nw-modal', PLACEMENT[placement], SIZE[size], className)}
        aria-labelledby={hasHeader && hasHeading ? titleId : undefined}
        aria-label={!hasHeader || !hasHeading ? '모달' : undefined}
        onClose={() => {
          if (closingByProp.current) {
            closingByProp.current = false;
            blockedEscape.current = false;
            return;
          }
          // 브라우저가 직접 닫았다: 본문의 <form method="dialog">, 막을 수 없는 ESC,
          // ref로 연 dialog의 닫기 등
          if (!blockedEscape.current) onClose?.();
          blockedEscape.current = false;
          if (open) setResync((n) => n + 1);
        }}
        onCancel={(event) => {
          // cancel은 ESC로 닫으려 할 때 발생한다
          onCancel?.(event);
          if (disableEscapeKeyDown || event.defaultPrevented) {
            event.preventDefault();
            // 사용자 활성화 없이 ESC를 거듭 누르면 브라우저가 cancel을 막을 수 없게 하고 닫는다.
            // open prop으로 연 모달이면 close 이벤트에서 다시 연다.
            if (!event.cancelable && open) blockedEscape.current = true;
            return;
          }
          if (!open) return; // ref로 연 dialog는 브라우저가 닫게 둔다
          event.preventDefault();
          // 막을 수 없는 cancel이면 곧 close 이벤트가 오므로 거기서 한 번만 onClose를 부른다
          if (event.cancelable) onClose?.();
        }}
        {...props}
      >
        <div className={cx('nw-modal__box', boxClassName)}>
          {hasHeader && (
            <header className="nw-modal__header">
              <div id={hasHeading ? titleId : undefined} className="nw-modal__heading">
                {header !== undefined || composedTitle === heading ? (
                  heading
                ) : (
                  <ModalTitle>{heading}</ModalTitle>
                )}
              </div>
              {closable && (
                <Button
                  size="sm"
                  shape="circle"
                  variant="ghost"
                  aria-label="닫기"
                  onClick={requestClose}
                >
                  <Icon name="x" size={16} />
                </Button>
              )}
            </header>
          )}

          {body.length === 1 && React.isValidElement(body[0]) && body[0].type === ModalBody ? (
            body[0]
          ) : (
            <ModalBody>{body}</ModalBody>
          )}

          {hasFooter &&
            (React.isValidElement(actions) && actions.type === ModalActions ? (
              actions
            ) : (
              <ModalActions>{actions}</ModalActions>
            ))}
        </div>

        {/* 배경 클릭으로 닫기 — staticBackdrop이면 이 폼을 두지 않는다 */}
        {!staticBackdrop && (
          <form
            method="dialog"
            className="nw-modal__backdrop"
            onSubmit={(event) => {
              // 제출을 막아 dialog가 스스로 닫히지 않게 하고 부모에게 요청만 한다
              event.preventDefault();
              requestClose();
            }}
          >
            <button type="submit" tabIndex={-1} aria-label="배경을 눌러 닫기">
              close
            </button>
          </form>
        )}
      </dialog>
    );
  },
);

Modal.displayName = 'Modal';

export interface ModalSectionProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
}

/** Modal.Title — 헤더를 직접 구성할 때 쓴다 */
export const ModalTitle = forwardRef<HTMLHeadingElement, ModalSectionProps>(
  ({ className, children, ...props }, ref) => (
    <h2 ref={ref} className={cx('nw-modal__title', className)} {...props}>
      {children}
    </h2>
  ),
);

ModalTitle.displayName = 'ModalTitle';

/** Modal.Body */
export const ModalBody = forwardRef<HTMLDivElement, ModalSectionProps>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cx('nw-modal__body', className)} {...props}>
      {children}
    </div>
  ),
);

ModalBody.displayName = 'ModalBody';

/** Modal.Actions — 하단 액션 영역 */
export const ModalActions = forwardRef<HTMLDivElement, ModalSectionProps>(
  ({ className, children, ...props }, ref) => (
    <footer ref={ref} className={cx('nw-modal__footer', className)} {...props}>
      {children}
    </footer>
  ),
);

ModalActions.displayName = 'ModalActions';

export interface ModalComponent extends React.ForwardRefExoticComponent<
  ModalProps & React.RefAttributes<HTMLDialogElement>
> {
  Title: typeof ModalTitle;
  Body: typeof ModalBody;
  Actions: typeof ModalActions;
}

const ModalWithSubcomponents = Modal as ModalComponent;

ModalWithSubcomponents.Title = ModalTitle;
ModalWithSubcomponents.Body = ModalBody;
ModalWithSubcomponents.Actions = ModalActions;

export { ModalWithSubcomponents as Modal };
export default ModalWithSubcomponents;
