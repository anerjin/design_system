/**
 * 게시판(NW-L-BOARD-LIST · VIEW · WRITE) 공용 저장소 — owner: 54
 *
 * 세 페이지가 함께 쓰는 메모리 저장소. 모듈 수준 상태 + useSyncExternalStore라 글쓰기에서 등록한 글이
 * 목록·보기에 바로 나온다(새로 고치면 데모 데이터로 돌아간다). 서버로 아무것도 보내지 않는다.
 *
 *   읽기   useBoard() · getBoard() · getPost(id) · commentsOf(postId) · useBoardParam('post')
 *   쓰기   createPost · updatePost · deletePost · addView · toggleRecommend
 *          addComment · editComment · removeComment
 *          addCategory · renameCategory · moveCategory · deleteCategory · saveDraft · clearDraft
 *   계산   postCounts · commentCounts · filterPosts · adjacentPosts · isNew · hasImage · canRead · canSeeComment
 *          isRecommended · isMine · categoryName · boardDate · boardDateTime · plainBody
 *   주소   boardHref.list(category?) · .view(id, category?) · .write(category?) · .edit(id) · goBoard(href)
 */
import { useSyncExternalStore } from 'react';
import { newId } from '../shared/ids';
import { layoutHref } from '../router';

/* ---- 타입 ------------------------------------------------------------------------------ */

export interface BoardCategory {
  id: string;
  name: string;
  /** 운영자만 글을 쓸 수 있다(공지) */
  adminOnly?: boolean;
}

export interface BoardAttachment {
  id: string;
  name: string;
  /** 바이트 */
  size: number;
  /** MIME — image/*면 본문 그림(`![설명](attachment:<id>)`)으로 넣을 수 있다 */
  type: string;
  /** 올린 파일의 미리보기 주소(object URL). 데모 파일에는 없다 → 자리 표시 그림 */
  url?: string;
}

export interface BoardPost {
  /** 글 번호 — 새 글이 가장 크다 */
  id: number;
  categoryId: string;
  title: string;
  /** 간단한 마크다운: ## 제목, - 목록, 1. 목록, > 인용, **굵게**, `코드`, [링크](주소), ![그림](attachment:id) */
  body: string;
  authorId: string;
  authorName: string;
  createdAt: number;
  updatedAt?: number;
  views: number;
  recommends: number;
  /** 목록 맨 위 고정(공지로 등록) */
  pinned: boolean;
  /** 글쓴이만 읽는다(canRead) */
  secret: boolean;
  allowComments: boolean;
  attachments: BoardAttachment[];
}

export interface BoardComment {
  id: string;
  postId: number;
  /** 있으면 답글 — 부모는 맨 위 댓글(한 단계만) */
  parentId?: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: number;
  /** 고친 뒤 — "(수정됨)" */
  updatedAt?: number;
  /** 댓글 쓴이와 글쓴이만 본다(canSeeComment) */
  secret?: boolean;
  /** 답글이 달린 댓글을 지우면 자리만 남긴다("삭제된 댓글입니다"), 답글은 그대로 */
  deleted?: boolean;
}

/** 글쓰기 자동 저장 */
export interface BoardDraft {
  /** 고치던 글 번호 — 새 글이면 null */
  editId: number | null;
  categoryId: string;
  title: string;
  body: string;
  secret: boolean;
  pinned: boolean;
  allowComments: boolean;
  attachments: BoardAttachment[];
  savedAt: number;
}

export interface BoardState {
  categories: BoardCategory[];
  posts: BoardPost[];
  comments: BoardComment[];
  /** 이번 방문에서 추천한 글 */
  recommended: number[];
  draft: BoardDraft | null;
}

export type BoardPostInput = Pick<
  BoardPost,
  'categoryId' | 'title' | 'body' | 'secret' | 'pinned' | 'allowComments' | 'attachments'
>;

export interface BoardUser {
  id: string;
  name: string;
  /** 운영자 — 공지 등록·분류 관리. 남의 비밀글은 운영자도 못 본다(잠긴 화면을 보이려는 데모 규칙) */
  admin: boolean;
}

