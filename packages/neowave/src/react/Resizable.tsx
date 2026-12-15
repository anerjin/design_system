import {
  Group,
  Panel,
  Separator,
  type GroupProps,
  type PanelImperativeHandle,
  type PanelProps,
  type SeparatorProps,
} from 'react-resizable-panels';
import { GripVertical } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, type MutableRefObject } from 'react';
import { cx } from './utils';

export type ResizablePanelGroupProps = GroupProps;
export interface ResizablePanelProps extends PanelProps {
  /**
   * 접힘 상태(제어). `collapsible`과 함께 쓴다. 바꾸면 패널이 접히거나 펼쳐진다(CSS transition).
   * 사용자가 끌어서 접거나 펼치면 `onCollapsedChange`로 알려 준다.
   */
  collapsed?: boolean;

  /** 접힘 상태가 바뀌었을 때 — 끌기·더블클릭·키보드로 바뀐 것도 포함한다. 처음 마운트 때는 부르지 않는다 */
  onCollapsedChange?: (collapsed: boolean) => void;
}
export type ResizableHandleVariant = 'line' | 'gap';
export type ResizableHandleProps = SeparatorProps & {
  /** 구분선 위에 손잡이 알약을 보인다(variant='line'일 때) */
  withHandle?: boolean;

  /**
   * line 1px 구분선 — 한 상자 안을 나눌 때. gap 빈 간격 + 짧은 막대 손잡이 — 따로 떨어진 카드 사이
   * @default 'line'
   */
  variant?: ResizableHandleVariant;

  /**
   * 옆 패널이 접혀 있다 — 손잡이와 간격을 감추고 끌기 · Tab에서 뺀다. 패널의 `collapsed`와 같은 값을 준다
   * (0까지 접히는 패널에만. 아이콘 줄처럼 남는 패널은 손잡이를 그대로 둔다)
   * @default false
   */
  collapsed?: boolean;
};

const HANDLE_VARIANT: Record<ResizableHandleVariant, string> = {
  line: '',
  gap: 'nw-resizable__handle--gap',
};

/**
 * NEOWAVE Resizable — `nw-resizable`
 *
 * react-resizable-panels 위에 NEOWAVE 스타일을 입힌다.
 * 구분선(`nw-resizable__handle`)은 1px 선이며, 끌거나 포커스하면 짙은 회색 강조색이 된다.
 * 접기·펼치기·키보드·더블클릭으로 바뀐 크기는 CSS transition으로 움직인다(드래그는 그대로 1:1).
 */
export function ResizablePanelGroup({ className, elementRef, ...props }: ResizablePanelGroupProps) {
  const groupRef = useRef<HTMLDivElement | null>(null);
  const setGroupRef = useCallback(
    (node: HTMLDivElement | null) => {
      groupRef.current = node;
      if (typeof elementRef === 'function') elementRef(node);
      else if (elementRef) (elementRef as MutableRefObject<HTMLDivElement | null>).current = node;
    },
    [elementRef],
  );

  // data-ready: 그룹 크기가 두 프레임 동안 그대로일 때만 붙인다. 라이브러리는 마운트 직후·숨김에서
  // 보일 때·컨테이너 크기가 바뀔 때(px 제약, preserve-pixel-size)도 flex-grow를 다시 쓰는데, 그때는
  // transition이 꺼져 있어야 패널이 늦게 따라오지 않는다. ResizeObserver 콜백은 라이브러리의 것과
  // 같은 프레임(페인트 전)에 돌기 때문에 그 프레임의 변화는 바로 적용된다.
  useEffect(() => {
    const group = groupRef.current;
    if (!group || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      group.removeAttribute('data-ready');
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => group.setAttribute('data-ready', ''));
      });
    });
    observer.observe(group);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      group.removeAttribute('data-ready');
    };
  }, []);

  return <Group elementRef={setGroupRef} className={cx('nw-resizable', className)} {...props} />;
}

