import type { Color, IconName } from '@neowave/core';

/* 팀 메신저(TeamChatLayout) 예제 데이터. 보낸 메시지와 반응은 예제가 마운트된 동안만 유지된다. */

export type TcStatus = 'online' | 'away' | 'offline';

export interface TcUser {
  id: string;
  name: string;
  handle: string;
  initials: string;
  color: Color;
  status: TcStatus;
  title: string;
}

export interface TcReaction {
  icon: IconName;
  users: string[];
}

export interface TcFile {
  name: string;
  size: string;
  kind: 'pdf' | 'image' | 'zip' | 'fig' | 'doc';
}

export interface TcMessage {
  id: string;
  author: string;
  text: string;
  at: number;
  reactions: TcReaction[];
  replies: TcMessage[];
  file?: TcFile;
  pinned?: boolean;
  fresh?: boolean;
  pending?: boolean;
}

export interface TcChannel {
  id: string;
  workspace: string;
  name: string;
  kind: 'channel' | 'dm';
  isPrivate?: boolean;
  muted?: boolean;
  topic: string;
  members: string[];
  unread: number;
  mentions: number;
  user?: string;
  created: string;
}

export interface TcWorkspace {
  id: string;
  name: string;
  initials: string;
}

export const TC_ME = 'minji';

export const tcUsers: TcUser[] = [
  { id: 'minji', name: '김민지', handle: 'minji', initials: 'MJ', color: 'primary', status: 'online', title: '프로덕트 디자이너' },
  { id: 'taeho', name: '강태호', handle: 'taeho', initials: 'TH', color: 'neutral', status: 'online', title: '디자인 리드' },
  { id: 'dohyun', name: '정도현', handle: 'dohyun', initials: 'DH', color: 'accent', status: 'online', title: '프론트엔드 엔지니어' },
  { id: 'seoyeon', name: '한서연', handle: 'seoyeon', initials: 'SY', color: 'secondary', status: 'online', title: '프로덕트 매니저' },
  { id: 'jaewon', name: '오재원', handle: 'jaewon', initials: 'JW', color: 'neutral', status: 'away', title: '백엔드 엔지니어' },
  { id: 'eunbi', name: '윤은비', handle: 'eunbi', initials: 'EB', color: 'secondary', status: 'offline', title: 'QA 엔지니어' },
  { id: 'jiho', name: '서지호', handle: 'jiho', initials: 'JH', color: 'accent', status: 'online', title: '리서처' },
];

export const tcUser = (id: string) => tcUsers.find((user) => user.id === id) ?? tcUsers[0];

export const tcWorkspaces: TcWorkspace[] = [
  { id: 'neowave', name: 'NEOWAVE', initials: 'NW' },
  { id: 'lab', name: '디자인랩', initials: 'DL' },
  { id: 'oss', name: '오픈소스 모임', initials: 'OS' },
];

/** 이모지 대신 아이콘으로 다는 반응 */
export const tcReactionSet: { icon: IconName; label: string }[] = [
  { icon: 'thumbs-up', label: '좋아요' },
  { icon: 'heart', label: '고마워요' },
  { icon: 'circle-check', label: '확인' },
  { icon: 'eye', label: '보는 중' },
  { icon: 'sparkles', label: '멋져요' },
  { icon: 'rocket', label: '출발' },
  { icon: 'star', label: '최고' },
  { icon: 'zap', label: '빠르다' },
  { icon: 'smile', label: '웃음' },
  { icon: 'flag', label: '확인 필요' },
];
export const tcReactionLabel = (icon: IconName) =>
  tcReactionSet.find((item) => item.icon === icon)?.label ?? '반응';

/** 보낸 메시지에 동료가 다는 답 (흉내) */
export const tcCannedReplies = [
  '좋아요, 확인했습니다.',
  '오후에 같이 한 번 볼까요?',
  '방금 반영했어요. 새로고침해 보세요.',
  '고마워요! 정리해서 스레드에 남겨 둘게요.',
  '저도 같은 생각이에요. 내일 리뷰 때 이야기해요.',
];

