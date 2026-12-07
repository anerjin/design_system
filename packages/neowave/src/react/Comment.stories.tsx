import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Comment } from './Comment';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Button } from './Button';
import { Composer } from './Composer';
import { Icon } from './Icon';

const meta: Meta<typeof Comment> = {
  title: 'Data Display/Comment',
  component: Comment,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '댓글 하나 — 아바타·이름(+배지)·시각·본문·동작 줄·답글. 모양만 맡고 좋아요·수정·삭제 상태는 화면이 갖는다. 본문은 줄바꿈을 지키고, 답글은 왼쪽 선 뒤에 들여 놓인다. 방금 단 댓글(fresh)은 튀어 나오며 바탕이 잠깐 밝아진다. 말풍선(bubble) · 카드(card) 모양과, 주소로 찾아온 · 고정한 댓글 강조(highlighted)가 있다.',
      cssClass: 'nw-comment',
      props: [
        { name: 'author', type: 'ReactNode', description: '쓴 사람 이름' },
        { name: 'avatar', type: 'ReactNode', description: 'Avatar. 없으면 한 열' },
        { name: 'badges', type: 'ReactNode', description: '이름 옆 Badge(글쓴이·나)' },
        { name: 'time', type: 'ReactNode', description: '"3분 전" 같은 문구' },
        { name: 'dateTime', type: 'string', description: 'ISO 시각 — 있으면 <time dateTime>' },
        { name: 'extra', type: 'ReactNode', description: '머리 오른쪽 끝(더보기 메뉴)' },
        { name: 'actions', type: 'ReactNode', description: '본문 아래 버튼 줄' },
        { name: 'replies', type: 'ReactNode', description: '답글 목록' },
        { name: 'fresh', type: 'boolean', description: '방금 단 댓글 — 튀어 나오며 강조' },
        { name: 'muted', type: 'boolean', description: '비밀·삭제 안내처럼 본문을 흐리게' },
        { name: 'size', type: 'sm | md', defaultValue: 'md' },
        { name: 'variant', type: 'plain | bubble | card', defaultValue: 'plain', description: 'bubble = 이름 · 본문이 옅은 말풍선에, card = 머리 띠가 있는 테두리 상자' },
        { name: 'highlighted', type: 'boolean', description: '주소로 찾아온 · 고정한 댓글 — 선택색으로 계속 강조' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

interface Note {
  id: string;
  name: string;
  text: string;
  time: string;
  likes: number;
  liked?: boolean;
  author?: boolean;
  mine?: boolean;
  fresh?: boolean;
}

const START: Note[] = [
  {
    id: 'a',
    name: '박서준',
    text: '토큰 이름을 역할로 바꾼 이유가 궁금했는데 바로 이해됐어요.\n다크 모드 대비 표도 올려 주실 수 있나요?',
    time: '2시간 전',
    likes: 4,
  },
  { id: 'b', name: '김하린', text: '다음 글에서 대비 표까지 정리해 볼게요!', time: '1시간 전', likes: 2, author: true },
];

/** 댓글 목록 — 좋아요를 누르고, 아래 칸에 쓰고 Ctrl+Enter로 달면 새 댓글이 튀어 나온다 */
export const Default: Story = {
  render: () => {
    const [notes, setNotes] = useState(START);
    const like = (id: string) =>
      setNotes((list) =>
        list.map((note) =>
          note.id === id ? { ...note, liked: !note.liked, likes: note.likes + (note.liked ? -1 : 1), fresh: false } : note,
        ),
      );
    return (
      <div className="ex-stack" style={{ maxWidth: 560, gap: 20 }}>
        {notes.map((note) => (
          <Comment
            key={note.id}
            fresh={note.fresh}
            avatar={<Avatar size="sm" name={note.name} initials={note.name.slice(1)} color={note.mine ? 'primary' : 'neutral'} />}
            author={note.name}
            badges={
              <>
                {note.author && (
                  <Badge size="xs" variant="soft">
                    글쓴이
                  </Badge>
                )}
                {note.mine && (
                  <Badge size="xs" variant="outline">
                    나
                  </Badge>
                )}
              </>
            }
            time={note.time}
            actions={
              <>
                <Button
                  variant="ghost"
                  size="xs"
                  pressed={!!note.liked}
                  leftIcon={<Icon name="heart" size={14} />}
                  aria-label={`${note.name} 님 댓글 좋아요 ${note.likes}개`}
                  onClick={() => like(note.id)}
                >
                  {note.likes}
                </Button>
                <Button variant="ghost" size="xs" leftIcon={<Icon name="message-circle" size={14} />}>
                  답글
                </Button>
              </>
            }
          >
            {note.text}
          </Comment>
        ))}
        <Composer
          aria-label="댓글"
          placeholder="댓글을 남겨 주세요"
          submitKey="mod-enter"
          submitLabel="등록"
          onSubmit={(text) =>
            setNotes((list) => [
              ...list.map((note) => ({ ...note, fresh: false })),
              { id: String(Date.now()), name: '이지은', text, time: '방금 전', likes: 0, mine: true, fresh: true },
            ])
          }
        />
      </div>
    );
  },
};

/** 답글과 안내 — 답글은 왼쪽 선 뒤에, 비밀·삭제 댓글은 muted로 흐리게 */
export const Replies: Story = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <Comment
        avatar={<Avatar size="sm" name="정민서" initials="민서" />}
        author="정민서"
        time="어제"
        dateTime="2026-12-04T20:10:00+09:00"
        actions={
          <Button variant="ghost" size="xs" leftIcon={<Icon name="message-circle" size={14} />}>
            답글
          </Button>
        }
        replies={
          <>
            <Comment
              avatar={<Avatar size="xs" name="김하린" initials="하린" />}
              author="김하린"
              badges={
                <Badge size="xs" variant="soft">
                  글쓴이
                </Badge>
              }
              time="어제"
            >
              네, 첨부한 파일 3쪽에 있어요.
            </Comment>
            <Comment avatar={<Avatar size="xs" name="익명" initials="?" />} author="익명" time="오늘" muted>
              비밀 댓글입니다.
            </Comment>
          </>
        }
      >
        발표 자료의 색 대비 표는 어디서 볼 수 있나요?
      </Comment>
    </div>
  ),
};

/** 작게 — 카드·사이드 패널 안 */
export const Small: Story = {
  render: () => (
    <div className="ex-stack" style={{ maxWidth: 320, gap: 12 }}>
      <Comment size="sm" avatar={<Avatar size="xs" name="오세훈" initials="세훈" />} author="오세훈" time="5분 전">
        이 카드 이번 주에 끝낼 수 있을까요?
      </Comment>
      <Comment size="sm" avatar={<Avatar size="xs" name="윤채원" initials="채원" />} author="윤채원" time="방금 전">
        금요일 오전까지 올릴게요.
      </Comment>
    </div>
  ),
};

/** 말풍선 — 이름과 본문이 글 길이만큼의 옅은 상자에. 소셜 · 모바일 댓글 */
export const Bubble: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-md">
      <Comment
        variant="bubble"
        avatar={<Avatar size="2xs" initials="서준" />}
        author="박서준"
        time="12분"
        actions={
          <>
            <Button variant="ghost" size="xs">
              좋아요
            </Button>
            <Button variant="ghost" size="xs">
              답글
            </Button>
          </>
        }
        replies={
          <Comment variant="bubble" size="sm" avatar={<Avatar size="2xs" initials="하린" />} author="김하린" badges={<Badge size="xs" variant="soft">글쓴이</Badge>} time="5분">
            감사합니다 🙌
          </Comment>
        }
      >
        사진 색감이 정말 좋네요. 어디서 찍으셨어요?
      </Comment>
      <Comment variant="bubble" avatar={<Avatar size="2xs" initials="도윤" />} author="이도윤" time="3분">
        저도 다음 주에 가 보려고요!
      </Comment>
    </div>
  ),
};

