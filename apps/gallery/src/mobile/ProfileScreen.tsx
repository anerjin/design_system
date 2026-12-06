import './mb-profile.css';
import { useEffect, useRef, useState } from 'react';
import { AppBar, Button, EmptyState, Icon, type DockItem, type TabItem } from '@neowave/core';
import { ProfileCardModule, ProfileTileGrid, type ProfileTile, type SocialProfile } from '../modules/ProfileCardModule';
import { SocialPostModule } from '../modules/SocialPostModule';
import { HAYOON_PROFILE, MY_PROFILE, SOCIAL_ME, personOf, postOfTile, profileOf, type SocialPost } from '../modules/socialData';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { notify } from '../shared/toast';
import {
  ProfileEdit,
  ProfileFind,
  ProfilePeople,
  ProfileSaveBar,
  ProfileSaved,
  profileSections,
  type PeopleList,
  type ProfileDraft,
  type ProfileErrors,
} from './mb-profile-pages';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';

/**
 * NW-MB-PROFILE — 프로필. 탭바(프로필 · 사람 찾기 · 저장됨), 내 프로필(프로필 카드 모듈) → 게시물 · 팔로워/팔로잉 목록 ·
 * 다른 사람 프로필 · 프로필 편집(push). 목록 불러오는 중, 빈 저장함, 검색 빈 결과, 편집 검사 · 저장 중.
 * 게시물은 소셜 피드 모듈, 편집 폼은 내 프로필 모듈을 그대로 쓴다. 아무것도 보내지 않는다.
 */

type Tab = 'profile' | 'find' | 'saved';
type Page =
  | { kind: 'root' }
  | { kind: 'post'; id: string }
  | { kind: 'people'; list: PeopleList }
  | { kind: 'person'; personId: string }
  | { kind: 'edit' };

/** core AppBar에 넘길 값 */
interface BarSpec {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  large?: boolean;
}

/** 나를 팔로우하는 사람(최근) · 내가 팔로우하는 사람 */
const FOLLOWER_IDS = ['minjun', 'jieun', 'doyun', 'serin', 'jiho', 'yuna', 'iseoyeon'];
const FIRST_FOLLOWING = ['hayoon', 'minjun', 'seoyeon', 'jieun', 'serin'];
/** 사람 찾기의 추천 — 이유 한 줄 */
const SUGGESTIONS = [
  { personId: 'doyun', reason: '회원님을 팔로우합니다' },
  { personId: 'yuna', reason: '정하윤님 외 2명이 팔로우합니다' },
  { personId: 'jiho', reason: '회원님을 팔로우합니다' },
  { personId: 'iseoyeon', reason: '김민준님이 팔로우합니다' },
  { personId: 'hayoon', reason: '인기 계정 · 디자인' },
  { personId: 'seoyeon', reason: '인기 계정 · 여행' },
];
/** 내가 태그된 게시물 — 정하윤의 칸 두 개 */
const TAGGED: ProfileTile[] = HAYOON_PROFILE.posts.slice(0, 2);
const HANDLE = /^[a-z0-9._]{3,20}$/;
const TAKEN = new Set(['hayoon.design', 'minjun.k', 'seoyeon.walks', 'admin', 'neowave']);

const TAB_TITLE: Record<Tab, string> = { profile: '프로필', find: '사람 찾기', saved: '저장됨' };

