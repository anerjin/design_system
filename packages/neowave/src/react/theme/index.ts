/** 스타일 테마 · 모드 · 브랜드 색 (계획: 맥스 설계안 v0.2). 공개 API는 `src/react/index.ts`가 다시 내보낸다. */
export {
  NEOWAVE_STYLE_THEMES,
  DEFAULT_STYLE_THEME,
  BRAND_PRESETS,
  findStyleTheme,
  findBrandPreset,
} from './registry';
export type { NeowaveThemeInfo, NeowaveStyleTheme, NeowaveBrandPreset, NeowaveBrandPresetId } from './registry';
export {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_APPEARANCE,
  THEME_CHANGE_EVENT,
  applyAppearance,
  readAppearance,
  readStoredAppearance,
  writeStoredAppearance,
  normalizeAppearance,
  resolveMode,
  loadThemeFonts,
} from './appearance';
export type { NeowaveAppearance, NeowaveMode, ApplyAppearanceOptions } from './appearance';
export { themeScript } from './themeScript';
export type { ThemeScriptOptions } from './themeScript';
export { useAppearance } from './useAppearance';
export type { UseAppearanceOptions, UseAppearanceResult } from './useAppearance';
export { deriveBrand, brandContrast, contrastRatio } from './brandColor';
export { resolveColor, resolveColors } from './resolveColor';
export { observeTheme, THEME_ATTRIBUTES } from './observeTheme';
export type { DerivedBrand, BrandModeColors } from './brandColor';
