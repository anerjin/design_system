import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EmptyState } from '../src/react/EmptyState';

describe('EmptyState', () => {
  it('제목·설명·버튼을 순서대로 그리고 아이콘은 읽히지 않는다', () => {
    const { container } = render(
      <EmptyState icon={<svg data-testid="icon" />} title="비었습니다" description="새로 만들어 보세요." actions={<button type="button">새로 만들기</button>} />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('nw-empty-state--md');
    expect(root.className).toContain('nw-empty-state--plain');
    expect(screen.getByTestId('icon').parentElement?.getAttribute('aria-hidden')).toBe('true');
    expect(root.textContent).toBe('비었습니다새로 만들어 보세요.새로 만들기');
  });

  it('titleAs로 제목 단계를 맞추고 role 같은 속성을 루트에 넘긴다', () => {
    render(<EmptyState role="status" titleAs="h3" title="결과 없음" variant="dashed" size="sm" align="start" />);
    const status = screen.getByRole('status');
    expect(screen.getByRole('heading', { level: 3, name: '결과 없음' })).toBeTruthy();
    expect(status.className).toContain('nw-empty-state--dashed');
    expect(status.className).toContain('nw-empty-state--sm');
    expect(status.className).toContain('nw-empty-state--start');
  });

  it('color는 결과 화면용 아이콘 타일 색 클래스를 단다', () => {
    const { container } = render(<EmptyState color="success" title="가입을 마쳤습니다" />);
    expect(container.firstElementChild?.className).toContain('nw-empty-state--success');
  });

  it('빈 자리는 그리지 않는다', () => {
    const { container } = render(<EmptyState description="설명만" />);
    expect(container.querySelector('.nw-empty-state__icon')).toBeNull();
    expect(container.querySelector('.nw-empty-state__title')).toBeNull();
    expect(container.querySelector('.nw-empty-state__actions')).toBeNull();
  });
});

describe('EmptyState — card · fill', () => {
  it('variant="card"와 fill은 리터럴 클래스 하나씩, 기본은 둘 다 없다', () => {
    const { container, rerender } = render(<EmptyState title="비었어요" />);
    const root = () => container.firstElementChild as HTMLElement;
    expect(root().classList.contains('nw-empty-state--fill')).toBe(false);
    rerender(<EmptyState title="비었어요" variant="card" fill />);
    expect(root().classList.contains('nw-empty-state--card')).toBe(true);
    expect(root().classList.contains('nw-empty-state--plain')).toBe(false);
    expect(root().classList.contains('nw-empty-state--fill')).toBe(true);
  });
});