/** 첨부할 수 있는 최근 파일 (흉내) */
export const tcRecentFiles: (TcFile & { bytes: number })[] = [
  { name: '레이아웃_검수표.xlsx', size: '84 KB', kind: 'doc', bytes: 84_000 },
  { name: '모션_데모.mp4', size: '18.4 MB', kind: 'image', bytes: 18_400_000 },
  { name: '디자인_원본.fig', size: '512 MB', kind: 'fig', bytes: 512_000_000 },
];
/** 첨부 하나의 크기 상한 — shared fileSize와 같은 1024 단위(100 MB) */
export const TC_MAX_UPLOAD = 100 * 1024 * 1024;

const MINUTE = 60_000;
const at = (daysAgo: number, hour: number, minute: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.getTime();
};
let seed = 0;
const m = (
  author: string,
  text: string,
  time: number,
  extra: Partial<Omit<TcMessage, 'author' | 'text' | 'at'>> = {},
): TcMessage => ({ id: `seed-${++seed}`, author, text, at: time, reactions: [], replies: [], ...extra });

export const initialTcChannels: TcChannel[] = [
  {
    id: 'general',
    workspace: 'neowave',
    name: '공지',
    kind: 'channel',
    topic: '회사 전체 공지 · 읽기 전용에 가깝게 써 주세요',
    members: ['minji', 'taeho', 'dohyun', 'seoyeon', 'jaewon', 'eunbi', 'jiho'],
    unread: 0,
    mentions: 0,
    created: '2025년 3월 2일',
  },
  {
    id: 'design-system',
    workspace: 'neowave',
    name: 'design-system',
    kind: 'channel',
    topic: 'NEOWAVE 3.2 출시 준비 · 매주 화요일 11시 리뷰',
    members: ['minji', 'taeho', 'dohyun', 'seoyeon', 'eunbi', 'jiho'],
    unread: 3,
    mentions: 0,
    created: '2025년 6월 18일',
  },
  {
    id: 'frontend',
    workspace: 'neowave',
    name: 'frontend',
    kind: 'channel',
    topic: '빌드·배포·리뷰 요청',
    members: ['minji', 'dohyun', 'jaewon', 'eunbi'],
    unread: 4,
    mentions: 1,
    created: '2025년 3월 2일',
  },
  {
    id: 'release',
    workspace: 'neowave',
    name: 'release-3-2',
    kind: 'channel',
    isPrivate: true,
    topic: '3.2 배포 체크리스트 · 12월 9일 오전 10시',
    members: ['minji', 'taeho', 'dohyun', 'seoyeon'],
    unread: 2,
    mentions: 0,
    created: '2026년 11월 20일',
  },
  {
    id: 'onboarding',
    workspace: 'neowave',
    name: '온보딩',
    kind: 'channel',
    topic: '새로 온 동료를 위한 질문 채널',
    members: ['minji', 'taeho', 'jiho'],
    unread: 0,
    mentions: 0,
    created: '2026년 12월 1일',
  },
  {
    id: 'random',
    workspace: 'neowave',
    name: 'random',
    kind: 'channel',
    muted: true,
    topic: '아무 이야기',
    members: ['minji', 'taeho', 'dohyun', 'seoyeon', 'jaewon', 'eunbi', 'jiho'],
    unread: 6,
    mentions: 0,
    created: '2025년 3월 2일',
  },
  { id: 'dm-dohyun', workspace: 'neowave', name: '정도현', kind: 'dm', user: 'dohyun', topic: '', members: ['minji', 'dohyun'], unread: 2, mentions: 0, created: '' },
  { id: 'dm-seoyeon', workspace: 'neowave', name: '한서연', kind: 'dm', user: 'seoyeon', topic: '', members: ['minji', 'seoyeon'], unread: 0, mentions: 0, created: '' },
  { id: 'dm-jaewon', workspace: 'neowave', name: '오재원', kind: 'dm', user: 'jaewon', topic: '', members: ['minji', 'jaewon'], unread: 0, mentions: 0, created: '' },
  { id: 'dm-eunbi', workspace: 'neowave', name: '윤은비', kind: 'dm', user: 'eunbi', topic: '', members: ['minji', 'eunbi'], unread: 0, mentions: 0, created: '' },
  {
    id: 'lab-general',
    workspace: 'lab',
    name: '일반',
    kind: 'channel',
    topic: '디자인랩 스터디 공지',
    members: ['minji', 'jiho', 'taeho'],
    unread: 0,
    mentions: 0,
    created: '2026년 5월 4일',
  },
  {
    id: 'lab-critique',
    workspace: 'lab',
    name: '크리틱',
    kind: 'channel',
    topic: '작업물 피드백 · 서로 존중하며',
    members: ['minji', 'jiho'],
    unread: 1,
    mentions: 0,
    created: '2026년 5월 4일',
  },
  {
    id: 'oss-general',
    workspace: 'oss',
    name: '일반',
    kind: 'channel',
    topic: '오픈소스 기여 모임',
    members: ['minji', 'dohyun'],
    unread: 0,
    mentions: 0,
    created: '2026년 8월 12일',
  },
];

