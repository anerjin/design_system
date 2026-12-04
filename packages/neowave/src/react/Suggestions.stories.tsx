import { useId, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Suggestions, suggestionId, suggestionsKeyDown, type SuggestionItem } from './Suggestions';
import { Textarea } from './Input';
import { Avatar } from './Avatar';
import { Icon } from './Icon';

const PEOPLE = [
  { key: 'kim', name: '김하늘', title: '디자이너' },
  { key: 'lee', name: '이도윤', title: '프론트엔드 개발자' },
  { key: 'park', name: '박서준', title: '프로덕트 매니저' },
  { key: 'choi', name: '최유나', title: '백엔드 개발자' },
];

const BLOCKS: SuggestionItem[] = [
  { key: 'p', label: '텍스트', description: '일반 문단으로 쓰기', icon: <Icon name="type" size={16} /> },
  { key: 'todo', label: '할 일 목록', description: '체크박스로 진행 관리', icon: <Icon name="square-check" size={16} /> },
  { key: 'quote', label: '인용', description: '인용문 강조', icon: <Icon name="quote" size={16} /> },
  { key: 'code', label: '코드', description: '고정폭 코드 조각', icon: <Icon name="code-xml" size={16} />, disabled: true },
];

const meta: Meta<typeof Suggestions> = {
  title: 'Data Input/Suggestions',
  component: Suggestions,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '입력 필드에 붙는 제안 목록. @멘션, /명령처럼 글을 쓰다가 고른다. 포커스는 필드에 두고 suggestionsKeyDown이 ↑↓·Enter·Tab·Esc를 처리한다.',
      cssClass: 'nw-suggestions',
      props: [
        { name: 'id', type: 'string' },
        { name: 'items', type: 'SuggestionItem[]' },
        { name: 'activeIndex', type: 'number' },
        { name: 'onSelect', type: '(item, index) => void' },
        { name: 'label', type: 'string' },
        { name: 'heading', type: 'ReactNode' },
        { name: 'empty', type: 'ReactNode', defaultValue: '일치하는 항목이 없습니다' },
        { name: 'placement', type: 'bottom | top', defaultValue: 'bottom' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 목록만 — 활성 항목, 고를 수 없는 항목, 아이콘과 설명 */
export const Default: Story = {
  render: () => {
    const [index, setIndex] = useState(0);
    return (
      <div style={{ position: 'relative', width: 300, height: 220 }}>
        <Suggestions
          id="story-blocks"
          label="넣을 블록"
          heading="기본 블록"
          items={BLOCKS}
          activeIndex={index}
          onActiveIndexChange={setIndex}
          onSelect={() => {}}
        />
      </div>
    );
  },
};

/** @를 쓰면 목록이 필드 위에 뜬다. ↑↓로 고르고 Enter·Tab으로 넣고 Esc로 닫는다 */
export const Mention: Story = {
  render: () => {
    const id = useId();
    const [text, setText] = useState('');
    const [mention, setMention] = useState<{ start: number; query: string } | null>(null);
    const [index, setIndex] = useState(0);
    const items: SuggestionItem[] = mention
      ? PEOPLE.filter((person) => person.name.includes(mention.query)).map((person) => ({
          key: person.key,
          label: person.name,
          description: person.title,
          icon: <Avatar size="xs" initials={person.name.slice(0, 1)} />,
        }))
      : [];
    const detect = (value: string, caret: number) => {
      const match = /(^|\s)@([^\s@]{0,20})$/.exec(value.slice(0, caret));
      setMention(match ? { start: caret - match[2].length - 1, query: match[2] } : null);
      setIndex(0);
    };
    const insert = (item: SuggestionItem) => {
      if (!mention) return;
      const name = PEOPLE.find((person) => person.key === item.key)?.name ?? '';
      setText(`${text.slice(0, mention.start)}@${name} ${text.slice(mention.start + 1 + mention.query.length)}`);
      setMention(null);
    };
    const listId = `${id}-people`;
    return (
      <div style={{ position: 'relative', width: 360, paddingTop: 240 }}>
        {mention && (
          <Suggestions
            id={listId}
            label="멘션할 사람"
            heading={mention.query ? `‘${mention.query}’ 찾기` : '이 채널의 멤버'}
            empty="일치하는 멤버가 없습니다"
            placement="top"
            style={{ bottom: 'calc(100% - 232px)', left: 0 }}
            items={items}
            activeIndex={index}
            onActiveIndexChange={setIndex}
            onSelect={insert}
          />
        )}
        <Textarea
          aria-label="메시지"
          placeholder="@로 사람을 부르세요"
          value={text}
          aria-autocomplete="list"
          aria-controls={mention ? listId : undefined}
          aria-activedescendant={mention && items[index] ? suggestionId(listId, items[index].key) : undefined}
          onChange={(event) => {
            setText(event.target.value);
            detect(event.target.value, event.target.selectionStart);
          }}
          onKeyDown={(event) => {
            if (!mention) return;
            suggestionsKeyDown(event, {
              items,
              activeIndex: index,
              onActiveIndexChange: setIndex,
              onSelect: insert,
              onClose: () => setMention(null),
            });
          }}
          onBlur={() => setMention(null)}
          style={{ width: '100%' }}
        />
      </div>
    );
  },
};
