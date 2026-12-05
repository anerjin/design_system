import './blog.css';
import { useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  AutoHeight,
  Avatar,
  AvatarLabel,
  Badge,
  Button,
  Card,
  EmptyState,
  FilterBar,
  Icon,
  Input,
  Modal,
  Pagination,
  Radio,
  RadioGroup,
  type BadgeCategory,
  type IconName,
} from '@neowave/core';
import { scrollBehavior } from '../shared/motion';
import { longDate } from '../shared/time';

type Topic = '디자인' | '개발' | '제품' | '문화' | '인사이트';
type Post = {
  id: string;
  topic: Topic;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  minutes: number;
};

const TOPICS: Topic[] = ['디자인', '개발', '제품', '문화', '인사이트'];
/** 주제마다 분류색 번호 하나 — 고르기 칩의 수 · 글 카드 · 미리보기가 같이 쓴다(개발은 다른 화면과 같은 3) */
const TOPIC_CATEGORY: Record<Topic, BadgeCategory> = {
  디자인: 1,
  문화: 2,
  개발: 3,
  제품: 4,
  인사이트: 5,
};
const TOPIC_ICON: Record<Topic, IconName> = {
  디자인: 'pen-tool',
  개발: 'code-xml',
  제품: 'rocket',
  문화: 'users',
  인사이트: 'chart-line',
};
/** 표지 대신 쓰는 회색조 패턴 — 글마다 다르게 돌아간다 (blog.css) */
const COVERS = [
  'blog-cover--stripes',
  'blog-cover--dots',
  'blog-cover--rings',
  'blog-cover--grid',
  'blog-cover--conic',
  'blog-cover--waves',
  'blog-cover--orbit',
  'blog-cover--zigzag',
  'blog-cover--lattice',
  'blog-cover--bars',
  'blog-cover--mosaic',
  'blog-cover--sunburst',
];
const PER_PAGE = 6;

const posts: Post[] = [
  { id: 'p1', topic: '디자인', title: '회색조만으로 위계를 만드는 법', excerpt: '색을 빼면 위계가 무너질까요? 명도 대비, 굵기, 여백 세 가지로 정보의 순서를 다시 세운 과정을 공유합니다.', author: '김서윤', date: '2026-12-03', minutes: 6 },
  { id: 'p2', topic: '개발', title: '리액트 19로 옮기며 지운 코드 3,000줄', excerpt: 'forwardRef와 useEffect로 버티던 코드를 정리하며 배운 것들. 마이그레이션 순서와 우리가 빠졌던 함정을 정리했습니다.', author: '박준호', date: '2026-12-01', minutes: 9 },
  { id: 'p3', topic: '제품', title: '온보딩 이탈률을 38%에서 21%로', excerpt: '가입 직후 세 단계를 하나로 줄였더니 무엇이 달라졌을까요? 실험 설계부터 결과 해석까지 빠짐없이 담았습니다.', author: '이하은', date: '2026-11-28', minutes: 7 },
  { id: 'p4', topic: '문화', title: '원격 팀의 회의를 절반으로 줄인 문서 습관', excerpt: '회의 대신 문서로 결정하는 팀이 되기까지. 우리가 쓰는 템플릿과 리뷰 규칙, 그리고 솔직한 실패담까지.', author: '최민재', date: '2026-11-26', minutes: 5 },
  { id: 'p5', topic: '디자인', title: '모션은 장식이 아니라 설명이다', excerpt: '진입은 빠르게, 퇴장은 더 빠르게. 인터페이스 애니메이션의 원칙을 실제 컴포넌트 예시로 하나씩 풀어 봅니다.', author: '김서윤', date: '2026-11-24', minutes: 8 },
  { id: 'p6', topic: '인사이트', title: '2026 디자인 시스템 설문 결과 읽기', excerpt: '국내 제품 팀 214곳이 답한 설문에서 눈에 띈 다섯 가지 흐름과, 내년에 팀들이 가장 먼저 바꾸려는 것.', author: '정다인', date: '2026-11-21', minutes: 11 },
  { id: 'p7', topic: '개발', title: '컨테이너 쿼리로 카드 레이아웃 다시 짜기', excerpt: '뷰포트가 아니라 놓인 자리에 반응하는 카드. 미디어 쿼리 40줄이 여섯 줄로 줄어든 이야기입니다.', author: '한지우', date: '2026-11-19', minutes: 6 },
  { id: 'p8', topic: '제품', title: '기능 요청 1,200건을 분류한 방법', excerpt: '고객 요청을 태그 하나로 묶지 않고 해결하려는 일로 나누자 로드맵의 우선순위가 훨씬 선명해졌습니다.', author: '이하은', date: '2026-11-17', minutes: 8 },
  { id: 'p9', topic: '디자인', title: '다크 모드 대비, 숫자로 검증하기', excerpt: '눈으로만 맞춘 다크 테마는 어디서 무너질까요? 대비 측정을 자동화하고 토큰 구조를 다시 짠 기록입니다.', author: '오세린', date: '2026-11-14', minutes: 7 },
  { id: 'p10', topic: '개발', title: '접근성 테스트를 CI에 넣고 생긴 일', excerpt: '스크린 리더 사용자가 보낸 제보 한 통에서 시작한 자동 검사. 잡아낸 버그와 끝내 놓친 버그를 나눕니다.', author: '박준호', date: '2026-11-12', minutes: 10 },
  { id: 'p11', topic: '문화', title: '주니어 디자이너의 첫 90일 가이드', excerpt: '처음 합류한 동료가 덜 헤매도록 만든 온보딩 문서와 짝 리뷰 프로그램을 그대로 공개합니다.', author: '최민재', date: '2026-11-07', minutes: 4 },
  { id: 'p12', topic: '인사이트', title: '모바일 결제 화면 50곳 비교 분석', excerpt: '버튼 위치, 오류 문구, 단계 수. 전환율이 높은 결제 화면들에서 찾은 공통점 일곱 가지를 정리했습니다.', author: '정다인', date: '2026-11-05', minutes: 12 },
  { id: 'p13', topic: '개발', title: '번들 크기를 40% 줄인 아이콘 전략', excerpt: '아이콘 수백 개를 통째로 싣던 방식에서 필요한 것만 등록하는 레지스트리 방식으로 바꾼 과정.', author: '한지우', date: '2026-10-31', minutes: 5 },
  { id: 'p14', topic: '제품', title: '가격 페이지 A/B 테스트에서 배운 것', excerpt: '연간 요금제를 기본으로 보여 주자 생긴 변화와, 아무도 예상하지 못했던 부작용에 대하여.', author: '이하은', date: '2026-10-29', minutes: 6 },
  { id: 'p15', topic: '디자인', title: '아이콘 120개를 하나의 규칙으로', excerpt: '획 두께, 모서리, 여백 격자. 여기저기 흩어져 있던 아이콘을 한 가족으로 묶은 작업 기록입니다.', author: '오세린', date: '2026-10-24', minutes: 5 },
];

