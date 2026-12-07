import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Swatch, SwatchGroup } from './Swatch';
import { BRAND_PRESETS, NEOWAVE_STYLE_THEMES } from './theme/registry';
import type { Size } from './utils';

const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Swatch> = {
  title: 'Data Input/Swatch',
  component: Swatch,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '색 하나를 고르는 라디오. 고른 칩은 틈을 두고 선택 고리로 감싼다. 그룹이 name·선택값·크기·모양을 내려준다.',
      cssClass: 'nw-swatch',
      props: [
        { name: 'color', type: 'string | string[]' },
        { name: 'value', type: 'string' },
        { name: 'label', type: 'string' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'shape', type: 'circle | square', defaultValue: 'circle' },
        { name: 'indicator', type: 'ring | check', defaultValue: 'ring', description: '고른 표시 — 고리 또는 칩 가운데 체크' },
        { name: 'crossed', type: 'boolean', defaultValue: 'false', description: '사선(품절) — 고를 수는 있다' },
        { name: 'SwatchGroup showValue', type: 'boolean', defaultValue: 'false', description: '제목 뒤에 고른 색 이름' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: SIZES },
    shape: { control: 'inline-radio', options: ['circle', 'square'] },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { color: '#2563eb', value: 'blue', label: '파랑', name: 'swatch-default', defaultChecked: true },
};

/** 브랜드 프리셋. 첫 칸은 테마의 기본 강조색(`var(--nw-style-primary)`)이라 스타일 테마를 바꾸면 따라 바뀐다 */
export const Brand: Story = {
  parameters: { layout: 'padded' },
  render: function BrandStory() {
    const [brand, setBrand] = useState('default');
    return (
      <div className="ex-stack ex-gap-4">
        <SwatchGroup label="브랜드 색" value={brand} onChange={(e) => setBrand(e.target.value)}>
          <Swatch value="default" color="var(--nw-style-primary)" label="기본색" />
          {BRAND_PRESETS.map((preset) => (
            <Swatch key={preset.id} value={preset.id} color={preset.color} label={preset.label} />
          ))}
        </SwatchGroup>
        <p className="ex-note">선택된 값: {brand}</p>
      </div>
    );
  },
};

/** 색 여러 개는 같은 몫으로 나눠 그린다 — 스타일 테마의 바탕·글자·강조 */
export const Themes: Story = {
  parameters: { layout: 'padded' },
  render: function ThemesStory() {
    const [theme, setTheme] = useState('neowave');
    return (
      <SwatchGroup label="스타일" size="lg" value={theme} onChange={(e) => setTheme(e.target.value)}>
        {NEOWAVE_STYLE_THEMES.map((t) => (
          <Swatch key={t.id} value={t.id} color={t.swatch} label={t.label} />
        ))}
      </SwatchGroup>
    );
  },
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-4">
      {(['circle', 'square'] as const).map((shape) => (
        <SwatchGroup key={shape} aria-label={shape} shape={shape} value="lg">
          {SIZES.map((size) => (
            <Swatch key={size} size={size} value={size} color="#7c3aed" label={size} readOnly />
          ))}
        </SwatchGroup>
      ))}
    </div>
  ),
};

/** 바탕과 같은 색도 칩 안쪽 선으로 보인다. 비활성은 고를 수 없다 */
export const States: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-4">
      <SwatchGroup aria-label="바탕색 선택됨" value="canvas">
        <Swatch value="canvas" color="var(--nw-canvas)" label="바탕색" readOnly />
        <Swatch value="ink" color="var(--nw-ink)" label="글자색" readOnly />
        <Swatch value="off" color="#15803d" label="비활성" disabled />
      </SwatchGroup>
      <SwatchGroup aria-label="비활성 선택됨" value="off-on">
        <Swatch value="on" color="#2563eb" label="파랑" readOnly />
        <Swatch value="off-on" color="#0f766e" label="비활성 + 선택됨" disabled readOnly />
      </SwatchGroup>
    </div>
  ),
};

const PRODUCT_COLORS = [
  { value: 'black', label: '블랙', color: 'color-mix(in srgb, black 92%, white)' },
  { value: 'charcoal', label: '차콜', color: 'color-mix(in srgb, black 68%, white)' },
  { value: 'sand', label: '샌드', color: '#d6c3a3' },
  { value: 'olive', label: '올리브', color: '#6b7250' },
  { value: 'ivory', label: '아이보리', color: 'color-mix(in srgb, black 4%, white)' },
];

/** 상품 색 — showValue(제목 뒤 고른 색 이름) + indicator="check" + crossed(품절) */
export const ProductColors: Story = {
  args: { color: '#000', value: 'x', label: 'x' },
  parameters: { layout: 'padded' },
  render: function Render() {
    const [value, setValue] = useState('charcoal');
    return (
      <SwatchGroup label="색상" showValue indicator="check" size="xl" value={value} onChange={(event) => setValue(event.target.value)}>
        {PRODUCT_COLORS.map((item) => (
          <Swatch
            key={item.value}
            value={item.value}
            color={item.color}
            label={item.value === 'olive' ? `${item.label} (품절)` : item.label}
            crossed={item.value === 'olive'}
          />
        ))}
      </SwatchGroup>
    );
  },
};

/** indicator — 고리(ring)와 체크(check)를 크기별로 */
export const Indicators: Story = {
  args: { color: '#000', value: 'x', label: 'x' },
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-4">
      {(['ring', 'check'] as const).map((indicator) => (
        <div key={indicator} className="ex-row ex-gap-4 ex-items-center">
          {SIZES.map((size) => (
            <SwatchGroup key={size} aria-label={`${indicator} ${size}`} value="on" size={size} indicator={indicator}>
              <Swatch value="on" color="#2563eb" label="파랑" readOnly />
            </SwatchGroup>
          ))}
          <span className="ex-caption">indicator="{indicator}"</span>
        </div>
      ))}
    </div>
  ),
};
