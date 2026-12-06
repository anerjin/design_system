import type { SocialArtName } from './social-art';

/*
 * 소셜 데모 데이터 — 소셜 피드(SocialPostModule) · 프로필 카드(ProfileCardModule)와 모바일 피드 · 프로필 화면이 같이 쓴다.
 * 사람 · 게시물 · 프로필은 모두 만든 것이다. 시각은 now를 기준으로 만든다(데모를 연 때가 "지금").
 */

export interface SocialPerson {
  id: string;
  name: string;
  /** '@'로 시작하는 계정 이름 */
  handle: string;
  /** 아바타 글자 */
  initials: string;
  /** 한 줄 소개(목록에 보인다) */
  bio?: string;
}

export interface SocialComment {
  id: string;
  name: string;
  initials: string;
  text: string;
  /** "1시간" 같은 짧은 시각 */
  time: string;
  likes: number;
  liked: boolean;
  mine?: boolean;
  /** 방금 단 것 — 들어오며 한 번 빛난다 */
  fresh?: boolean;
}

export interface SocialPost {
  id: string;
  author: SocialPerson;
  /** 장소 한 줄 */
  place?: string;
  /** 올린 시각(ms) */
  at: number;
  /** #태그가 섞인 본문 */
  caption: string;
  art: SocialArtName;
  /** 그림 설명(스크린리더) */
  alt: string;
  /** 나를 뺀 좋아요 수 */
  likes: number;
  liked: boolean;
  saved: boolean;
  /** 좋아요한 사람 — 앞의 몇 명이 아바타로 보인다 */
  likers: SocialPerson[];
  comments: SocialComment[];
  url: string;
}

export interface ProfileTile {
  id: string;
  title: string;
  art: SocialArtName;
  likes: number;
  comments: number;
  /** 동영상이면 길이 "0:12" */
  duration?: string;
}

