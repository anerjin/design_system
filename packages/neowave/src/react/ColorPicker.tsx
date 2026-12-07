import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { Input } from './Input';
import { Swatch, SwatchGroup } from './Swatch';
import { usePresence } from './motion';
import { usePopupBounds } from './usePopupBounds';
import { cx } from './utils';

export type ColorPickerSize = 'sm' | 'md' | 'lg';

const SIZE: Record<ColorPickerSize, string> = {
  sm: 'nw-color-picker--sm',
  md: 'nw-color-picker--md',
  lg: 'nw-color-picker--lg',
};

/** field = 색 버튼 + 16진수 칸, swatch = 색 버튼만(16진수 칸은 판 안), inline = 판이 늘 펼쳐진 채 */
export type ColorPickerVariant = 'field' | 'swatch' | 'inline';

const VARIANT: Record<ColorPickerVariant, string> = {
  field: '',
  swatch: 'nw-color-picker--swatch',
  inline: 'nw-color-picker--inline',
};

/** 추천 색 하나. 문자열만 주면 hex가 곧 이름이다 */
export interface ColorPickerPreset {
  /** `#rrggbb` 또는 `#rgb` */
  color: string;
  /** 화면 낭독기 이름이자 마우스를 올리면 뜨는 설명 */
  label: string;
}

export interface ColorPickerProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'color'> {
  /** 고른 색 `#rrggbb` (제어). 주면 화면은 항상 이 값을 따른다 */
  value?: string;
  /**
   * 처음 색 (비제어)
   * @default '#000000'
   */
  defaultValue?: string;
  /** 색이 바뀔 때마다(끌기 중에도) 소문자 `#rrggbb`로 부른다 */
  onChange?: (hex: string) => void;
  /** 팝업 아래에 늘어놓을 추천 색 */
  presets?: readonly (string | ColorPickerPreset)[];
  /**
   * 크기 — 입력 칸 높이와 팝업 너비
   * @default 'md'
   */
  size?: ColorPickerSize;
  /**
   * 모양 — field: 색 버튼 + 16진수 칸(누르면 판이 뜬다). swatch: 색 버튼만 — 툴바 글자 색 · 라벨 색처럼 자리가 좁을 때,
   * 16진수 칸은 판 아래로 옮긴다(`id` · `aria-label`은 버튼에, 나머지 입력 속성과 `ref`는 판이 열렸을 때의 칸에).
   * inline: 판이 늘 펼쳐진 채 — 설정 화면 · 테마 편집기
   * @default 'field'
   */
  variant?: ColorPickerVariant;
  /** 입력 칸 앞 색 버튼의 이름 @default '색 고르기' */
  openLabel?: string;
  /** 채도·밝기 면의 이름 @default '채도와 밝기' */
  areaLabel?: string;
  /** 색상 막대의 이름 @default '색상' */
  hueLabel?: string;
  /** 추천 색 묶음의 이름 @default '추천 색' */
  presetsLabel?: string;
  /** 스포이트 버튼의 이름(브라우저가 EyeDropper를 지원할 때만 보인다) @default '화면에서 색 고르기' */
  eyedropperLabel?: string;
  /** swatch에서 판 아래 16진수 칸의 이름 @default '16진수 색 값' */
  hexLabel?: string;
}

interface Hsv {
  /** 0–360 */
  h: number;
  /** 0–100 */
  s: number;
  /** 0–100 */
  v: number;
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#abc` · `abc` · `#AABBCC` → `#aabbcc`. 색이 아니면 null */
function normalizeHex(text: string | undefined | null): string | null {
  const match = text?.trim().match(HEX);
  if (!match) return null;
  const digits = match[1].toLowerCase();
  return '#' + (digits.length === 3 ? [...digits].map((c) => c + c).join('') : digits);
}

/** 회색·검정에는 색상이 없다 — 그때는 지금 색상(hue)을 그대로 둔다 */
function hexToHsv(hex: string, hue = 0): Hsv {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = hue;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? (d / max) * 100 : 0, v: max * 100 };
}