/** 지금 사용자 */
export const ME: BoardUser = { id: 'u-seojun', name: '김서준', admin: true };
/** '전체' 분류(가상) */
export const BOARD_ALL = 'all';
export const BOARD_TITLE = 'NEOWAVE 커뮤니티';

/* ---- 데모 데이터 --------------------------------------------------------------------- */

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = Date.now();

const CATEGORIES: BoardCategory[] = [
  { id: 'notice', name: '공지', adminOnly: true },
  { id: 'free', name: '자유' },
  { id: 'qna', name: '질문' },
  { id: 'info', name: '정보' },
  { id: 'review', name: '후기' },
];

const BODY: Record<string, string> = {
  free: '가볍게 이야기 나눠요.\n\n생각나는 대로 적어 봤어요. 다른 분들 의견도 궁금해요. 댓글로 편하게 남겨 주세요!',
  qna: '## 상황\n\n문서대로 했는데 예상과 다르게 동작해요.\n\n- 버전: `@neowave/core` 3.3.0\n- 브라우저: Chrome 최신\n\n## 궁금한 점\n\n제가 놓친 설정이 있을까요? 아시는 분 답변 부탁드립니다.',
  info: '정리해 두면 나중에 찾기 쉬울 것 같아 공유합니다.\n\n## 요약\n\n- 핵심부터 짧게\n- 예시 코드는 문서 링크로\n- 틀린 부분은 댓글로 알려 주세요\n\n자세한 내용은 [컴포넌트 문서](#/components)를 참고하세요.',
  review: '## 좋았던 점\n\n- 토큰만 바꿔도 테마가 따라와서 손이 덜 갔어요\n- 모션이 기본으로 들어 있어 화면이 살아 있어요\n\n## 아쉬운 점\n\n- 처음에는 컴포넌트 이름을 찾는 데 시간이 걸렸어요\n\n다음 프로젝트에도 쓸 생각입니다.',
  notice: '안녕하세요, NEOWAVE 운영팀입니다.\n\n아래 내용을 확인해 주세요. 궁금한 점은 질문 게시판에 남겨 주시면 답변드리겠습니다.',
};

/** 제목 → 본문(나머지는 분류 기본 본문) */
const CUSTOM: Record<string, string> = {
  '커뮤니티 이용 규칙 안내': '안녕하세요, NEOWAVE 운영팀입니다. 모두가 편하게 쓰는 게시판이 되도록 아래 규칙을 지켜 주세요.\n\n## 지켜 주세요\n\n1. 서로 존댓말을 써 주세요.\n2. 질문은 **질문** 분류에, 버전과 재현 방법을 함께 적어 주세요.\n3. 광고·홍보 글은 예고 없이 지웁니다.\n\n## 비밀글\n\n계정·결제처럼 남이 보면 안 되는 내용은 **비밀글**로 올려 주세요. 글쓴이만 볼 수 있습니다.\n\n> 자세한 규칙은 첨부한 PDF를 확인해 주세요.',
  'v3.3 업데이트 — FilterBar·StepPanel·ResendButton 추가': 'v3.3이 나왔습니다. 이번 버전에 들어간 것을 정리했어요.\n\n## 새 컴포넌트\n\n- **FilterBar** — 목록·표 위의 검색·거르기 줄\n- **StepPanel** — 단계 폼 본문(다음·이전으로 미끄러짐)\n- **ResendButton** — 기다렸다가 다시 보내기\n- **CodeInput** — 인증 코드 칸\n\n## 바뀐 것\n\n- `Countdown`의 `live`가 기본으로 꺼집니다(매초 읽지 않음).\n\n전체 목록은 [컴포넌트 문서](#/components)에서 볼 수 있습니다.',
  '12월 정기 점검 안내 (12/14 02:00~04:00)': '아래 시간에 정기 점검이 있습니다.\n\n- 일시: 12월 14일(일) 02:00 ~ 04:00\n- 내용: 데이터베이스 업그레이드\n\n점검 중에는 글쓰기와 댓글을 쓸 수 없습니다. 이용에 불편을 드려 죄송합니다.',
  'Modal 안에서 Select가 잘려 보여요': '## 상황\n\n`Modal` 안에 `Select`를 넣었더니 펼친 목록이 대화상자 아래에서 잘려 보여요.\n\n```\n<Modal open>\n  <Select options={…} />\n</Modal>\n```\n\n## 궁금한 점\n\n목록을 대화상자 밖으로 띄우는 옵션이 있을까요?',
  'linear()로 스프링 곡선 만드는 법': '모션 토큰 중에 `--nw-spring-*`이 어떻게 만들어지는지 궁금해서 정리했어요.\n\n## 핵심\n\n- `linear()`에 점을 여러 개 찍으면 스프링처럼 튀는 곡선이 됩니다.\n- 점이 많을수록 부드럽지만 CSS가 길어져요. 20~30개면 충분합니다.\n- **transform에만** 씁니다. 색·높이에 쓰면 어색해요.\n\n## 참고\n\n- [모션 문서](#/docs)\n- 직접 만든 곡선은 `prefers-reduced-motion`에서 꺼지는지 꼭 확인하세요.',
};

