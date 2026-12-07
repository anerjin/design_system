import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Input } from './Input';
import { Modal } from './Modal';
import { ShortcutList, type ShortcutGroup, type ShortcutItem } from './ShortcutList';

const GROUPS: ShortcutGroup[] = [
  {
    title: '일반',
    items: [
      { label: '명령 팔레트', keys: [['Ctrl', 'K']] },
      { label: '단축키 보기', keys: ['?'] },
      { label: '사이드바 접기·펼치기', keys: ['['] },
    ],
  },
  {
    title: '재생',
    items: [
      { label: '재생 · 일시정지', keys: ['Space', 'K'] },
      { label: '뒤로 · 정지 · 앞으로', keys: ['J', 'K', 'L'], between: '·' },
      { label: '5초 이동', keys: ['←', '→'] },
      {
        label: '1초 이동',
        keys: [
          ['Shift', '←'],
          ['Shift', '→'],
        ],
      },
    ],
  },
  {
    title: '편집',
    items: [
      { label: '되돌리기', keys: [['Ctrl', 'Z']] },
      {
        label: '다시 하기',
        keys: [
          ['Ctrl', 'Shift', 'Z'],
          ['Ctrl', 'Y'],
        ],
      },
      { label: '자르기', keys: ['S'] },
      { label: '편집기에서 나가기', keys: ['Esc', 'Tab'], between: '다음' },
    ],
  },
];

const ITEMS: ShortcutItem[] = [
  { label: '요청 보내기', keys: ['Enter'] },
  { label: '줄 바꾸기', keys: [['Shift', 'Enter']] },
  { label: '입력칸으로 이동', keys: ['/'] },
];

const meta: Meta<typeof ShortcutList> = {
  title: 'Data Display/ShortcutList',
  component: ShortcutList,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '키보드 단축키 안내 목록. 하는 일과 키를 짝지은 dl이고, 묶음이 있으면 넓은 폭에서 여러 칸으로 흐른다. 키 배열의 항목 하나가 대안 하나이고(‘또는’으로 이음), 배열 안의 배열은 함께 누르는 조합이다. query로 찾은 줄만 남기고(이름 강조), boxed로 묶음마다 상자에 담는다.',
      cssClass: 'nw-shortcut-list',
      props: [
        { name: 'items', type: 'ShortcutItem[]' },
        { name: 'groups', type: 'ShortcutGroup[]' },
        { name: 'groupTitleAs', type: "'h2' | 'h3' | 'h4' | 'p'", defaultValue: 'h3' },
        { name: 'size', type: 'sm | md', defaultValue: 'md' },
        { name: 'orLabel', type: 'ReactNode', defaultValue: '또는' },
        { name: 'items[].between', type: 'ReactNode', defaultValue: 'orLabel' },
        { name: 'items[].keywords', type: 'string', description: 'query로 찾을 때 함께 맞춰 볼 말' },
        { name: 'query', type: 'string', description: '찾는 말 — 이름 · keywords · 키 이름에 든 줄만, 이름의 그 부분을 강조' },
        { name: 'empty', type: 'ReactNode', defaultValue: '일치하는 단축키가 없습니다' },
        { name: 'variant', type: 'lines | boxed', defaultValue: 'lines', description: 'boxed = 묶음마다 테두리 상자' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 묶음 — 폭에 따라 칸 수가 바뀐다 */
export const Default: Story = {
  render: () => <ShortcutList groups={GROUPS} />,
};

/** 단축키 대화상자 — 보통 ? 키나 도움말 버튼으로 연다 */
export const InModal: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="surface" onClick={() => setOpen(true)}>
          키보드 단축키
        </Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="키보드 단축키"
          size="lg"
          footer={
            <Button variant="surface" onClick={() => setOpen(false)}>
              닫기
            </Button>
          }
        >
          <ShortcutList groups={GROUPS} />
        </Modal>
      </>
    );
  },
};

/** 묶음 없는 한 목록, 좁은 패널용 sm */
export const Compact: Story = {
  render: () => <ShortcutList items={ITEMS} size="sm" style={{ maxWidth: 320 }} />,
};

/** 찾기 — 이름 · 키 이름(Ctrl, Shift …) · keywords로 거른다. 맞은 부분은 강조, 줄이 없는 묶음은 숨는다 */
export const Search: Story = {
  render: function SearchStory() {
    const [query, setQuery] = useState('이동');
    return (
      <div className="ex-stack" style={{ maxWidth: 640 }}>
        <Input type="search" aria-label="단축키 찾기" placeholder="하는 일이나 키 이름" value={query} onChange={(e) => setQuery(e.target.value)} />
        <ShortcutList groups={GROUPS} query={query} />
      </div>
    );
  },
};

/** 상자 — 묶음마다 테두리 상자. 도움말 페이지 · 넓은 대화상자에서 묶음 경계가 또렷하다 */
export const Boxed: Story = {
  render: () => <ShortcutList variant="boxed" groups={GROUPS} style={{ maxWidth: 720 }} />,
};