const formatDate = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return longDate(new Date(year, month - 1, day).getTime());
};
const coverOf = (post: Post) => COVERS[(Number(post.id.slice(1)) - 1) % COVERS.length];

function Cover({ post }: { post: Post }) {
  return (
    <div className={`blog-cover ${coverOf(post)}`} data-nw-palette="neutral">
      <span className="blog-cover-icon">
        <Icon name={TOPIC_ICON[post.topic]} size={20} />
      </span>
    </div>
  );
}

export function BlogModule() {
  const uid = useId();
  const feedRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  // 첫 화면은 움직이지 않는다. 사용자가 필터·검색·페이지를 바꾼 뒤부터 목록 진입을 재생한다.
  const [touched, setTouched] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [read, setRead] = useState<string[]>([]);

  const term = query.trim().toLowerCase();
  const searched = useMemo(
    () =>
      term
        ? posts.filter((post) =>
            [post.title, post.excerpt, post.author].some((text) => text.toLowerCase().includes(term)),
          )
        : posts,
    [term],
  );
  const filtered = topic ? searched.filter((post) => post.topic === topic) : searched;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const opened = posts.find((post) => post.id === openId) ?? null;
  // 보이는 글이 실제로 바뀔 때만 목록을 새로 마운트한다 — 결과가 같은 타이핑은 다시 움직이지 않는다
  const signature = `${current}:${visible.map((post) => post.id).join(',')}`;

  const replay = () => setTouched(true);
  const chooseTopic = (next: Topic | null) => {
    if (next === topic) return;
    setTopic(next);
    setPage(1);
    replay();
  };
  const changePage = (next: number) => {
    setPage(next);
    replay();
    // 아래쪽 페이지 버튼을 눌렀을 때 새 목록의 처음부터 보이게 한다
    requestAnimationFrame(() => {
      const feed = feedRef.current;
      if (!feed || feed.getBoundingClientRect().top >= 72) return;
      feed.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    });
  };
  const search = (value: string, focus = true) => {
    setQuery(value);
    setPage(1);
    replay();
    if (focus) searchRef.current?.focus();
  };
  const reset = () => {
    setTopic(null);
    setQuery('');
    setPage(1);
    replay();
    searchRef.current?.focus();
  };

  const status = [
    topic ? `${topic} 주제` : '전체 주제',
    term ? `‘${query.trim()}’ 검색 결과 ${filtered.length}개` : `글 ${filtered.length}개`,
    filtered.length > PER_PAGE ? `${current} / ${totalPages} 페이지` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="blog" ref={feedRef}>
      <FilterBar
        search={
            <Input
              ref={searchRef}
              type="search"
              size="sm"
              className="blog-search"
              aria-label="글 검색"
              placeholder="제목·내용·작성자 검색"
              leftIcon={<Icon name="search" size="1em" />}
              rightIcon={
                query && (
                  <Button
                    size="xs"
                    shape="circle"
                    variant="ghost"
                    className="blog-clear"
                    aria-label="검색어 지우기"
                    onClick={() => search('')}
                  >
                    <Icon name="x" size={12} />
                  </Button>
                )
              }
              value={query}
              onChange={(event) => search(event.target.value, false)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  search('');
                }
              }}
            />
        }
      >
        <RadioGroup
          name={`${uid}-topic`}
          value={topic ?? 'all'}
          onChange={(event) => chooseTopic(event.target.value === 'all' ? null : (event.target.value as Topic))}
          aria-label="주제 필터"
        >
          {[null, ...TOPICS].map((item) => {
            const count = item ? searched.filter((post) => post.topic === item).length : searched.length;
            return (
              <Radio
                key={item ?? 'all'}
                variant="chip"
                value={item ?? 'all'}
                aria-label={`${item ?? '전체'} ${count}개`}
                label={
                  <>
                    {item ?? '전체'}
                    <Badge
                      count={count}
                      size="xs"
                      category={item ? TOPIC_CATEGORY[item] : undefined}
                      variant={item ? 'soft' : undefined}
                      aria-hidden="true"
                    />
                  </>
                }
              />
            );
          })}
        </RadioGroup>
      </FilterBar>
      <p className="module-small blog-status" role="status">
        {status}
      </p>
      <AutoHeight>
        {visible.length ? (
          <ul
            key={signature}
            className={touched ? 'blog-grid blog-grid--enter' : 'blog-grid'}
            aria-label="글 목록"
          >
            {visible.map((post, index) => {
              const titleId = `${uid}-${post.id}`;
              const isRead = read.includes(post.id);
              return (
                <li key={post.id} style={{ '--i': index } as CSSProperties}>
                  <Card zoom size="sm" className="blog-card" role="article" aria-labelledby={titleId}>
                    <Card.Figure className="blog-figure" aria-hidden="true">
                      <Cover post={post} />
                    </Card.Figure>
                    <Card.Body className="blog-body">
                      <div className="blog-meta">
                        <Badge size="sm" category={TOPIC_CATEGORY[post.topic]} variant="soft">
                          {post.topic}
                        </Badge>
                        <span className="blog-minutes">
                          <Icon name="clock" size={12} />
                          <span className="nw-sr-only">읽는 시간</span>
                          {post.minutes}분
                        </span>
                      </div>
                      <h3 className="blog-title" id={titleId}>
                        <button
                          type="button"
                          className="blog-title-button"
                          aria-haspopup="dialog"
                          onClick={() => {
                            setOpenId(post.id);
                            setRead((ids) => (ids.includes(post.id) ? ids : [...ids, post.id]));
                          }}
                        >
                          {post.title}
                        </button>
                      </h3>
                      <p className="blog-excerpt">{post.excerpt}</p>
                      <div className="blog-byline">
                        <AvatarLabel
                          avatar={<Avatar size="xs" name={post.author} />}
                          title={post.author}
                          description={<time dateTime={post.date}>{formatDate(post.date)}</time>}
                        />
                        {isRead && (
                          <span className="blog-read">
                            <Icon name="check" size={12} />
                            읽음
                          </span>
                        )}
                      </div>
                    </Card.Body>
                  </Card>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            variant="dashed"
            icon={<Icon name="book-open" size={22} />}
            title="조건에 맞는 글이 없습니다"
            description={term ? '검색어를 줄이거나 다른 주제를 골라 보세요.' : '이 주제에는 아직 글이 없습니다.'}
            actions={
              <Button size="sm" variant="surface" onClick={reset}>
                필터 초기화
              </Button>
            }
          />
        )}
      </AutoHeight>
      {totalPages > 1 && (
        <Pagination
          size="sm"
          currentPage={current}
          totalPages={totalPages}
          onPageChange={changePage}
          aria-label="글 목록 페이지"
        />
      )}
      <Modal
        open={opened !== null}
        onClose={() => setOpenId(null)}
        title={opened?.title}
        footer={
          <Button variant="surface" onClick={() => setOpenId(null)}>
            닫기
          </Button>
        }
      >
        {opened && (
          <div className="blog-preview">
            <div className="blog-preview-cover" aria-hidden="true">
              <Cover post={opened} />
            </div>
            <div className="blog-meta">
              <Badge size="sm" category={TOPIC_CATEGORY[opened.topic]} variant="soft">
                {opened.topic}
              </Badge>
              <span className="blog-minutes">
                <Icon name="clock" size={12} />
                <span className="nw-sr-only">읽는 시간</span>
                {opened.minutes}분
              </span>
            </div>
            <div className="blog-byline">
              <AvatarLabel
                avatar={<Avatar size="xs" name={opened.author} />}
                title={opened.author}
                description={<time dateTime={opened.date}>{formatDate(opened.date)}</time>}
              />
            </div>
            <p>{opened.excerpt}</p>
            <p className="module-note">블로그 피드 예제의 미리보기입니다. 글 전문은 포함되어 있지 않습니다.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
