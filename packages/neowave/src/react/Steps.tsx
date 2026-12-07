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

/** 단계의 따로 된 상태 — 실패 · 확인이 필요함 · 하는 중 */
export type StepStatus = 'error' | 'warning' | 'loading';

/** 크기 — sm은 카드 · 옆 칸 안, xs는 답변 · 목록 안의 작은 체크리스트, auto는 제 폭에 맞춰 md ↔ sm */
export type StepsSize = 'xs' | 'sm' | 'md' | 'auto';

const STATUS: Record<StepStatus, string> = {
  error: 'nw-steps__step--error',
  warning: 'nw-steps__step--warning',
  loading: 'nw-steps__step--loading',
};

/** 화면 읽기용 상태 글 */
const STATUS_LABEL: Record<StepStatus, string> = {
  error: '실패',
  warning: '확인 필요',
  loading: '진행 중',
};

const SIZE: Record<StepsSize, string> = {
  xs: 'nw-steps--xs',
  sm: 'nw-steps--sm',
  md: 'nw-steps--md',
  auto: 'nw-steps--auto',
};

export interface StepItem {
  /** 단계 라벨 */
  label: React.ReactNode;

  /**
   * 원 안에 표시할 내용. 생략하면 순번이 들어간다.
   * Lucide 아이콘이나 짧은 문자열을 넣을 수 있다.
   */
  content?: React.ReactNode;
  /** 라벨 아래 작은 줄(날짜 · 걸린 시간 · 한 줄 설명) */
  description?: React.ReactNode;
  /**
   * 따로 된 상태. error는 빨강 + '!', warning은 노랑 + '!', loading은 원 안에서 도는 표시.
   * 원 안 내용(`content`)을 주면 그것이 먼저다
   */
  status?: StepStatus;
  /**
   * 상태를 읽어 줄 글
   * @default error '실패' · warning '확인 필요' · loading '진행 중'
   */
  statusLabel?: string;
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
  /**
   * 크기 — sm은 원 1.5rem · 13px 글자(카드 · 옆 칸 안), xs는 원 1.125rem(답변 · 목록 안의 체크리스트).
   * auto는 줄 폭을 채우고, 그 폭이 26rem보다 좁으면 sm으로 줄인다(자기 폭을 재는 컨테이너 쿼리)
   * @default 'md'
   */
  size?: StepsSize;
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
 * <Steps
 *   direction="vertical"
 *   size="sm"
 *   currentStep={2}
 *   steps={[
 *     { label: '주문 접수', description: '12월 5일 09:12' },
 *     { label: '결제 확인', description: '12월 5일 09:13' },
 *     { label: '출고', description: '재고를 확인하는 중', status: 'loading' },
 *   ]}
 * />
 * ```
 */
export const Steps = forwardRef<HTMLUListElement, StepsProps>(
  ({ steps, currentStep = 0, color, direction = 'horizontal', size = 'md', className, ...props }, ref) => (
    <ul ref={ref} className={cx('nw-steps', DIRECTION[direction], SIZE[size], color && COLOR[color], className)} {...props}>
      {steps.map((step, index) => {
        const item: StepItem = typeof step === 'string' ? { label: step } : step;
        const status = item.status;
        // 원 안: 준 내용 → 하는 중이면 도는 표시 → 실패 · 확인이면 '!'
        const content =
          item.content ??
          (status === 'loading' ? (
            <span className="nw-loading nw-loading--spinner nw-loading--xs" aria-hidden="true" />
          ) : status ? (
            '!'
          ) : undefined);
        const hasIcon = content != null && typeof content !== 'string';

        return (
          <li
            key={index}
            className={cx(
              'nw-steps__step',
              hasIcon && 'nw-steps__step--icon',
              index <= currentStep && 'is-active',
              status && STATUS[status],
            )}
            data-content={typeof content === 'string' ? content : undefined}
            aria-current={index === currentStep ? 'step' : undefined}
          >
            {hasIcon && <span className="nw-steps__icon">{content}</span>}
            <span className="nw-steps__label">
              {item.label}
              {status && <span className="nw-sr-only">, {item.statusLabel ?? STATUS_LABEL[status]}</span>}
              {item.description != null && item.description !== false && (
                <span className="nw-steps__description">{item.description}</span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  ),
);

Steps.displayName = 'Steps';

export default Steps;
