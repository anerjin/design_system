import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

const theme = create({
  base: 'light',

  // Brand
  brandTitle: 'NEOWAVE DESIGN SYSTEM',
  brandUrl: 'https://github.com/anerjin/design_system',
  brandTarget: '_self',

  colorPrimary: '#171717',
  colorSecondary: '#404040',

  // UI
  appBg: '#f3f3f3',
  appContentBg: '#fafafa',
  appBorderColor: 'rgba(0, 0, 0, 0.1)',
  appBorderRadius: 12,

  // Typography
  fontBase: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  fontCode: '"SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',

  // Text colors
  textColor: '#171717',
  textInverseColor: '#ffffff',
  textMutedColor: '#525252',

  // Toolbar default and active colors
  barTextColor: '#525252',
  barSelectedColor: '#171717',
  barBg: '#fafafa',

  // Form colors
  inputBg: '#ffffff',
  inputBorder: 'rgba(0, 0, 0, 0.2)',
  inputTextColor: '#171717',
  inputBorderRadius: 12,
});

addons.setConfig({
  theme,
});