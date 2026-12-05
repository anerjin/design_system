import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Popover, PopoverTrigger, PopoverContent, PopoverDescription, PopoverClose } from './Popover';
import { Button } from './Button';
import { Icon } from './Icon';
import { Input } from './Input';

const meta: Meta<typeof Popover> = {
  title: 'Actions/Popover',
  component: Popover,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    gallery: {
      cssClass: 'nw-popover',
      description:
        'Base UI 기반 팝오버. 누른 것 옆에 붙어 떠서 그 자리에서 잠깐 보는 내용(일정 미리보기, 빠른 만들기, 이모지 고르기)을 담습니다. 바깥 누름·Esc로 닫히고 포커스는 연 곳으로 돌아갑니다. 트리거 없이 anchor 요소에 붙여 열 수도 있습니다.',
      props: [
        { name: 'open / defaultOpen', type: 'boolean', description: '제어 / 비제어 열림 상태' },
        { name: 'onOpenChange', type: '(open, details) => void' },
        { name: 'PopoverTrigger.render', type: 'ReactElement', description: '여는 버튼의 모양(예: <Button size="sm" />)' },
        { name: 'PopoverContent.title', type: 'ReactNode', description: '머리줄 제목(대화 상자 이름) + 닫기 버튼' },
        { name: 'PopoverContent.closeLabel', type: 'string | false', defaultValue: "'닫기'", description: 'false면 닫기 버튼 없이' },
        { name: 'PopoverContent.size', type: 'auto | sm | md | lg', defaultValue: 'md', description: '폭 — 14 · 17.5 · 22.5rem, auto는 내용만큼' },
        { name: 'PopoverContent.side / align', type: 'top | bottom | left | right … / start | center | end', defaultValue: 'bottom / center', description: '화면 경계에 맞춰 자동 배치' },
        { name: 'PopoverContent.anchor', type: 'Element | RefObject | VirtualElement', description: '트리거 대신 붙을 요소' },
        { name: 'PopoverContent.initialFocus / finalFocus', type: 'RefObject<HTMLElement>', description: '열 때 · 닫을 때 포커스할 곳' },
      ],
    },
  },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  render: () => (
    <div className="ex-row">
      <Popover>
        <PopoverTrigger render={<Button size="sm" variant="surface" />}>일정 미리보기</PopoverTrigger>
        <PopoverContent title="디자인 리뷰" side="right" align="start">
          <PopoverDescription>
            <Icon name="clock" size={14} />
            12월 5일 금요일 · 오후 2:00–3:00
          </PopoverDescription>
          <PopoverDescription>
            <Icon name="map-pin" size={14} />
            3층 회의실
          </PopoverDescription>
          <div className="ex-row">
            <PopoverClose render={<Button size="sm" variant="surface" />}>닫기</PopoverClose>
            <Button size="sm" color="primary">
              자세히
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-row">
      {(['auto', 'sm', 'md', 'lg'] as const).map((size) => (
        <Popover key={size}>
          <PopoverTrigger render={<Button size="sm" variant="surface" />}>{size}</PopoverTrigger>
          <PopoverContent size={size} title={`size="${size}"`}>
            <PopoverDescription>폭이 내용과 상관없이 정해집니다. auto는 내용만큼 넓어집니다.</PopoverDescription>
          </PopoverContent>
        </Popover>
      ))}
    </div>
  ),
};

function QuickCreate() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const slot = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  return (
    <div className="ex-stack">
      <button
        ref={slot}
        type="button"
        onClick={() => setOpen(true)}
        style={{
          height: 96,
          border: '1px dashed var(--nw-line-strong)',
          borderRadius: 'var(--nw-radius-md)',
          background: open ? 'var(--nw-selected-soft)' : 'var(--nw-card)',
          color: 'var(--nw-ink-muted)',
          font: 'inherit',
        }}
      >
        빈 칸을 눌러 일정 만들기
      </button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverContent anchor={slot} side="right" align="start" title="새 일정" size="sm" initialFocus={field}>
          <form
            className="ex-stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim()) return;
              setSaved((list) => [...list, title.trim()]);
              setTitle('');
              setOpen(false);
            }}
          >
            <Input ref={field} size="sm" aria-label="제목" placeholder="제목" value={title} onChange={(event) => setTitle(event.target.value)} />
            <Button size="sm" color="primary" type="submit">
              저장
            </Button>
          </form>
        </PopoverContent>
      </Popover>
      <p className="ex-caption">만든 일정: {saved.length ? saved.join(', ') : '없음'}</p>
    </div>
  );
}

/** 트리거 없이 — 누른 칸(anchor)에 붙여 연다. 닫으면 포커스는 그 칸으로 */
export const Anchored: Story = { render: () => <QuickCreate /> };

export const NoHeader: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button size="sm" variant="surface" shape="circle" aria-label="이모지" />}>
        <Icon name="smile" size={16} />
      </PopoverTrigger>
      <PopoverContent size="auto" side="top" aria-label="이모지">
        <div className="ex-row">
          {['👍', '🎉', '🙏', '😂'].map((emoji) => (
            <PopoverClose key={emoji} render={<Button size="sm" variant="ghost" shape="square" />} aria-label={emoji}>
              {emoji}
            </PopoverClose>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  ),
};
