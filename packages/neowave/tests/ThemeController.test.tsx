import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeController } from '../src/react/ThemeController';

/** <html data-theme>에 적힌 값을 차례로 기록한다 */
function recordThemeWrites() {
  const root = document.documentElement;
  const writes: (string | null)[] = [];
  const observer = new MutationObserver((records) => {
    records.forEach(() => writes.push(root.getAttribute('data-theme')));
  });
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  return {
    writes,
    stop: () => {
      writes.push(...observer.takeRecords().map(() => root.getAttribute('data-theme')));
      observer.disconnect();
    },
  };
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('ThemeController — 첫 렌더부터 실제 테마 (audit #16)', () => {
  it('저장된 어두운 테마를 사전 스크립트가 이미 적었으면 data-theme를 건드리지 않는다', () => {
    localStorage.setItem('neowave-theme', 'neowave-dark');
    document.documentElement.setAttribute('data-theme', 'neowave-dark');
    const recorder = recordThemeWrites();

    render(<ThemeController />);
    recorder.stop();

    expect(recorder.writes).toEqual([]);
    expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe('neowave-dark');
  });

  it('사전 스크립트가 없어도 밝은 테마를 먼저 적지 않는다', () => {
    localStorage.setItem('neowave-theme', 'neowave-dark');
    const recorder = recordThemeWrites();

    render(<ThemeController />);
    recorder.stop();

    expect(recorder.writes).toEqual(['neowave-dark']);
  });

  it('저장값이 없으면 문서의 data-theme, 그것도 없으면 defaultValue를 쓴다', () => {
    document.documentElement.setAttribute('data-theme', 'neowave-dark');
    const { unmount } = render(<ThemeController />);
    expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe('neowave-dark');
    unmount();

    document.documentElement.removeAttribute('data-theme');
    render(<ThemeController />);
    expect(document.documentElement.getAttribute('data-theme')).toBe('neowave-light');
  });
});
