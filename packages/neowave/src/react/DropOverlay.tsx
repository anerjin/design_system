import React, { forwardRef } from 'react';
import { cx } from './utils';

export interface DropOverlayProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 안내 위 아이콘 — `<Icon name="image-plus" size={28} />` */
  icon?: React.ReactNode;
  /** 안내 한 줄 — "여기에 놓으면 새 레이어로 얹어요" */
  children: React.ReactNode;
  /** 놓을 수 없는 자리(권한 없음 등) — 선택색 대신 회색 */
  blocked?: boolean;
}

/**
 * NEOWAVE DropOverlay — `nw-drop-overlay`
 *
 * 파일을 끌어 올 때 자리 위에 겹치는 안내 — 점선 테두리, 아이콘, 한 줄. 끌기 · 놓기 처리는 감싸는 쪽이 한다:
 * dragover에서 보이고 drop · dragleave에서 감춘다. 이 안내는 포인터를 받지 않고(놓기가 아래 자리에 닿는다)
 * 화면 낭독기에는 숨는다(놓은 결과를 LiveRegion으로 알린다). 감싸는 요소는 `position: relative`.
 *
 * Motion: 나타날 때 페이드(`nw-fade-in`, --nw-transition-fast).
 *
 * @example
 * ```tsx
 * {dropping && <DropOverlay icon={<Icon name="image-plus" size={28} />}>여기에 놓으면 새 레이어로 얹어요</DropOverlay>}
 * ```
 */
export const DropOverlay = forwardRef<HTMLDivElement, DropOverlayProps>(({ icon, children, blocked = false, className, ...props }, ref) => (
  <div ref={ref} className={cx('nw-drop-overlay', blocked && 'nw-drop-overlay--blocked', className)} aria-hidden="true" {...props}>
    {icon && <span className="nw-drop-overlay__icon">{icon}</span>}
    <strong className="nw-drop-overlay__label">{children}</strong>
  </div>
));

DropOverlay.displayName = 'DropOverlay';

export default DropOverlay;
