import '../src/styles/neowave.css';
import '../src/styles/examples.css';
import { createElement } from 'react';

/** NEOWAVE 테마 (src/styles/tokens.css) */
const THEMES = ['neowave-light', 'neowave-dark'];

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
  },

  initialGlobals: {
    // NEOWAVE 기본 테마 (tokens.css의 :root와 같은 값)
    theme: 'neowave-light',
  },

  decorators: [
    (Story, context) => {
      // NEOWAVE 토큰은 data-theme 속성으로 테마를 결정한다.
      document.documentElement.setAttribute('data-theme', context.globals.theme);
      return createElement(
        'div',
        { className: 'neowave-example-boxes', style: { display: 'contents' } },
        createElement(Story),
      );
    },
  ],
};

export default preview;
