import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AutoHeight } from './AutoHeight';
import { Button } from './Button';

const meta: Meta<typeof AutoHeight> = {
  title: 'Effects/AutoHeight',
  component: AutoHeight,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '내용이 바뀌면 높이가 부드럽게 따라가는 상자. 높이가 움직이는 동안에만 넘치는 부분을 자르고, reduced motion이면 바로 바뀐다.',
      cssClass: 'nw-auto-height',
      props: [
        { name: 'children', type: 'ReactNode', description: '높이를 따라갈 내용' },
        { name: '...props', type: 'HTMLAttributes<HTMLDivElement>', description: '바깥 상자에 그대로 전달' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 짧은 내용과 긴 내용을 바꿔 본다 */
export const Default: Story = {
  render: function DefaultStory() {
    const [long, setLong] = useState(false);
    return (
      <div className="ex-stack ex-gap-3 ex-max-md">
        <Button size="sm" variant="surface" onClick={() => setLong((v) => !v)} style={{ alignSelf: 'flex-start' }}>
          {long ? '접기' : '더 보기'}
        </Button>
        <AutoHeight className="ex-card">
          <p className="ex-text-sm">NEOWAVE는 흰색과 검은색 사이의 회색만으로 만든 디자인 시스템입니다.</p>
          {long && (
            <>
              <p className="ex-text-sm" style={{ marginTop: '12px' }}>
                모든 컴포넌트에는 다듬어진 모션이 들어 있습니다. 진입은 ease-out, 퇴장은 더 빠르게, 스프링은 transform에만 씁니다.
              </p>
              <p className="ex-text-sm" style={{ marginTop: '12px' }}>
                reduced motion에서는 이동이 사라지고 투명도와 색 변화만 남습니다.
              </p>
            </>
          )}
        </AutoHeight>
      </div>
    );
  },
};

/** 항목이 늘고 줄 때 목록 높이가 따라간다 */
export const GrowingList: Story = {
  render: function GrowingListStory() {
    const [items, setItems] = useState(['디자인 토큰 정리']);
    return (
      <div className="ex-stack ex-gap-3 ex-max-sm">
        <div className="ex-row">
          <Button size="sm" onClick={() => setItems((list) => [...list, `할 일 ${list.length + 1}`])}>
            추가
          </Button>
          <Button size="sm" variant="surface" onClick={() => setItems((list) => list.slice(0, -1))} disabled={items.length === 0}>
            삭제
          </Button>
        </div>
        <AutoHeight className="ex-box">
          <ul className="ex-stack ex-gap-2">
            {items.map((label) => (
              <li key={label} className="ex-card ex-p-3 ex-text-sm">
                {label}
              </li>
            ))}
            {items.length === 0 && <li className="ex-note">할 일이 없습니다</li>}
          </ul>
        </AutoHeight>
      </div>
    );
  },
};
