import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

describe('tooltip.css — 말풍선이 트리거에 붙어 화면 기준으로 뜬다', () => {
  // jsdom은 레이아웃을 하지 않으므로 계약을 CSS에서 본다. 이게 빠지면 absolute 말풍선이
  // overflow: hidden 패널에 잘리고 overflow: auto 패널에 가로 스크롤을 만든다(코드 편집기의 모두 접기·찾기).
  it('@supports 안에서 말풍선과 화살표가 position: fixed + 트리거 앵커이고, 방향마다 같은 쪽으로만 밀린다', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const css = fs.readFileSync(path.resolve(__dirname, '../src/styles/components/tooltip.css'), 'utf8');
    const block = css.slice(css.indexOf('@supports (anchor-scope: all) and (position-area: top)'));
    expect(block).not.toBe(css);
    expect(block).toMatch(/\.nw-tooltip \{\s*anchor-name: --nw-tooltip;\s*anchor-scope: --nw-tooltip;/);
    expect(block).toMatch(/\.nw-tooltip::after \{\s*position: fixed;\s*position-anchor: --nw-tooltip;\s*inset: auto;\s*translate: none;/);
    for (const [side, cross] of [['top', 'left'], ['bottom', 'left'], ['left', 'top'], ['right', 'top']]) {
      const other = cross === 'left' ? 'right' : 'bottom';
      expect(block).toContain(`position-try-fallbacks: ${side} span-${cross}, ${side} span-${other};`);
    }
  });
});

describe('Tooltip align', () => {
  it('start·end는 리터럴 클래스를, center(기본)는 아무 클래스도 붙이지 않는다', () => {
    const { rerender } = render(
      <Tooltip content="도움말">
        <button type="button">저장</button>
      </Tooltip>,
    );
    const wrapper = screen.getByRole('button').parentElement!;
    expect(wrapper.className).not.toContain('nw-tooltip--align');
    rerender(
      <Tooltip content="도움말" align="end" placement="bottom">
        <button type="button">저장</button>
      </Tooltip>,
    );
    expect(wrapper.className).toContain('nw-tooltip--bottom');
    expect(wrapper.className).toContain('nw-tooltip--align-end');
    rerender(
      <Tooltip content="도움말" align="start">
        <button type="button">저장</button>
      </Tooltip>,
    );
    expect(wrapper.className).toContain('nw-tooltip--align-start');
    expect(wrapper.className).not.toContain('nw-tooltip--align-end');
  });
});

describe('Tooltip — manual', () => {
  it('manual이면 리터럴 클래스, open일 때만 is-open', () => {
    const { container, rerender } = render(
      <Tooltip manual content="월 · 62%">
        <span>막대</span>
      </Tooltip>,
    );
    const tip = container.firstElementChild as HTMLElement;
    expect(tip.classList.contains('nw-tooltip--manual')).toBe(true);
    expect(tip.classList.contains('is-open')).toBe(false);
    rerender(
      <Tooltip manual open content="월 · 62%">
        <span>막대</span>
      </Tooltip>,
    );
    expect(tip.classList.contains('is-open')).toBe(true);
  });
});

describe('Tooltip — 열린 메뉴를 가리지 않는다', () => {
  it('툴팁 층은 고정 머리줄보다 위, 메뉴 · 서랍 · 대화상자 · 알림보다 아래다', () => {
    const tokens = readFileSync(resolve(__dirname, '../src/styles/tokens.css'), 'utf8');
    const z = (name: string) => parseInt(tokens.split(`--nw-z-${name}:`)[1], 10);
    expect(z('tooltip')).toBeGreaterThan(z('sticky'));
    for (const layer of ['dropdown', 'overlay', 'modal', 'toast']) expect(z('tooltip')).toBeLessThan(z(layer));
  });
});