type Row = [cat: string, title: string, author: string, ago: number, views: number, recs: number, comments: number, extra?: { pinned?: boolean; secret?: boolean; files?: [string, number, string][]; image?: string }];

const ROWS: Row[] = [
  ['notice', '커뮤니티 이용 규칙 안내', '운영팀', 60 * DAY, 4210, 128, 4, { pinned: true, files: [['커뮤니티-이용-규칙.pdf', 284_000, 'application/pdf']] }],
  ['notice', 'v3.3 업데이트 — FilterBar·StepPanel·ResendButton 추가', '운영팀', 2 * DAY + 3 * HOUR, 1893, 96, 6, { pinned: true }],
  ['notice', '12월 정기 점검 안내 (12/14 02:00~04:00)', '운영팀', 5 * DAY, 812, 12, 2],
  ['free', '오프라인 모임 하면 오실 분', '정민재', 26 * DAY, 260, 30, 9],
  ['free', '점심 메뉴 추천 받습니다', '송유나', 20 * DAY, 88, 1, 5],
  ['free', '팀 위키를 NEOWAVE로 다시 만들었어요', '김서준', 15 * DAY, 689, 41, 6, { image: '위키 첫 화면' }],
  ['free', '새해 목표: 컴포넌트 하나 기여하기', '임채원', 12 * DAY, 156, 21, 3],
  ['free', '모니터 두 대 vs 울트라와이드', '강태오', 8 * DAY, 377, 4, 11],
  ['free', '개발자랑 디자이너가 같이 쓰기 좋은 용어 정리', '오세린', 6 * DAY, 1204, 88, 7, { files: [['디자인-용어집.xlsx', 48_200, 'application/vnd.ms-excel']] }],
  ['free', '야근하다 발견한 애니메이션 디테일', '한지호', 3 * DAY, 410, 33, 5],
  ['free', '스위스 테마 너무 예쁘네요', '윤서아', 2 * DAY + 5 * HOUR, 233, 19, 4, { image: '스위스 테마 대시보드' }],
  ['free', '버튼 모서리 둥글기 취향 투표해 봐요', '정민재', DAY + 2 * HOUR, 540, 15, 14],
  ['free', '주말에 사이드 프로젝트 하시는 분?', '최지우', 7 * HOUR, 95, 2, 3],
  ['free', '회사에서 디자인 시스템 도입 설득한 후기 (feat. 회의 3번)', '박도윤', 3 * HOUR, 312, 27, 8],
  ['free', '오늘 처음으로 다크 모드 테마 직접 만들어 봤어요', '이하은', 25 * MIN, 48, 3, 1, { image: '직접 만든 다크 테마' }],
  ['qna', 'Drawer를 오른쪽에서 열려면?', '김서준', 18 * DAY, 120, 3, 2],
  ['qna', 'React 19에서 forwardRef 경고 나와요', '윤서아', 13 * DAY, 330, 7, 5],
  ['qna', '계정 이메일을 바꾸고 싶어요', '박도윤', 9 * DAY, 12, 0, 1, { secret: true }],
  ['qna', '브랜드 색 custom으로 바꾸면 대비 검사도 하나요?', '이하은', 6 * DAY, 260, 11, 3],
  ['qna', 'reduced motion일 때 스프링이 어떻게 바뀌나요', '한지호', 4 * DAY, 178, 9, 2],
  ['qna', 'Modal 안에서 Select가 잘려 보여요', '강태오', 2 * DAY, 99, 2, 4],
  ['qna', 'Table 정렬 상태를 URL에 저장하고 싶어요', '오세린', DAY + 6 * HOUR, 201, 4, 3],
  ['qna', 'Next.js App Router에서 themeScript 어디에 넣나요?', '임채원', 5 * HOUR, 142, 6, 2],
  ['qna', 'Tabs count가 0일 때 숨기는 방법 있나요?', '송유나', 2 * HOUR, 64, 1, 0],
  ['qna', 'CodeInput에 영문도 받을 수 있나요?', '최지우', 48 * MIN, 31, 0, 0],
  ['info', '무료로 쓸 수 있는 한글 폰트 정리', '송유나', 30 * DAY, 2480, 154, 12, { files: [['한글-폰트-라이선스.pdf', 1_240_000, 'application/pdf']] }],
  ['info', 'container query로 카드 반응형 만들기', '이하은', 22 * DAY, 870, 66, 6],
  ['info', '한글 IME에서 Enter 처리할 때 주의할 점', '강태오', 16 * DAY, 1320, 120, 9],
  ['info', 'Figma 변수와 --nw 토큰 이름 맞추기', '윤서아', 11 * DAY, 610, 45, 4, { files: [['nw-tokens-figma.zip', 3_420_000, 'application/zip']] }],
  ['info', 'linear()로 스프링 곡선 만드는 법', '정민재', 7 * DAY, 990, 97, 8],
  ['info', '접근성 점검할 때 쓰는 단축키 모음', '임채원', 3 * DAY + 4 * HOUR, 455, 52, 3],
  ['info', 'View Transition으로 페이지 전환 만들기 정리', '한지호', DAY + 3 * HOUR, 802, 74, 6, { image: '페이지 전환 흐름' }],
  ['info', '토큰만으로 다크 모드 대비 맞추는 체크리스트', '오세린', 4 * HOUR, 520, 61, 5, { files: [['다크모드-대비-체크리스트.pdf', 186_000, 'application/pdf']] }],
  ['review', '스타트업 MVP에 적용한 솔직 후기', '정민재', 35 * DAY, 905, 58, 7],
  ['review', '디자이너 입장에서 쓴 3개월 사용기', '윤서아', 24 * DAY, 1460, 110, 10, { image: '3개월 동안 만든 화면' }],
  ['review', '모바일 앱 웹뷰에 적용해 봤습니다', '오세린', 14 * DAY, 275, 14, 2],
  ['review', '사내 해커톤에서 써 본 후기', '한지호', 10 * DAY, 402, 29, 4],
  ['review', 'v2에서 v3로 옮긴 후기 (Tailwind 제거)', '김서준', 5 * DAY + 2 * HOUR, 1180, 92, 9],
  ['review', '스위스 테마로 포트폴리오 바꿨어요', '최지우', 2 * DAY + HOUR, 310, 25, 3, { image: '포트폴리오 첫 화면' }],
  ['review', 'NEOWAVE로 관리자 화면 2주 만에 만든 후기', '박도윤', 6 * HOUR, 230, 18, 4, { image: '관리자 화면' }],
];

