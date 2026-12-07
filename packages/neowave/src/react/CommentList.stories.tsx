import { useRef, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CommentList } from './CommentList';
import { Comment } from './Comment';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

const meta: Meta<typeof CommentList> = {
  title: 'Data Display/CommentList',
  component: CommentList,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        'Comment를 줄로 늘어놓는 목록. 줄 간격(size) · 구분선(divided) · 빈 상태(empty)를 맡고, 지운 줄은 흐려지며 높이째 접힌다(CommentList.Item leaving). 새 줄은 살짝 떠오른다. 답글은 Comment의 replies에 작은 CommentList를 넣는다.',
      cssClass: 'nw-comment-list',
      props: [
        { name: 'divided', type: 'boolean', defaultValue: 'false', description: '줄 사이 구분선 — 간격이 선 위아래로 나뉜다' },
        { name: 'size', type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: '줄 간격 0.75 · 1.125 · 1.25rem (sm = 답글)' },
        { name: 'empty', type: 'ReactNode', description: '줄이 없을 때 목록 대신(EmptyState)' },
        {
          name: 'CommentList.Item leaving',
          type: 'boolean',
          defaultValue: 'false',
          description: '지우는 중 — 흐려지며 높이 · 간격과 함께 접힌다. 다 접힌 뒤 목록에서 뺀다',
        },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const PEOPLE = [
  { id: 'c1', name: '김서준', text: '정리 감사합니다. 두 번째 표가 특히 도움이 됐어요.', time: '3분 전' },
  { id: 'c2', name: '이하은', text: '다음 편도 기대할게요!', time: '12분 전' },
  { id: 'c3', name: '박지호', text: '예제 코드가 지금 버전에서도 동작하는지 궁금해요.', time: '1시간 전' },
];

const row = (person: (typeof PEOPLE)[number], actions?: ReactNode, replies?: ReactNode) => (
  <Comment avatar={<Avatar size="sm" initials={person.name.slice(1)} />} author={person.name} time={person.time} actions={actions} replies={replies}>
    {person.text}
  </Comment>
);

/** 기본 — 줄 사이 간격만 */
export const Default: Story = {
  render: () => (
    <div className="ex-max-md">
      <CommentList aria-label="댓글 3개">
        {PEOPLE.map((person) => (
          <CommentList.Item key={person.id}>{row(person)}</CommentList.Item>
        ))}
      </CommentList>
    </div>
  ),
};

/** 구분선 — 게시판 · 글 아래 댓글처럼 줄마다 선으로 나눈다 */
export const Divided: Story = {
  render: () => (
    <div className="ex-max-md">
      <CommentList divided size="lg" aria-label="댓글 3개">
        {PEOPLE.map((person) => (
          <CommentList.Item key={person.id}>{row(person)}</CommentList.Item>
        ))}
      </CommentList>
    </div>
  ),
};

/** 답글 — Comment의 replies에 작은 목록(size sm) */
export const Replies: Story = {
  render: () => (
    <div className="ex-max-md">
      <CommentList divided aria-label="댓글 1개">
        <CommentList.Item>
          {row(
            PEOPLE[2],
            undefined,
            <CommentList size="sm" aria-label="답글 2개">
              <CommentList.Item>{row({ ...PEOPLE[0], text: '네, 4.2에서 확인했어요.' })}</CommentList.Item>
              <CommentList.Item>{row({ ...PEOPLE[1], text: '저도 잘 돌아가요.' })}</CommentList.Item>
            </CommentList>,
          )}
        </CommentList.Item>
      </CommentList>
    </div>
  ),
};

/** 지우기 · 빈 상태 — 지운 줄은 흐려지며 접히고, 다 지우면 empty가 대신한다 */
export const Removing: Story = {
  render: function RemovingStory() {
    const [list, setList] = useState(PEOPLE);
    const [leaving, setLeaving] = useState<string[]>([]);
    const timers = useRef<number[]>([]);
    const remove = (id: string) => {
      setLeaving((ids) => [...ids, id]);
      timers.current.push(
        window.setTimeout(() => {
          setList((items) => items.filter((item) => item.id !== id));
          setLeaving((ids) => ids.filter((value) => value !== id));
        }, 300),
      );
    };
    return (
      <div className="ex-stack ex-gap-3 ex-max-md">
        <CommentList
          divided
          aria-label={`댓글 ${list.length}개`}
          empty={
            <EmptyState variant="dashed" size="sm" icon={<Icon name="message-circle" />} title="아직 댓글이 없어요" description="첫 댓글을 남겨 주세요." />
          }
        >
          {list.map((person) => (
            <CommentList.Item key={person.id} leaving={leaving.includes(person.id)}>
              {row(
                person,
                <Button variant="ghost" size="xs" color="error" leftIcon={<Icon name="trash-2" size={14} />} onClick={() => remove(person.id)}>
                  삭제
                </Button>,
              )}
            </CommentList.Item>
          ))}
        </CommentList>
        {list.length < PEOPLE.length && (
          <Button size="sm" variant="surface" onClick={() => setList(PEOPLE)} style={{ alignSelf: 'flex-start' }}>
            되돌리기
          </Button>
        )}
      </div>
    );
  },
};

/** 좁게 — 패널 · 카드 안처럼 간격을 줄인다 */
export const Compact: Story = {
  render: () => (
    <div className="ex-max-sm">
      <CommentList size="sm" aria-label="댓글 3개">
        {PEOPLE.map((person) => (
          <CommentList.Item key={person.id}>
            <Comment size="sm" avatar={<Avatar size="xs" initials={person.name.slice(1)} />} author={person.name} time={person.time}>
              {person.text}
            </Comment>
          </CommentList.Item>
        ))}
      </CommentList>
    </div>
  ),
};
