import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { DotNumber } from './DotNumber';

const meta: Meta<typeof DotNumber> = {
  title: 'Data Display/DotNumber',
  component: DotNumber,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '점으로 그린 전광판 숫자. 시계와 대표 지표에 쓴다. 글자 크기가 숫자의 높이이고 색은 글자색을 따른다. 값이 바뀌면 달라진 점만 켜지고 꺼진다.',
      cssClass: 'nw-dot-number',
      props: [
        { name: 'value', type: 'string | number', description: '숫자와 : . , + - / % 를 그린다. 단위는 옆에 글자로 둔다' },
        { name: 'shape', type: 'circle | square', defaultValue: 'circle', description: '점 모양' },
        { name: 'ghost', type: 'boolean', defaultValue: 'false', description: '꺼진 점도 옅게 보인다' },
        { name: 'label', type: 'string', description: '읽을 말. 기본은 값 그대로' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { value: '0123456789' },
  render: (args) => (
    <span style={{ fontSize: '3rem' }}>
      <DotNumber {...args} />
    </span>
  ),
};

/** 매초 달라진 점만 바뀐다. 초는 작은 글자로 */
export const Clock: Story = {
  args: { value: '' },
  render: function ClockStory() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
      const timer = window.setInterval(() => setNow(new Date()), 1000);
      return () => window.clearInterval(timer);
    }, []);
    const two = (value: number) => String(value).padStart(2, '0');
    return (
      <span className="ex-row ex-gap-4" style={{ alignItems: 'flex-end', fontSize: '5rem' }}>
        <DotNumber value={`${two(now.getHours())}:${two(now.getMinutes())}`} />
        <DotNumber value={two(now.getSeconds())} style={{ color: 'var(--nw-ink-muted)', fontSize: '1.75rem' }} />
      </span>
    );
  },
};

/** 자리가 늘어도 나머지 숫자는 그대로 이어진다 */
export const Counter: Story = {
  args: { value: 98 },
  render: function CounterStory() {
    const [value, setValue] = useState(98);
    return (
      <div className="ex-stack ex-gap-4 ex-items-center">
        <span style={{ fontSize: '4rem' }}>
          <DotNumber value={value} ghost />
        </span>
        <div className="ex-row">
          <Button size="sm" variant="surface" aria-label="1 빼기" onClick={() => setValue((v) => Math.max(0, v - 1))}>
            −1
          </Button>
          <Button size="sm" variant="surface" aria-label="1 더하기" onClick={() => setValue((v) => v + 1)}>
            +1
          </Button>
        </div>
      </div>
    );
  },
};

/** 점 모양과 색. 색은 글자색을 따른다 */
export const Shapes: Story = {
  args: { value: '98.5%' },
  render: (args) => (
    <div className="ex-stack ex-gap-4" style={{ fontSize: '2.5rem' }}>
      <DotNumber {...args} />
      <DotNumber {...args} shape="square" />
      <DotNumber value="+12" style={{ color: 'var(--nw-success-strong)' }} />
      <DotNumber value="24/7" ghost />
    </div>
  ),
};
