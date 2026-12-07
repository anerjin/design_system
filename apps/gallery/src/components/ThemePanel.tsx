/**
 * 갤러리 테마 패널 — 스타일 테마 · 모드 · 브랜드 색을 고르는 옆 시트(core Modal placement="end").
 *
 * 전부 core로 조합한다: 스타일·브랜드는 ThemeController variant="swatches", 모드는 ThemeController variant="segmented",
 * 직접 고르는 색은 ColorPicker, 기본값 · 설명은 useAppearance.
 * 값은 <html>의 data-nw-theme · data-nw-mode · data-nw-brand(+ --nw-brand)에 적히고 neowave-appearance에
 * 저장된다. 다음 로드는 index.html의 themeScript가 첫 페인트 전에 다시 적는다.
 * 예제 iframe(pages/Preview.tsx)은 셸의 세 속성을 관찰해 따라간다.
 */
import './theme-panel.css';
import {
  BRAND_PRESETS,
  Button,
  ColorPicker,
  Fieldset,
  Modal,
  NEOWAVE_STYLE_THEMES,
  ThemeController,
  resolveColor,
  useAppearance,
  type NeowaveAppearance,
} from '@neowave/core';

/** vite.config.ts의 themeScript 기본값과 같다 */
const DEFAULTS: NeowaveAppearance = { theme: 'neowave', mode: 'system', brand: null };

/** rgb(r g b) / rgb(r, g, b) → #rrggbb. ColorPicker는 hex만 받는다 */
function toHex(color: string | null) {
  const parts = color?.match(/[\d.]+/g);
  if (!parts || parts.length < 3) return '#000000';
  return '#' + parts.slice(0, 3).map((part) => Math.round(Number(part)).toString(16).padStart(2, '0')).join('');
}

export function ThemePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { appearance, setAppearance } = useAppearance();
  const style = NEOWAVE_STYLE_THEMES.find((theme) => theme.id === appearance.theme);
  const custom = appearance.brand?.startsWith('#') ? appearance.brand : null;
  const preset = BRAND_PRESETS.find((item) => item.id === appearance.brand);
  // 색 입력의 처음 색: 고른 색, 없으면 지금 primary(렌더 때 속성은 이미 바뀌어 있다)
  const pickerColor =
    custom ?? preset?.color ?? (open && typeof document !== 'undefined' ? toHex(resolveColor(document.documentElement, 'var(--nw-primary)')) : '#000000');
  const changed = appearance.theme !== DEFAULTS.theme || appearance.mode !== DEFAULTS.mode || appearance.brand !== DEFAULTS.brand;

  return (
    <Modal
      open={open}
      onClose={onClose}
      placement="end"
      size="sm"
      title="테마"
      className="theme-panel"
      footer={
        <Button size="sm" variant="ghost" disabled={!changed} onClick={() => setAppearance(DEFAULTS)}>
          기본값으로
        </Button>
      }
    >
      <div className="theme-panel-body">
        <Fieldset
          legend="스타일"
          hint={
            style && (
              <>
                <strong className="theme-panel-name">{style.label}</strong> {style.description}
              </>
            )
          }
        >
          <ThemeController axis="theme" variant="swatches" size="lg" />
        </Fieldset>

        <Fieldset legend="모드" hint="시스템은 운영체제의 라이트·다크 설정을 따라갑니다.">
          <ThemeController axis="mode" variant="segmented" block />
        </Fieldset>

        <Fieldset legend="브랜드 색" hint="주요 동작(primary)과 선택 표시(selected)가 이 색을 따릅니다.">
          <ThemeController axis="brand" variant="swatches" />
          <div className="theme-panel-custom">
            <label htmlFor="theme-panel-custom-color">직접 고르기</label>
            <ColorPicker
              id="theme-panel-custom-color"
              size="sm"
              value={pickerColor}
              onChange={(hex) => setAppearance({ brand: hex })}
            />
          </div>
        </Fieldset>
      </div>
    </Modal>
  );
}