export function ProfileScreen() {
  const [now] = useState(() => Date.now());
  const stack = useMobileStack<Page>({ kind: 'root' });
  const page = stack.top;
  const [tab, setTab] = useState<Tab>('profile');
  const [me, setMe] = useState<ProfileDraft>({
    account: { name: SOCIAL_ME.name, email: 'woojin@neowave.example', photo: null },
    handle: SOCIAL_ME.handle.slice(1),
    bio: MY_PROFILE.bio,
  });
  const [following, setFollowing] = useState<Record<string, boolean>>(() => Object.fromEntries(FIRST_FOLLOWING.map((id) => [id, true])));
  /** 열어 본 게시물 — 좋아요 · 저장 · 댓글이 남는다 */
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [peopleLoaded, setPeopleLoaded] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(me);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saving, setSaving] = useState(false);
  const timers = useRef<number[]>([]);
  const [announcement, announce] = useAnnouncer();

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  };
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  // 팔로우를 끊은 사람도 이 화면에 있는 동안은 목록에 남는다("팔로우" 단추로 되돌리기)
  const followingIds = Object.keys(following);
  const followingCount = MY_PROFILE.stats.following + Object.values(following).filter(Boolean).length - FIRST_FOLLOWING.length;
  const myProfile: SocialProfile = {
    ...MY_PROFILE,
    person: { ...SOCIAL_ME, name: me.account.name, handle: `@${me.handle}` },
    bio: me.bio,
    photo: me.account.photo,
    stats: { ...MY_PROFILE.stats, following: followingCount },
  };
  const saved = posts.filter((post) => post.saved);

  const follow = (personId: string, next: boolean) => {
    setFollowing((current) => ({ ...current, [personId]: next }));
    const { name } = personOf(personId);
    announce(next ? `이제 ${name}님을 팔로우해요.` : `${name}님 팔로우를 취소했어요.`);
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    stack.reset({ kind: 'root' });
  };

  const openTile = (profile: SocialProfile, tile: ProfileTile) => {
    const id = `${profile.person.id}-${tile.id}`;
    if (!posts.some((post) => post.id === id)) {
      const made = postOfTile(tile, profile, now);
      // 내 게시물은 바꾼 이름 · 계정으로
      setPosts((list) => [...list, profile.person.id === SOCIAL_ME.id ? { ...made, author: myProfile.person } : made]);
    }
    stack.push({ kind: 'post', id });
  };

  const openPeople = (list: PeopleList) => {
    stack.push({ kind: 'people', list });
    if (!peopleLoaded) later(700, () => setPeopleLoaded(true));
  };

  const startEdit = () => {
    setDraft(me);
    setErrors({});
    stack.push({ kind: 'edit' });
  };

  const dirty = JSON.stringify(draft) !== JSON.stringify(me);
  const save = () => {
    if (saving) return;
    const next: ProfileErrors = {};
    if (!draft.account.name.trim()) next.name = '이름을 입력해 주세요.';
    else if (!/^\S+@\S+\.\S+$/.test(draft.account.email.trim())) next.email = '이메일 주소를 확인해 주세요.';
    if (!HANDLE.test(draft.handle)) next.handle = '영문 소문자 · 숫자 · 마침표 · 밑줄로 3~20자를 써 주세요.';
    setErrors(next);
    if (Object.keys(next).length) {
      announce(Object.values(next)[0] ?? '');
      return;
    }
    setSaving(true);
    later(800, () => {
      setSaving(false);
      // 데모: 이미 있는 계정 이름은 서버가 거절한다
      if (draft.handle !== me.handle && TAKEN.has(draft.handle)) {
        setErrors({ handle: `@${draft.handle}은(는) 이미 쓰는 계정 이름이에요.` });
        announce('이미 쓰는 계정 이름이에요.');
        return;
      }
      setMe({ ...draft, account: { ...draft.account, name: draft.account.name.trim() }, bio: draft.bio.trim() });
      stack.pop();
      notify.success('프로필을 저장했어요');
    });
  };

  /* ---- 화면마다 머리 ---- */
  const postPage = page.kind === 'post' ? posts.find((post) => post.id === page.id) : undefined;
  const person = page.kind === 'person' ? personOf(page.personId) : undefined;
  // 머리(core AppBar) — 탭 첫 화면은 큰 제목, 넘어간 화면은 뒤로
  const bar: BarSpec =
    page.kind === 'post'
      ? { title: '게시물', subtitle: postPage?.author.name, onBack: stack.pop }
      : page.kind === 'people'
        ? { title: myProfile.person.handle, subtitle: page.list === 'followers' ? '팔로워' : '팔로잉', onBack: stack.pop }
        : page.kind === 'person'
          ? { title: person?.handle ?? '프로필', subtitle: person?.name, onBack: stack.pop }
          : page.kind === 'edit'
            ? { title: '프로필 편집', onBack: stack.pop }
            : tab === 'profile'
              ? { title: myProfile.person.handle, subtitle: myProfile.person.name }
              : { title: TAB_TITLE[tab], large: true };

  const tabBar: DockItem[] | undefined =
    stack.depth > 1
      ? undefined
      : [
          { id: 'profile', icon: <Icon name="user-round" size="1em" />, label: '프로필', active: tab === 'profile', onClick: () => switchTab('profile') },
          { id: 'find', icon: <Icon name="user-plus" size="1em" />, label: '사람 찾기', active: tab === 'find', onClick: () => switchTab('find') },
          { id: 'saved', icon: <Icon name="bookmark" size="1em" />, label: '저장됨', active: tab === 'saved', onClick: () => switchTab('saved') },
        ];

  const myTabs: TabItem[] = [
    {
      key: 'posts',
      label: '게시물',
      icon: <Icon name="layout-grid" size={14} />,
      content: <ProfileTileGrid tiles={myProfile.posts} onOpen={(tile) => openTile(myProfile, tile)} label="내 게시물" />,
    },
    {
      key: 'media',
      label: '미디어',
      icon: <Icon name="play" size={14} />,
      content: <ProfileTileGrid tiles={myProfile.media} onOpen={(tile) => openTile(myProfile, tile)} label="내 동영상" />,
    },
    {
      key: 'tagged',
      label: '태그됨',
      icon: <Icon name="at-sign" size={14} />,
      content: <ProfileTileGrid tiles={TAGGED} onOpen={(tile) => openTile(HAYOON_PROFILE, tile)} label="내가 태그된 게시물" />,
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
      const mine = postPage.author.id === SOCIAL_ME.id;
      return (
        <MobileBody>
          <MobileSection box="flush" aria-label={`${postPage.author.name}님의 게시물`}>
            <SocialPostModule
              key={postPage.id}
              variant="flush"
              post={postPage}
              me={myProfile.person}
              onPostChange={(next) => setPosts((list) => list.map((post) => (post.id === next.id ? next : post)))}
              defaultExpanded
              onOpenAuthor={mine ? undefined : () => stack.push({ kind: 'person', personId: postPage.author.id })}
            />
          </MobileSection>
        </MobileBody>
      );
    }
    if (page.kind === 'people') {
      return (
        <ProfilePeople
          list={page.list}
          onListChange={(list) => stack.replace({ kind: 'people', list })}
          loading={!peopleLoaded}
          followerIds={FOLLOWER_IDS}
          followingIds={followingIds}
          counts={{ followers: myProfile.stats.followers, following: followingCount }}
          following={following}
          onFollow={follow}
          onOpenPerson={(personId) => stack.push({ kind: 'person', personId })}
        />
      );
    }
    if (page.kind === 'person' && person) {
      const profile = profileOf(person);
      return (
        <ProfileCardModule
          key={person.id}
          variant="page"
          profile={profile}
          following={Boolean(following[person.id])}
          onFollowingChange={(next) => follow(person.id, next)}
          onOpenTile={(tile) => openTile(profile, tile)}
          layout={profileSections}
        />
      );
    }
    if (page.kind === 'edit') {
      return <ProfileEdit draft={draft} onChange={setDraft} errors={errors} disabled={saving} />;
    }
    if (tab === 'find') {
      return <ProfileFind candidates={SUGGESTIONS} following={following} followerIds={FOLLOWER_IDS} onFollow={follow} onOpenPerson={(personId) => stack.push({ kind: 'person', personId })} />;
    }
    if (tab === 'saved') {
      return <ProfileSaved posts={saved} onOpenPost={(id) => stack.push({ kind: 'post', id })} onFind={() => switchTab('find')} />;
    }
    return (
      <ProfileCardModule
        variant="page"
        profile={myProfile}
        actions={
          <Button variant="surface" leftIcon={<Icon name="pencil" size={16} />} onClick={startEdit}>
            프로필 편집
          </Button>
        }
        tabs={myTabs}
        onOpenPeople={openPeople}
        layout={profileSections}
      />
    );
  };

  return (
    <MobileApp
      className="mb-profile"
      appBar={<AppBar {...bar} />}
      tabBar={tabBar}
      tabBarLabel="프로필 메뉴"
      bottomBar={page.kind === 'edit' ? <ProfileSaveBar saving={saving} dirty={dirty} onSave={save} /> : undefined}
    >
      <MobilePage stack={stack} className="mb-profile-page">
        {renderPage()}
      </MobilePage>
      <LiveRegion message={announcement} />
    </MobileApp>
  );
}
