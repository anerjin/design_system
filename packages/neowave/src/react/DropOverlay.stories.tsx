import { useState, type DragEvent } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { DropOverlay } from './DropOverlay';
import { Icon } from './Icon';

const meta: Meta<typeof DropOverlay> = {
  title: 'Feedback/DropOverlay',
  component: DropOverlay,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '파일을 끌어 올 때 자리 위에 겹치는 안내. 점선 테두리 · 아이콘 · 한 줄이고, 놓을 수 없는 자리면 회색(blocked)이다. 포인터를 받지 않아 놓기는 아래 자리가 처리하고, 화면 낭독기에는 숨는다.',
      cssClass: 'nw-drop-overlay',
      props: [
        { name: 'icon', type: 'ReactNode', description: '안내 위 아이콘' },
        { name: 'children', type: 'ReactNode', description: '안내 한 줄' },
        { name: 'blocked', type: 'boolean', defaultValue: 'false', description: '놓을 수 없는 자리 — 선택색 대신 회색' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const frame = { position: 'relative', height: 200, borderRadius: 12, background: 'var(--nw-surface)' } as const;

export const Default: Story = {
  args: { children: '여기에 놓으면 새 레이어로 얹어요' },
  render: (args) => (
    <div style={frame}>
      <DropOverlay {...args} icon={<Icon name="image-plus" size={28} />} />
    </div>
  ),
};

export const Blocked: Story = {
  args: { children: '이 폴더에는 올릴 권한이 없어요', blocked: true },
  render: (args) => (
    <div style={frame}>
      <DropOverlay {...args} icon={<Icon name="lock" size={28} />} />
    </div>
  ),
};

/** 파일을 끌어 와 보세요 — 위에 있는 동안만 안내가 보인다 */
export const WhileDragging: Story = {
  args: { children: '여기에 놓으면 올려요' },
  render: function Render(args) {
    const [dropping, setDropping] = useState(false);
    const [dropped, setDropped] = useState('');
    const over = (event: DragEvent<HTMLDivElement>) => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      setDropping(true);
    };
    return (
      <div
        style={{ ...frame, display: 'grid', placeItems: 'center', color: 'var(--nw-ink-muted)' }}
        onDragOver={over}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDropping(false);
          setDropped([...event.dataTransfer.files].map((file) => file.name).join(', '));
        }}
      >
        {dropped ? `놓은 파일: ${dropped}` : '파일을 이 상자로 끌어 와 보세요'}
        {dropping && <DropOverlay {...args} icon={<Icon name="cloud-upload" size={28} />} />}
      </div>
    );
  },
};
