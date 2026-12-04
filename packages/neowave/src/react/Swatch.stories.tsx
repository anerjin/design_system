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
