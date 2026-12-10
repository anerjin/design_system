import React, { forwardRef } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { Tooltip, TooltipShortcut } from './Tooltip';
import { cx } from './utils';

/** 떠 있는 막대(캔버스 위) · 바탕 없음(도구 줄 · 상태 줄 안) */
export type ZoomControlVariant = 'floating' | 'plain';
export type ZoomControlSize = 'xs' | 'sm' | 'md';

const VARIANT: Record<ZoomControlVariant, string> = {
  floating: 'nw-zoom-control--floating',
  plain: 'nw-zoom-control--plain',
};

const ICON_SIZE: Record<ZoomControlSize, number> = { xs: 14, sm: 16, md: 18 };

export interface ZoomControlProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** 지금 배율. 1 = 100% */
  zoom: number;
  /** 축소 · 확대 · 처음 배율을 눌렀을 때의 새 배율(min · max 안) */
  onZoomChange: (zoom: number) => void;
  /** 주면 "모두 보기" 버튼이 생긴다 */
  onFit?: () => void;
  /**
   * "모두 보기" 버튼의 이름 — 한 장짜리 캔버스는 '화면에 맞추기'
   * @default '모두 보기'
   */
  fitLabel?: string;
  /** @default 0.25 */
  min?: number;
  /** @default 3 */
  max?: number;
  /**
   * 한 번에 곱하거나 나누는 값
   * @default 1.25
   */
  step?: number;
  /**
   * 숫자를 누르면 돌아가는 배율
   * @default 1
   */
  resetZoom?: number;
  /**
   * 도움말에 단축키(− · 0 · + · Shift 1)를 보인다. 키는 화면이 처리한다 — 처리하는 화면에서만 켠다
   * @default false
   */
  shortcuts?: boolean;
  /**
   * 도움말이 뜨는 쪽. 화면 아래쪽에 놓으면 위
   * @default 'top'
   */
  tooltipPlacement?: 'top' | 'bottom';
  /** @default 'floating' */
  variant?: ZoomControlVariant;
  /** @default 'sm' */
  size?: ZoomControlSize;
}

/**
 * NEOWAVE ZoomControl — `nw-zoom-control`
 *
 * 캔버스의 확대/축소 막대: 축소 · 지금 배율(누르면 100%) · 확대 · 모두 보기. 배율은 화면이 들고 있고(제어) 이 막대는 다음 값만 알려 준다 —
 * 어느 점을 고정하고 확대할지는 화면이 정한다. 자리(오른쪽 아래 등)는 `className`으로.
 * 끝 배율에서도 버튼은 포커스를 잃지 않는다(aria-disabled).
 *
 * @example
 * ```tsx
 * <ZoomControl zoom={view.zoom} onZoomChange={(zoom) => setView(zoomAt(view, zoom, cx, cy))} onFit={fit} />
 * ```
 */
export const ZoomControl = forwardRef<HTMLDivElement, ZoomControlProps>(
  (
    {
      zoom,
      onZoomChange,
      onFit,
      fitLabel = '모두 보기',
      min = 0.25,
      max = 3,
      step = 1.25,
      resetZoom = 1,
      shortcuts = false,
      tooltipPlacement = 'top',
      variant = 'floating',
      size = 'sm',
      className,
      ...props
    },
    ref,
  ) => {
    const percent = Math.round(zoom * 100);
    const resetPercent = Math.round(resetZoom * 100);
    const atMin = zoom <= min;
    const atMax = zoom >= max;
    const go = (next: number) => onZoomChange(Math.min(max, Math.max(min, next)));
    const tip = (label: string, keys: string[]) => (shortcuts ? <TooltipShortcut label={label} keys={keys} /> : label);
    const icon = ICON_SIZE[size];

    return (
      <div ref={ref} role="group" aria-label="확대/축소" className={cx('nw-zoom-control', VARIANT[variant], className)} {...props}>
        <Tooltip placement={tooltipPlacement} content={tip('축소', ['−'])}>
          <Button
            size={size}
            variant="ghost"
            shape="square"
            aria-label="축소"
            aria-keyshortcuts={shortcuts ? '-' : undefined}
            aria-disabled={atMin || undefined}
            onClick={() => !atMin && go(zoom / step)}
          >
            <Icon name="zoom-out" size={icon} />
          </Button>
        </Tooltip>
        <Tooltip placement={tooltipPlacement} content={tip(`${resetPercent}%로`, ['0'])}>
          <Button
            size={size}
            variant="ghost"
            className="nw-zoom-control__value"
            aria-label={`지금 ${percent}% — ${resetPercent}%로`}
            aria-keyshortcuts={shortcuts ? '0' : undefined}
            onClick={() => go(resetZoom)}
          >
            {percent}%
          </Button>
        </Tooltip>
        <Tooltip placement={tooltipPlacement} content={tip('확대', ['+'])}>
          <Button
            size={size}
            variant="ghost"
            shape="square"
            aria-label="확대"
            aria-keyshortcuts={shortcuts ? '+' : undefined}
            aria-disabled={atMax || undefined}
            onClick={() => !atMax && go(zoom * step)}
          >
            <Icon name="zoom-in" size={icon} />
          </Button>
        </Tooltip>
        {onFit && (
          <Tooltip placement={tooltipPlacement} content={tip(fitLabel, ['Shift', '1'])}>
            <Button
              size={size}
              variant="ghost"
              shape="square"
              aria-label={fitLabel}
              aria-keyshortcuts={shortcuts ? 'Shift+1' : undefined}
              onClick={onFit}
            >
              <Icon name="maximize" size={icon} />
            </Button>
          </Tooltip>
        )}
      </div>
    );
  },
);

ZoomControl.displayName = 'ZoomControl';

export default ZoomControl;
