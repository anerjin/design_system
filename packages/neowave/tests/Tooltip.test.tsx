import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tooltip } from '../src/react/Tooltip';

function Field() {
  const [error, setError] = useState<React.ReactNode>(undefined);
  return (
    <Tooltip content={error}>
      <input
        aria-label="이름"
        onChange={(event) => {
          const n = event.target.value.length;
          // 글자를 칠 때마다 꺼짐 → 문자열 → 노드 → 꺼짐 …
          setError(n % 3 === 0 ? undefined : n % 3 === 1 ? '너무 짧습니다' : <b>노드 {n}</b>);
        }}
      />
    </Tooltip>
  );
}

describe('Tooltip — 켜고 꺼도 자식이 다시 마운트되지 않는다 (audit #5)', () => {
  it('content가 바뀌는 동안 비제어 입력의 값과 포커스가 남는다', async () => {
    const user = userEvent.setup();
    render(<Field />);
    const input = screen.getByLabelText<HTMLInputElement>('이름');

    await user.click(input);
    await user.keyboard('abcdefg');

    expect(screen.getByLabelText('이름')).toBe(input);
    expect(input.value).toBe('abcdefg');
    expect(document.activeElement).toBe(input);
  });

  it('꺼진 래퍼는 클래스·data-tip 없이 display: contents다', () => {
    const { rerender } = render(
      <Tooltip content="도움말">
        <button type="button">저장</button>
      </Tooltip>,
    );
    const wrapper = screen.getByRole('button').parentElement!;
    expect(wrapper.className).toContain('nw-tooltip');
    expect(wrapper.dataset.tip).toBe('도움말');

    for (const props of [{ content: '' }, { content: '도움말', disabled: true }, { content: null }]) {
      rerender(
        <Tooltip {...props}>
          <button type="button">저장</button>
        </Tooltip>,
      );
      const off = screen.getByRole('button').parentElement!;
      expect(off).toBe(wrapper);
      expect(off.className).toBe('');
      expect(off.hasAttribute('data-tip')).toBe(false);
      expect(off.style.display).toBe('contents');
    }
  });
});
