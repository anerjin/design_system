import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Badge } from '../src/react/Badge';

const badge = (container: HTMLElement) => container.firstElementChild as HTMLElement;

describe('Badge category', () => {
  it('분류 번호를 리터럴 클래스로 붙이고 color보다 앞선다', () => {
    const { container } = render(
      <Badge category={3} color="error" variant="soft">
        디자인
      </Badge>,
    );
    const el = badge(container);
    expect(el.classList.contains('nw-badge--cat-3')).toBe(true);
    expect(el.classList.contains('nw-badge--error')).toBe(false);
    expect(el.classList.contains('nw-badge--soft')).toBe(true);
  });
});

describe('Badge count', () => {
  it('count를 그리고 숫자 뱃지 클래스를 붙인다. children은 무시한다', () => {
    const { container } = render(<Badge count={7}>무시</Badge>);
    expect(badge(container).textContent).toBe('7');
    expect(badge(container).classList.contains('nw-badge--count')).toBe(true);
  });

  it('0도 그린다', () => {
    const { container } = render(<Badge count={0} />);
    expect(badge(container).textContent).toBe('0');
  });

  it('max를 넘으면 “max+”로 줄인다 (기본 99)', () => {
    const { container, rerender } = render(<Badge count={99} />);
    expect(badge(container).textContent).toBe('99');
    rerender(<Badge count={100} />);
    expect(badge(container).textContent).toBe('99+');
    rerender(<Badge count={1200} max={999} />);
    expect(badge(container).textContent).toBe('999+');
  });

  it('바뀐 수는 pop하고, 처음 그릴 때는 pop하지 않는다', () => {
    const { container, rerender } = render(<Badge count={1} color="primary" />);
    expect(container.querySelector('.nw-badge__label--pop')).toBeNull();
    rerender(<Badge count={2} color="primary" />);
    expect(container.querySelector('.nw-badge__label--pop')?.textContent).toBe('2');
  });

  it('closeLabel로 닫기 버튼 이름을 준다(기본 “제거”)', () => {
    const { getByRole, rerender } = render(<Badge closable>디자인</Badge>);
    expect(getByRole('button', { name: '제거' })).toBeTruthy();
    rerender(<Badge closable closeLabel="디자인 필터 빼기">디자인</Badge>);
    expect(getByRole('button', { name: '디자인 필터 빼기' })).toBeTruthy();
  });

  it('count가 없으면 예전처럼 children을 그린다', () => {
    const { container } = render(<Badge color="success">완료</Badge>);
    expect(badge(container).textContent).toBe('완료');
    expect(badge(container).classList.contains('nw-badge--count')).toBe(false);
  });
});
