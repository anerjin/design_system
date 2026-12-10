import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ZoomControl, type ZoomControlProps } from './ZoomControl';

const meta: Meta<typeof ZoomControl> = {
  title: 'Actions/ZoomControl',
  component: ZoomControl,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '캔버스의 확대/축소 막대 — 축소, 지금 배율(누르면 100%), 확대, 모두 보기. 배율은 화면이 들고 있고 막대는 다음 값만 알려 준다. 끝 배율에서도 버튼이 포커스를 잃지 않는다.',
      cssClass: 'nw-zoom-control',
      props: [
        { name: 'zoom', type: 'number', description: '지금 배율. 1 = 100%' },
        { name: 'onZoomChange', type: '(zoom: number) => void' },
        { name: 'onFit', type: '() => void', description: '주면 "모두 보기" 버튼' },
        { name: 'fitLabel', type: 'string', defaultValue: "'모두 보기'" },
        { name: 'min', type: 'number', defaultValue: '0.25' },
        { name: 'max', type: 'number', defaultValue: '3' },
        { name: 'step', type: 'number', defaultValue: '1.25', description: '한 번에 곱하거나 나누는 값' },
        { name: 'resetZoom', type: 'number', defaultValue: '1', description: '숫자를 누르면 돌아가는 배율' },
        { name: 'shortcuts', type: 'boolean', defaultValue: 'false', description: '도움말에 단축키를 보인다(키는 화면이 처리)' },
        { name: 'tooltipPlacement', type: "'top' | 'bottom'", defaultValue: "'top'" },
        { name: 'variant', type: "'floating' | 'plain'", defaultValue: "'floating'" },
        { name: 'size', type: 'xs | sm | md', defaultValue: "'sm'" },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: Partial<ZoomControlProps>) {
  const [zoom, setZoom] = useState(1);
  return <ZoomControl {...props} zoom={zoom} onZoomChange={setZoom} />;
}

/** 축소 · 지금 배율 · 확대 */
export const Default: Story = { render: () => <Demo /> };

/** 캔버스 오른쪽 아래에 — 배율은 화면이 들고 있다 */
export const OnCanvas: Story = {
  render: function Canvas() {
    const [zoom, setZoom] = useState(1);
    return (
      <div
        style={{
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          width: 'min(30rem, 88vw)',
          height: '16rem',
          overflow: 'hidden',
          borderRadius: 'var(--nw-radius-box)',
          background: 'var(--nw-surface)',
        }}
      >
        <div
          style={{
            display: 'grid',
            placeItems: 'center',
            width: '9rem',
            height: '5rem',
            border: 'var(--nw-border-width) solid var(--nw-line)',
            borderRadius: 'var(--nw-radius-md)',
            background: 'var(--nw-card)',
            scale: String(zoom),
          }}
        >
          첫 장
        </div>
        <ZoomControl
          style={{ position: 'absolute', right: 12, bottom: 12 }}
          zoom={zoom}
          onZoomChange={setZoom}
          onFit={() => setZoom(1.5)}
          fitLabel="화면에 맞추기"
        />
      </div>
    );
  },
};

/** 단축키를 처리하는 화면 — 도움말에 키가 함께 */
export const WithShortcuts: Story = { render: () => <Demo shortcuts onFit={() => undefined} /> };

/** 도구 줄 · 상태 줄 안 — 바탕 없이 */
export const Plain: Story = { render: () => <Demo variant="plain" size="xs" onFit={() => undefined} /> };

/** 크기 */
export const Sizes: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Demo size="xs" />
      <Demo size="sm" />
      <Demo size="md" />
    </div>
  ),
};