export interface SocialProfile {
  person: SocialPerson;
  bio: string;
  site: string;
  joined: string;
  location: string;
  url: string;
  verified?: boolean;
  online?: boolean;
  /** 프로필 사진(data URL) — 없으면 이니셜 */
  photo?: string | null;
  stats: { posts: number; followers: number; following: number };
  /** 나도 아는 팔로워 이름 */
  mutuals: string[];
  posts: ProfileTile[];
  media: ProfileTile[];
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/* ---- 사람 ------------------------------------------------------------------------------- */

export const SOCIAL_ME: SocialPerson = { id: 'woojin', name: '정우진', handle: '@woojin.jung', initials: '우진', bio: '사진 찍고 걷는 개발자' };

export const SOCIAL_PEOPLE: SocialPerson[] = [
  { id: 'seoyeon', name: '한서연', handle: '@seoyeon.walks', initials: '서연', bio: '걷고 기록합니다' },
  { id: 'minjun', name: '김민준', handle: '@minjun.k', initials: '민준', bio: '필름 카메라 · 동네 산책' },
  { id: 'jieun', name: '이지은', handle: '@jieun.daily', initials: '지은', bio: '오늘의 작은 기록' },
  { id: 'doyun', name: '박도윤', handle: '@doyun.park', initials: '도윤', bio: '달리기와 빵' },
  { id: 'hayoon', name: '정하윤', handle: '@hayoon.design', initials: '하윤', bio: '프로덕트 디자이너' },
  { id: 'yuna', name: '최유나', handle: '@yuna.choi', initials: '유나', bio: '그림 그리는 마케터' },
  { id: 'jiho', name: '한지호', handle: '@jiho.han', initials: '지호', bio: '주말 등산러' },
  { id: 'serin', name: '오세린', handle: '@serin.oh', initials: '세린', bio: '타이포그래피 덕후' },
  { id: 'iseoyeon', name: '이서연', handle: '@seoyeon.lee', initials: '서연', bio: '커피와 책' },
];

export const personOf = (id: string): SocialPerson => (id === SOCIAL_ME.id ? SOCIAL_ME : (SOCIAL_PEOPLE.find((person) => person.id === id) ?? SOCIAL_PEOPLE[0]));

const people = (...ids: string[]) => ids.map(personOf);

const comment = (id: string, personId: string, text: string, time: string, likes = 0): SocialComment => {
  const person = personOf(personId);
  return { id, name: person.name, initials: person.initials, text, time, likes, liked: false };
};

/* ---- 게시물 ------------------------------------------------------------------------------ */

/** 소셜 피드 모듈의 기본 게시물 — 성산 일출봉 노을 */
export function demoPost(now: number = Date.now()): SocialPost {
  return {
    id: 'post-seongsan',
    author: personOf('seoyeon'),
    place: '제주 서귀포시 성산읍',
    at: now - 2 * HOUR,
    caption:
      '바람이 정말 많이 불던 날, 성산 일출봉 앞에서 해가 바다로 넘어가는 걸 끝까지 보고 왔어요. 사진으로는 반도 안 담기네요. #제주 #성산일출봉 #노을맛집 #주말산책',
    art: 'sunset',
    alt: '성산 일출봉 앞바다 위로 해가 지는 풍경',
    likes: 1284,
    liked: false,
    saved: false,
    likers: people('minjun', 'jieun', 'doyun'),
    comments: [
      comment('c1', 'minjun', '하늘 색 진짜 말도 안 된다… 광치기 해변 쪽에서 찍은 거예요?', '1시간', 4),
      comment('c2', 'jieun', '다음 달에 제주 가는데 산책 코스 공유해 주실 수 있나요?', '48분', 2),
      comment('c3', 'doyun', '바람 부는 날 노을이 제일 예쁘더라고요. 잘 보고 갑니다!', '12분'),
    ],
    url: 'https://neowave.social/p/C7xK2mQ',
  };
}

interface PostSeed {
  id: string;
  author: string;
  place?: string;
  ago: number;
  caption: string;
  art: SocialArtName;
  alt: string;
  likes: number;
  likers: string[];
  comments?: SocialComment[];
}

const post = (seed: PostSeed, now: number): SocialPost => ({
  id: seed.id,
  author: personOf(seed.author),
  place: seed.place,
  at: now - seed.ago,
  caption: seed.caption,
  art: seed.art,
  alt: seed.alt,
  likes: seed.likes,
  liked: false,
  saved: false,
  likers: people(...seed.likers),
  comments: seed.comments ?? [],
  url: `https://neowave.social/p/${seed.id}`,
});

/** 피드 첫 화면(최신이 앞) */
export function feedPosts(now: number = Date.now()): SocialPost[] {
  return [
    post(
      {
        id: 'post-seongsu',
        author: 'hayoon',
        place: '서울 성동구 성수동',
        ago: 26 * MINUTE,
        caption: '성수동 골목의 오후. 빛이 벽을 타고 내려오는 시간이 제일 좋아요. #성수 #골목산책',
        art: 'arch',
        alt: '둥근 아치가 겹친 골목 벽에 오후 빛이 드는 장면',
        likes: 214,
        likers: ['serin', 'minjun', 'yuna'],
        comments: [
          comment('s1', 'serin', '이 아치 어디예요? 다음 주에 가 볼래요!', '20분', 1),
          comment('s2', 'minjun', '색감 너무 좋다', '9분'),
        ],
      },
      now,
    ),
    demoPost(now),
    post(
      {
        id: 'post-hangang',
        author: 'minjun',
        place: '서울 한강공원',
        ago: 5 * HOUR,
        caption: '퇴근하고 한강. 다리 불빛이 물에 비치는 걸 보면 하루가 정리돼요. #한강 #야경',
        art: 'night',
        alt: '밤하늘 아래 다리 불빛이 강물에 비치는 야경',
        likes: 172,
        likers: ['jieun', 'jiho'],
        comments: [comment('h1', 'jiho', '여기 자전거 타고 가기 딱 좋죠', '3시간', 2)],
      },
      now,
    ),
    post(
      {
        id: 'post-rain',
        author: 'jieun',
        ago: 9 * HOUR,
        caption: '비 오는 날 창가 자리. 오늘은 아무 데도 안 가고 책만 읽었어요. #비오는날 #창가',
        art: 'rain',
        alt: '빗줄기가 비스듬히 흐르는 창문',
        likes: 96,
        likers: ['iseoyeon', 'doyun'],
      },
      now,
    ),
    post(
      {
        id: 'post-poster',
        author: 'serin',
        ago: DAY + 2 * HOUR,
        caption: '타이포 포스터 연습 3일째. 굵기 대비만으로 위계를 만들어 보는 중이에요. #타이포그래피 #포스터',
        art: 'type',
        alt: '굵은 글자 줄 두 개와 가는 줄 여러 개로 짠 포스터',
        likes: 389,
        likers: ['hayoon', 'yuna', 'minjun'],
        comments: [comment('p1', 'hayoon', '두 번째 줄 자간 좋네요 👏', '1일', 5)],
      },
      now,
    ),
  ];
}

/** "새 글"로 불러오는 더 새 게시물 */
export function newerPosts(now: number = Date.now()): SocialPost[] {
  return [
    post(
      {
        id: 'post-bread',
        author: 'doyun',
        place: '서울 마포구 연남동',
        ago: 2 * MINUTE,
        caption: '아침 달리기 끝나고 빵 투어. 오늘의 1등은 무화과 깜빠뉴예요. #빵지순례 #아침달리기',
        art: 'dots',
        alt: '동그란 빵이 가지런히 놓인 진열대',
        likes: 12,
        likers: ['jiho'],
      },
      now,
    ),
    post(
      {
        id: 'post-icon',
        author: 'yuna',
        ago: 7 * MINUTE,
        caption: '새 앱 아이콘 스케치. 격자 위에서 원 하나로 끝내 보려고요. #스케치 #아이콘',
        art: 'grid',
        alt: '모눈 격자 위에 그린 원 하나',
        likes: 31,
        likers: ['serin', 'hayoon'],
      },
      now,
    ),
  ];
}

/** "더 보기"로 불러오는 지난 게시물 */
export function olderPosts(now: number = Date.now()): SocialPost[] {
  return [
    post(
      {
        id: 'post-motion',
        author: 'hayoon',
        ago: 2 * DAY,
        caption: '버튼 누름 모션 테스트. 동심원이 퍼지는 속도를 세 번 바꿔 봤어요. #모션 #프로토타입',
        art: 'rings',
        alt: '가운데에서 퍼져 나가는 동심원',
        likes: 512,
        likers: ['serin', 'yuna'],
      },
      now,
    ),
    post(
      {
        id: 'post-hike',
        author: 'jiho',
        place: '북한산 백운대',
        ago: 3 * DAY,
        caption: '주말 등산. 정상에서 먹는 김밥은 왜 이렇게 맛있을까요. #등산 #북한산',
        art: 'stripes',
        alt: '비스듬한 줄무늬처럼 겹친 산등성이',
        likes: 143,
        likers: ['doyun', 'minjun'],
      },
      now,
    ),
  ];
}

/* ---- 프로필 ------------------------------------------------------------------------------ */

/** 프로필 카드 모듈의 기본 프로필 — 정하윤 */
export const HAYOON_PROFILE: SocialProfile = {
  person: personOf('hayoon'),
  bio: '프로덕트 디자이너. 작은 화면 안의 큰 경험을 만듭니다. 타이포그래피, 모션, 그리고 동네 빵집을 좋아해요.',
  site: 'hayoon.kr',
  joined: '2019년 3월 가입',
  location: '서울 성수동',
  url: 'https://neowave.social/@hayoon.design',
  verified: true,
  online: true,
  stats: { posts: 248, followers: 12480, following: 312 },
  mutuals: ['김민준', '이서연', '박도윤', '최유나', '한지호', '오세린'],
  posts: [
    { id: 'p1', title: '성수동 골목의 오후', art: 'arch', likes: 214, comments: 12 },
    { id: 'p2', title: '새 앱 아이콘 스케치', art: 'grid', likes: 389, comments: 41 },
    { id: 'p3', title: '한강 야경', art: 'night', likes: 172, comments: 8 },
    { id: 'p4', title: '타이포 포스터 연습', art: 'type', likes: 96, comments: 5 },
    { id: 'p5', title: '아침 빵 투어', art: 'dots', likes: 151, comments: 19 },
    { id: 'p6', title: '비 오는 창가', art: 'rain', likes: 233, comments: 14 },
  ],
  media: [
    { id: 'm1', title: '버튼 누름 모션 테스트', art: 'rings', likes: 512, comments: 33, duration: '0:12' },
    { id: 'm2', title: '온보딩 화면 프로토타입', art: 'stripes', likes: 287, comments: 22, duration: '0:48' },
    { id: 'm3', title: '성수동 산책 브이로그', art: 'arch', likes: 143, comments: 9, duration: '3:05' },
  ],
};

/** 모바일 프로필 화면의 내 프로필 — 정우진 */
export const MY_PROFILE: SocialProfile = {
  person: SOCIAL_ME,
  bio: '사진 찍고 걷는 프론트엔드 개발자. 주말마다 낯선 동네를 걸어요.',
  site: 'woojin.dev',
  joined: '2021년 7월 가입',
  location: '서울 연남동',
  url: 'https://neowave.social/@woojin.jung',
  stats: { posts: 37, followers: 864, following: 211 },
  mutuals: [],
  posts: [
    { id: 'w1', title: '연남동 골목 아침', art: 'arch', likes: 58, comments: 4 },
    { id: 'w2', title: '비 그친 뒤 창문', art: 'rain', likes: 41, comments: 2 },
    { id: 'w3', title: '모니터 앞 격자 메모', art: 'grid', likes: 33, comments: 6 },
    { id: 'w4', title: '불 켜진 다리', art: 'night', likes: 72, comments: 9 },
    { id: 'w5', title: '빵집 진열대', art: 'dots', likes: 27, comments: 1 },
  ],
  media: [{ id: 'wm1', title: '연남동 산책 타임랩스', art: 'stripes', likes: 49, comments: 3, duration: '0:31' }],
};

/** 프로필 격자 칸 하나를 게시물로 펼친다(상세 화면) */
export function postOfTile(tile: ProfileTile, profile: SocialProfile, now: number = Date.now()): SocialPost {
  const index = Math.max(0, profile.posts.findIndex((item) => item.id === tile.id));
  const others = SOCIAL_PEOPLE.filter((person) => person.id !== profile.person.id);
  return {
    id: `${profile.person.id}-${tile.id}`,
    author: profile.person,
    place: profile.location,
    at: now - (index + 1) * 2 * DAY,
    caption: tile.title,
    art: tile.art,
    alt: tile.title,
    likes: tile.likes,
    liked: false,
    saved: false,
    likers: others.slice(index % 3, (index % 3) + 3),
    comments: others.slice(0, Math.min(2, tile.comments)).map((person, n) =>
      comment(`${tile.id}-c${n}`, person.id, n === 0 ? '분위기 정말 좋아요!' : '저장해 두고 가요 🙌', `${n + 1}일`, n),
    ),
    url: `${profile.url}/${tile.id}`,
  };
}

/** 게시물을 프로필 격자 칸으로 */
export const tileOfPost = (item: SocialPost): ProfileTile => ({
  id: item.id,
  title: item.alt,
  art: item.art,
  likes: item.likes + (item.liked ? 1 : 0),
  comments: item.comments.length,
});

/** 사람의 프로필 — 정하윤 · 나는 준비된 프로필, 나머지는 그 사람이 올린 게시물로 만든다 */
export function profileOf(person: SocialPerson, posts: readonly SocialPost[] = []): SocialProfile {
  if (person.id === HAYOON_PROFILE.person.id) return HAYOON_PROFILE;
  if (person.id === SOCIAL_ME.id) return MY_PROFILE;
  const own = posts.filter((item) => item.author.id === person.id);
  const seed = [...person.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return {
    person,
    bio: person.bio ?? '',
    site: `neowave.social/${person.handle}`,
    joined: `${2018 + (seed % 6)}년 ${1 + (seed % 12)}월 가입`,
    location: own.find((item) => item.place)?.place ?? '서울',
    url: `https://neowave.social/${person.handle}`,
    stats: { posts: own.length + (seed % 40), followers: 120 + seed * 3, following: 80 + (seed % 150) },
    mutuals: [],
    posts: own.map(tileOfPost),
    media: [],
  };
}