export const initialTcMessages: Record<string, TcMessage[]> = {
  general: [
    m('seoyeon', '12월 전사 회의는 **12월 12일 금요일 오후 4시**입니다. 안건은 이번 주까지 남겨 주세요.', at(2, 10, 2), {
      reactions: [{ icon: 'circle-check', users: ['taeho', 'dohyun', 'eunbi', 'jiho'] }],
      pinned: true,
    }),
    m('taeho', '연말 휴무 일정은 https://neowave.design/holidays 에 올렸어요.', at(1, 14, 30)),
  ],
  'design-system': [
    m('taeho', '내일 리뷰 전에 **모션 토큰** 변경안 한 번씩 봐 주세요. 특히 `--nw-spring-pop` 값이요.', at(1, 16, 2), {
      reactions: [{ icon: 'eye', users: ['dohyun', 'seoyeon'] }],
    }),
    m('taeho', '문서는 여기 있어요 → https://neowave.design/motion', at(1, 16, 3), { pinned: true }),
    m('dohyun', '확인했어요. 팝오버는 좋은데 토스트는 조금 튀는 느낌이라 _0.4초_로 줄여 보면 어떨까요?', at(1, 16, 20), {
      reactions: [{ icon: 'thumbs-up', users: ['taeho'] }],
      replies: [
        m('taeho', '좋아요. 토스트만 따로 토큰을 둘지도 같이 보죠.', at(1, 16, 31)),
        m('seoyeon', '사용성 테스트 항목에도 넣어 둘게요.', at(1, 16, 40)),
        m('minji', '피그마 프로토타입에 두 값 다 걸어 둘게요!', at(1, 17, 2)),
      ],
    }),
    m('seoyeon', '@김민지 레이아웃 11종 일정 내일 오전에 공유 부탁드려요!', at(1, 17, 45), {
      reactions: [{ icon: 'thumbs-up', users: ['minji'] }],
    }),
    m('minji', '좋은 아침이에요. 레이아웃 일정 정리해서 올립니다.', at(0, 9, 12), {
      file: { name: '레이아웃_일정_v2.pdf', size: '1.2 MB', kind: 'pdf' },
    }),
    m('minji', '```\n월 · 메일, 설정\n화 · 쇼핑몰, 오류 페이지\n수 · 프로젝트 보드, 아티클\n```', at(0, 9, 13)),
    m('taeho', '일정 좋네요. 수요일 것 중에 **아티클**은 제가 같이 볼게요.', at(0, 9, 40), {
      reactions: [
        { icon: 'circle-check', users: ['minji', 'seoyeon', 'dohyun'] },
        { icon: 'heart', users: ['minji'] },
      ],
    }),
    m('dohyun', '@here 3.2 브랜치에 `Drawer` 스와이프 닫기 들어갔어요. 모바일에서 한 번씩 확인 부탁드립니다.', at(0, 10, 5), {
      reactions: [{ icon: 'rocket', users: ['taeho', 'seoyeon'] }],
      replies: [
        m('eunbi', 'iOS 사파리에서 확인했어요. 끝까지 안 밀면 제자리로 잘 돌아옵니다.', at(0, 10, 18)),
        m('dohyun', '감사합니다! 안드로이드는 오후에 볼게요.', at(0, 10, 21)),
      ],
    }),
    m('eunbi', 'QA 시트 업데이트했어요. 다크 테마에서 그림자 대비 이슈 2건 있습니다.', at(0, 10, 11)),
    m('eunbi', '재현 순서는 시트 3번 탭에 적어 두었어요.', at(0, 10, 12)),
  ],
  frontend: [
    m('jaewon', '스테이징 배포 끝났습니다. 캐시 때문에 안 보이면 강력 새로고침 해 주세요.', at(1, 18, 4)),
    m('dohyun', '빌드 시간이 3분 12초 → 1분 48초로 줄었어요.', at(0, 9, 2), {
      reactions: [{ icon: 'zap', users: ['jaewon', 'eunbi'] }],
    }),
    m('eunbi', '회귀 테스트 통과했습니다.', at(0, 9, 30)),
    m('jaewon', '`/api/tokens` 응답에 `version` 필드 추가했어요.', at(0, 9, 51)),
    m('dohyun', '@김민지 아이콘 레지스트리에 `pause` 추가해도 될까요? 강의 플레이어에서 필요하대요.', at(0, 10, 1)),
  ],
  release: [
    m('seoyeon', '배포 전 체크리스트 공유합니다. 막히는 항목 있으면 바로 말씀해 주세요.', at(1, 11, 0), { pinned: true }),
    m('dohyun', '변경 로그 초안 올렸어요.', at(0, 9, 20)),
    m('taeho', 'Storybook 배포 확인했습니다.', at(0, 9, 48)),
  ],
  onboarding: [],
  random: [
    m('jiho', '사무실 근처에 새로 생긴 칼국수 집 괜찮아요.', at(1, 12, 40)),
    m('jaewon', '오늘 점심 거기 갈 사람?', at(0, 11, 2)),
  ],
  'dm-dohyun': [
    m('dohyun', '민지님 혹시 지금 5분 괜찮으세요?', at(0, 9, 58)),
    m('dohyun', 'Drawer 닫힘 애니메이션 디자인 의도를 한 번 여쭤보고 싶어서요.', at(0, 9, 58)),
  ],
  'dm-seoyeon': [m('minji', '일정표 확인 부탁드려요!', at(1, 18, 0)), m('seoyeon', '확인했어요, 고마워요.', at(1, 18, 22))],
  'dm-jaewon': [m('jaewon', '토큰 API 문서 링크 보내 드려요 https://neowave.design/api', at(3, 15, 10))],
  'dm-eunbi': [],
  'lab-general': [m('jiho', '이번 주 스터디는 「모션의 문법」 3장입니다.', at(2, 20, 0))],
  'lab-critique': [m('jiho', '포트폴리오 첫 화면 피드백 부탁드려요. 밀도가 너무 높은가 싶어서요.', at(0, 8, 40))],
  'oss-general': [m('dohyun', '다음 기여 후보 이슈 정리했어요.', at(4, 21, 5))],
};

/** 처음 들어온 뒤 잠시 후 도착하는 메시지 (실시간 흉내) */
export const tcAmbient = [
  { delay: 5200, channelId: 'design-system', author: 'seoyeon', text: '리뷰 회의 **11시 30분**으로 옮겼어요. 캘린더도 업데이트했습니다.' },
  { delay: 14000, channelId: 'frontend', author: 'dohyun', text: '@김민지 PR 리뷰 요청드려요. Drawer 관련이에요.' },
];

export const minutes = (count: number) => count * MINUTE;
