import React, { forwardRef } from 'react';
import { cx } from './utils';

export type SectionHeadingSize = 'sm' | 'md' | 'lg';
export type SectionHeadingAlign = 'start' | 'center';
export type SectionHeadingVariant = 'display' | 'page';
export type SectionHeadingTitleTag = 'h1' | 'h2' | 'h3' | 'h4';
export type SectionHeadingTag = 'header' | 'div';

const SIZE: Record<SectionHeadingSize, string> = {
  sm: 'nw-section-heading--sm',
  md: 'nw-section-heading--md',
  lg: 'nw-section-heading--lg',
};

const VARIANT: Record<SectionHeadingVariant, string> = {
  display: '',
  page: 'nw-section-heading--page',
};

const ALIGN: Record<SectionHeadingAlign, string> = {
  start: 'nw-section-heading--start',
  center: 'nw-section-heading--center',
};

/** `data-*` 속성도 넘길 수 있는 제목 속성 */
export type SectionHeadingTitleProps = React.HTMLAttributes<HTMLHeadingElement> & {
  [key: `data-${string}`]: string | number | boolean | undefined;
};

export interface SectionHeadingProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** 제목 */
  title: React.ReactNode;

  /**
   * 제목 위 작은 머리글("기능", "요금제"). 문자열이면 오버라인 글자로 그리고,
   * 요소(`<Badge>` 등)면 모양을 입히지 않고 그대로 놓는다.
   */
  eyebrow?: React.ReactNode;

  /** 문자열 머리글 앞 아이콘(장식) */
  eyebrowIcon?: React.ReactNode;

  /** 제목 아래 설명 */
  description?: React.ReactNode;

  /** 버튼·링크 자리. start면 오른쪽 끝(좁으면 아래로), center면 설명 아래 */
  actions?: React.ReactNode;

  /**
   * 크기 — sm은 설정·대시보드의 구역 머리, md는 카드 하나 크기의 섹션, lg는 랜딩 페이지 섹션
   * @default 'md'
   */
  size?: SectionHeadingSize;

  /**
   * 글자 성격 — `display`는 랜딩·소개 섹션(굵고 폭 따라 커짐), `page`는 앱 화면 머리(대시보드·관리 화면:
   * 크기 고정, strong 굵기, 좁은 자간. md 제목 24px · 설명 14px)
   * @default 'display'
   */
  variant?: SectionHeadingVariant;

  /**
   * 정렬
   * @default 'start'
   */
  align?: SectionHeadingAlign;

  /**
   * 제목 요소. 문서 구조에 맞춰 고른다(모양은 size가 정한다)
   * @default 'h2'
   */
  titleAs?: SectionHeadingTitleTag;

  /** 제목 요소에 줄 속성 — `aria-labelledby`로 잇는 `id`, 이동 뒤 포커스를 받는 `tabIndex={-1}` 등 */
  titleProps?: SectionHeadingTitleProps;

  /**
   * 루트 요소
   * @default 'header'
   */
  as?: SectionHeadingTag;

  /** 제목 옆 개수("팀원 12"). 제목 안에 있어 함께 읽힌다 */
  count?: React.ReactNode;

  /** 제목 앞 아이콘 타일(장식) — 설정 · 관리 화면의 구역 머리. start 정렬에서만 */
  icon?: React.ReactNode;

  /**
   * 아래에 구분선을 긋는다(머리와 내용 사이)
   * @default false
   */
  divider?: boolean;
}

const isText = (node: React.ReactNode) => typeof node === 'string' || typeof node === 'number';

/**
 * NEOWAVE SectionHeading — `nw-section-heading`
 *
 * 섹션 머리: 머리글(오버라인) → 제목 → 설명 → 버튼. 랜딩 섹션부터 설정 구역까지 크기 세 단계,
 * 왼쪽·가운데 정렬. 나타날 때 줄마다 차례로 떠오른다.
 *
 * @example
 * ```tsx
 * <SectionHeading
 *   size="lg"
 *   align="center"
 *   eyebrow="요금제"
 *   title="팀 규모에 맞게, 투명하게"
 *   description="모든 유료 요금제는 14일 무료 체험으로 시작해요."
 *   titleProps={{ id: 'pricing-title' }}
 * />
 * <SectionHeading size="sm" title="알림" description="받을 알림과 방법을 고릅니다." actions={<Button size="sm">모두 끄기</Button>} />
 * ```
 */
export const SectionHeading = forwardRef<HTMLElement, SectionHeadingProps>(
  (
    {
      title,
      eyebrow,
      eyebrowIcon,
      description,
      actions,
      size = 'md',
      variant = 'display',
      align = 'start',
      titleAs: Title = 'h2',
      titleProps,
      as: Root = 'header',
      count,
      icon,
      divider = false,
      className,
      ...props
    },
    ref,
  ) => {
    let line = 0;
    const order = () => ({ '--_i': line++ }) as React.CSSProperties;
    const hasIcon = icon !== undefined && icon !== null && align === 'start';
    return (
      <Root
        ref={ref as React.Ref<HTMLDivElement>}
        className={cx('nw-section-heading', SIZE[size], VARIANT[variant], ALIGN[align], divider && 'nw-section-heading--divider', className)}
        {...props}
      >
        {hasIcon && (
          <span className="nw-section-heading__icon" aria-hidden="true" style={order()}>
            {icon}
          </span>
        )}
        <div className="nw-section-heading__text">
          {eyebrow !== undefined &&
            eyebrow !== null &&
            (isText(eyebrow) ? (
              <p className="nw-section-heading__eyebrow" style={order()}>
                {eyebrowIcon && (
                  <span className="nw-section-heading__eyebrow-icon" aria-hidden="true">
                    {eyebrowIcon}
                  </span>
                )}
                {eyebrow}
              </p>
            ) : (
              <div className="nw-section-heading__eyebrow nw-section-heading__eyebrow--slot" style={order()}>
                {eyebrow}
              </div>
            ))}
          <Title {...titleProps} className={cx('nw-section-heading__title', titleProps?.className)} style={{ ...order(), ...titleProps?.style }}>
            {title}
            {count !== undefined && count !== null && (
              <>
                {' '}
                <span className="nw-section-heading__count">{count}</span>
              </>
            )}
          </Title>
          {description !== undefined && description !== null && (
            <p className="nw-section-heading__description" style={order()}>
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="nw-section-heading__actions" style={order()}>
            {actions}
          </div>
        )}
      </Root>
    );
  },
);

SectionHeading.displayName = 'SectionHeading';

export default SectionHeading;