const REPLIES: Record<string, string[]> = {
  notice: ['확인했습니다', '공지 감사합니다', '정리해 주셔서 감사해요', '점검 시간 알려 주셔서 감사해요'],
  free: ['저도 같은 생각이에요!', 'ㅋㅋ 공감합니다', '좋은 글 감사해요', '저는 조금 다르게 생각해요. 상황마다 다른 것 같아요.', '다음에 후기도 올려 주세요', '오 이거 저도 해 봐야겠네요'],
  qna: ['저도 같은 문제를 겪었는데 버전을 올리니 해결됐어요.', '재현 코드를 올려 주시면 같이 볼게요!', '문서 FAQ에 비슷한 내용이 있었던 것 같아요.', '해결되면 방법 공유 부탁드려요', '저는 container query로 우회했어요.'],
  info: ['정리 감사합니다. 북마크했어요!', '팀에 공유했어요', '두 번째 항목 덕분에 시간을 아꼈어요', '예시 하나만 더 있으면 좋겠어요', '최고의 글이네요'],
  review: ['후기 잘 읽었어요', '저희 팀도 도입을 고민 중인데 도움이 됐어요', '아쉬운 점 공감해요', '화면 캡처도 보고 싶어요!'],
};
const PEOPLE = ['이하은', '박도윤', '최지우', '정민재', '윤서아', '한지호', '오세린', '강태오', '임채원', '송유나'];
const USER_ID: Record<string, string> = {
  [ME.name]: ME.id,
  운영팀: 'u-admin',
  ...Object.fromEntries(PEOPLE.map((name, index) => [name, `u-${index + 1}`])),
};
const person = (name: string) => ({ authorId: USER_ID[name] ?? `u-${name}`, authorName: name });

