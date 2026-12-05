import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { HighlightText } from './HighlightText';
import { Input } from './Input';
import { List } from './List';

const PEOPLE = [
  { id: 'a', name: '김하린', email: 'harin.kim@neowave.example' },
  { id: 'b', name: '박서준', email: 'seojun.park@neowave.example' },
  { id: 'c', name: '이도윤', email: 'doyun.lee@neowave.example' },
  { id: 'd', name: 'Kim Minji', email: 'minji@partner.example' },
];

const meta: Meta<typeof HighlightText> = {
  title: 'Data Display/HighlightText',
  component: HighlightText,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '검색어와 겹치는 부분을 <mark>로 강조한다. 대소문자를 가리지 않고 모두 찾으며, 여러 말을 따로 강조할 수 있다.',
      cssClass: 'nw-highlight-text',
      props: [
        { name: 'text', type: 'string', description: '원문' },
        { name: 'query', type: 'string | string[]', description: '찾는 말. 배열이면 각 말을 따로' },
        { name: 'markClassName', type: 'string' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 검색칸에 입력하면 이름과 이메일에서 겹치는 부분이 강조된다 */
export const Default: Story = {
  render: () => {
    const [query, setQuery] = useState('kim');
    const needle = query.trim().toLowerCase();
    const shown = PEOPLE.filter((p) => !needle || `${p.name} ${p.email}`.toLowerCase().includes(needle));
    return (
      <div className="ex-stack" style={{ maxWidth: 360 }}>
        <Input type="search" aria-label="사람 찾기" placeholder="이름이나 이메일" value={query} onChange={(e) => setQuery(e.target.value)} />
        <List
          items={shown.map((p) => ({
            id: p.id,
            content: (
              <span className="ex-stack" style={{ gap: 2 }}>
                <HighlightText text={p.name} query={query} />
                <HighlightText className="ex-caption" text={p.email} query={query} />
              </span>
            ),
          }))}
        />
      </div>
    );
  },
};

/** 배열로 주면 띄어 쓴 말을 각각 강조한다 */
export const Words: Story = {
  render: () => (
    <p style={{ maxWidth: 420 }}>
      <HighlightText
        text="상태 페이지에서 실시간 장애와 점검 일정을 확인할 수 있습니다. 상태 페이지에서 이메일 알림도 구독할 수 있습니다."
        query={'상태 알림'.split(/\s+/)}
      />
    </p>
  ),
};
