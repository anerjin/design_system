import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Button } from '../src/react/Button';

function Like({ initial = false }: { initial?: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <Button variant="ghost" color="error" pressed={on} aria-label="좋아요" onClick={() => setOn((v) => !v)}>
      ♥
    </Button>
  );
}

describe('Button — pressed (켜고 끄는 버튼)', () => {
  it('pressed가 없으면 aria-pressed·toggle 클래스를 붙이지 않는다', () => {
    render(<Button>저장</Button>);
    const button = screen.getByRole('button', { name: '저장' });
    expect(button.hasAttribute('aria-pressed')).toBe(false);
    expect(button.classList.contains('nw-button--toggle')).toBe(false);
  });

  it('직접 준 aria-pressed(Join segmented)는 그대로 두고 채움 표시를 하지 않는다', () => {
    render(<Button aria-pressed>월</Button>);
    const button = screen.getByRole('button', { name: '월' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.classList.contains('nw-button--toggle')).toBe(false);
  });

  it('꺼져 있으면 color 톤을 입히지 않고, 켜지면 입힌다', () => {
    const { rerender } = render(<Button pressed={false} color="error">좋아요</Button>);
    const button = screen.getByRole('button', { name: '좋아요' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.classList.contains('nw-button--toggle')).toBe(true);
    expect(button.classList.contains('nw-button--error')).toBe(false);
    rerender(<Button pressed color="error">좋아요</Button>);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.classList.contains('nw-button--error')).toBe(true);
  });

  it('color 없이 켜지면 선택 색(--selected)', () => {
    render(<Button pressed>별표</Button>);
    expect(screen.getByRole('button', { name: '별표' }).classList.contains('nw-button--selected')).toBe(true);
  });

  it('처음부터 켜져 있으면 튀지 않고(data-touched 없음), 눌러야 data-touched가 붙는다', () => {
    render(<Like initial />);
    const button = screen.getByRole('button', { name: '좋아요' });
    expect(button.hasAttribute('data-touched')).toBe(false);
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.hasAttribute('data-touched')).toBe(true);
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('소비자의 onClick을 부른다', () => {
    const onClick = vi.fn();
    render(<Button pressed={false} onClick={onClick}>북마크</Button>);
    fireEvent.click(screen.getByRole('button', { name: '북마크' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Button — inline', () => {
  it('inline이면 nw-button--inline 클래스', () => {
    render(<Button variant="link" inline>회원가입</Button>);
    const button = screen.getByRole('button', { name: '회원가입' });
    expect(button.classList.contains('nw-button--inline')).toBe(true);
    expect(button.classList.contains('nw-button--link')).toBe(true);
  });

  it('기본은 inline 클래스가 없다', () => {
    render(<Button variant="link">링크</Button>);
    expect(screen.getByRole('button', { name: '링크' }).classList.contains('nw-button--inline')).toBe(false);
  });
});

describe('Button — align · quiet', () => {
  it('리터럴 클래스, 기본은 둘 다 없음', () => {
    const { rerender } = render(<Button variant="ghost">추가</Button>);
    const button = screen.getByRole('button', { name: '추가' });
    expect(button.className).not.toMatch(/nw-button--(start|quiet)/);
    rerender(
      <Button variant="ghost" block align="start" quiet>
        추가
      </Button>,
    );
    expect(button.classList.contains('nw-button--start')).toBe(true);
    expect(button.classList.contains('nw-button--quiet')).toBe(true);
  });
});

describe('Button — stacked', () => {
  it('리터럴 클래스, 기본은 없음. leftIcon이 글보다 먼저 온다', () => {
    const { rerender } = render(<Button>저장</Button>);
    const button = screen.getByRole('button', { name: '저장' });
    expect(button.classList.contains('nw-button--stacked')).toBe(false);
    rerender(
      <Button stacked leftIcon={<svg data-testid="icon" />}>
        저장
      </Button>,
    );
    expect(button.classList.contains('nw-button--stacked')).toBe(true);
    expect(button.firstElementChild).toBe(screen.getByTestId('icon'));
  });
});
