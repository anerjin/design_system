import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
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
      { label: '1초 이동', keys: [['Shift', '←'], ['Shift', '→']] },
    ],
  },
  {
    title: '편집',
    items: [
      { label: '되돌리기', keys: [['Ctrl', 'Z']] },
      { label: '다시 하기', keys: [['Ctrl', 'Shift', 'Z'], ['Ctrl', 'Y']] },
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
        '키보드 단축키 안내 목록. 하는 일과 키를 짝지은 dl이고, 묶음이 있으면 넓은 폭에서 여러 칸으로 흐른다. 키 배열의 항목 하나가 대안 하나이고(‘또는’으로 이음), 배열 안의 배열은 함께 누르는 조합이다.',
      cssClass: 'nw-shortcut-list',
      props: [
        { name: 'items', type: 'ShortcutItem[]' },
        { name: 'groups', type: 'ShortcutGroup[]' },
        { name: 'groupTitleAs', type: "'h2' | 'h3' | 'h4' | 'p'", defaultValue: 'h3' },
        { name: 'size', type: 'sm | md', defaultValue: 'md' },
        { name: 'orLabel', type: 'ReactNode', defaultValue: '또는' },
        { name: 'items[].between', type: 'ReactNode', defaultValue: 'orLabel' },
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
