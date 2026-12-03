import {
  Group,
  Panel,
  Separator,
  type GroupProps,
  type PanelProps,
  type SeparatorProps,
} from 'react-resizable-panels';
import { GripVertical } from 'lucide-react';
import { cx } from './utils';

export type ResizablePanelGroupProps = GroupProps;
export type ResizablePanelProps = PanelProps;
export type ResizableHandleProps = SeparatorProps & { withHandle?: boolean };

/**
 * NEOWAVE Resizable — `nw-resizable`
 *
 * react-resizable-panels 위에 NEOWAVE 스타일을 입힌다.
 * 구분선(`nw-resizable__handle`)은 1px 선이며, 끌거나 포커스하면 짙은 회색 강조색이 된다.
 */
export function ResizablePanelGroup({ className, ...props }: ResizablePanelGroupProps) {
  return <Group className={cx('nw-resizable', className)} {...props} />;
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
