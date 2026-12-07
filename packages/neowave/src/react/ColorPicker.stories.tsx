import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ColorPicker } from './ColorPicker';

const meta: Meta<typeof ColorPicker> = {
  title: 'Data Input/ColorPicker',
  component: ColorPicker,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        'hex 입력 칸과 색 버튼. 버튼을 누르면 채도·밝기 면, 색상 막대, 스포이트, 추천 색으로 고르는 팝업이 열린다. 색 버튼만 두는 swatch, 판을 늘 펼쳐 두는 inline 모양이 있다.',
      cssClass: 'nw-color-picker',
      props: [
        { name: 'value / defaultValue', type: 'string', description: '`#rrggbb`. 비제어 기본값은 `#000000`' },
        { name: 'onChange', type: '(hex: string) => void', description: '끌기 중에도 바뀔 때마다 소문자 hex로' },
        { name: 'presets', type: 'readonly (string | { color, label })[]', description: '팝업 아래 추천 색(core Swatch)' },
        { name: 'size', type: "'sm' | 'md' | 'lg'", defaultValue: 'md' },
        {
          name: 'variant',
          type: "'field' | 'swatch' | 'inline'",
          defaultValue: "'field'",
          description: 'swatch = 색 버튼만(16진수 칸은 판 안, 툴바 · 라벨 색), inline = 판이 늘 펼쳐진 채(설정 · 테마 편집)',
        },
        { name: 'name', type: 'string', description: '폼에는 숨은 input으로 hex가 나간다' },
        { name: 'openLabel · areaLabel · hueLabel · presetsLabel · eyedropperLabel · hexLabel', type: 'string', description: '보조 기술 이름(한국어 기본값)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
    variant: { control: 'select', options: ['field', 'swatch', 'inline'] },
    disabled: { control: 'boolean' },
  },
  args: {
    'aria-label': '색',
    defaultValue: '#3b82f6',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const PRESETS = [
  { color: '#171717', label: '먹색' },
  { color: '#737373', label: '회색' },
  { color: '#ef4444', label: '빨강' },
  { color: '#f59e0b', label: '주황' },
  { color: '#22c55e', label: '초록' },
  { color: '#06b6d4', label: '청록' },
  { color: '#3b82f6', label: '파랑' },
  { color: '#8b5cf6', label: '보라' },
];

/** 색 버튼을 누르면 팝업이 열린다. 칸에 hex를 직접 쳐도 된다(`#abc`는 칸을 떠날 때 `#aabbcc`로). */
export const Default: Story = {
  render: (args) => (
    <div className="ex-h-96">
      <ColorPicker {...args} />
    </div>
  ),
};

/** 추천 색을 주면 팝업 아래에 Swatch 줄이 생긴다. 지금 색과 같은 칸에 선택 고리가 걸린다(열린 모습). */
export const Presets: Story = {
  args: { presets: PRESETS },
  render: function PresetsStory(args) {
    const wrapper = useRef<HTMLDivElement>(null);
    const opened = useRef(false);
    useEffect(() => {
      // StrictMode는 effect를 두 번 돌린다 — 버튼은 여닫기라 한 번만 누른다
      if (opened.current) return;
      opened.current = true;
      wrapper.current?.querySelector<HTMLButtonElement>('.nw-color-picker__trigger')?.click();
    }, []);
    return (
      <div className="ex-h-96" ref={wrapper}>
        <ColorPicker {...args} />
      </div>
    );
  },
};

/** 제어형: 고른 값을 바깥 상태로 받아 미리보기에 쓴다. */
export const Controlled: Story = {
  render: function ControlledStory(args) {
    const [color, setColor] = useState('#8b5cf6');
    return (
      <div className="ex-stack ex-h-96">
        <ColorPicker {...args} value={color} onChange={setColor} presets={PRESETS} />
        <div className="ex-caption" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 4, background: color, boxShadow: 'inset 0 0 0 1px var(--nw-line)' }} />
          지금 값: <code>{color}</code>
        </div>
      </div>
    );
  },
};

/** 입력 칸 높이와 팝업 크기가 함께 바뀐다. */
export const Sizes: Story = {
  render: (args) => (
    <div className="ex-row ex-h-96" style={{ alignItems: 'flex-start' }}>
      <ColorPicker {...args} size="sm" aria-label="작은 색" defaultValue="#ef4444" />
      <ColorPicker {...args} size="md" aria-label="보통 색" defaultValue="#22c55e" />
      <ColorPicker {...args} size="lg" aria-label="큰 색" defaultValue="#3b82f6" />
    </div>
  ),
};

/** 비활성: 칸과 색 버튼이 함께 잠긴다. */
export const Disabled: Story = {
  args: { disabled: true, defaultValue: '#737373' },
};

/** 색 버튼만 — 편집기 툴바의 글자 색 · 배경 색처럼 자리가 좁을 때. 16진수 칸은 판 아래에 있다 */
export const Swatch: Story = {
  render: (args) => (
    <div className="ex-row ex-gap-2 ex-h-96" style={{ alignItems: 'flex-start' }}>
      <ColorPicker {...args} variant="swatch" size="sm" aria-label="글자 색" defaultValue="#171717" presets={PRESETS} />
      <ColorPicker {...args} variant="swatch" size="sm" aria-label="배경 색" defaultValue="#f59e0b" presets={PRESETS} />
      <ColorPicker {...args} variant="swatch" size="sm" aria-label="테두리 색" defaultValue="#3b82f6" presets={PRESETS} />
    </div>
  ),
};

/** 늘 펼친 판 — 설정 화면 · 테마 편집기처럼 색 고르기가 그 자리의 주인공일 때 */
export const Inline: Story = {
  render: function InlineStory(args) {
    const [color, setColor] = useState('#8b5cf6');
    return (
      <div className="ex-stack ex-gap-2">
        <ColorPicker {...args} variant="inline" aria-label="브랜드 색" value={color} onChange={setColor} presets={PRESETS} />
        <p className="ex-caption">
          지금 값: <code>{color}</code>
        </p>
      </div>
    );
  },
};
