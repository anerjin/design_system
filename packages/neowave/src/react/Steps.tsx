import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

export type StepsDirection = 'horizontal' | 'vertical';

/** 완료(현재 단계까지) 표시 색 */
const COLOR: Record<Color, string> = {
  neutral: 'nw-steps--neutral',
  primary: 'nw-steps--primary',
  secondary: 'nw-steps--secondary',
  accent: 'nw-steps--accent',
  info: 'nw-steps--info',
  success: 'nw-steps--success',
  warning: 'nw-steps--warning',
  error: 'nw-steps--error',
};

const DIRECTION: Record<StepsDirection, string> = {
  horizontal: 'nw-steps--horizontal',
  vertical: 'nw-steps--vertical',
};

export interface StepItem {
  /** 단계 라벨 */
  label: React.ReactNode;

  /**
   * 원 안에 표시할 내용. 생략하면 순번이 들어간다.
   * Lucide 아이콘이나 짧은 문자열을 넣을 수 있다.
   */
  content?: React.ReactNode;
}

export interface StepsProps extends React.HTMLAttributes<HTMLUListElement> {
  /** 단계 목록. 문자열만 주면 라벨로 쓰인다 */
  steps: (string | StepItem)[];

  /**
   * 현재 단계 (0부터 시작). 이 단계까지 완료 색이 칠해진다.
   * @default 0
   */
  currentStep?: number;

  /**
   * 완료된 단계의 색상. 주지 않으면 테마의 선택 색(--nw-selected)
   * @default undefined
   */
  color?: Color;

  /**
   * 배치 방향
   * @default 'horizontal'
   */
  direction?: StepsDirection;
}

/**
 * NEOWAVE Steps — `nw-steps`
 *
 * 이전 `MultiStepProgress`를 대체한다. 원 안의 순번은 CSS 카운터가 매긴다.
 * 현재 단계(`aria-current="step"`)는 원 둘레에 옅은 링이 생긴다.
 *
 * @example
 * ```tsx
 * <Steps currentStep={1} steps={['장바구니', '배송지', '결제', '완료']} />
 * ```
 */
export const Steps = forwardRef<HTMLUListElement, StepsProps>(
  ({ steps, currentStep = 0, color, direction = 'horizontal', className, ...props }, ref) => (
    <ul ref={ref} className={cx('nw-steps', DIRECTION[direction], color && COLOR[color], className)} {...props}>
      {steps.map((step, index) => {
        const item: StepItem = typeof step === 'string' ? { label: step } : step;
        const hasIcon = item.content != null && typeof item.content !== 'string';

        return (
          <li
            key={index}
            className={cx(
              'nw-steps__step',
              hasIcon && 'nw-steps__step--icon',
              index <= currentStep && 'is-active',
            )}
            data-content={typeof item.content === 'string' ? item.content : undefined}
            aria-current={index === currentStep ? 'step' : undefined}
          >
            {hasIcon && <span className="nw-steps__icon">{item.content}</span>}
            <span className="nw-steps__label">{item.label}</span>
          </li>
        );
      })}
    </ul>
  ),
);

Steps.displayName = 'Steps';

export default Steps;
