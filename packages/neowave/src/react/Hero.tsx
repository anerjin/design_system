import React, { forwardRef } from 'react';
import { cx } from './utils';

export type HeroAlign = 'center' | 'start' | 'end';

const ALIGN: Record<HeroAlign, string> = {
  center: 'nw-hero--center',
  start: 'nw-hero--start',
  end: 'nw-hero--end',
};

export interface HeroProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 배경 이미지 주소. 주면 글자를 읽기 쉽게 하는 오버레이가 함께 깔린다 */
  backgroundImage?: string;

  /**
   * 배경 이미지 위 오버레이 표시. `backgroundImage`가 있을 때만 의미가 있다.
   * @default true
   */
  overlay?: boolean;

  /**
   * 내용 정렬
   * @default 'center'
   */
  align?: HeroAlign;

  /** 내용 영역에 적용할 추가 클래스 */
  contentClassName?: string;

  /**
   * 처음 나타날 때 내용을 하나씩 떠오르게 한다 (60ms 간격, 흐림 → 선명).
   * 내용이 `<div>` 하나로 감싸여 있으면 그 안의 자식들이 차례로 나온다.
   * 동작 줄이기 설정에서는 함께 페이드인만 한다.
   * @default false
   */
  reveal?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE Hero — `nw-hero`
 *
 * 높이는 지정하지 않는다. `style={{ minHeight: '100vh' }}` 등으로 준다.
 * 오버레이는 테마 바탕색(`--nw-canvas`)을 반투명하게 깔고 글자를 `--nw-ink`로 칠하므로
 * 라이트·다크 테마 모두에서 사진 위 글자가 읽힌다.
 *
 * @example
 * ```tsx
 * <Hero style={{ minHeight: '24rem' }}>
 *   <Typography variant="h1">안녕하세요</Typography>
 *   <Button color="primary">시작하기</Button>
 * </Hero>
 * ```
 */
export const Hero = forwardRef<HTMLDivElement, HeroProps>(({
  backgroundImage,
  overlay = true,
  align = 'center',
  reveal = false,
  className,
  contentClassName,
  style,
  children,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cx('nw-hero', ALIGN[align], reveal && 'nw-hero--reveal', className)}
    style={backgroundImage ? { backgroundImage: `url(${backgroundImage})`, ...style } : style}
    {...props}
  >
    {backgroundImage && overlay && <div className="nw-hero__overlay" />}
    <div className={cx('nw-hero__content', contentClassName)}>
      {children}
    </div>
  </div>
));

Hero.displayName = 'Hero';

export default Hero;
