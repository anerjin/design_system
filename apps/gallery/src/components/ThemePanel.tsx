/**
 * 갤러리 테마 패널 — 스타일 테마 · 모드 · 브랜드 색을 고르는 옆 시트(core Modal placement="end").
 *
 * 전부 core로 조합한다: 스타일·브랜드는 SwatchGroup + Swatch, 직접 고르는 색은 ColorPicker, 모드는 Join segmented, 값은 useAppearance.
 * 값은 <html>의 data-nw-theme · data-nw-mode · data-nw-brand(+ --nw-brand)에 적히고 neowave-appearance에
 * 저장된다. 다음 로드는 index.html의 themeScript가 첫 페인트 전에 다시 적는다.
 * 예제 iframe(pages/Preview.tsx)은 셸의 세 속성을 관찰해 따라간다.
 */
import './theme-panel.css';
import type { ChangeEvent } from 'react';
import {
  BRAND_PRESETS,
  Button,
  ColorPicker,
  Fieldset,
  Join,
  Modal,
  NEOWAVE_STYLE_THEMES,
  Swatch,
  SwatchGroup,
  resolveColor,
  useAppearance,
  type NeowaveAppearance,
  type NeowaveStyleTheme,
} from '@neowave/core';

const MODES: { value: NeowaveAppearance['mode']; label: string }[] = [
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
  { value: 'system', label: '시스템' },
];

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
  const brandValue = custom ? 'custom' : (appearance.brand ?? 'default');
  // 색 입력의 처음 색: 고른 색, 없으면 지금 primary(렌더 때 속성은 이미 바뀌어 있다)
  const pickerColor =
    custom ?? preset?.color ?? (open && typeof document !== 'undefined' ? toHex(resolveColor(document.documentElement, 'var(--nw-primary)')) : '#000000');
  const changed = appearance.theme !== DEFAULTS.theme || appearance.mode !== DEFAULTS.mode || appearance.brand !== DEFAULTS.brand;

  const pickBrand = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (value === 'custom') return; // 직접 고른 색은 이미 적혀 있다
    setAppearance({ brand: value === 'default' ? null : value });
  };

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
          <SwatchGroup
            aria-label="스타일 테마"
            size="lg"
            value={appearance.theme}
            onChange={(event) => setAppearance({ theme: event.target.value as NeowaveStyleTheme })}
          >
            {NEOWAVE_STYLE_THEMES.map((theme) => (
              <Swatch key={theme.id} value={theme.id} color={theme.swatch} label={theme.label} />
            ))}
          </SwatchGroup>
        </Fieldset>

        <Fieldset legend="모드" hint="시스템은 운영체제의 라이트·다크 설정을 따라갑니다.">
          <Join segmented fill aria-label="모드">
            {MODES.map((mode) => (
              <Button
                key={mode.value}
                size="sm"
                aria-pressed={appearance.mode === mode.value}
                onClick={() => setAppearance({ mode: mode.value })}
              >
                {mode.label}
              </Button>
            ))}
          </Join>
        </Fieldset>

        <Fieldset legend="브랜드 색" hint="주요 동작(primary)과 선택 표시(selected)가 이 색을 따릅니다.">
          <SwatchGroup aria-label="브랜드 색" value={brandValue} onChange={pickBrand}>
            <Swatch value="default" color="var(--nw-style-primary)" label="기본색" />
            {BRAND_PRESETS.map((item) => (
              <Swatch key={item.id} value={item.id} color={item.color} label={item.label} />
            ))}
            {custom && <Swatch value="custom" color={custom} label={`직접 고른 색 ${custom}`} />}
          </SwatchGroup>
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
