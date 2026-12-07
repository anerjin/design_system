import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Swap } from './Swap';
import type { SwapEffect } from './Swap';

const EFFECTS: SwapEffect[] = ['none', 'rotate', 'flip', 'slide'];

const meta: Meta<typeof Swap> = {
  title: 'Actions/Swap',
  component: Swap,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '두 내용을 자리 바꿔 보여준다. 숨은 체크박스로 동작한다.',
      cssClass: 'nw-swap',
      props: [
        { name: 'on', type: 'ReactNode', description: '켜짐 상태에 보여줄 내용' },
        { name: 'off', type: 'ReactNode', description: '꺼짐 상태에 보여줄 내용' },
        { name: 'effect', type: 'none | rotate | flip | slide', defaultValue: 'none', description: 'slide는 위로 빠지고 아래에서 올라온다' },
        {
          name: 'interactive',
          type: 'boolean',
          defaultValue: 'true',
          description: 'false면 그림만 — checked로 쪽을 정한다. 이미 있는 버튼 안 아이콘(이름 · 눌림은 버튼 몫)',
        },
        { name: 'checked', type: 'boolean', description: '제어 컴포넌트로 쓸 때' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    effect: { control: 'select', options: EFFECTS },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: '전환',
    on: <Icon name="smile" size={24} />,
    off: <Icon name="moon" size={24} />,
  },
};

export const Effects: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-8 ex-items-center">
      {EFFECTS.map((effect) => (
        <div key={effect} className="ex-stack ex-gap-2 ex-items-center">
          <Swap
            effect={effect}
            label={effect}
            on={<Icon name="sun" size="1em" className="ex-text-3xl" />}
            off={<Icon name="moon" size="1em" className="ex-text-3xl" />}
          />
          <span className="ex-caption">{effect}</span>
        </div>
      ))}
    </div>
  ),
};

/** 텍스트도 바꿀 수 있다 */
export const TextSwap: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Swap
      label="켜짐/꺼짐"
      className="ex-text-sm ex-strong" style={{ background: 'var(--nw-elevated)', border: '1px solid var(--nw-line)', height: '36px', minWidth: '256px', paddingInline: '16px', borderRadius: '9999px', color: 'var(--nw-ink)' }}
      on={<span>ON</span>}
      off={<span>OFF</span>}
    />
  ),
};

/** 햄버거 ↔ 닫기 아이콘 */
export const MenuIcon: Story = {
  parameters: { layout: 'padded' },
  render: function MenuIconStory() {
    const [hover, setHover] = useState(false);
    return (
      <Swap
        effect="rotate"
        label="메뉴 열기"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          width: 40,
          height: 40,
          borderRadius: 9999,
          color: 'var(--nw-ink)',
          background: hover ? 'var(--nw-elevated)' : 'transparent',
          transition: 'background-color var(--nw-transition-fast)',
        }}
        on={<Icon name="x" size="1em" className="ex-text-2xl" />}
        off={<Icon name="menu" size="1em" className="ex-text-2xl" />}
      />
    );
  },
};

export const Controlled: Story = {
  parameters: { layout: 'padded' },
  render: function ControlledStory() {
    const [on, setOn] = useState(false);

    return (
      <div className="ex-stack ex-gap-3 ex-items-center">
        <Swap
          effect="flip"
          label="좋아요"
          checked={on}
          onChange={setOn}
          on={<Icon name="heart" size="1em" className="ex-text-3xl" style={{ color: 'var(--nw-error)' }} fill="currentColor" />}
          off={<Icon name="heart" size="1em" className="ex-text-3xl" />}
        />
        <span className="ex-note">{on ? '좋아요 누름' : '아직 안 누름'}</span>
      </div>
    );
  },
};

/** `interactive={false}` — 이미 있는 버튼 안의 아이콘만 바꾼다. 이름 · 눌림 상태는 버튼이 갖는다 */
export const InsideButton: Story = {
  parameters: { layout: 'padded' },
  render: function InsideButtonStory() {
    const [muted, setMuted] = useState(false);
    const [open, setOpen] = useState(false);
    return (
      <div className="ex-row ex-gap-3">
        <Button
          shape="circle"
          variant={muted ? 'solid' : 'surface'}
          color={muted ? 'error' : undefined}
          pressed={muted}
          aria-label="마이크 끄기"
          onClick={() => setMuted((value) => !value)}
        >
          <Swap interactive={false} checked={muted} on={<Icon name="mic-off" size={18} />} off={<Icon name="mic" size={18} />} />
        </Button>
        <Button shape="circle" variant="ghost" aria-label={open ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <Swap interactive={false} effect="rotate" checked={open} on={<Icon name="x" size={18} />} off={<Icon name="menu" size={18} />} />
        </Button>
      </div>
    );
  },
};

/** `effect="slide"` — 버튼 글자 바꾸기. 누르면 '복사됨'이 아래에서 올라온다 */
export const SlideText: Story = {
  parameters: { layout: 'padded' },
  render: function SlideTextStory() {
    const [copied, setCopied] = useState(false);
    return (
      <Button
        variant="surface"
        onClick={() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        }}
      >
        <Swap
          interactive={false}
          effect="slide"
          checked={copied}
          on={
            <span className="ex-row ex-gap-1 ex-items-center">
              <Icon name="check" size={14} />
              복사됨
            </span>
          }
          off={
            <span className="ex-row ex-gap-1 ex-items-center">
              <Icon name="copy" size={14} />
              링크 복사
            </span>
          }
        />
      </Button>
    );
  },
};

