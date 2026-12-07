import React, { forwardRef, type ComponentProps, type ReactNode } from 'react';
import { Popover as Primitive } from '@base-ui/react/popover';
import { Button } from './Button';
import { Icon } from './Icon';
import { cx } from './utils';

type Styled<T> = Omit<T, 'className'> & { className?: string };

/**
 * NEOWAVE Popover — `nw-popover` (Base UI Popover)
 *
 * 누른 것 옆에 붙어 뜨는 작은 상자 — 일정 미리보기, 빠른 만들기, 이모지 고르기처럼 **그 자리에서 잠깐** 보는 내용.
 * 바깥 누름 · Esc로 닫히고, 열면 안으로 · 닫으면 연 것으로 포커스가 돈다(`initialFocus` · `finalFocus`로 바꾼다).
 * 고르는 메뉴는 `Dropdown`, 오래 머무는 내용은 `Modal`/`Drawer`, 설명 한 줄은 `Tooltip`.
 *
 * 트리거가 없으면(끌어서 만든 칸, 누른 일정) `PopoverContent anchor`에 요소를 주고 `open`으로 연다.
 *
 * @example
 * ```tsx
 * <Popover>
 *   <PopoverTrigger render={<Button size="sm" />}>미리보기</PopoverTrigger>
 *   <PopoverContent title="디자인 리뷰" side="right" align="start">
 *     <PopoverDescription>오늘 오후 2:00–3:00</PopoverDescription>
 *   </PopoverContent>
 * </Popover>
 *
 * // 분류 점 · 덧붙임 줄 · 버튼 줄
 * <Popover>
 *   <PopoverTrigger render={<Button size="sm" />}>일정</PopoverTrigger>
 *   <PopoverContent title="주간 회의" leading={<Status color="info" />} footer={<Button size="sm">수정</Button>}>
 *     <PopoverDescription>오늘 오후 2:00–3:00</PopoverDescription>
 *     <PopoverDetail icon={<Icon name="map-pin" size={14} />}>3층 회의실</PopoverDetail>
 *   </PopoverContent>
 * </Popover>
 * ```
 */
export const Popover = Primitive.Root;
export type PopoverProps = ComponentProps<typeof Primitive.Root>;

/** 여는 버튼 — 모양은 `render={<Button … />}`나 `className`으로 */
export const PopoverTrigger = Primitive.Trigger;
export type PopoverTriggerProps = ComponentProps<typeof Primitive.Trigger>;

export type PopoverSize = 'auto' | 'sm' | 'md' | 'lg';

const SIZE: Record<PopoverSize, string> = {
  auto: 'nw-popover--auto',
  sm: 'nw-popover--sm',
  md: 'nw-popover--md',
  lg: 'nw-popover--lg',
};

type Positioner = ComponentProps<typeof Primitive.Positioner>;

export interface PopoverContentProps extends Omit<Styled<ComponentProps<typeof Primitive.Popup>>, 'title'> {
  /** 붙는 쪽 @default 'bottom' */
  side?: Positioner['side'];
  /** 그 쪽에서의 정렬 @default 'center' */
  align?: Positioner['align'];
  /** 트리거와의 간격(px) @default 8 */
  sideOffset?: number;
  alignOffset?: number;
  /** 트리거 대신 붙을 요소(또는 ref · 가상 요소) */
  anchor?: Positioner['anchor'];
  /** 화면 가장자리와 띄울 거리(px) @default 12 */
  collisionPadding?: number;
  /**
   * 폭 — auto는 내용만큼, sm 14rem · md 17.5rem · lg 22.5rem (좁은 화면에서는 화면 폭 − 2rem)
   * @default 'md'
   */
  size?: PopoverSize;
  /** 머리줄 제목 — 주면 대화 상자 이름(aria-labelledby)이 되고 닫기 버튼이 붙는다 */
  title?: ReactNode;
  /** 제목 앞 — 분류 점 · 아이콘 · 작은 아바타. 이름에는 들어가지 않는다(`aria-hidden`을 붙여 준다) */
  leading?: ReactNode;
  /**
   * 아래 버튼 줄 — 오른쪽 끝에 모인다. 버튼이 아닌 첫 요소(배지 · 짧은 글)는 왼쪽 끝에 남는다
   */
  footer?: ReactNode;
  /**
   * 머리줄 닫기 버튼의 이름. `false`면 버튼 없이(Esc · 바깥 누름으로만) 닫는다
   * @default '닫기'
   */
  closeLabel?: string | false;
}