/**
 * 접혀 있나. 아직 그룹에 등록되지 않았으면 undefined — 이미 떠 있는 그룹에 나중에 들어온 패널은
 * 그룹이 다시 등록하기 전에 effect가 먼저 돌고, 그때 라이브러리는 값 대신 오류를 던진다.
 */
function readCollapsed(panel: PanelImperativeHandle): boolean | undefined {
  try {
    return panel.isCollapsed();
  } catch {
    return undefined;
  }
}

function syncCollapsed(panel: PanelImperativeHandle, collapsed: boolean) {
  const now = readCollapsed(panel);
  if (now === undefined || now === collapsed) return;
  if (collapsed) panel.collapse();
  else panel.expand();
}

export function ResizablePanel({
  className,
  collapsed,
  onCollapsedChange,
  panelRef,
  onResize,
  ...props
}: ResizablePanelProps) {
  const handle = useRef<PanelImperativeHandle | null>(null);
  const setHandle = useCallback(
    (next: PanelImperativeHandle | null) => {
      handle.current = next;
      if (typeof panelRef === 'function') panelRef(next);
      else if (panelRef) (panelRef as MutableRefObject<PanelImperativeHandle | null>).current = next;
    },
    [panelRef],
  );

  // 제어값 → 패널. 이미 그 상태면 건드리지 않는다
  useEffect(() => {
    const panel = handle.current;
    if (panel && collapsed !== undefined) syncCollapsed(panel, collapsed);
  }, [collapsed]);

  // 패널 → 바깥. 크기가 바뀔 때마다 접힘 여부를 보고, 바뀌었을 때만 알린다(제어값과 같으면 조용히)
  const last = useRef<boolean | undefined>(undefined);
  const handleResize = useCallback<NonNullable<PanelProps['onResize']>>(
    (...args) => {
      onResize?.(...args);
      const panel = handle.current;
      if (!panel) return;
      const now = readCollapsed(panel);
      if (now === undefined) return;
      const before = last.current;
      last.current = now;
      if (before === undefined) {
        // 첫 크기 = 등록이 끝났다. 위 effect가 건너뛴 제어값을 여기서 맞춘다
        if (collapsed !== undefined) syncCollapsed(panel, collapsed);
        return;
      }
      if (before === now) return;
      if (collapsed === undefined || collapsed !== now) onCollapsedChange?.(now);
    },
    [onResize, onCollapsedChange, collapsed],
  );

  return (
    <Panel
      className={cx('nw-resizable__panel', className)}
      panelRef={setHandle}
      onResize={handleResize}
      {...props}
    />
  );
}
export function ResizableHandle({
  className,
  withHandle = false,
  variant = 'line',
  collapsed = false,
  disabled,
  id,
  children,
  ...props
}: ResizableHandleProps) {
  const autoId = useId();
  const baseId = id ?? autoId;
  return (
    <Separator
      className={cx('nw-resizable__handle', HANDLE_VARIANT[variant], collapsed && 'is-collapsed', className)}
      aria-label="패널 크기 조절"
      {...props}
      // 라이브러리는 문서 전체의 포인터 위치로 손잡이를 찾아서, 감추는 것만으로는 끌기가 막히지 않는다.
      // id를 바꿔 다시 등록시키면 펼쳤을 때 방향키가 쓰는 손잡이 → 패널 짝도 새로 만들어진다.
      id={collapsed ? `${baseId}-collapsed` : baseId}
      disabled={collapsed || disabled}
    >
      {withHandle && variant === 'line' && (
        <span className="nw-resizable__grip">
          <GripVertical size={12} aria-hidden="true" />
        </span>
      )}
      {children}
    </Separator>
  );
}
export { useGroupRef, usePanelRef } from 'react-resizable-panels';
export type { GroupImperativeHandle, PanelImperativeHandle } from 'react-resizable-panels';
