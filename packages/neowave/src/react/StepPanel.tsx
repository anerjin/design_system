import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { AutoHeight } from './AutoHeight';
import { cx } from './utils';

export type StepPanelDirection = 'next' | 'back';

/** 새 패널이 들어오는 모양 — 옆에서 밀려옴 · 아래에서 떠오름(한 화면에 질문 하나) · 제자리에서 바뀜 */
export type StepPanelTransition = 'slide' | 'rise' | 'fade';

const DIRECTION: Record<StepPanelDirection, string> = {
  next: 'nw-step-panel__body--next',
  back: 'nw-step-panel__body--back',
};

const TRANSITION: Record<StepPanelTransition, string> = {
  slide: 'nw-step-panel--slide',
  rise: 'nw-step-panel--rise',
  fade: 'nw-step-panel--fade',
};

/** 단계가 바뀐 뒤 포커스를 받을 곳 — 표시한 요소, 없으면 첫 제목 */
const FOCUS_TARGET = '[data-step-focus], h1, h2, h3, h4, h5, h6';

export interface StepPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 지금 단계 — 바뀌면 지금 패널이 바로 빠지고 새 패널이 들어온다 */
  step: string | number;
  /**
   * 새 패널이 들어오는 쪽. next는 오른쪽에서, back은 왼쪽에서.
   * 주지 않으면 step이 숫자일 때 이전 값과 비교한다(문자열이면 next)
   */
  direction?: StepPanelDirection;
  /**
   * 들어오는 모양. slide는 온 쪽(옆)에서, rise는 next면 아래에서 떠오르고 back이면 위에서 내려온다(설문처럼 한 화면에 질문 하나),
   * fade는 움직이지 않고 흐려졌다 나타난다(같은 자리의 내용만 바뀌는 단계)
   * @default 'slide'
   */
  transition?: StepPanelTransition;
  /**
   * 단계가 바뀐 뒤 새 패널의 `[data-step-focus]`(없으면 첫 제목)로 포커스를 옮긴다.
   * 처음 그릴 때와, 새 패널 안의 칸이 이미 포커스를 가졌을 때(autoFocus)는 옮기지 않는다
   * @default true
   */
  focusOnChange?: boolean;
}

/**
 * NEOWAVE StepPanel — `nw-step-panel`
 *
 * 여러 단계로 나뉜 폼(가입·재설정·결제·온보딩)의 본문. 단계가 바뀌면 새 패널이 온 쪽에서 미끄러져 들어오고
 * 높이는 AutoHeight가 맞춘다(`transition` — 옆 · 아래 · 제자리). 누른 버튼이 이전 패널과 함께 사라지므로 포커스는 새 패널의 제목으로 옮긴다
 * (제목에 tabindex="-1"이 없으면 붙인다). reduced motion이면 이동 없이 흐려졌다 나타난다.
 *
 * @example
 * ```tsx
 * <Steps steps={['계정', '프로필', '약관']} currentStep={step} />
 * <StepPanel step={step}>
 *   {step === 0 && <AccountForm onNext={() => setStep(1)} />}
 *   {step === 1 && <ProfileForm onBack={() => setStep(0)} onNext={() => setStep(2)} />}
 * </StepPanel>
 * ```
 */
export const StepPanel = forwardRef<HTMLDivElement, StepPanelProps>(
  ({ step, direction, transition = 'slide', focusOnChange = true, className, children, ...props }, ref) => {
    const body = useRef<HTMLDivElement>(null);
    // 이전 단계와 들어온 쪽 — 처음 그릴 때는 움직이지 않는다(null)
    const [previous, setPrevious] = useState(step);
    const [entered, setEntered] = useState<StepPanelDirection | null>(null);
    if (previous !== step) {
      setPrevious(step);
      setEntered(direction ?? (typeof step === 'number' && typeof previous === 'number' && step < previous ? 'back' : 'next'));
    }
    /** 마지막으로 포커스를 맞춘 단계 — 처음 그릴 때(StrictMode의 두 번째 실행 포함)는 옮기지 않는다 */
    const shown = useRef(step);

    useEffect(() => {
      if (shown.current === step) return;
      shown.current = step;
      const panel = body.current;
      if (!focusOnChange || !panel || panel.contains(document.activeElement)) return;
      const target = panel.querySelector<HTMLElement>(FOCUS_TARGET);
      if (!target) return;
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus();
    }, [step, focusOnChange]);

    return (
      <AutoHeight ref={ref} className={cx('nw-step-panel', TRANSITION[transition], className)} {...props}>
        <div key={step} ref={body} className={cx('nw-step-panel__body', entered && DIRECTION[entered])}>
          {children}
        </div>
      </AutoHeight>
    );
  },
);

StepPanel.displayName = 'StepPanel';

export default StepPanel;
