import '../src/styles/neowave.css';
import '../src/styles/themes/index.css';
import '../src/styles/examples.css';
import { createElement } from 'react';
import { applyAppearance } from '../src/react/theme/appearance';
import { BRAND_PRESETS, NEOWAVE_STYLE_THEMES } from '../src/react/theme/registry';

/** 모드. 전역 이름·값(`theme: neowave-light|dark`)은 예전 그대로 둔다 — URL·캡처 도구가 이 값에 기댄다. */
const THEMES = ['neowave-light', 'neowave-dark'];
const NO_BRAND = 'none';

/** @type { import('@storybook/react-vite').Preview } */
const preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },

  globalTypes: {
    theme: {
      description: 'NEOWAVE 테마',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: THEMES,
        dynamicTitle: true,
      },
    },
    style: {
      description: '스타일 테마 (data-nw-theme)',
      toolbar: {
        title: 'Style',
        icon: 'grid',
        items: NEOWAVE_STYLE_THEMES.map((t) => ({ value: t.id, title: `${t.label} · ${t.labelEn}` })),
        dynamicTitle: true,
      },
    },
    brand: {
      description: '브랜드 색 (data-nw-brand) — 주요 버튼과 선택 상태',
      toolbar: {
        title: 'Brand',
        icon: 'circle',
        items: [{ value: NO_BRAND, title: '스타일 기본색' }, ...BRAND_PRESETS.map((p) => ({ value: p.id, title: `${p.label} ${p.color}` }))],
        dynamicTitle: true,
      },
    },
  },

  initialGlobals: {
    // NEOWAVE 기본 테마 (tokens.css의 :root와 같은 값)
    theme: 'neowave-light',
    style: 'neowave',
    brand: NO_BRAND,
  },

  decorators: [
    (Story, context) => {
      // <html>에 data-nw-theme · data-nw-mode · data-nw-brand와 예전 data-theme을 적고, 테마 웹폰트를 불러온다.
      // 저장하지 않는다(스토리마다 툴바 값이 기준).
      const { theme = THEMES[0], style = 'neowave', brand = NO_BRAND } = context.globals;
      applyAppearance(
        { theme: style, mode: theme === 'neowave-dark' ? 'dark' : 'light', brand: brand === NO_BRAND ? null : brand },
        { storageKey: null },
      );
      return createElement(
        'div',
        { className: 'neowave-example-boxes', style: { display: 'contents' } },
        createElement(Story),
      );
    },
  ],
};

export default preview;