function initialState(): BoardState {
  const posts: BoardPost[] = [];
  const comments: BoardComment[] = [];
  // 오래된 글부터 번호를 매긴다(새 글이 큰 번호)
  const rows = [...ROWS].sort((a, b) => b[3] - a[3]);
  rows.forEach(([categoryId, title, author, ago, views, recommends, count, extra = {}], index) => {
    const id = index + 1;
    const createdAt = NOW - ago;
    const attachments: BoardAttachment[] = (extra.files ?? []).map(([name, size, type], i) => ({ id: `f${id}-${i}`, name, size, type }));
    let body = CUSTOM[title] ?? BODY[categoryId];
    if (extra.image) {
      const image: BoardAttachment = { id: `img${id}`, name: `${extra.image}.png`, size: 420_000 + id * 3100, type: 'image/png' };
      attachments.unshift(image);
      body = `${body.split('\n\n')[0]}\n\n![${extra.image}](attachment:${image.id})\n\n${body.split('\n\n').slice(1).join('\n\n')}`.trim();
    }
    posts.push({
      id,
      categoryId,
      title,
      body,
      ...person(author),
      createdAt,
      views,
      recommends,
      pinned: !!extra.pinned,
      secret: !!extra.secret,
      allowComments: true,
      attachments,
    });
    const pool = REPLIES[categoryId] ?? REPLIES.free;
    let first: string | undefined;
    for (let i = 0; i < count; i++) {
      const at = Math.min(NOW - MIN, createdAt + (i + 1) * Math.max(2 * MIN, Math.floor(ago / (count + 2))));
      const reply = i > 0 && i % 3 === 2 && first;
      // 질문 글에는 가끔 비밀 댓글(쓴이·글쓴이만), 몇몇은 내가 단 댓글
      const name = reply ? author : i === 1 && id % 4 === 0 ? ME.name : PEOPLE[(id + i * 3) % PEOPLE.length];
      const comment: BoardComment = {
        id: `c${id}-${i}`,
        postId: id,
        parentId: reply ? first : undefined,
        ...person(name),
        text: reply ? (categoryId === 'qna' ? '답변 감사합니다! 말씀하신 대로 해 볼게요.' : '읽어 주셔서 감사해요 :)') : pool[(id + i) % pool.length],
        createdAt: at,
        updatedAt: i === 0 && id % 5 === 0 ? at + 3 * MIN : undefined,
        secret: categoryId === 'qna' && !reply && i % 4 === 1 ? true : undefined,
      };
      if (!first) first = comment.id;
      comments.push(comment);
    }
  });
  return { categories: CATEGORIES, posts, comments, recommended: [], draft: null };
}

/* ---- 저장소 --------------------------------------------------------------------------- */

