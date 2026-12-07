import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

export type AvatarShape = 'circle' | 'rounded' | 'square' | 'squircle';

/** `2xs`(24px)는 목록·댓글·멘션처럼 글 한 줄 옆에 붙는 크기 */
export type AvatarSize = '2xs' | Size;

/** 크기 수정자는 지름(24~96px)과 이니셜 글자 크기를 함께 정한다 */
const SIZE: Record<AvatarSize, string> = {
  '2xs': 'nw-avatar--2xs',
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

/** 접속 상태 — online 초록 · away(자리 비움) 노랑 · busy(다른 용무) 빨강 · offline 회색 */
export type AvatarStatus = 'online' | 'away' | 'busy' | 'offline';
/** 고리 색 — true는 선택색(말하는 중 · 고른 사람), 1~6은 분류색(함께 보는 사람마다 정한 색) */
export type AvatarRing = boolean | 1 | 2 | 3 | 4 | 5 | 6;

const STATUS: Record<AvatarStatus, string> = {
  online: 'nw-avatar--online',
  away: 'nw-avatar--away',
  busy: 'nw-avatar--busy',
  offline: 'nw-avatar--offline',
};

const RING_CATEGORY: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'nw-avatar--ring-cat-1',
  2: 'nw-avatar--ring-cat-2',
  3: 'nw-avatar--ring-cat-3',
  4: 'nw-avatar--ring-cat-4',
  5: 'nw-avatar--ring-cat-5',
  6: 'nw-avatar--ring-cat-6',
};

/**
 * 이름에서 이니셜을 만든다. 한글 이름은 끝 두 글자(김서준 → 서준),
 * 라틴 이름은 두 단어면 각 첫 글자(Jane Doe → JD), 한 단어면 첫 두 글자(Neowave → NE).
 */
export function avatarInitials(name: string): string {
  const text = name.trim();
  if (!text) return '';
  if (/[가-힣]/.test(text)) return text.replace(/\s+/g, '').slice(-2);
  const words = text.split(/\s+/);
  return (words.length > 1 ? words[0]!.charAt(0) + words[1]!.charAt(0) : text.slice(0, 2)).toUpperCase();
}

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 아바타 크기
   * @default 'md'
   */
  size?: AvatarSize;

  /**
   * 아바타 모양
   * @default 'circle'
   */
  shape?: AvatarShape;

  /** 이미지 주소 */
  src?: string;

  /** 이미지 대체 텍스트 */
  alt?: string;

  /** 이미지가 없을 때 표시할 이니셜 (앞 2글자만 사용). `name`보다 우선한다 */
  initials?: string;

  /**
   * 사람 이름. 이미지가 없으면 이니셜을 여기서 만든다(`avatarInitials` — 한글은 끝 두 글자).
   * 이미지의 대체 텍스트가 없으면 이것을 쓴다.
   */
  name?: string;

  /**
   * 이니셜 아바타의 색상
   * @default 'neutral'
   */
  color?: Color;

  /**
   * 접속 상태 점 (online · away · busy · offline). 색만으로 전하므로 상태 글은 주변 글이나 이름에 함께 쓴다
   */
  status?: AvatarStatus;

  /**
   * 바깥 고리(카드색 틈 + 색 테두리). true는 선택색, 1~6은 분류색 — 동그라미 · rounded · square 모양을 따른다
   * @default false
   */
  ring?: AvatarRing;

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
 * <Avatar name="김서준" size="2xs" />   // 서준
 * ```
 */
export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(({
  size = 'md',
  shape = 'circle',
  src,
  alt,
  initials: initialsProp,
  name,
  color = 'neutral',
  status,
  ring = false,
  className,
  children,
  ...props
}, ref) => {
  const initials = initialsProp ?? (name ? avatarInitials(name) : undefined);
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
        ring !== false && 'nw-avatar--ring',
        typeof ring === 'number' && RING_CATEGORY[ring],
        className,
      )}
      {...props}
    >
      <div className="nw-avatar__frame">
        {src
          ? <img className="nw-avatar__image" src={src} alt={alt ?? name ?? ''} />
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
  size?: AvatarSize;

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

export interface AvatarLabelProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'title'> {
  /** 앞에 놓을 아바타 — 보통 `<Avatar size="xs" name="…" />` */
  avatar: React.ReactNode;

  /** 이름 */
  title: React.ReactNode;

  /** 이름 아래 줄(역할·이메일·시각) */
  description?: React.ReactNode;

  /**
   * 아바타와 글의 세로 정렬. 설명이 여러 줄이면 'start'(아바타가 이름 줄에 붙는다)
   * @default 'center'
   */
  align?: 'center' | 'start';
}

/**
 * NEOWAVE AvatarLabel — `nw-avatar-label`
 *
 * 아바타 + 이름 + 한 줄 설명. 목록 행·표 셀·작성자 표시처럼 사람을 가리키는 자리에 쓴다.
 * 루트가 `<span>`이라 버튼·링크 안에도 넣을 수 있다. 글은 줄이 넘치면 줄바꿈한다(말줄임 없음).
 *
 * @example
 * ```tsx
 * <AvatarLabel avatar={<Avatar size="xs" name="김서준" />} title="김서준" description="프로덕트 매니저" />
 * ```
 */
export const AvatarLabel = forwardRef<HTMLSpanElement, AvatarLabelProps>(({
  avatar,
  title,
  description,
  align = 'center',
  className,
  ...props
}, ref) => (
  <span
    ref={ref}
    className={cx('nw-avatar-label', align === 'start' && 'nw-avatar-label--start', className)}
    {...props}
  >
    {avatar}
    <span className="nw-avatar-label__text">
      <span className="nw-avatar-label__title">{title}</span>
      {description != null && description !== false && (
        <span className="nw-avatar-label__description">{description}</span>
      )}
    </span>
  </span>
));

AvatarLabel.displayName = 'AvatarLabel';

export default Avatar;
