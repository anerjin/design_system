import React, { forwardRef } from 'react';
import { cx, type Size } from './utils';

export type CardVariant = 'normal' | 'border' | 'dash' | 'ghost' | 'tile';

/**
 * normal  흰 카드 + 옅은 테두리 + 중립 그림자 (neowave.one 카드)
 * border  그림자 없이 진한 테두리
 * dash    점선 테두리 (빈 슬롯, 업로드 영역 등)
 * ghost   표면·테두리 없음
 * tile    얇은 선 + 작은 모서리, 그림자 없음 — 격자·목록의 한 칸(파일, 분류, 시안)
 */
const VARIANT: Record<CardVariant, string> = {
  normal: '',
  border: 'nw-card--bordered',
  dash: 'nw-card--dash',
  ghost: 'nw-card--ghost',
  tile: 'nw-card--tile',
};

/** 크기 수정자는 영역 여백과 제목·본문 글자 크기를 함께 정한다 */
const SIZE: Record<Size, string> = {
  xs: 'nw-card--xs',
  sm: 'nw-card--sm',
  md: 'nw-card--md',
  lg: 'nw-card--lg',
  xl: 'nw-card--xl',
};

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 렌더할 태그. 카드 전체가 누르는 자리면 `button`, 목록의 한 칸이면 `li`.
   * `button`이면 안에는 글과 그림(span)만 두고, `type="button"`이 붙는다
   * @default 'div'
   */
  as?: React.ElementType;

  /**
   * 고른 카드 — 선택 색 테두리와 옅은 바탕(`is-selected`). `as="button"`이면 `aria-pressed`도 붙는다
   * (지금 보고 있는 것을 가리키면 `aria-current`를 직접 준다). ghost에서는 쓰지 않는다.
   * 라디오 · 체크박스로 고르는 줄은 `ChoiceCard`
   */
  selected?: boolean;

  /**
   * 카드 변형
   * @default 'normal'
   */
  variant?: CardVariant;

  /**
   * 카드 안쪽 여백 스케일
   * @default 'md'
   */
  size?: Size;

  /**
   * 가로 배치 (이미지가 옆에 붙는다)
   * @default false
   */
  side?: boolean;

  /**
   * 마우스를 올리면 Card.Figure 안의 이미지가 살짝 커진다 (영역 밖은 잘린다)
   * @default false
   */
  zoom?: boolean;

  children: React.ReactNode;
}

export interface CardFigureProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
}

export interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export interface CardHeaderProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * 머리 끝의 장식 아이콘 — 흐린 글자색(ink-muted)으로 놓이고 화면 낭독기에는 숨긴다(대시보드 패널의 종류 표시)
   */
  icon?: React.ReactNode;

  children: React.ReactNode;
}

export interface CardFooterProps extends React.HTMLAttributes<HTMLElement> {
  /** 액션 정렬. 기본값은 center. */
  align?: CardActionsAlign;
  children: React.ReactNode;
}

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /**
   * 제목 레벨
   * @default 'h2'
   */
  level?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

  /**
   * 제목 크기. 'auto'는 카드 size를 따르고, 'sm'은 본문 크기(14px) — 여백은 그대로 두고 제목만 작게(대시보드 패널처럼 내용이 주인공일 때)
   * @default 'auto'
   */
  size?: CardTitleSize;

  children: React.ReactNode;
}

/** 제목 크기 — auto: 카드 size를 따른다 · sm: 본문 크기 */
export type CardTitleSize = 'auto' | 'sm';

const TITLE_SIZE: Record<CardTitleSize, string> = {
  auto: '',
  sm: 'nw-card__title--sm',
};

export type CardActionsAlign = 'start' | 'center' | 'end' | 'between';

const ACTIONS_ALIGN: Record<CardActionsAlign, string> = {
  start: 'nw-card__actions--start',
  center: 'nw-card__actions--center',
  end: 'nw-card__actions--end',
  between: 'nw-card__actions--between',
};

const FOOTER_ALIGN: Record<CardActionsAlign, string> = {
  start: 'nw-card__footer--start',
  center: 'nw-card__footer--center',
  end: 'nw-card__footer--end',
  between: 'nw-card__footer--between',
};

export interface CardActionsProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 정렬
   * @default 'end'
   */
  align?: CardActionsAlign;

  children: React.ReactNode;
}