let state: BoardState = initialState();
const listeners = new Set<() => void>();
/** 이번 방문에서 이미 센 글 — 같은 글을 다시 열어도(StrictMode 두 번 실행 포함) 조회수는 한 번만 */
const viewed = new Set<number>();

function commit(next: BoardState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function subscribeBoard(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getBoard = () => state;

/** 저장소 전체 — 바뀌면 다시 그린다 */
export function useBoard(): BoardState {
  return useSyncExternalStore(subscribeBoard, getBoard, getBoard);
}

/** 글 하나 — 주소의 문자열 번호도 받는다 */
export const getPost = (id: number | string | null | undefined, from: BoardState = state) =>
  id == null || id === '' ? undefined : from.posts.find((post) => post.id === Number(id));

/** 글의 댓글(지운 자리 포함, 시간 순). 답글은 parentId로 묶는다 */
export const commentsOf = (postId: number, from: BoardState = state) =>
  from.comments.filter((comment) => comment.postId === postId).sort((a, b) => a.createdAt - b.createdAt);

/* 글 */

export function createPost(input: BoardPostInput): BoardPost {
  const id = Math.max(0, ...state.posts.map((post) => post.id)) + 1;
  const post: BoardPost = { ...input, id, authorId: ME.id, authorName: ME.name, createdAt: Date.now(), views: 0, recommends: 0 };
  commit({ ...state, posts: [...state.posts, post] });
  return post;
}

export function updatePost(id: number, input: BoardPostInput) {
  commit({ ...state, posts: state.posts.map((post) => (post.id === id ? { ...post, ...input, updatedAt: Date.now() } : post)) });
}

export function deletePost(id: number) {
  commit({
    ...state,
    posts: state.posts.filter((post) => post.id !== id),
    comments: state.comments.filter((comment) => comment.postId !== id),
  });
}

/** 글을 열 때 — 방문마다 한 번만 센다 */
export function addView(id: number) {
  if (viewed.has(id) || !getPost(id)) return;
  viewed.add(id);
  commit({ ...state, posts: state.posts.map((post) => (post.id === id ? { ...post, views: post.views + 1 } : post)) });
}

/** 추천 켜고 끄기 → 켜졌으면 true */
export function toggleRecommend(id: number): boolean {
  const on = !state.recommended.includes(id);
  commit({
    ...state,
    recommended: on ? [...state.recommended, id] : state.recommended.filter((value) => value !== id),
    posts: state.posts.map((post) => (post.id === id ? { ...post, recommends: post.recommends + (on ? 1 : -1) } : post)),
  });
  return on;
}

/* 댓글 */

export function addComment({ postId, parentId, text, secret }: { postId: number; parentId?: string; text: string; secret?: boolean }): BoardComment {
  const comment: BoardComment = {
    id: newId('comment'),
    postId,
    parentId,
    authorId: ME.id,
    authorName: ME.name,
    text,
    createdAt: Date.now(),
    secret: secret || undefined,
  };
  commit({ ...state, comments: [...state.comments, comment] });
  return comment;
}

export function editComment(id: string, text: string) {
  commit({ ...state, comments: state.comments.map((comment) => (comment.id === id ? { ...comment, text, updatedAt: Date.now() } : comment)) });
}

/** 답글이 있으면 자리만 남기고(deleted), 없으면 지운다. 마지막 답글을 지우면 자리만 남은 부모도 사라진다 */
export function removeComment(id: string) {
  const target = state.comments.find((comment) => comment.id === id);
  if (!target) return;
  const hasReplies = state.comments.some((comment) => comment.parentId === id);
  let comments = hasReplies
    ? state.comments.map((comment) => (comment.id === id ? { ...comment, deleted: true, text: '' } : comment))
    : state.comments.filter((comment) => comment.id !== id);
  const parent = target.parentId ? comments.find((comment) => comment.id === target.parentId) : undefined;
  if (parent?.deleted && !comments.some((comment) => comment.parentId === parent.id))
    comments = comments.filter((comment) => comment.id !== parent.id);
  commit({ ...state, comments });
}

/* 분류 */

export function addCategory(name: string): BoardCategory {
  const category: BoardCategory = { id: newId('category'), name: name.trim() };
  commit({ ...state, categories: [...state.categories, category] });
  return category;
}

export function renameCategory(id: string, name: string) {
  commit({ ...state, categories: state.categories.map((category) => (category.id === id ? { ...category, name: name.trim() } : category)) });
}

/** 분류를 to번째 자리로 옮긴다 */
export function moveCategory(id: string, to: number) {
  const from = state.categories.findIndex((category) => category.id === id);
  if (from < 0) return;
  const categories = [...state.categories];
  const [moved] = categories.splice(from, 1);
  categories.splice(Math.max(0, Math.min(to, categories.length)), 0, moved);
  commit({ ...state, categories });
}

/** 분류를 지운다. 글은 moveTo 분류로 옮기고, null이면 글도 함께 지운다 */
export function deleteCategory(id: string, moveTo: string | null) {
  const gone = new Set(state.posts.filter((post) => post.categoryId === id).map((post) => post.id));
  commit({
    ...state,
    categories: state.categories.filter((category) => category.id !== id),
    posts: moveTo
      ? state.posts.map((post) => (post.categoryId === id ? { ...post, categoryId: moveTo } : post))
      : state.posts.filter((post) => !gone.has(post.id)),
    comments: moveTo ? state.comments : state.comments.filter((comment) => !gone.has(comment.postId)),
  });
}

/* 임시 저장 */

export function saveDraft(draft: Omit<BoardDraft, 'savedAt'>): BoardDraft {
  const saved = { ...draft, savedAt: Date.now() };
  commit({ ...state, draft: saved });
  return saved;
}

export function clearDraft() {
  if (state.draft) commit({ ...state, draft: null });
}

/* ---- 계산 ----------------------------------------------------------------------------- */

export const categoryName = (id: string, from: BoardState = state) =>
  id === BOARD_ALL ? '전체' : (from.categories.find((category) => category.id === id)?.name ?? '분류 없음');

/** 분류별 글 수 + 'all' */
export function postCounts(from: BoardState = state): Record<string, number> {
  const counts: Record<string, number> = { [BOARD_ALL]: from.posts.length };
  for (const category of from.categories) counts[category.id] = 0;
  for (const post of from.posts) counts[post.categoryId] = (counts[post.categoryId] ?? 0) + 1;
  return counts;
}

const countCache = new WeakMap<BoardComment[], Map<number, number>>();
/** 글별 댓글 수(지운 자리 제외) */
export function commentCounts(from: BoardState = state): Map<number, number> {
  const cached = countCache.get(from.comments);
  if (cached) return cached;
  const counts = new Map<number, number>();
  for (const comment of from.comments) if (!comment.deleted) counts.set(comment.postId, (counts.get(comment.postId) ?? 0) + 1);
  countCache.set(from.comments, counts);
  return counts;
}

/** 24시간 안에 올라온 글 — 제목 옆 N */
export const isNew = (post: Pick<BoardPost, 'createdAt'>, now: number = Date.now()) => now - post.createdAt < DAY;

/** 그림이 있는 글 — 제목 옆 그림 아이콘 */
export const hasImage = (post: Pick<BoardPost, 'body'> & Partial<Pick<BoardPost, 'attachments'>>) =>
  !!post.attachments?.some((file) => file.type.startsWith('image/')) || /!\[[^\]]*\]\([^)]+\)/.test(post.body);