function hsvToHex({ h, s, v }: Hsv): string {
  const S = s / 100;
  const V = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return V - V * S * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return (
    '#' +
    [f(5), f(3), f(1)]
      .map((x) =>
        Math.round(x * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n));

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
const eyeDropper = () => (typeof window === 'undefined' ? undefined : (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper);

/**
 * NEOWAVE ColorPicker — `nw-color-picker`
 *
 * hex 입력 칸(core Input) + 색 버튼. 버튼을 누르면 팝업이 열리고 그 안에서 채도·밝기 면,
 * 색상 막대, 스포이트(지원하는 브라우저), 추천 색(core Swatch)으로 고른다.
 * 키보드: 면은 방향키(←→ 채도, ↑↓ 밝기, Shift는 10씩), 색상 막대는 네이티브 range,
 * Escape는 팝업을 닫고 색 버튼으로 돌아간다. 입력 칸에는 hex를 직접 친다(6자리가 되면 바로, `#abc`는 칸을 떠날 때).
 * `ref`·`id`·`aria-*`·`name`은 입력 칸에 닿는다.
 * 모션: 팝업은 DatePicker처럼 커지며 들어오고(퇴장은 즉시), 끌고 있는 손잡이는 살짝 커진다.
 *
 * @example
 * ```tsx
 * <ColorPicker aria-label="브랜드 색" defaultValue="#2563eb" presets={['#2563eb', '#16a34a']} onChange={setColor} />
 * ```
 */
export const ColorPicker = forwardRef<HTMLInputElement, ColorPickerProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      presets,
      size = 'md',
      variant = 'field',
      openLabel = '색 고르기',
      areaLabel = '채도와 밝기',
      hueLabel = '색상',
      presetsLabel = '추천 색',
      eyedropperLabel = '화면에서 색 고르기',
      hexLabel = '16진수 색 값',
      id,
      'aria-label': ariaLabel,
      className,
      style,
      name,
      disabled,
      readOnly,
      onBlur,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const [inner, setInner] = useState(() => normalizeHex(defaultValue) ?? '#000000');
    const hex = (value !== undefined ? normalizeHex(value) : null) ?? inner;
    // 색상·채도를 기억한다: 검정·회색으로 끌어도 손잡이와 색상 막대가 제자리에 남게
    const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(hex));
    const shown = hsvToHex(hsv) === hex ? hsv : hexToHsv(hex, hsv.h);
    const [draft, setDraft] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [canPick, setCanPick] = useState(false);

    const root = useRef<HTMLDivElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    const area = useRef<HTMLDivElement>(null);
    const thumb = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    usePopupBounds(popup, open);
    const { isMounted, presenceProps } = usePresence(open, popup);
    const locked = disabled || readOnly;

    const inline = variant === 'inline';
    const solo = variant === 'swatch';

    const commit = (next: Hsv) => {
      if (locked) return;
      setHsv(next);
      const nextHex = hsvToHex(next);
      if (nextHex === hex) return;
      if (value === undefined) setInner(nextHex);
      onChange?.(nextHex);
    };
    const commitHex = (nextHex: string) => commit(hexToHsv(nextHex, shown.h));

    // 스포이트는 브라우저가 지원할 때만 — 서버 렌더와 첫 렌더를 맞추려고 마운트 뒤에 본다
    useEffect(() => setCanPick(Boolean(eyeDropper())), []);

    // 열리면 면의 손잡이로 포커스를 옮긴다
    useEffect(() => {
      if (!open) return undefined;
      const frame = requestAnimationFrame(() => thumb.current?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(frame);
    }, [open]);

    // 바깥을 누르면 닫는다
    useEffect(() => {
      if (!open) return undefined;
      const close = (event: PointerEvent) => {
        if (!root.current?.contains(event.target as Node)) setOpen(false);
      };
      document.addEventListener('pointerdown', close);
      return () => document.removeEventListener('pointerdown', close);
    }, [open]);

    const closeToTrigger = () => {
      setOpen(false);
      trigger.current?.focus();
    };

    const fromPointer = (event: React.PointerEvent) => {
      const box = area.current?.getBoundingClientRect();
      if (!box?.width || !box.height) return;
      commit({
        h: shown.h,
        s: clamp(((event.clientX - box.left) / box.width) * 100),
        v: clamp(100 - ((event.clientY - box.top) / box.height) * 100),
      });
    };

    const onAreaKey = (event: React.KeyboardEvent) => {
      const step = event.shiftKey ? 10 : 1;
      const moves: Record<string, Partial<Hsv>> = {
        ArrowLeft: { s: shown.s - step },
        ArrowRight: { s: shown.s + step },
        ArrowUp: { v: shown.v + step },
        ArrowDown: { v: shown.v - step },
        PageUp: { v: shown.v + 10 },
        PageDown: { v: shown.v - 10 },
        Home: { s: 0 },
        End: { s: 100 },
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      commit({ h: shown.h, s: clamp(move.s ?? shown.s), v: clamp(move.v ?? shown.v) });
    };

    const pickFromScreen = async () => {
      const Ctor = eyeDropper();
      if (!Ctor) return;
      try {
        const picked = normalizeHex((await new Ctor().open()).sRGBHex);
        if (picked) commitHex(picked);
      } catch {
        // 사용자가 Escape로 취소했다
      }
    };

    const presetList = (presets ?? []).flatMap((preset) => {
      const item = typeof preset === 'string' ? { color: preset, label: preset } : preset;
      const color = normalizeHex(item.color);
      return color ? [{ color, label: item.label }] : [];
    });
    const s = Math.round(shown.s);
    const v = Math.round(shown.v);
    const h = Math.round(shown.h);

    const triggerButton = (
      <button
        ref={trigger}
        type="button"
        id={solo ? id : undefined}
        className="nw-color-picker__trigger"
        aria-label={solo ? (ariaLabel ?? openLabel) : openLabel}
        title={solo ? `${openLabel} ${hex}` : openLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        disabled={locked}
        onClick={() => setOpen((on) => !on)}
      />
    );
    const preview = <span className="nw-color-picker__preview" aria-hidden="true" />;

    const hexField = (leading: React.ReactNode, compact: boolean) => (
      <Input
        ref={ref}
        size={compact ? 'sm' : size}
        className="nw-color-picker__field"
        leftIcon={leading}
        id={solo ? undefined : id}
        aria-label={solo ? hexLabel : ariaLabel}
        value={draft ?? hex}
        spellCheck={false}
        autoComplete="off"
        maxLength={7}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(event) => {
          const text = event.target.value;
          setDraft(text);
          // 6자리가 다 찼을 때만 바로 반영한다 — #abc는 #abcdef를 치는 도중일 수 있다
          const next = /^#?[0-9a-f]{6}$/i.test(text.trim()) ? normalizeHex(text) : null;
          if (next) commitHex(next);
        }}
        onBlur={(event) => {
          const next = normalizeHex(draft);
          if (next) commitHex(next);
          setDraft(null);
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            const next = normalizeHex(draft);
            if (next) commitHex(next);
            setDraft(null);
          } else if (event.key === 'Escape' && open) {
            event.preventDefault();
            setOpen(false);
          }
          onKeyDown?.(event);
        }}
        {...props}
      />
    );

    const panelBody = (
      <>
        <div
          ref={area}
          className="nw-color-picker__area"
          onPointerDown={(event) => {
            if (event.button !== 0 || locked) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture?.(event.pointerId);
            thumb.current?.focus({ preventScroll: true });
            setDragging(true);
            fromPointer(event);
          }}
          onPointerMove={(event) => dragging && fromPointer(event)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          <div
            ref={thumb}
            className="nw-color-picker__thumb"
            role="slider"
            tabIndex={locked ? -1 : 0}
            aria-label={areaLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={s}
            aria-valuetext={`채도 ${s}%, 밝기 ${v}%`}
            aria-disabled={locked || undefined}
            data-dragging={dragging || undefined}
            style={{ left: `${shown.s}%`, top: `${100 - shown.v}%` }}
            onKeyDown={onAreaKey}
          />
        </div>

        <div className="nw-color-picker__tools">
          {canPick && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="nw-color-picker__eyedropper"
              aria-label={eyedropperLabel}
              title={eyedropperLabel}
              disabled={locked}
              onClick={pickFromScreen}
            >
              <Icon name="pipette" size="1em" />
            </Button>
          )}
          <input
            type="range"
            className="nw-color-picker__hue"
            min={0}
            max={359}
            step={1}
            value={h}
            aria-label={hueLabel}
            aria-valuetext={`${h}도`}
            disabled={locked}
            onChange={(event) => commit({ ...shown, h: Number(event.target.value) })}
          />
        </div>

        {presetList.length > 0 && (
          <SwatchGroup
            className="nw-color-picker__presets"
            aria-label={presetsLabel}
            size="sm"
            value={hex}
            disabled={locked}
            onChange={(event) => commitHex(event.target.value)}
          >
            {presetList.map((preset) => (
              <Swatch key={preset.color} value={preset.color} color={preset.color} label={preset.label} />
            ))}
          </SwatchGroup>
        )}
      </>
    );

    return (
      <div
        ref={root}
        className={cx('nw-color-picker', SIZE[size], VARIANT[variant], className)}
        style={{ ...style, '--_color': hex, '--_hue': String(shown.h) } as React.CSSProperties}
        onBlur={(event) => {
          // Tab으로 팝업 밖에 나가면 닫는다(바깥 클릭은 pointerdown이 닫는다)
          const next = event.relatedTarget as Node | null;
          if (open && next && !root.current?.contains(next)) setOpen(false);
        }}
      >
        {inline ? (
          <div className="nw-color-picker__panel" role="group" aria-label={openLabel} aria-disabled={locked || undefined}>
            {panelBody}
            {hexField(preview, false)}
          </div>
        ) : solo ? (
          triggerButton
        ) : (
          hexField(triggerButton, false)
        )}
        {name && <input type="hidden" name={name} value={hex} disabled={disabled} />}

        {!inline && isMounted && (
          <div
            ref={popup}
            id={panelId}
            role="dialog"
            aria-label={openLabel}
            className="nw-color-picker__popup"
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              event.stopPropagation();
              closeToTrigger();
            }}
            {...presenceProps}
          >
            {panelBody}
            {solo && hexField(preview, true)}
          </div>
        )}
      </div>
    );
  },
);

ColorPicker.displayName = 'ColorPicker';

export default ColorPicker;
