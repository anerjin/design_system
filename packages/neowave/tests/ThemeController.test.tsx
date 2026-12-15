import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('ThemeController — 다른 곳에서 바꾼 테마', () => {
  it('토글이 따라오고, 다음 클릭은 반대 테마로 간다', async () => {
    render(<ThemeController variant="toggle" />);
    const toggle = screen.getByRole<HTMLInputElement>('checkbox', { name: '테마 전환' });
    expect(toggle.checked).toBe(false);

    document.documentElement.setAttribute('data-theme', 'neowave-dark');
    await waitFor(() => expect(toggle.checked).toBe(true));

    fireEvent.click(toggle);
    expect(document.documentElement.getAttribute('data-theme')).toBe('neowave-light');
    expect(toggle.checked).toBe(false);
  });
});

describe('ThemeController — axis', () => {
  afterEach(() => {
    for (const name of ['data-nw-theme', 'data-nw-mode', 'data-nw-brand', 'style']) document.documentElement.removeAttribute(name);
  });

  it('mode 축은 data-nw-mode도 맞추고, 새 저장 키가 있으면 그 모드도 바꾼다', () => {
    localStorage.setItem('neowave-appearance', JSON.stringify({ theme: 'swiss', mode: 'light', brand: null }));
    render(<ThemeController storageKey="neowave-theme" />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'neowave-dark' } });
    expect(document.documentElement.getAttribute('data-theme')).toBe('neowave-dark');
    expect(document.documentElement.getAttribute('data-nw-mode')).toBe('dark');
    expect(localStorage.getItem('neowave-theme')).toBe('neowave-dark');
    expect(JSON.parse(localStorage.getItem('neowave-appearance')!)).toEqual({ theme: 'swiss', mode: 'dark', brand: null });
  });

  it('theme 축은 등록된 스타일을 고르고 data-nw-theme에 적는다', () => {
    render(<ThemeController axis="theme" storageKey={null} />);
    const select = screen.getByRole<HTMLSelectElement>('combobox', { name: '스타일 테마 선택' });
    expect([...select.options].map((o) => o.value)).toEqual(['neowave', 'swiss', 'brutalism', 'aero', 'luxury', 'glass']);
    fireEvent.change(select, { target: { value: 'brutalism' } });
    expect(document.documentElement.getAttribute('data-nw-theme')).toBe('brutalism');
  });

  it('brand 축: 빈 값은 스타일 기본색, 프리셋은 data-nw-brand', () => {
    render(<ThemeController axis="brand" storageKey={null} />);
    const select = screen.getByRole<HTMLSelectElement>('combobox', { name: '브랜드 색 선택' });
    fireEvent.change(select, { target: { value: 'teal' } });
    expect(document.documentElement.getAttribute('data-nw-brand')).toBe('teal');
    fireEvent.change(select, { target: { value: '' } });
    expect(document.documentElement.hasAttribute('data-nw-brand')).toBe(false);
  });

  it('마운트만으로 system 모드를 고정 모드로 바꾸지 않는다', () => {
    document.documentElement.setAttribute('data-nw-mode', 'system');
    document.documentElement.setAttribute('data-theme', 'neowave-light'); // jsdom의 system = light
    render(<ThemeController />);
    expect(document.documentElement.getAttribute('data-nw-mode')).toBe('system');
  });

  it('기본 키에서는 새 저장 키의 모드가 예전 키보다 앞선다', () => {
    localStorage.setItem('neowave-theme', 'neowave-light');
    localStorage.setItem('neowave-appearance', JSON.stringify({ theme: 'swiss', mode: 'dark', brand: null }));
    render(<ThemeController />);
    expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe('neowave-dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('neowave-dark');
  });

  it('새 저장 키가 없을 때 모드를 바꾸면 모드만 저장한다(고르지 않은 스타일·브랜드는 themeScript 기본값을 따른다)', () => {
    document.documentElement.setAttribute('data-nw-theme', 'swiss');
    render(<ThemeController />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'neowave-dark' } });
    expect(JSON.parse(localStorage.getItem('neowave-appearance')!)).toEqual({ mode: 'dark' });
    expect(document.documentElement.getAttribute('data-nw-mode')).toBe('dark');
  });

  // 리뷰 회귀: 두 번째 전환부터 기본값으로 채운 객체를 저장하면 안 된다
  it('모드를 여러 번 바꿔도 모드만 저장한다', () => {
    render(<ThemeController />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'neowave-dark' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'neowave-light' } });
    expect(JSON.parse(localStorage.getItem('neowave-appearance')!)).toEqual({ mode: 'light' });
  });

  it('예전 키의 앱 테마(cupcake)는 새 저장 키가 있어도 다시 로드할 때 유지된다', () => {
    localStorage.setItem('neowave-appearance', JSON.stringify({ mode: 'dark' }));
    localStorage.setItem('neowave-theme', 'cupcake');
    render(<ThemeController themes={['neowave-light', 'neowave-dark', 'cupcake']} />);
    expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe('cupcake');
  });

  it('OS가 바뀐 뒤 다시 마운트돼도 system을 고정 모드로 바꾸지 않는다', () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes('dark'), media: q, addEventListener() {}, removeEventListener() {} })) as never;
    try {
      document.documentElement.setAttribute('data-nw-mode', 'system');
      document.documentElement.setAttribute('data-theme', 'neowave-light'); // 로드 때 풀린 오래된 값
      render(<ThemeController />);
      expect(document.documentElement.getAttribute('data-nw-mode')).toBe('system');
    } finally {
      window.matchMedia = original;
    }
  });

  it('사전 스크립트가 없으면 theme 축이 저장된 스타일을 마운트 때 되살린다', () => {
    localStorage.setItem('neowave-appearance', JSON.stringify({ theme: 'brutalism', mode: 'light', brand: 'teal' }));
    render(<ThemeController axis="theme" />);
    expect(document.documentElement.getAttribute('data-nw-theme')).toBe('brutalism');
    expect(document.documentElement.getAttribute('data-nw-brand')).toBe('teal');
  });

  it('바깥에서 바꾼 스타일을 따라온다', async () => {
    render(<ThemeController axis="theme" storageKey={null} />);
    document.documentElement.setAttribute('data-nw-theme', 'luxury');
    await waitFor(() => expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe('luxury'));
  });
});