/** 비밀글은 글쓴이만 */
export const canRead = (post: Pick<BoardPost, 'secret' | 'authorId'>) => !post.secret || post.authorId === ME.id;

/** 비밀 댓글은 댓글 쓴이와 글쓴이만 */
export const canSeeComment = (comment: Pick<BoardComment, 'secret' | 'authorId'>, post: Pick<BoardPost, 'authorId'>) =>
  !comment.secret || comment.authorId === ME.id || post.authorId === ME.id;

export const isMine = (item: { authorId: string }) => item.authorId === ME.id;

export const isRecommended = (id: number, from: BoardState = state) => from.recommended.includes(id);

const pad = (value: number) => String(value).padStart(2, '0');

/** 목록 날짜 — 오늘이면 "14:05", 아니면 "26.12.03" */
export function boardDate(at: number, now: number = Date.now()): string {
  const date = new Date(at);
  const today = new Date(now);
  if (date.toDateString() === today.toDateString()) return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${pad(date.getFullYear() % 100)}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

/** 보기 날짜 — "2026.12.03 14:05" */
export function boardDateTime(at: number): string {
  const date = new Date(at);
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type BoardSearchField = 'title' | 'body' | 'titleBody' | 'author';
export type BoardSort = 'latest' | 'views' | 'recommends';

/** 본문에서 마크다운 기호를 뺀 글자(검색·미리보기) */
export const plainBody = (body: string) =>
  body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^(#{1,6} |[-*] |\d+\. |> )/gm, '')
    .replace(/\*\*|`{1,3}/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 분류·검색·정렬 — 고정 글도 일반 글처럼 함께 거른다(목록이 위로 따로 뺀다) */
export function filterPosts(
  posts: BoardPost[],
  { categoryId = BOARD_ALL, field = 'titleBody', query = '', sort = 'latest' }: { categoryId?: string; field?: BoardSearchField; query?: string; sort?: BoardSort } = {},
): BoardPost[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const text = (post: BoardPost) => {
    if (field === 'title') return post.title;
    if (field === 'author') return post.authorName;
    if (field === 'body') return post.secret && !canRead(post) ? '' : plainBody(post.body);
    return `${post.title} ${post.secret && !canRead(post) ? '' : plainBody(post.body)}`;
  };
  const found = posts.filter(
    (post) =>
      (categoryId === BOARD_ALL || post.categoryId === categoryId) &&
      (!words.length || words.every((word) => text(post).toLowerCase().includes(word))),
  );
  const key: Record<BoardSort, (post: BoardPost) => number> = {
    latest: (post) => post.id,
    views: (post) => post.views,
    recommends: (post) => post.recommends,
  };
  return found.sort((a, b) => key[sort](b) - key[sort](a) || b.id - a.id);
}

/** 보기 아래 "이전 글·다음 글" — 같은 분류(또는 전체)에서 번호 순 */
export function adjacentPosts(id: number, categoryId: string = BOARD_ALL, from: BoardState = state) {
  const list = filterPosts(from.posts, { categoryId });
  const index = list.findIndex((post) => post.id === id);
  return { newer: index > 0 ? list[index - 1] : undefined, older: index >= 0 ? list[index + 1] : undefined };
}

/* ---- 주소 ------------------------------------------------------------------------------ */

const page = (id: string) => `${layoutHref}?layout=${id}`;

/** 게시판 페이지 주소 — 링크로 옮겨 다녀야 사이드바의 지금 항목이 따라온다 */
export const boardHref = {
  list: (category?: string) => (category && category !== BOARD_ALL ? `${page('NW-L-BOARD-LIST')}&category=${encodeURIComponent(category)}` : page('NW-L-BOARD-LIST')),
  /** category를 주면 보기의 이전 글·다음 글이 그 분류 안에서 */
  view: (id: number, category?: string) =>
    `${page('NW-L-BOARD-VIEW')}&post=${id}${category && category !== BOARD_ALL ? `&category=${encodeURIComponent(category)}` : ''}`,
  write: (category?: string) => (category && category !== BOARD_ALL ? `${page('NW-L-BOARD-WRITE')}&category=${encodeURIComponent(category)}` : page('NW-L-BOARD-WRITE')),
  edit: (id: number) => `${page('NW-L-BOARD-WRITE')}&edit=${id}`,
};

/** 코드에서 페이지를 옮길 때(등록 뒤 보기로, 삭제 뒤 목록으로) */
export function goBoard(href: string) {
  window.location.hash = href;
}

const readParam = (name: string) => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get(name);
const subscribeHash = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

/** 주소의 &name= 값 — 같은 페이지 안에서 링크가 바뀌어도(다음 글) 따라온다 */
export function useBoardParam(name: string): string | null {
  return useSyncExternalStore(subscribeHash, () => readParam(name), () => null);
}
