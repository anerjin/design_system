import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Kbd, KbdGroup } from './Kbd';
import type { Size } from './utils';

const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Kbd> = {
  title: 'Data Display/Kbd',
  component: Kbd,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '키보드 키를 표현한다. 조합은 KbdGroup으로 묶는다. 실제 키 모양(raised) 말고도 문장 · 도움말 줄의 얇은 선(outline), 메뉴 줄 끝의 옅은 바탕(soft)이 있고, 눌린 키(pressed)를 보여 줄 수 있다.',
      cssClass: 'nw-kbd',
      props: [
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'keys', type: 'ReactNode[]', description: 'KbdGroup에서 키 조합' },
        { name: 'separator', type: 'ReactNode', defaultValue: "'+'", description: 'KbdGroup의 구분자' },
        {
          name: 'variant',
          type: 'raised | outline | soft',
          defaultValue: 'raised',
          description: 'outline = 얇은 선 · 흐린 글자(문장 · 도움말 줄), soft = 옅은 바탕(메뉴 줄 끝). KbdGroup도 받는다',
        },
        { name: 'pressed', type: 'boolean', description: '지금 눌린 키 — 내려앉고 선택색' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: SIZES },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'K' },
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-3 ex-items-center">
      {SIZES.map((size) => (
        <Kbd key={size} size={size}>
          {size}
        </Kbd>
      ))}
    </div>
  ),
};

export const Combinations: StoryObj<typeof KbdGroup> = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3">
      <KbdGroup keys={['⌘', 'K']} />
      <KbdGroup keys={['Ctrl', 'Shift', 'P']} size="sm" />
      <KbdGroup keys={['⌥', '⇧', 'F']} size="lg" />
      <KbdGroup keys={['Ctrl', 'C']} separator="then" size="sm" />
    </div>
  ),
};

/** 문장 안에 섞어 쓰기 */
export const InText: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <p className="ex-text-sm ex-max-md" style={{ lineHeight: '28px' }}>
      명령 팔레트를 열려면 <KbdGroup keys={['⌘', 'K']} size="sm" />를 누르세요. 저장은 <Kbd size="sm">⌘</Kbd> <Kbd size="sm">S</Kbd>입니다.
    </p>
  ),
};

/** 방향키 배치 */
export const ArrowKeys: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-1 ex-items-center">
      <Kbd>▲</Kbd>
      <div className="ex-row ex-gap-1 ex-nowrap ex-items-stretch">
        <Kbd>◀</Kbd>
        <Kbd>▼</Kbd>
        <Kbd>▶</Kbd>
      </div>
    </div>
  ),
};

/** 모양 — 실제 키(raised), 도움말 줄 안(outline), 메뉴 줄 끝(soft) */
export const Variants: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-sm">
      <div className="ex-row ex-gap-3 ex-items-center">
        <KbdGroup keys={['Ctrl', 'K']} size="sm" />
        <KbdGroup keys={['Ctrl', 'K']} size="sm" variant="outline" />
        <KbdGroup keys={['Ctrl', 'K']} size="sm" variant="soft" />
      </div>
      <p className="ex-caption">
        단축키{' '}
        <Kbd size="xs" variant="outline">
          ?
        </Kbd>{' '}
        · 새 메모{' '}
        <Kbd size="xs" variant="outline">
          N
        </Kbd>
      </p>
      <div className="ex-stack ex-gap-1" role="list" aria-label="메뉴 줄 끝 단축키">
        {[
          ['새 창', ['Ctrl', 'N']],
          ['찾기', ['Ctrl', 'F']],
          ['설정', ['Ctrl', ',']],
        ].map(([label, keys]) => (
          <div key={label as string} role="listitem" className="ex-row ex-justify-between ex-items-center ex-text-sm">
            <span>{label as string}</span>
            <KbdGroup keys={keys as string[]} size="xs" variant="soft" separator="" />
          </div>
        ))}
      </div>
    </div>
  ),
};

const ARROWS = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'] as const;
const GLYPH: Record<(typeof ARROWS)[number], string> = { ArrowUp: '▲', ArrowLeft: '◀', ArrowDown: '▼', ArrowRight: '▶' };

/** 눌린 키 — 미리보기를 누른 뒤 방향키를 눌러 보세요. 누르는 동안 키가 내려앉는다 */
export const Pressed: Story = {
  parameters: { layout: 'padded' },
  render: function PressedStory() {
    const [down, setDown] = useState<ReadonlySet<string>>(() => new Set(['ArrowUp']));
    useEffect(() => {
      const press = (event: KeyboardEvent) => {
        if (!(ARROWS as readonly string[]).includes(event.key)) return;
        event.preventDefault();
        setDown((keys) => new Set(keys).add(event.key));
      };
      const release = (event: KeyboardEvent) =>
        setDown((keys) => {
          const next = new Set(keys);
          next.delete(event.key);
          return next;
        });
      const clear = () => setDown(new Set());
      window.addEventListener('keydown', press);
      window.addEventListener('keyup', release);
      window.addEventListener('blur', clear);
      return () => {
        window.removeEventListener('keydown', press);
        window.removeEventListener('keyup', release);
        window.removeEventListener('blur', clear);
      };
    }, []);
    const key = (name: (typeof ARROWS)[number]) => (
      <Kbd size="lg" pressed={down.has(name)} aria-label={name}>
        {GLYPH[name]}
      </Kbd>
    );
    return (
      <div className="ex-stack ex-gap-1 ex-items-center">
        {key('ArrowUp')}
        <div className="ex-row ex-gap-1 ex-nowrap">
          {key('ArrowLeft')}
          {key('ArrowDown')}
          {key('ArrowRight')}
        </div>
      </div>
    );
  },
};