export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(
  (
    {
      className,
      side = 'bottom',
      align = 'center',
      sideOffset = 8,
      alignOffset = 0,
      anchor,
      collisionPadding = 12,
      size = 'md',
      title,
      leading,
      footer,
      closeLabel = '닫기',
      children,
      ...props
    },
    ref,
  ) => (
    <Primitive.Portal>
      <Primitive.Positioner
        className="nw-popover__positioner"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
      >
        <Primitive.Popup ref={ref} className={cx('nw-popover', SIZE[size], className)} {...props}>
          {title !== undefined && (
            <div className="nw-popover__head">
              {leading != null && leading !== false && (
                <span className="nw-popover__leading" aria-hidden="true">
                  {leading}
                </span>
              )}
              <Primitive.Title className="nw-popover__title">{title}</Primitive.Title>
              {closeLabel !== false && (
                <Primitive.Close
                  className="nw-popover__close"
                  render={<Button size="xs" variant="ghost" shape="circle" />}
                  aria-label={closeLabel}
                >
                  <Icon name="x" size={14} />
                </Primitive.Close>
              )}
            </div>
          )}
          {children}
          {footer != null && footer !== false && <div className="nw-popover__footer">{footer}</div>}
        </Primitive.Popup>
      </Primitive.Positioner>
    </Primitive.Portal>
  ),
);
PopoverContent.displayName = 'PopoverContent';

/** 제목 — `PopoverContent title` 대신 머리줄을 직접 짤 때 */
export const PopoverTitle = forwardRef<HTMLHeadingElement, Styled<ComponentProps<typeof Primitive.Title>>>(
  ({ className, ...props }, ref) => <Primitive.Title ref={ref} className={cx('nw-popover__title', className)} {...props} />,
);
PopoverTitle.displayName = 'PopoverTitle';

/** 보조 줄(시간 · 장소 …) — 대화 상자 설명(aria-describedby)이 된다 */
export const PopoverDescription = forwardRef<HTMLParagraphElement, Styled<ComponentProps<typeof Primitive.Description>>>(
  ({ className, ...props }, ref) => (
    <Primitive.Description ref={ref} className={cx('nw-popover__description', className)} {...props} />
  ),
);
PopoverDescription.displayName = 'PopoverDescription';

export interface PopoverDetailProps extends React.HTMLAttributes<HTMLParagraphElement> {
  /** 줄 앞 아이콘(14px 권장) — 여러 줄이 되어도 첫 줄에 붙는다 */
  icon?: ReactNode;
}

/**
 * 덧붙임 줄(장소 · 참석자 · 반복) — 보조 줄과 같은 모양이지만 대화 상자 설명(aria-describedby)에는 들어가지 않는다.
 * 줄이 넘쳐도 아이콘은 첫 줄에 남는다
 */
export const PopoverDetail = forwardRef<HTMLParagraphElement, PopoverDetailProps>(({ icon, className, children, ...props }, ref) => (
  <p ref={ref} className={cx('nw-popover__detail', className)} {...props}>
    {icon != null && icon !== false && (
      <span className="nw-popover__detail-icon" aria-hidden="true">
        {icon}
      </span>
    )}
    <span>{children}</span>
  </p>
));
PopoverDetail.displayName = 'PopoverDetail';

/** 안의 버튼으로 닫기 — `render={<Button … />}` */
export const PopoverClose = Primitive.Close;
export type PopoverCloseProps = ComponentProps<typeof Primitive.Close>;
