import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Progress } from './Progress';
import type { Color, Size } from './utils';

const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Progress> = {
  title: 'Feedback/Progress',
  component: Progress,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '네이티브 progress 요소. 값을 주지 않으면 진행률 미상 애니메이션이 된다.',
      cssClass: 'nw-progress',
      props: [
        { name: 'value', type: 'number', defaultValue: '0' },
        { name: 'max', type: 'number', defaultValue: '100' },
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md', description: '막대 굵기' },
        { name: 'indeterminate', type: 'boolean', defaultValue: 'false' },
        { name: 'showValue', type: 'boolean', defaultValue: 'false', description: '퍼센트 표시' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } },
    color: { control: 'select', options: COLORS },
    size: { control: 'select', options: SIZES },
    indeterminate: { control: 'boolean' },
    showValue: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { value: 60 },
  render: (args) => <div className="ex-max-sm"><Progress {...args} /></div>,
};

export const Colors: Story = {
  render: () => (
    <div className="ex-stack ex-max-sm">
      <Progress value={40} />
      {COLORS.map((color) => (
        <Progress key={color} value={40 + COLORS.indexOf(color) * 7} color={color} />
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-stack ex-max-sm">
      {SIZES.map((size) => (
        <Progress key={size} value={65} size={size} color="primary" />
      ))}
    </div>
  ),
};

/** 값을 주지 않으면 진행률 미상 애니메이션이 된다 */
export const Indeterminate: Story = {
  render: () => (
    <div className="ex-stack ex-max-sm">
      <Progress indeterminate />
      <Progress indeterminate color="primary" />
    </div>
  ),
};

export const WithLabel: Story = {
  render: () => (
    <div className="ex-stack ex-max-sm ex-gap-5">
      <Progress value={72} label="업로드 중" showValue color="primary" />
      <Progress value={30} label="디스크 사용량" showValue color="warning" />
      <Progress
        value={3}
        max={5}
        label="진행 단계"
        showValue
        color="success"
        formatValue={(v, m) => `${v} / ${m}`}
      />
    </div>
  ),
};

export const Steps_: Story = {
  name: 'Value range',
  render: () => (
    <div className="ex-stack ex-max-sm">
      {[0, 25, 50, 75, 100].map((v) => (
        <Progress key={v} value={v} color="primary" showValue label={`${v}%`} />
      ))}
    </div>
  ),
};

/** 마운트 때 0부터, 값이 바뀌면 이전 값부터 차오른다. 오른쪽에서 왼쪽으로 쓰는 문서에서는 오른쪽부터 찬다 */
export const ValueChange: Story = {
  name: '값 변경 · RTL',
  render: function ValueChangeExample() {
    const [value, setValue] = useState(30);
    return (
      <div className="ex-stack ex-max-sm ex-gap-4">
        <Progress value={value} color="primary" label="LTR" showValue />
        <div dir="rtl">
          <Progress value={value} color="primary" label="RTL" showValue />
        </div>
        <div className="ex-row ex-gap-2">
          <Button size="sm" variant="surface" onClick={() => setValue(0)}>
            0%
          </Button>
          <Button size="sm" color="primary" onClick={() => setValue((v) => Math.min(100, v + 20))}>
            +20%
          </Button>
        </div>
      </div>
    );
  },
};