/** 카드 — 이름 띠가 있는 테두리 상자. 코드 리뷰 · 이슈 토론처럼 긴 글이 오갈 때 */
export const Card: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-lg">
      <Comment
        variant="card"
        avatar={<Avatar size="xs" initials="하린" />}
        author="김하린"
        badges={<Badge size="xs" variant="outline">작성자</Badge>}
        time="어제"
        dateTime="2026-12-06T15:20:00+09:00"
        extra={
          <Button variant="ghost" size="xs" shape="square" aria-label="댓글 더보기">
            <Icon name="ellipsis" size={14} />
          </Button>
        }
      >
        {`버튼 높이를 토큰으로 바꿨어요.
sm · md · lg가 입력칸과 같은 높이가 되니 한 줄에 둘 때 맞습니다.`}
      </Comment>
      <Comment variant="card" avatar={<Avatar size="xs" initials="서준" />} author="박서준" time="3시간 전">
        확인했어요. 다크 모드 대비만 한 번 더 봐 주세요.
      </Comment>
    </div>
  ),
};

/** 강조 — 알림 · 주소로 찾아온 댓글이나 고정한 댓글. 세 모양 모두 선택색으로 */
export const Highlighted: Story = {
  render: function HighlightedStory() {
    const [on, setOn] = useState(true);
    return (
      <div className="ex-stack ex-gap-4 ex-max-md">
        <Button size="sm" variant="surface" pressed={on} onClick={() => setOn((v) => !v)} style={{ alignSelf: 'flex-start' }}>
          {on ? '강조 끄기' : '강조 켜기'}
        </Button>
        <Comment highlighted={on} avatar={<Avatar size="xs" initials="도윤" />} author="이도윤" badges={<Badge size="xs" variant="soft">고정</Badge>} time="2일 전">
          공지: 12월 배포는 9일 오후 2시예요.
        </Comment>
        <Comment highlighted={on} variant="bubble" avatar={<Avatar size="2xs" initials="서준" />} author="박서준" time="1시간">
          이 댓글로 바로 왔어요(알림에서).
        </Comment>
        <Comment highlighted={on} variant="card" avatar={<Avatar size="xs" initials="하린" />} author="김하린" time="방금">
          리뷰 요청한 줄은 여기예요.
        </Comment>
      </div>
    );
  },
};
