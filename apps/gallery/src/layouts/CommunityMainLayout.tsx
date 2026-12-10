import './community-main.css';
import { useId, useState, type CSSProperties } from 'react';
import { Avatar, AvatarLabel, Badge, Button, DescriptionList, EmptyState, Icon, Join, Link, List, Progress, SectionHeading } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { BOARDS, DAY, LEVELS, ME, activePeople, commentsIn, excerptOf, personOf, queryPosts, rankPosts, type CommunityPost } from './community-data';
import { attend, communityHref, useCommunity } from './community-store';
import {
  CommunityBoardBadge,
  CommunityBoardTitle,
  CommunityCard,
  CommunityCounts,
  CommunityCoverArt,
  CommunityLines,
  CommunityMore,
  CommunityPanel,
  CommunityPollPanel,
  CommunitySite,
} from './community-shared';

/*
 * 커뮤니티 메인 (NW-L-COMMUNITY-MAIN) — 오늘 오간 이야기를 한눈에 보는 첫 화면. 게시판 · 글은 NW-L-COMMUNITY-SUB.
 *   머리: 오늘의 숫자 + 많이 찾는 말 → 대표 글 하나와 셋 → 인기글 순위(오늘 · 이번 주 · 이번 달)
 *   → 게시판별 새 글 여섯 칸   |   옆 칸: 내 활동(출석) · 공지 · 투표 · 이번 주 이웃(좁으면 아래로)
 *   두 칸 아래 전체 폭: 사진 이야기 → 답을 기다리는 질문
 */

type Period = 'day' | 'week' | 'month';
const PERIODS: { value: Period; label: string; span: number }[] = [
  { value: 'day', label: '오늘', span: DAY },
  { value: 'week', label: '이번 주', span: 7 * DAY },
  { value: 'month', label: '이번 달', span: 30 * DAY },
];
const KEYWORDS = ['캠핑', '원룸', '식빵', '달리기', '의자'];
/** 다음 등급까지의 점수 — 출석하면 10점 */
const POINTS = { now: 380, next: 500, attend: 10 };
const STREAK = 5;

