import './mb-feed.css';
import { useEffect, useRef, useState } from 'react';
import { AppBar, EmptyState, Icon, type DockItem } from '@neowave/core';
import { ProfileCardModule, type ProfileTile, type SocialProfile } from '../modules/ProfileCardModule';
import { SocialPostModule } from '../modules/SocialPostModule';
import {
  MY_PROFILE,
  SOCIAL_ME,
  feedPosts,
  newerPosts,
  olderPosts,
  personOf,
  postOfTile,
  profileOf,
  tileOfPost,
  type SocialPost,
} from '../modules/socialData';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { scrollBehavior } from '../shared/motion';
import { notify } from '../shared/toast';
import { demoActivity, type FeedActivity } from './mb-feed-data';
import {
  EMPTY_DRAFT,
  FeedActivityList,
  FeedCompose,
  FeedExplore,
  FeedHome,
  FeedShareBar,
  type FeedDraft,
  type OlderState,
} from './mb-feed-pages';
import { profileSections } from './mb-profile-pages';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';

/**
 * NW-MB-FEED — 피드. 탭바(홈 · 탐색 · 새 글 · 알림), 게시물 → 댓글 · 글쓴이 프로필(push), 새 글 쓰기.
 * 첫 로딩 뼈대, "새 게시물 n개" 알약, 이전 게시물 더 보기(처음 한 번은 실패 → 다시 시도), 검색 빈 결과, 올리는 중 진행 막대.
 * 게시물 · 프로필은 소셜 피드 · 프로필 카드 모듈을 그대로 쓴다. 아무것도 보내지 않는다.
 */

type Tab = 'home' | 'explore' | 'activity';
type Page =
  | { kind: 'root' }
  | { kind: 'post'; id: string; focus?: boolean }
  | { kind: 'profile'; personId: string }
  | { kind: 'compose' };

/** core AppBar에 넘길 값 */
interface BarSpec {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  large?: boolean;
}

const TAB_TITLE: Record<Tab, string> = { home: '피드', explore: '탐색', activity: '알림' };