describe('ThemeController — segmented · swatches', () => {
  afterEach(() => {
    for (const name of ['data-nw-theme', 'data-nw-mode', 'data-nw-brand', 'style']) document.documentElement.removeAttribute(name);
  });

  it('segmented mode는 라이트 · 다크 · 시스템 버튼이고, 누르면 data-nw-mode와 aria-pressed가 바뀐다', async () => {
    render(<ThemeController axis="mode" variant="segmented" storageKey={null} />);
    const group = screen.getByRole('group', { name: '테마 선택' });
    expect([...group.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['라이트', '다크', '시스템']);
    fireEvent.click(screen.getByRole('button', { name: '시스템' }));
    expect(document.documentElement.getAttribute('data-nw-mode')).toBe('system');
    await waitFor(() => expect(screen.getByRole('button', { name: '시스템' }).getAttribute('aria-pressed')).toBe('true'));
    expect(screen.getByRole('button', { name: '라이트' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('swatches brand는 기본색 · 프리셋 칩이고, 고르면 data-nw-brand에 적는다', () => {
    render(<ThemeController axis="brand" variant="swatches" storageKey={null} />);
    expect(screen.getByRole('radio', { name: '기본색' })).toHaveProperty('checked', true);
    fireEvent.click(screen.getByRole('radio', { name: '청록' }));
    expect(document.documentElement.getAttribute('data-nw-brand')).toBe('teal');
  });

  it('themes로 좁힌 segmented theme', () => {
    render(<ThemeController axis="theme" variant="segmented" themes={['neowave', 'swiss']} storageKey={null} />);
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
