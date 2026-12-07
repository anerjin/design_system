import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Steps } from '../src/react/Steps';

describe('Steps', () => {
  it('기본은 md, size마다 리터럴 클래스 하나', () => {
    const { container, rerender } = render(<Steps steps={['하나', '둘']} />);
    expect(container.firstElementChild?.className).toBe('nw-steps nw-steps--horizontal nw-steps--md');
    rerender(<Steps steps={['하나', '둘']} size="sm" direction="vertical" />);
    expect(container.firstElementChild?.className).toBe('nw-steps nw-steps--vertical nw-steps--sm');
  });

  it("status — 실패는 '!', 하는 중은 도는 표시, 상태 글은 화면 읽기에 덧붙는다", () => {
    const { container } = render(
      <Steps
        currentStep={1}
        steps={[
          { label: '확인', status: 'error', description: '형식 오류' },
          { label: '가져오기', status: 'loading' },
          { label: '검토', status: 'warning', statusLabel: '서류 대기', content: 'A' },
        ]}
      />,
    );
    const [error, loading, warning] = Array.from(container.querySelectorAll('li'));
    expect(error.className).toContain('nw-steps__step--error');
    expect(error.getAttribute('data-content')).toBe('!');
    expect(error.querySelector('.nw-steps__description')?.textContent).toBe('형식 오류');
    expect(loading.querySelector('.nw-steps__icon .nw-loading')).not.toBeNull();
    expect(warning.getAttribute('data-content')).toBe('A');
    expect(screen.getByText(', 서류 대기').className).toBe('nw-sr-only');
    expect(screen.getByText(', 실패')).toBeTruthy();
  });

  it('xs · auto도 리터럴 클래스 하나', () => {
    const { container, rerender } = render(<Steps steps={['하나']} size="xs" />);
    expect(container.firstElementChild?.className).toBe('nw-steps nw-steps--horizontal nw-steps--xs');
    rerender(<Steps steps={['하나']} size="auto" />);
    expect(container.firstElementChild?.className).toBe('nw-steps nw-steps--horizontal nw-steps--auto');
  });
});