export function FeedScreen() {
  const [now] = useState(() => Date.now());
  const stack = useMobileStack<Page>({ kind: 'root' });
  const page = stack.top;
  const [tab, setTab] = useState<Tab>('home');
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  /** 프로필 격자에서 연 게시물(피드에 없는 것) */
  const [extra, setExtra] = useState<SocialPost[]>([]);
  const [newer, setNewer] = useState<SocialPost[]>([]);
  const [loadingNewer, setLoadingNewer] = useState(false);
  const [older, setOlder] = useState<OlderState>('idle');
  const olderTries = useRef(0);
  const [following, setFollowing] = useState<Record<string, boolean>>({ seoyeon: true, hayoon: true, minjun: true, jieun: true, serin: true });
  const [activity, setActivity] = useState<FeedActivity[]>(() => demoActivity(now));
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('all');
  const [draft, setDraft] = useState<FeedDraft>(EMPTY_DRAFT);
  const [showErrors, setShowErrors] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const [announcement, announce] = useAnnouncer();

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  };
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  // 첫 로딩 → 잠시 뒤 새 게시물이 올라왔다는 알약
  useEffect(() => {
    const load = window.setTimeout(() => {
      setPosts(feedPosts(now));
      setLoading(false);
    }, 900);
    const arrive = window.setTimeout(() => setNewer(newerPosts(Date.now())), 5000);
    return () => {
      window.clearTimeout(load);
      window.clearTimeout(arrive);
    };
  }, [now]);

  const all = [...posts, ...extra];
  const findPost = (id: string) => all.find((post) => post.id === id);
  const updatePost = (next: SocialPost) => {
    const swap = (list: SocialPost[]) => list.map((post) => (post.id === next.id ? next : post));
    setPosts(swap);
    setExtra(swap);
  };

  const switchTab = (next: Tab) => {
    if (next === tab && stack.depth === 1) {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      return;
    }
    setTab(next);
    stack.reset({ kind: 'root' });
  };

  const loadNewer = () => {
    if (loadingNewer) return;
    setLoadingNewer(true);
    later(600, () => {
      setPosts((list) => [...newer, ...list]);
      announce(`새 게시물 ${newer.length}개를 불러왔어요.`);
      setNewer([]);
      setLoadingNewer(false);
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });
  };

  const loadOlder = () => {
    if (older === 'loading') return;
    setOlder('loading');
    later(800, () => {
      olderTries.current += 1;
      // 데모: 처음 한 번은 연결이 끊긴다
      if (olderTries.current === 1) {
        setOlder('error');
        announce('이전 게시물을 불러오지 못했어요.');
        return;
      }
      const added = olderPosts(now);
      setPosts((list) => [...list, ...added]);
      setOlder('done');
      announce(`이전 게시물 ${added.length}개를 더 불러왔어요.`);
    });
  };

  const follow = (personId: string, next: boolean) => {
    setFollowing((current) => ({ ...current, [personId]: next }));
    const { name } = personOf(personId);
    announce(next ? `이제 ${name}님을 팔로우해요.` : `${name}님 팔로우를 취소했어요.`);
  };

  /** 프로필 격자 칸 → 피드에 있는 게시물이면 그것, 아니면 칸으로 게시물을 만들어 둔다 */
  const openTile = (profile: SocialProfile, tile: ProfileTile) => {
    const known = findPost(tile.id) ?? findPost(`${profile.person.id}-${tile.id}`);
    if (known) {
      stack.push({ kind: 'post', id: known.id });
      return;
    }
    const made = postOfTile(tile, profile, now);
    setExtra((list) => [...list, made]);
    stack.push({ kind: 'post', id: made.id });
  };

  const openActivity = (item: FeedActivity) => {
    setActivity((list) => list.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)));
    const tile = MY_PROFILE.posts.find((entry) => entry.id === item.tileId);
    if (tile) openTile(MY_PROFILE, tile);
  };

  const share = () => {
    if (progress !== null) return;
    if (!draft.caption.trim() || !draft.art) {
      setShowErrors(true);
      announce(!draft.art ? '사진을 하나 골라 주세요.' : '내용을 적어 주세요.');
      return;
    }
    const art = draft.art;
    setProgress(8);
    const step = (value: number) => {
      if (value < 100) {
        setProgress(value);
        later(140, () => step(Math.min(100, value + 13 + Math.round(Math.random() * 10))));
        return;
      }
      setProgress(100);
      later(220, () => {
        const post: SocialPost = {
          id: newId('post'),
          author: SOCIAL_ME,
          place: draft.place.trim() || undefined,
          at: Date.now(),
          caption: draft.caption.trim(),
          art,
          alt: '내가 올린 사진',
          likes: 0,
          liked: false,
          saved: false,
          likers: [],
          comments: [],
          url: `${MY_PROFILE.url}/${Date.now().toString(36)}`,
        };
        setPosts((list) => [post, ...list]);
        setDraft(EMPTY_DRAFT);
        setShowErrors(false);
        setProgress(null);
        setTab('home');
        stack.reset({ kind: 'root' });
        notify.success('게시물을 올렸어요', { title: '공유 완료' });
      });
    };
    step(8);
  };

  /* ---- 화면마다 머리 ---- */
  const postPage = page.kind === 'post' ? findPost(page.id) : undefined;
  const person = page.kind === 'profile' ? personOf(page.personId) : undefined;
  // 머리(core AppBar) — 탭 첫 화면은 큰 제목, 넘어간 화면은 뒤로
  const bar: BarSpec =
    page.kind === 'post'
      ? { title: '게시물', subtitle: postPage?.author.name, onBack: stack.pop }
      : page.kind === 'profile'
        ? { title: person?.handle ?? '프로필', subtitle: person?.name, onBack: stack.pop }
        : page.kind === 'compose'
          ? { title: '새 게시물', onBack: stack.pop }
          : { title: TAB_TITLE[tab], large: true };

  const unread = activity.filter((item) => !item.read).length;
  const tabBar: DockItem[] | undefined =
    stack.depth > 1
      ? undefined
      : [
          { id: 'home', icon: <Icon name="house" size="1em" />, label: '홈', active: tab === 'home', onClick: () => switchTab('home') },
          { id: 'explore', icon: <Icon name="search" size="1em" />, label: '탐색', active: tab === 'explore', onClick: () => switchTab('explore') },
          { id: 'compose', icon: <Icon name="plus" size="1em" />, label: '새 글', primary: true, onClick: () => stack.push({ kind: 'compose' }) },
          {
            id: 'activity',
            icon: <Icon name="bell" size="1em" />,
            label: '알림',
            active: tab === 'activity',
            badge: unread > 0 ? unread : undefined,
            badgeLabel: unread > 0 ? `새 알림 ${unread}개` : undefined,
            onClick: () => switchTab('activity'),
          },
        ];

  const renderPage = () => {
    if (page.kind === 'post') {
      if (!postPage)
        return (
          <MobileBody>
            <MobileSection>
              <EmptyState icon={<Icon name="image" />} title="게시물을 찾을 수 없어요" description="삭제되었거나 볼 수 없는 게시물이에요." />
            </MobileSection>
          </MobileBody>
        );
      return (
        <MobileBody>
          <MobileSection box="flush" aria-label={`${postPage.author.name}님의 게시물`}>
            <SocialPostModule
              key={postPage.id}
              variant="flush"
              post={postPage}
              onPostChange={updatePost}
              defaultExpanded
              autoFocusComment={page.focus}
              onOpenAuthor={() => stack.push({ kind: 'profile', personId: postPage.author.id })}
            />
          </MobileSection>
        </MobileBody>
      );
    }
    if (page.kind === 'profile' && person) {
      const mine = person.id === SOCIAL_ME.id;
      // 내 프로필이면 방금 올린 글도 격자 앞에
      const minePosts = mine ? posts.filter((post) => post.author.id === SOCIAL_ME.id) : [];
      const base = profileOf(person, all);
      const profile: SocialProfile = mine
        ? { ...base, posts: [...minePosts.map(tileOfPost), ...base.posts], stats: { ...base.stats, posts: base.stats.posts + minePosts.length } }
        : base;
      return (
        <ProfileCardModule
          key={person.id}
          variant="page"
          profile={profile}
          following={mine ? undefined : Boolean(following[person.id])}
          onFollowingChange={mine ? undefined : (next) => follow(person.id, next)}
          actions={mine ? null : undefined}
          onOpenTile={(tile) => openTile(profile, tile)}
          layout={profileSections}
        />
      );
    }
    if (page.kind === 'compose') {
      return <FeedCompose draft={draft} onChange={setDraft} showErrors={showErrors} disabled={progress !== null} />;
    }
    if (tab === 'explore') {
      return (
        <FeedExplore
          posts={posts}
          query={query}
          onQueryChange={setQuery}
          tag={tag}
          onTagChange={setTag}
          onOpenPost={(id) => stack.push({ kind: 'post', id })}
          onOpenPerson={(id) => stack.push({ kind: 'profile', personId: id })}
        />
      );
    }
    if (tab === 'activity') {
      return (
        <FeedActivityList
          activity={activity}
          following={following}
          onFollow={follow}
          onOpen={openActivity}
          onReadAll={() => {
            setActivity((list) => list.map((item) => ({ ...item, read: true })));
            announce('알림을 모두 읽었어요.');
          }}
        />
      );
    }
    return (
      <FeedHome
        loading={loading}
        posts={posts}
        newerCount={newer.length}
        loadingNewer={loadingNewer}
        onLoadNewer={loadNewer}
        older={older}
        onLoadOlder={loadOlder}
        onPostChange={updatePost}
        onOpenComments={(post) => stack.push({ kind: 'post', id: post.id, focus: true })}
        onOpenAuthor={(post) => stack.push({ kind: 'profile', personId: post.author.id })}
      />
    );
  };

  return (
    <MobileApp
      className="mb-feed"
      appBar={<AppBar {...bar} />}
      tabBar={tabBar}
      tabBarLabel="피드 메뉴"
      bottomBar={page.kind === 'compose' ? <FeedShareBar progress={progress} onShare={share} /> : undefined}
    >
      <MobilePage stack={stack} className="mb-feed-page">
        {renderPage()}
      </MobilePage>
      <LiveRegion message={announcement} />
    </MobileApp>
  );
}
