import { describe, expect, it } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { StepPanel } from '../src/react/StepPanel';

function Wizard({ focusOnChange }: { focusOnChange?: boolean }) {
  const [step, setStep] = useState(0);
  return (
    <>
      <StepPanel step={step} focusOnChange={focusOnChange}>
        <h3>단계 {step + 1}</h3>
        {step === 2 && <input aria-label="자동 포커스" autoFocus />}
        <button type="button" onClick={() => setStep((value) => value + 1)}>
          다음
        </button>
        <button type="button" onClick={() => setStep((value) => value - 1)}>
          이전
        </button>
      </StepPanel>
    </>
  );
}

describe('StepPanel', () => {
  it('처음 그릴 때는 움직이지도, 포커스를 옮기지도 않는다', () => {
    const { container } = render(<Wizard />);
    const body = container.querySelector('.nw-step-panel__body');
    expect(body?.className).toBe('nw-step-panel__body');
    expect(document.activeElement).toBe(document.body);
  });

  it('단계가 바뀌면 새 패널의 제목으로 포커스(tabindex -1을 붙여)', () => {
    render(<Wizard />);
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    const heading = screen.getByRole('heading', { name: '단계 2' });
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(heading);
  });

  it('숫자 step이 줄면 back, 늘면 next 쪽에서 들어온다', () => {
    const { container } = render(<Wizard />);
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    expect(container.querySelector('.nw-step-panel__body--next')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '이전' }));
    expect(container.querySelector('.nw-step-panel__body--back')).toBeTruthy();
  });

  it('새 패널의 칸이 이미 포커스를 가졌으면(autoFocus) 그대로 둔다. focusOnChange=false면 옮기지 않는다', () => {
    render(<Wizard />);
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: '자동 포커스' }));

    render(<Wizard focusOnChange={false} />);
    const next = screen.getAllByRole('button', { name: '다음' })[1];
    next.focus();
    fireEvent.click(next);
    expect(document.activeElement?.tagName).not.toBe('H3');
  });

  it('transition은 루트 수정자로 붙고 기본은 slide', () => {
    const { container, rerender } = render(<StepPanel step={0}>내용</StepPanel>);
    expect(container.querySelector('.nw-step-panel')?.classList.contains('nw-step-panel--slide')).toBe(true);
    rerender(
      <StepPanel step={1} transition="rise">
        내용
      </StepPanel>,
    );
    const root = container.querySelector('.nw-step-panel');
    expect(root?.classList.contains('nw-step-panel--rise')).toBe(true);
    expect(container.querySelector('.nw-step-panel__body--next')).toBeTruthy();
  });
});
