import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Button } from './Button';
import type { BadgeCategory, BadgeVariant } from './Badge';
import type { Color, Size } from './utils';

const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];
const VARIANTS: BadgeVariant[] = ['solid', 'outline', 'dash', 'soft', 'ghost'];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Badge> = {
  title: 'Data Display/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '상태나 개수를 나타내는 작은 표식. 5가지 스타일 × 8가지 색상.',
      cssClass: 'nw-badge',
      props: [
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'variant', type: 'solid | outline | dash | soft | ghost', defaultValue: 'solid' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'dot', type: 'boolean', defaultValue: 'false', description: '내용 없는 점 형태' },
        { name: 'closable', type: 'boolean', defaultValue: 'false', description: '닫기 버튼 표시' },
        { name: 'closeLabel', type: 'string', defaultValue: "'제거'", description: '닫기 버튼 이름 — 무엇을 지우는지' },
        { name: 'count', type: 'number', description: '숫자 뱃지 — 한 자리면 원, 색이 없으면 Menu 개수와 같은 회색' },
        { name: 'max', type: 'number', defaultValue: '99', description: '넘으면 “99+”' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    color: { control: 'select', options: COLORS },
    variant: { control: 'select', options: VARIANTS },
    size: { control: 'select', options: SIZES },
    dot: { control: 'boolean' },
    closable: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'Badge' },
};

export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-items-stretch ex-gap-2">
      <Badge>default</Badge>
      {COLORS.map((color) => <Badge key={color} color={color}>{color}</Badge>)}
    </div>
  ),
};

const CATEGORIES: { category: BadgeCategory; label: string }[] = [
  { category: 1, label: '개발' },
  { category: 2, label: '기획' },
  { category: 3, label: '디자인' },
  { category: 4, label: '마케팅' },
  { category: 5, label: '데이터' },
  { category: 6, label: '운영' },
];

/** 분류 색 — 상태가 아니라 종류만 나누는 태그. 같은 종류는 늘 같은 번호(UI는 회색, 색은 콘텐츠에만) */
export const Categories: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3">
      {(['soft', 'solid', 'outline'] as const).map((variant) => (
        <div key={variant} className="ex-row ex-gap-2">
          {CATEGORIES.map(({ category, label }) => (
            <Badge key={category} category={category} variant={variant}>
              {label}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  ),
};

export const Variants: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack">
      {VARIANTS.map((variant) => (
        <div key={variant} className="ex-row ex-gap-2">
          <span className="ex-caption ex-shrink-0" style={{ width: '4rem' }}>{variant}</span>
          {COLORS.map((color) => (
            <Badge key={color} variant={variant} color={color}>{color}</Badge>
          ))}
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2">
      {SIZES.map((size) => <Badge key={size} color="primary" size={size}>{size}</Badge>)}
    </div>
  ),
};

/** 내용 없이 점만 찍는 형태 — 상태 표시에 쓴다 */
export const Dots: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row">
      {COLORS.map((color) => (
        <span key={color} className="ex-row ex-nowrap ex-text-sm" style={{ gap: 6 }}>
          <Badge dot color={color} size="xs" />
          {color}
        </span>
      ))}
    </div>
  ),
};

export const Closable: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-items-stretch ex-gap-2">
      <Badge closable closeLabel="React 빼기" color="primary">React</Badge>
      <Badge closable variant="outline">TypeScript</Badge>
      <Badge closable variant="soft" color="accent">Tailwind</Badge>
    </div>
  ),
};

/** 숫자 뱃지 — 한 자리면 원, 넘으면 알약, max를 넘으면 “99+”. 색이 없으면 조용한 회색 */
export const Count: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3">
      {(['xs', 'sm', 'md'] as const).map((size) => (
        <div key={size} className="ex-row ex-gap-2">
          <span className="ex-caption" style={{ width: '2rem' }}>{size}</span>
          <Badge count={3} size={size} />
          <Badge count={12} size={size} />
          <Badge count={3} color="primary" size={size} />
          <Badge count={42} color="error" size={size} />
          <Badge count={128} color="error" size={size} />
          <Badge count={1200} max={999} variant="soft" color="info" size={size} />
        </div>
      ))}
    </div>
  ),
};

/** 텍스트·버튼 안에 섞어 쓰기 */
export const InContext: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack">
      <h2 className="ex-row ex-nowrap ex-gap-2 ex-text-xl ex-strong">
        받은 편지함 <Badge color="error" size="sm">12</Badge>
      </h2>
      <p className="ex-text-sm">
        이 기능은 <Badge variant="outline" size="sm">베타</Badge> 단계입니다.
      </p>
    </div>
  ),
};

/** 글자·숫자 내용이 바뀌면 새 값이 살짝 튀어 오른다 (첫 렌더에서는 움직이지 않는다) */
export const ValueChange: Story = {
  name: '값이 바뀔 때',
  parameters: { layout: 'padded' },
  render: function ValueChangeBadge() {
    const [count, setCount] = useState(3);
    return (
      <div className="ex-row ex-gap-3">
        <span className="ex-row ex-nowrap ex-gap-2 ex-text-sm">
          알림 <Badge color="error" size="sm">{count}</Badge>
        </span>
        <Button size="sm" variant="surface" onClick={() => setCount((n) => n + 1)}>
          하나 더
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setCount(0)}>
          모두 읽음
        </Button>
      </div>
    );
  },
};
