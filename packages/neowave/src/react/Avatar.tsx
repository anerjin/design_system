import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

export type AvatarShape = 'circle' | 'rounded' | 'square' | 'squircle';

/** 크기 수정자는 지름(32~96px)과 이니셜 글자 크기를 함께 정한다 */
const SIZE: Record<Size, string> = {
  xs: 'nw-avatar--xs',
  sm: 'nw-avatar--sm',
  md: 'nw-avatar--md',
  lg: 'nw-avatar--lg',
  xl: 'nw-avatar--xl',
};

const SHAPE: Record<AvatarShape, string> = {
  circle: 'nw-avatar--circle',
  rounded: 'nw-avatar--rounded',
  square: 'nw-avatar--square',
  squircle: 'nw-avatar--squircle',
};

/** 이니셜 아바타의 배경/전경 색 */
const PLACEHOLDER_COLOR: Record<Color, string> = {
  neutral: 'nw-avatar--neutral',
  primary: 'nw-avatar--primary',
  secondary: 'nw-avatar--secondary',
  accent: 'nw-avatar--accent',
  info: 'nw-avatar--info',
  success: 'nw-avatar--success',
  warning: 'nw-avatar--warning',
  error: 'nw-avatar--error',
};

const STATUS: Record<'online' | 'offline', string> = {
  online: 'nw-avatar--online',
  offline: 'nw-avatar--offline',
};

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 아바타 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 아바타 모양
   * @default 'circle'
   */
  shape?: AvatarShape;

  /** 이미지 주소 */
  src?: string;

  /** 이미지 대체 텍스트 */
  alt?: string;

  /** 이미지가 없을 때 표시할 이니셜 (앞 2글자만 사용) */
  initials?: string;

  /**
   * 이니셜 아바타의 색상
   * @default 'neutral'
   */
  color?: Color;

  /**
   * 접속 상태 표시 (online / offline)
   */
  status?: 'online' | 'offline';

  /** 커스텀 내용 (이미지·이니셜 대신) */
  children?: React.ReactNode;
}

/**
 * NEOWAVE Avatar — `nw-avatar`
 *
 * @example
 * ```tsx
 * <Avatar src="/user.jpg" alt="김철수" status="online" />
 * <Avatar initials="KC" color="primary" size="lg" />
 * ```
 */
export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(({
  size = 'md',
  shape = 'circle',
  src,
  alt,
  initials,
  color = 'neutral',
  status,
  className,
  children,
  ...props
}, ref) => {
  const isPlaceholder = !src && Boolean(initials || children);

  return (
    <div
      ref={ref}
      className={cx(
        'nw-avatar',
        SIZE[size],
        SHAPE[shape],
        isPlaceholder && 'nw-avatar--placeholder',
        isPlaceholder && PLACEHOLDER_COLOR[color],
        status && STATUS[status],
        className,
      )}
      {...props}
    >
      <div className="nw-avatar__frame">
        {src
          ? <img className="nw-avatar__image" src={src} alt={alt || ''} />
          : children ?? (
            <span className="nw-avatar__initials">
              {(initials ?? '?').slice(0, 2).toUpperCase()}
            </span>
          )}
      </div>
    </div>
  );
});

Avatar.displayName = 'Avatar';

export interface AvatarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 표시할 최대 개수. 초과분은 `+N` 아바타로 접힌다.
   * @default 5
   */
  max?: number;

  /**
   * 그룹 전체에 적용할 크기. 자식 Avatar의 size를 덮어쓴다.
   * @default 'md'
   */
  size?: Size;

  children: React.ReactNode;
}

/**
 * NEOWAVE AvatarGroup — `nw-avatar-group`
 *
 * 아바타를 지름의 1/4만큼 겹쳐 놓고, 사이를 카드색 테두리로 가른다.
 *
 * @example
 * ```tsx
 * <AvatarGroup max={3}>
 *   <Avatar src="/1.jpg" />
 *   <Avatar src="/2.jpg" />
 *   <Avatar src="/3.jpg" />
 *   <Avatar src="/4.jpg" />
 * </AvatarGroup>
 * ```
 */
export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(({
  max = 5,
  size = 'md',
  className,
  children,
  ...props
}, ref) => {
  const items = React.Children.toArray(children);
  const visible = items.slice(0, max);
  const hidden = items.length - visible.length;

  return (
    <div
      ref={ref}
      className={cx('nw-avatar-group', className)}
      {...props}
    >
      {visible.map((child, i) =>
        React.isValidElement<AvatarProps>(child)
          ? React.cloneElement(child, { key: i, size })
          : child)}
      {hidden > 0 && (
        <Avatar size={size}>
          <span className="nw-avatar__initials">+{hidden}</span>
        </Avatar>
      )}
    </div>
  );
});

AvatarGroup.displayName = 'AvatarGroup';

export default Avatar;
