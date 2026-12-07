import React, { forwardRef, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Alert, type AlertProps } from './Alert';
import { Button } from './Button';
import { useSwipeDismiss, type SwipeDirection } from './motion';
import { cx } from './utils';

export type ToastPlacement =
  | 'top-start' | 'top-center' | 'top-end'
  | 'middle-start' | 'middle-center' | 'middle-end'
  | 'bottom-start' | 'bottom-center' | 'bottom-end';

/** 세로(top/middle/bottom)와 가로(start/center/end) 수정자를 함께 붙인다 */
const PLACEMENT: Record<ToastPlacement, string> = {
  'top-start': 'nw-toast--top nw-toast--start',
  'top-center': 'nw-toast--top nw-toast--center',
  'top-end': 'nw-toast--top nw-toast--end',
  'middle-start': 'nw-toast--middle nw-toast--start',
  'middle-center': 'nw-toast--middle nw-toast--center',
  'middle-end': 'nw-toast--middle nw-toast--end',
  'bottom-start': 'nw-toast--bottom nw-toast--start',
  'bottom-center': 'nw-toast--bottom nw-toast--center',
  'bottom-end': 'nw-toast--bottom nw-toast--end',
};

export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 화면 안에서의 위치
   * @default 'bottom-end'
   */
  placement?: ToastPlacement;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Toast — `nw-toast`
 *
 * 알림을 화면 모서리에 띄우는 컨테이너다. 안에는 보통 `Alert`를 넣는다.
 * 명령형으로 띄우려면 이 모듈의 `toast` 헬퍼를 쓴다.
 *
 * @example
 * ```tsx
 * <Toast placement="top-end">
 *   <Alert color="success" description="저장되었습니다" />
 * </Toast>
 * ```
 */
export const Toast = forwardRef<HTMLDivElement, ToastProps>(({
  placement = 'bottom-end',
  className,
  children,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-toast', PLACEMENT[placement], className)} {...props}>
    {children}
  </div>
));

Toast.displayName = 'Toast';

/* ------------------------------------------------------------------ */
/* 명령형 API                                                          */
/* ------------------------------------------------------------------ */

/** 토스트의 버튼 하나 — 되돌리기 · 다시 시도 · 보기 */
export interface ToastAction {
  /** 버튼 글 */
  label: React.ReactNode;
  /** 누르면 부르고, 그다음 토스트가 닫힌다 */
  onClick: () => void;
}

export interface ToastOptions extends Omit<AlertProps, 'visible' | 'dismissible'> {
  /**
   * 화면 안에서의 위치
   * @default 'bottom-end'
   */
  placement?: ToastPlacement;

  /**
   * 닫기 버튼 표시
   * @default true
   */
  dismissible?: boolean;

  /**
   * 자동으로 닫히기까지의 시간(ms). `0`이면 자동으로 닫지 않는다.
   * @default 4000
   */
  autoClose?: number;

  /**
   * 버튼 하나(“되돌리기”). 누르면 `onClick` 뒤에 토스트가 닫힌다 — 핸들을 잡아 두고 직접 닫지 않아도 된다.
   * `actions`와 함께 주면 그 뒤에 붙는다
   */
  action?: ToastAction;
}

/** 떠 있는 토스트를 바꿀 때의 값 — 위치는 바꿀 수 없다 */
export type ToastUpdate = Omit<ToastOptions, 'placement'>;

export interface ToastHandle {
  id: string;
  /** 닫는다(onClose 한 번) */
  close: () => void;
  /** 떠 있는 토스트의 글 · 색 · 아이콘 · 자동 닫힘을 바꾼다(주지 않은 값은 그대로). 닫힌 뒤에는 아무 일도 없다 */
  update: (options: ToastUpdate) => void;
}

/** `toast.promise`의 글 — 결과로 글을 만들려면 함수 */
export interface ToastPromiseMessages<T> {
  /** 기다리는 동안 — 돌아가는 표시와 함께, 저절로 닫히지 않는다 */
  loading: React.ReactNode;
  success: React.ReactNode | ((value: T) => React.ReactNode);
  error: React.ReactNode | ((reason: unknown) => React.ReactNode);
}

/** 위치별 컨테이너를 한 번만 만들어 재사용한다 */
const containers = new Map<ToastPlacement, HTMLDivElement>();
const mounted = new Map<string, { root: Root; element: HTMLDivElement; close: () => void }>();

function getContainer(placement: ToastPlacement): HTMLDivElement {
  const existing = containers.get(placement);
  if (existing?.isConnected) return existing;

  const container = document.createElement('div');
  container.className = cx('nw-toast', PLACEMENT[placement]);
  container.dataset.neowaveToast = placement;
  document.body.appendChild(container);
  containers.set(placement, container);
  return container;
}

/** 가장자리 쪽으로 밀어 닫는다. 가운데 정렬이면 양옆 어느 쪽이든 */
function swipeDirections(placement: ToastPlacement, slot: HTMLElement): SwipeDirection[] {
  if (placement.endsWith('center')) return ['left', 'right'];
  const rtl = getComputedStyle(slot).direction === 'rtl';
  return placement.endsWith('end') !== rtl ? ['right'] : ['left'];
}

/** 토스트 칸(명령형으로 만든 div)을 끌어서 닫게 한다. 키보드로는 Alert의 닫기 버튼을 쓴다. */
function SwipeToDismiss({
  slot,
  placement,
  onDismiss,
  children,
}: {
  slot: HTMLElement;
  placement: ToastPlacement;
  onDismiss: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(slot);
  useSwipeDismiss(ref, { direction: (element) => swipeDirections(placement, element), onDismiss });
  return <>{children}</>;
}

/** Alert의 퇴장이 이보다 길면 기다리지 않고 치운다 */
const EXIT_TIMEOUT = 1500;

/**
 * 토스트 칸을 치운다. Alert가 퇴장 애니메이션을 마치고 스스로 빠져 칸이 비면 그때 언마운트한다
 * (퇴장이 없는 Alert면 곧바로 빈다). 칸에는 data-leaving을 붙여 toast.css가 사이 간격을 함께 접게 한다.
 */
function unmount(id: string) {
  const entry = mounted.get(id);
  if (!entry) return;
  mounted.delete(id);
  const { root, element } = entry;
  element.setAttribute('data-leaving', '');

  let done = false;
  let timer = 0;
  const observer = new MutationObserver(() => {
    if (!element.firstElementChild) finish();
  });
  function finish() {
    if (done) return;
    done = true;
    observer.disconnect();
    window.clearTimeout(timer);
    // 렌더 중 unmount를 피하려고 다음 틱으로 미룬다
    window.setTimeout(() => {
      root.unmount();
      element.remove();
    }, 0);
  }
  observer.observe(element, { childList: true });
  timer = window.setTimeout(finish, EXIT_TIMEOUT);
  if (!element.firstElementChild) finish();
}

function show({ placement = 'bottom-end', ...options }: ToastOptions): ToastHandle {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const element = document.createElement('div');
  getContainer(placement).appendChild(element);

  const root = createRoot(element);

  // 토스트마다 한 번만 닫는다. 자동으로 닫힌 뒤 handle.close()나 closeAll()을 불러도
  // onClose가 다시 불리지 않는다.
  let closed = false;
  /** 지금 보이는 값 — update가 덮어쓴다 */
  let current: ToastUpdate = options;
  const render = (visible: boolean) => {
    const { dismissible = true, autoClose = 4000, onClose: _onClose, action, actions, ...alertProps } = current;
    root.render(
      <SwipeToDismiss slot={element} placement={placement} onDismiss={close}>
        <Alert
          {...alertProps}
          actions={
            action ? (
              <>
                {actions}
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    action.onClick();
                    close();
                  }}
                >
                  {action.label}
                </Button>
              </>
            ) : (
              actions
            )
          }
          dismissible={dismissible}
          autoClose={autoClose > 0 ? autoClose : undefined}
          visible={visible}
          onClose={close}
        />
      </SwipeToDismiss>,
    );
  };
  function close() {
    if (closed) return;
    closed = true;
    current.onClose?.();
    // 밖에서 닫을 때(handle.close, closeAll)도 Alert가 자기 퇴장을 보이도록 visible을 내린다
    render(false);
    unmount(id);
  }
  const update = (next: ToastUpdate) => {
    if (closed) return;
    current = { ...current, ...next };
    render(true);
  };
  mounted.set(id, { root, element, close });
  render(true);

  return { id, close, update };
}

