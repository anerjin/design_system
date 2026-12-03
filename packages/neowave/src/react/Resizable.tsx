import {
  Group,
  Panel,
  Separator,
  type GroupProps,
  type PanelProps,
  type SeparatorProps,
} from 'react-resizable-panels';
import { GripVertical } from 'lucide-react';
import { useCallback, useEffect, useRef, type MutableRefObject } from 'react';
import { cx } from './utils';

export type ResizablePanelGroupProps = GroupProps;
export type ResizablePanelProps = PanelProps;
export type ResizableHandleProps = SeparatorProps & { withHandle?: boolean };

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
export function ResizablePanel({ className, ...props }: ResizablePanelProps) {
  return <Panel className={cx('nw-resizable__panel', className)} {...props} />;
}
export function ResizableHandle({ className, withHandle = false, children, ...props }: ResizableHandleProps) {
  return (
    <Separator className={cx('nw-resizable__handle', className)} aria-label="패널 크기 조절" {...props}>
      {withHandle && (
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
