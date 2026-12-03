import React, { forwardRef, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Alert, type AlertProps } from './Alert';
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
}

interface ToastHandle {
  id: string;
  close: () => void;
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

function show({
  placement = 'bottom-end',
  dismissible = true,
  autoClose = 4000,
  onClose,
  ...alertProps
}: ToastOptions): ToastHandle {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const element = document.createElement('div');
  getContainer(placement).appendChild(element);

  const root = createRoot(element);

  // 토스트마다 한 번만 닫는다. 자동으로 닫힌 뒤 handle.close()나 closeAll()을 불러도
  // onClose가 다시 불리지 않는다.
  let closed = false;
  const render = (visible: boolean) => {
    root.render(
      <SwipeToDismiss slot={element} placement={placement} onDismiss={close}>
        <Alert
          {...alertProps}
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
    onClose?.();
    // 밖에서 닫을 때(handle.close, closeAll)도 Alert가 자기 퇴장을 보이도록 visible을 내린다
    render(false);
    unmount(id);
  }
  mounted.set(id, { root, element, close });
  render(true);

  return { id, close };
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
 * toast.closeAll();
 * ```
 */
export const toast = {
  show,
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