/** 기다리는 동안의 아이콘 — Loading의 회전 표시(reduced motion이면 깜빡임) */
const SPINNER = <span className="nw-loading nw-loading--spinner nw-loading--xs" />;

/**
 * 할 일이 끝날 때까지 “…하는 중” 토스트를 띄우고, 끝나면 같은 자리에서 성공 · 실패로 바꾼다.
 * 기다리는 동안은 저절로 닫히지 않고 닫기 버튼도 없다. 바뀐 글은 role="alert"라 다시 읽힌다.
 */
function promise<T>(task: Promise<T>, messages: ToastPromiseMessages<T>, options: ToastOptions = {}): ToastHandle {
  const handle = show({ ...options, description: messages.loading, icon: SPINNER, autoClose: 0, dismissible: false });
  const settle = (color: 'success' | 'error', description: React.ReactNode) =>
    handle.update({
      color,
      icon: options.icon,
      description,
      autoClose: options.autoClose ?? 4000,
      dismissible: options.dismissible ?? true,
    });
  task.then(
    (value) => settle('success', typeof messages.success === 'function' ? messages.success(value) : messages.success),
    (reason: unknown) => settle('error', typeof messages.error === 'function' ? messages.error(reason) : messages.error),
  );
  return handle;
}

const withColor = (color: AlertProps['color']) =>
  (message: React.ReactNode, options: ToastOptions = {}): ToastHandle =>
    show({ color, description: message, ...options });

/**
 * 명령형 토스트 헬퍼.
 *
 * @example
 * ```ts
 * toast.success('저장했습니다');
 * toast.error('업로드에 실패했습니다', { placement: 'top-center' });
 * toast.info('파일을 삭제했습니다', { action: { label: '되돌리기', onClick: restore } });
 * toast.promise(save(), { loading: '저장하는 중…', success: '저장했습니다', error: '저장하지 못했습니다' });
 * toast.closeAll();
 * ```
 */
export const toast = {
  show,
  promise,
  info: withColor('info'),
  success: withColor('success'),
  warning: withColor('warning'),
  error: withColor('error'),
  /** 떠 있는 토스트를 모두 닫는다. 각 토스트의 `onClose`가 한 번씩 불린다. */
  closeAll: () => {
    Array.from(mounted.values()).forEach((entry) => entry.close());
  },
};

export default Toast;
