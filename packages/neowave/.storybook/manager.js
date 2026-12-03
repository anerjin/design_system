import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

const theme = create({
  base: 'light',

  // Brand
  brandTitle: 'NEOWAVE DESIGN SYSTEM',
  brandUrl: 'https://github.com/anerjin/design_system',
  brandTarget: '_self',

  colorPrimary: '#c4956a',
  colorSecondary: '#8b6039',

  // UI
  appBg: '#f5ede3',
  appContentBg: '#faf6f1',
  appBorderColor: 'rgba(168, 145, 120, 0.24)',
  appBorderRadius: 12,

  // Typography
  fontBase: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  fontCode: '"SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',

  // Text colors
  textColor: '#3d3229',
  textInverseColor: '#ffffff',
  textMutedColor: '#6b5d50',

  // Toolbar default and active colors
  barTextColor: '#6b5d50',
  barSelectedColor: '#8b6039',
  barBg: '#faf6f1',

  // Form colors
  inputBg: '#ffffff',
  inputBorder: 'rgba(168, 145, 120, 0.34)',
  inputTextColor: '#3d3229',
  inputBorderRadius: 12,
});

addons.setConfig({
  theme,
});