/**
 * NEOWAVE Card — `nw-card`
 *
 * Header / Body / Footer는 형제 영역으로 구성한다.
 * Header와 Footer는 필요할 때만 추가한다. Card.Actions는 기존 인라인 액션 그룹으로도 쓸 수 있다.
 *
 * 카드 안의 버튼 하나가 카드를 대표하면 그 버튼에 `data-card-focus`를 준다 — 포커스 링이 카드 전체에 둘린다.
 *
 * @example
 * ```tsx
 * <Card style={{ width: '24rem' }}>
 *   <Card.Header><Card.Title>카드 제목</Card.Title></Card.Header>
 *   <Card.Body>
 *     <p>카드 본문입니다.</p>
 *   </Card.Body>
 *   <Card.Footer>
 *       <Button variant="surface">취소</Button>
 *       <Button color="primary">확인</Button>
 *   </Card.Footer>
 * </Card>
 * <Card as="button" variant="tile" selected={id === picked} onClick={() => pick(id)}>디자인</Card>
 * ```
 */
const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    { as: Component = 'div', variant = 'normal', size = 'md', side = false, zoom = false, selected, className, children, ...props },
    ref,
  ) => {
    const isButton = Component === 'button';
    return (
      <Component
        ref={ref}
        type={isButton ? 'button' : undefined}
        aria-pressed={isButton && props['aria-current'] === undefined ? selected : undefined}
        className={cx(
          'nw-card',
          VARIANT[variant],
          SIZE[size],
          side && 'nw-card--side',
          zoom && 'nw-card--zoom',
          selected && 'is-selected',
          className,
        )}
        {...props}
      >
        {children}
      </Component>
    );
  },
);

Card.displayName = 'Card';

/** Card.Figure — 카드 이미지 영역 */
export const CardFigure = forwardRef<HTMLElement, CardFigureProps>(
  ({ className, children, ...props }, ref) => (
    <figure ref={ref} className={cx('nw-card__figure', className)} {...props}>
      {children}
    </figure>
  ),
);

CardFigure.displayName = 'CardFigure';

/** Card.Header — 제목과 보조 동작. 생략하면 헤더 없는 카드가 된다. */
export const CardHeader = forwardRef<HTMLElement, CardHeaderProps>(
  ({ icon, className, children, ...props }, ref) => (
    <header ref={ref} className={cx('nw-card__header', className)} {...props}>
      {children}
      {icon && (
        <span className="nw-card__header-icon" aria-hidden="true">
          {icon}
        </span>
      )}
    </header>
  ),
);
CardHeader.displayName = 'CardHeader';

/** Card.Body — 본문 영역 */
export const CardBody = forwardRef<HTMLDivElement, CardBodyProps>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cx('nw-card__body', className)} {...props}>
      {children}
    </div>
  ),
);

CardBody.displayName = 'CardBody';

/** Card.Title */
export const CardTitle = forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ level: Heading = 'h2', size = 'auto', className, children, ...props }, ref) => (
    <Heading ref={ref} className={cx('nw-card__title', TITLE_SIZE[size], className)} {...props}>
      {children}
    </Heading>
  ),
);

CardTitle.displayName = 'CardTitle';

/** Card.Actions — 버튼 등 액션 영역 */
export const CardActions = forwardRef<HTMLDivElement, CardActionsProps>(
  ({ align = 'end', className, children, ...props }, ref) => (
    <div ref={ref} className={cx('nw-card__actions', ACTIONS_ALIGN[align], className)} {...props}>
      {children}
    </div>
  ),
);

CardActions.displayName = 'CardActions';

/** Card.Footer — 본문과 구분된 하단 액션. 생략하면 푸터 없는 카드가 된다. */
export const CardFooter = forwardRef<HTMLElement, CardFooterProps>(
  ({ align = 'center', className, children, ...props }, ref) => (
    <footer ref={ref} className={cx('nw-card__footer', FOOTER_ALIGN[align], className)} {...props}>
      {children}
    </footer>
  ),
);
CardFooter.displayName = 'CardFooter';

export interface CardComponent extends React.ForwardRefExoticComponent<
  CardProps & React.RefAttributes<HTMLDivElement>
> {
  Figure: typeof CardFigure;
  Header: typeof CardHeader;
  Body: typeof CardBody;
  Title: typeof CardTitle;
  Actions: typeof CardActions;
  Footer: typeof CardFooter;
}

const CardWithSubcomponents = Card as CardComponent;

CardWithSubcomponents.Figure = CardFigure;
CardWithSubcomponents.Header = CardHeader;
CardWithSubcomponents.Body = CardBody;
CardWithSubcomponents.Title = CardTitle;
CardWithSubcomponents.Actions = CardActions;
CardWithSubcomponents.Footer = CardFooter;

export { CardWithSubcomponents as Card };
export default CardWithSubcomponents;
