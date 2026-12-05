/** 댓글 스레드(CommentsModule)의 데이터 모양과 데모 */

export interface ThreadPerson {
  id: string;
  /** 공백 없는 이름 — @언급에 그대로 쓰인다 */
  name: string;
  /** 아바타 글자 */
  initials: string;
  /** 직함·팀 — 언급 목록과 배지 */
  title?: string;
}

export interface ThreadComment {
  id: string;
  authorId: string;
  /** 쓴 시각(ms) */
  at: number;
  text: string;
  likes: number;
  liked?: boolean;
  /** 지웠지만 답글이 남아 자리를 지키는 댓글 */
  deleted?: boolean;
  /** 방금 단 것 — core Comment fresh */
  fresh?: boolean;
  replies?: ThreadComment[];
}

export type ThreadSort = 'newest' | 'oldest' | 'popular';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const THREAD_ME: ThreadPerson = { id: 'me', name: '김서연', initials: '서연', title: '프로덕트 디자이너' };

export const THREAD_PEOPLE: ThreadPerson[] = [
  THREAD_ME,
  { id: 'harin', name: '김하린', initials: '하린', title: '디자이너' },
  { id: 'seojun', name: '박서준', initials: '서준', title: '프론트엔드 개발' },
  { id: 'doyun', name: '이도윤', initials: '도윤', title: 'PM' },
  { id: 'yuna', name: '정유나', initials: '유나', title: '마케팅' },
];

/** 결제 화면 개편안에 달린 데모 댓글 — 시각은 지금을 기준으로 */
export function demoThread(now: number): ThreadComment[] {
  return [
    {
      id: 'c-1',
      authorId: 'seojun',
      at: now - 2 * HOUR,
      text: '@김하린 카드 등록 단계를 하나로 합친 거 좋네요. 다만 오류 문구가 버튼 아래로 내려가면 모바일에서 안 보일 수 있어요.',
      likes: 3,
      replies: [
        { id: 'c-1-1', authorId: 'harin', at: now - 95 * MINUTE, text: '@박서준 맞아요, 필드 바로 아래로 올릴게요.', likes: 1 },
        { id: 'c-1-2', authorId: 'doyun', at: now - 80 * MINUTE, text: '출시 일정은 그대로 가도 될 것 같아요.', likes: 0 },
        { id: 'c-1-3', authorId: 'harin', at: now - 52 * MINUTE, text: '수정본 올렸어요. 오류 문구는 필드 아래, 버튼은 고정 하단 바로 옮겼어요.', likes: 2 },
        { id: 'c-1-4', authorId: 'yuna', at: now - 31 * MINUTE, text: '@김서연 결제 완료 화면의 안내 문구도 같이 맞춰 주세요.', likes: 0 },
      ],
    },
    {
      id: 'c-2',
      authorId: 'doyun',
      at: now - 40 * MINUTE,
      text: 'QA 체크리스트 초안을 올렸어요. 결제 실패 케이스가 세 가지 더 필요해요.',
      likes: 2,
    },
    {
      id: 'c-3',
      authorId: 'me',
      at: now - 12 * MINUTE,
      text: '다음 주 화요일 리뷰 때 최종안으로 볼게요. @이도윤 일정 잡아 주세요.',
      likes: 1,
    },
  ];
}

/** "이전 댓글 보기"로 불러오는 더 오래된 댓글 */
export function olderThread(now: number): ThreadComment[] {
  return [
    { id: 'c-0-1', authorId: 'harin', at: now - DAY - 3 * HOUR, text: '결제 화면 개편안 1차 시안이에요. 단계 수를 4개에서 3개로 줄였어요.', likes: 4 },
    { id: 'c-0-2', authorId: 'yuna', at: now - DAY - HOUR, text: '쿠폰 입력칸은 접어 두는 쪽이 전환에 나을 것 같아요.', likes: 1 },
  ];
}