export function CommunityMainLayout() {
  const uid = useId();
  const { posts } = useCommunity();
  const now = Date.now();
  const week = rankPosts(posts, 7 * DAY, now);
  // 대표 글 — 이번 주에 뜨거운 글 가운데 그림이 있는 것
  const [lead, ...rest] = week.filter((post) => post.cover);
  const picks = rest.slice(0, 3);
  const shown = new Set([lead, ...picks].map((post) => post?.id));
  const photos = week.filter((post) => post.cover && !shown.has(post.id)).slice(0, 5);
  const fresh = posts.filter((post) => !post.notice && now - post.createdAt < DAY).length;
  const comments = posts.reduce((sum, post) => sum + commentsIn(post.thread), 0);

  return (
    <CommunitySite current="home">
      <div className="community-main">
        <header className="community-main-head">
          <div>
            <h1>오늘 마당에서 오간 이야기</h1>
            <p>
              새 글 {formatNumber(fresh)}개 · 댓글 {formatNumber(comments)}개 · 게시판 {BOARDS.length}곳
            </p>
          </div>
          <nav className="community-main-keywords" aria-label="많이 찾는 말">
            {KEYWORDS.map((word) => (
              <Button key={word} as="a" href={communityHref.list('all', word)} size="xs" variant="surface" leftIcon={<Icon name="search" size={12} />}>
                {word}
              </Button>
            ))}
          </nav>
        </header>

        <div className="community-main-body">
          <div className="community-main-content">
            {lead && <CommunityFeature lead={lead} picks={picks} />}
            <CommunityRanking posts={posts} now={now} />

            <section aria-labelledby={`${uid}-boards`} className="community-main-section">
              <SectionHeading variant="page" size="sm" title="게시판별 새 글" titleProps={{ id: `${uid}-boards` }} />
              <div className="community-main-boards">
                {BOARDS.map((board) => (
                  <CommunityPanel key={board.id} flush title={<CommunityBoardTitle boardId={board.id} />} extra={<CommunityMore href={communityHref.list(board.id)} label={`${board.name} 게시판`} />}>
                    <CommunityLines posts={queryPosts(posts, { scope: board.id }).slice(0, 5)} scope={board.id} label={`${board.name} 새 글`} />
                  </CommunityPanel>
                ))}
              </div>
            </section>
          </div>

          <aside className="community-main-aside" aria-label="내 활동과 소식">
            <CommunityMe posts={posts} />
            <CommunityPanel title="공지" flush>
              <CommunityLines posts={posts.filter((post) => post.notice)} trailing="none" label="공지" />
            </CommunityPanel>
            <CommunityPollPanel />
            <CommunityNeighbors posts={posts} now={now} />
          </aside>
        </div>

        {/* 두 칸 아래는 전체 폭 — 옆 칸이 먼저 끝나도 빈자리가 남지 않는다 */}
        <div className="community-main-more">
          {photos.length > 0 && (
            <section aria-labelledby={`${uid}-photos`} className="community-main-section">
              <SectionHeading variant="page" size="sm" title="사진으로 보는 이야기" titleProps={{ id: `${uid}-photos` }} />
              <ul className="community-main-photos">
                {photos.map((post, index) => (
                  <li key={post.id} style={{ '--i': index } as CSSProperties}>
                    <CommunityCard post={post} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          <CommunityQuestions posts={posts} />
        </div>
      </div>
    </CommunitySite>
  );
}

/* ---- 대표 글 ---------------------------------------------------------------------------- */

function CommunityFeature({ lead, picks }: { lead: CommunityPost; picks: CommunityPost[] }) {
  return (
    <section className="community-main-feature" aria-label="이번 주 대표 글">
      <article className="community-main-lead">
        <CommunityCoverArt post={lead} iconSize={72} />
        {/* 그림 위 글 — 어느 모드에서나 어두운 바탕에 밝은 글 */}
        <div className="community-main-lead-text" data-nw-mode="dark">
          <CommunityBoardBadge boardId={lead.boardId} size="sm" />
          <h2>
            <a href={communityHref.post(lead.id)}>{lead.title}</a>
          </h2>
          <p>{excerptOf(lead.body)}</p>
          <span className="community-main-lead-meta">
            {personOf(lead.authorId).name}
            <CommunityCounts post={lead} />
          </span>
        </div>
      </article>
      <ul className="community-main-picks">
        {picks.map((post) => (
          <li key={post.id}>
            <article className="community-main-pick">
              <div className="community-main-pick-cover">
                <CommunityCoverArt post={post} />
              </div>
              <div className="community-main-pick-text">
                <CommunityBoardBadge boardId={post.boardId} />
                <h3>
                  <a href={communityHref.post(post.id)}>{post.title}</a>
                </h3>
                <CommunityCounts post={post} views={false} />
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---- 인기글 순위 ------------------------------------------------------------------------- */

function CommunityRanking({ posts, now }: { posts: CommunityPost[]; now: number }) {
  const [period, setPeriod] = useState<Period>('day');
  const [message, announce] = useAnnouncer();
  const top = rankPosts(posts, PERIODS.find((item) => item.value === period)!.span, now).slice(0, 10);
  const half = Math.ceil(top.length / 2);
  return (
    <CommunityPanel
      flush
      title="인기글"
      extra={
        <Join segmented className="community-main-period" role="group" aria-label="인기글 기간">
          {PERIODS.map((item) => (
            <Button
              key={item.value}
              size="xs"
              aria-pressed={period === item.value}
              onClick={() => {
                setPeriod(item.value);
                announce(`${item.label} 인기글`);
              }}
            >
              {item.label}
            </Button>
          ))}
        </Join>
      }
    >
      {/* key — 기간을 바꾸면 줄이 다시 떠오른다 */}
      <div key={period} className="community-main-ranking">
        <CommunityLines posts={top.slice(0, half)} rankFrom={1} trailing="board" label={`인기글 1위부터 ${half}위`} />
        {top.length > half && <CommunityLines posts={top.slice(half)} rankFrom={half + 1} trailing="board" label={`인기글 ${half + 1}위부터 ${top.length}위`} />}
      </div>
      <LiveRegion message={message} />
    </CommunityPanel>
  );
}

/* ---- 답을 기다리는 질문 -------------------------------------------------------------------- */

function CommunityQuestions({ posts }: { posts: CommunityPost[] }) {
  const waiting = queryPosts(posts, { scope: 'ask' }).filter((post) => !post.solved);
  return (
    <CommunityPanel flush={waiting.length > 0} title="답을 기다리는 질문" extra={<CommunityMore href={communityHref.list('ask')} label="질문 게시판" />}>
      {waiting.length ? (
        <List
          variant="plain"
          className="community-main-questions"
          aria-label="답을 기다리는 질문"
          items={waiting.slice(0, 3).map((post) => ({
            id: String(post.id),
            content: (
              <Link href={communityHref.post(post.id, 'ask')} hoverOnly>
                {post.title}
              </Link>
            ),
            description: excerptOf(post.body),
            trailing: (
              <Button as="a" href={communityHref.post(post.id, 'ask')} size="sm" variant="surface" aria-label={`${post.title} — 답변하기`}>
                답변하기
              </Button>
            ),
          }))}
        />
      ) : (
        <EmptyState size="sm" icon={<Icon name="circle-check" />} title="모든 질문이 풀렸어요" description="새 질문이 올라오면 여기에 보여요." />
      )}
    </CommunityPanel>
  );
}

/* ---- 옆 칸 ------------------------------------------------------------------------------ */

function CommunityMe({ posts }: { posts: CommunityPost[] }) {
  const { attended, saved } = useCommunity();
  const [message, announce] = useAnnouncer();
  const mine = posts.filter((post) => post.authorId === ME.id);
  const written = activePeople(posts, Infinity).find((entry) => entry.person.id === ME.id)?.comments ?? 0;
  const points = POINTS.now + (attended ? POINTS.attend : 0);
  return (
    <CommunityPanel
      title="내 활동"
      extra={
        <Badge size="sm" variant="soft" className="community-main-level">
          {LEVELS[ME.level]}
        </Badge>
      }
    >
      <div className="community-main-me">
        <AvatarLabel avatar={<Avatar size="sm" initials={ME.initials} color="primary" alt="" />} title={`${ME.name} 님`} description={`${LEVELS[ME.level + 1]}까지 ${POINTS.next - points}점 남았어요`} />
        <Progress size="sm" value={points} max={POINTS.next} aria-label={`${LEVELS[ME.level + 1]} 등급까지 ${POINTS.next}점 가운데 ${points}점`} />
        <DescriptionList
          layout="grid"
          columns={3}
          variant="tiles"
          size="sm"
          items={[
            { label: '쓴 글', value: mine.length },
            { label: '댓글', value: written },
            { label: '받은 공감', value: formatNumber(mine.reduce((sum, post) => sum + post.likes, 0)) },
          ]}
        />
        <Button
          size="sm"
          color={attended ? undefined : 'primary'}
          variant={attended ? 'surface' : undefined}
          aria-disabled={attended || undefined}
          leftIcon={<Icon name={attended ? 'check' : 'calendar'} size={16} />}
          onClick={() => {
            if (attended) return;
            attend();
            announce(`출석했어요. ${POINTS.attend}점을 받았어요.`);
          }}
        >
          {attended ? `${STREAK + 1}일째 출석했어요` : '오늘 출석하기'}
        </Button>
        <div className="community-main-me-links">
          <Link href={communityHref.list('mine')} hoverOnly>
            내가 쓴 글
          </Link>
          <Link href={communityHref.list('saved')} hoverOnly>
            저장한 글 {saved.length}
          </Link>
        </div>
      </div>
      <LiveRegion message={message} />
    </CommunityPanel>
  );
}

function CommunityNeighbors({ posts, now }: { posts: CommunityPost[]; now: number }) {
  return (
    <CommunityPanel title="이번 주 이웃" flush>
      <List
        variant="plain"
        size="sm"
        aria-label="이번 주에 활발한 이웃"
        items={activePeople(posts, 7 * DAY, now)
          .slice(0, 5)
          .map(({ person, posts: wrote, comments }) => ({
            id: person.id,
            leading: <Avatar size="xs" initials={person.initials} color={person.id === ME.id ? 'primary' : 'neutral'} alt="" />,
            content: person.name,
            description: `글 ${wrote} · 댓글 ${comments}`,
            trailing: (
              <Badge size="xs" variant="outline">
                {LEVELS[person.level]}
              </Badge>
            ),
          }))}
      />
    </CommunityPanel>
  );
}
