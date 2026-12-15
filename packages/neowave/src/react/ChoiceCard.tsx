import React, { forwardRef } from 'react';
import { cx } from './utils';

export interface ChoiceCardProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  /**
   * 고르는 부품 — `label` 없는 `Radio`나 `Checkbox`. 상태(고름 · 비활성 · 포커스 · 오류)는 이 부품에서 읽어 카드가 따라간다
   */
  control: React.ReactNode;

  /** 이름 아래 흐린 한 줄 */
  description?: React.ReactNode;

  /** 줄 끝에 놓는 값 — 가격, 남은 수, 결과 아이콘 */
  trailing?: React.ReactNode;

  /** 항목 이름 */
  children: React.ReactNode;
}

/**
 * NEOWAVE ChoiceCard — `nw-choice-card`
 *
 * 줄 전체가 누르는 자리인 선택지. `<label>`이 `Radio`/`Checkbox`를 감싸므로 키보드와 폼은 네이티브 그대로다.
 * `RadioGroup` · `CheckboxGroup` 안에 두면 폭을 채워 쌓이고, 그룹에 `error`가 있으면 카드 선도 오류 색이 된다.
 * 짧은 낱말을 여럿 늘어놓을 때는 `variant="chip"`, 라디오 없이 누르는 카드는 `Card as="button" selected`.
 *
 * @example
 * ```tsx
 * <RadioGroup label="맵기" name="spicy" value={spicy} onChange={(e) => setSpicy(e.target.value)}>
 *   <ChoiceCard control={<Radio value="mild" />}>순한맛</ChoiceCard>
 *   <ChoiceCard control={<Radio value="hot" />} trailing="+500원">매운맛</ChoiceCard>
 * </RadioGroup>
 * ```
 */
export const ChoiceCard = forwardRef<HTMLLabelElement, ChoiceCardProps>(
  ({ control, description, trailing, className, children, ...props }, ref) => (
    <label ref={ref} className={cx('nw-choice-card', className)} {...props}>
      {control}
      <span className="nw-choice-card__text">
        <span className="nw-choice-card__name">{children}</span>
        {description && <span className="nw-choice-card__description">{description}</span>}
      </span>
      {trailing && <span className="nw-choice-card__trailing">{trailing}</span>}
    </label>
  ),
);

ChoiceCard.displayName = 'ChoiceCard';

export default ChoiceCard;
