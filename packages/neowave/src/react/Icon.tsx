import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';
import { ICONS, type IconName } from './icon-registry';
import { cx } from './utils';

export type { IconName } from './icon-registry';
export interface IconProps extends Omit<LucideProps, 'ref'> {
  /** Lucide name from the project's shared icon vocabulary. */
  name: IconName;
  /**
   * 제자리에서 돈다 — 새로고침 · 동기화 중인 버튼의 아이콘. 동작을 줄이면 돌지 않고 숨 쉬듯 흐려졌다 돌아온다.
   * 버튼에는 `aria-busy`를 함께 둔다
   * @default false
   */
  spin?: boolean;
}

/** Official NEOWAVE icon: Lucide SVG, currentColor and the theme's stroke (`--nw-icon-stroke`, 2 by default).
 * Passing `strokeWidth` (or `absoluteStrokeWidth`) fixes this icon's stroke regardless of the theme.
 * Decorative icons are hidden from assistive technology. Supply aria-label for standalone meaning.
 * @example <Icon name="house" size={20} />
 * @example <Button shape="circle" aria-busy={busy} aria-label="새로고침"><Icon name="refresh-cw" spin={busy} /></Button>
 */
export const Icon = forwardRef<SVGSVGElement, IconProps>(
  ({ name, size = 20, color = 'currentColor', strokeWidth, spin = false, className, ...props }, ref) => {
    const Component = ICONS[name];
    if (!Component) return null;
    const labelled = !!(props['aria-label'] || props['aria-labelledby']);
    // Without its own stroke the icon follows --nw-icon-stroke (base.css); with one, the attribute wins.
    const ownStroke = strokeWidth !== undefined || !!props.absoluteStrokeWidth;
    return (
      <Component
        ref={ref}
        size={size}
        color={color}
        strokeWidth={strokeWidth ?? 2}
        data-stroke={ownStroke ? '' : undefined}
        aria-hidden={labelled ? undefined : true}
        role={labelled ? 'img' : undefined}
        className={cx('nw-icon', spin && 'nw-icon--spin', className)}
        {...props}
      />
    );
  },
);
Icon.displayName = 'Icon';

/* ---- IconTile ------------------------------------------------------------- */

/** 타일 한 변 — xs 24 · sm 32 · md 40 · lg 48 · xl 56px (아이콘은 그 절반쯤) */
export type IconTileSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
/** square: 테마의 타일 라운드(--nw-radius-tile) · circle: 원 */
export type IconTileShape = 'square' | 'circle';
/** muted: 회색 바탕 + 흐린 아이콘(목록 줄 앞) · ink: 회색 바탕 + 진한 아이콘(구역 · 기능 머리) · 나머지는 역할색 */
export type IconTileTone = 'muted' | 'ink' | 'primary' | 'info' | 'success' | 'warning' | 'error';
/** soft: 옅은 바탕(기본) · solid: 꽉 찬 색 · outline: 카드 바탕 + 테두리 */
export type IconTileVariant = 'soft' | 'solid' | 'outline';
/** 분류색 --nw-cat-N(지출 분류 · 파일 종류 …) — tone보다 앞선다 */
export type IconTileCategory = 1 | 2 | 3 | 4 | 5 | 6;

const TILE_SIZE: Record<IconTileSize, string | undefined> = {
  xs: 'nw-icon-tile--xs',
  sm: 'nw-icon-tile--sm',
  md: undefined,
  lg: 'nw-icon-tile--lg',
  xl: 'nw-icon-tile--xl',
};

const TILE_TONE: Record<IconTileTone, string | undefined> = {
  muted: undefined,
  ink: 'nw-icon-tile--ink',
  primary: 'nw-icon-tile--primary',
  info: 'nw-icon-tile--info',
  success: 'nw-icon-tile--success',
  warning: 'nw-icon-tile--warning',
  error: 'nw-icon-tile--error',
};

const TILE_CATEGORY: Record<IconTileCategory, string> = {
  1: 'nw-icon-tile--cat-1',
  2: 'nw-icon-tile--cat-2',
  3: 'nw-icon-tile--cat-3',
  4: 'nw-icon-tile--cat-4',
  5: 'nw-icon-tile--cat-5',
  6: 'nw-icon-tile--cat-6',
};

const TILE_VARIANT: Record<IconTileVariant, string | undefined> = {
  soft: undefined,
  solid: 'nw-icon-tile--solid',
  outline: 'nw-icon-tile--outline',
};

export interface IconTileProps extends HTMLAttributes<HTMLSpanElement> {
  /** 가운데 아이콘. 글자(확장자 "PDF", 이모지)를 넣으려면 children */
  name?: IconName;
  /**
   * 크기
   * @default 'md'
   */
  size?: IconTileSize;
  /**
   * 모양
   * @default 'square'
   */
  shape?: IconTileShape;
  /**
   * 색
   * @default 'muted'
   */
  tone?: IconTileTone;
  /** 분류색(콘텐츠의 종류) — 주면 tone 대신 쓴다 */
  category?: IconTileCategory;
  /**
   * 칠
   * @default 'soft'
   */
  variant?: IconTileVariant;
  /** name 대신 넣을 내용 */
  children?: ReactNode;
}

/**
 * NEOWAVE IconTile — `nw-icon-tile`
 *
 * 아이콘을 둥근 사각형이나 원 바탕에 올린다(목록 줄 앞, 기능 · 구역 머리, 완료 화면).
 * 장식이면 읽지 않고, `aria-label`을 주면 그림(role="img")으로 읽는다.
 *
 * @example
 * ```tsx
 * <IconTile name="wallet" />
 * <IconTile name="check" size="xl" shape="circle" tone="success" />
 * <IconTile name="utensils" category={2} shape="circle" />
 * ```
 */
export const IconTile = forwardRef<HTMLSpanElement, IconTileProps>(
  (
    { name, size = 'md', shape = 'square', tone = 'muted', category, variant = 'soft', className, children, ...props },
    ref,
  ) => {
    const labelled = !!(props['aria-label'] || props['aria-labelledby']);
    return (
      <span
        ref={ref}
        role={labelled ? 'img' : undefined}
        aria-hidden={labelled ? undefined : true}
        className={cx(
          'nw-icon-tile',
          TILE_SIZE[size],
          shape === 'circle' && 'nw-icon-tile--circle',
          category ? TILE_CATEGORY[category] : TILE_TONE[tone],
          TILE_VARIANT[variant],
          className,
        )}
        {...props}
      >
        {name ? <Icon name={name} /> : children}
      </span>
    );
  },
);
IconTile.displayName = 'IconTile';

export default Icon;
