/*
 * 커뮤니티(NW-L-COMMUNITY-MAIN · SUB · BOARD)의 데이터와 계산 — React 없이 테스트한다(community-data.test.mjs).
 * 바뀌는 상태(공감 · 저장 · 글쓰기 …)는 community-store.ts.
 *
 *   BOARDS        게시판 여섯 — 분류색 번호(cat)는 게시판에 고정
 *   queryPosts    모아 보기 · 게시판 · 말머리 · 검색어 · 정렬
 *   rankPosts     기간 안의 인기글 순서 — 공감 · 댓글 · 조회
 *   asBoardPost   게시판 표(board-post-list)가 받는 글 모양으로
 */
import type { IconName } from '@neowave/core';
import type { ThreadComment, ThreadPerson } from '../modules/commentsData';
import type { SocialArtName } from '../modules/social-art';
import type { BoardPost } from './board-data';
import type { ThumbTone } from './thumb-art';

export const COMMUNITY_NAME = 'MADANG';

/* ---- 게시판 ---------------------------------------------------------------------------- */

export type BoardId = 'free' | 'ask' | 'cook' | 'home' | 'sport' | 'trip';

export interface CommunityBoard {
  id: BoardId;
  name: string;
  description: string;
  icon: IconName;
  /** 분류색 번호 — 화면 어디서나 같다 */
  cat: 1 | 2 | 3 | 4 | 5 | 6;
  /** 말머리 */
  heads: string[];
  members: number;
  rules: string[];
}

export const BOARDS: CommunityBoard[] = [
  {
    id: 'free',
    name: '수다',
    description: '오늘 있었던 일부터 요즘 하는 고민까지, 편하게 이야기해요.',
    icon: 'message-circle',
    cat: 1,
    heads: ['일상', '고민', '자랑', '추천'],
    members: 18420,
    rules: ['서로 존댓말로 이야기해요.', '광고와 홍보 글은 지워져요.', '다른 사람의 사진은 허락을 받고 올려요.'],
  },
  {
    id: 'ask',
    name: '질문',
    description: '살면서 생긴 궁금증, 먼저 겪어 본 이웃이 답해 줘요.',
    icon: 'circle-help',
    cat: 2,
    heads: ['생활', '구매', '디지털'],
    members: 15130,
    rules: ['제목에 무엇이 궁금한지 적어요.', '해 본 방법을 함께 쓰면 답이 빨라요.', '도움이 된 답에는 공감을 눌러 주세요.'],
  },
  {
    id: 'cook',
    name: '요리',
    description: '냉장고 털기부터 주말 베이킹까지, 해 먹은 것을 나눠요.',
    icon: 'chef-hat',
    cat: 3,
    heads: ['집밥', '베이킹', '동네 맛집'],
    members: 12870,
    rules: ['재료와 양을 함께 적어요.', '다른 곳의 조리법은 출처를 남겨요.', '가게 홍보는 받지 않아요.'],
  },
  {
    id: 'home',
    name: '집꾸미기',
    description: '방 한 칸도 좋아요. 바꿔 본 자리와 비용을 보여 주세요.',
    icon: 'armchair',
    cat: 4,
    heads: ['방 소개', '가구', '수납'],
    members: 10940,
    rules: ['바꾸기 전 사진이 있으면 함께 올려요.', '가격은 산 때를 같이 적어요.', '협찬받은 제품은 꼭 밝혀요.'],
  },
  {
    id: 'sport',
    name: '운동',
    description: '첫 1km도 기록이에요. 같이 움직일 사람을 찾아요.',
    icon: 'dumbbell',
    cat: 5,
    heads: ['달리기', '근력', '자전거'],
    members: 9310,
    rules: ['아프면 쉬어요. 통증은 병원에서 확인해요.', '체형을 평가하는 말은 하지 않아요.', '모임은 사람이 많은 곳에서 만나요.'],
  },
  {
    id: 'trip',
    name: '여행',
    description: '다녀온 길과 쓸 만한 팁, 다음에 가고 싶은 곳을 모아요.',
    icon: 'mountain',
    cat: 6,
    heads: ['국내', '해외', '캠핑'],
    members: 11560,
    rules: ['다녀온 때를 함께 적어요.', '출입이 막힌 곳은 올리지 않아요.', '쓰레기는 되가져와요.'],
  },
];

export const boardOf = (id: BoardId) => BOARDS.find((board) => board.id === id)!;
export const isBoardId = (value: string | null | undefined): value is BoardId => BOARDS.some((board) => board.id === value);

/* ---- 사람 ------------------------------------------------------------------------------ */

export const LEVELS = ['새싹', '이웃', '단골', '터줏대감'] as const;

export interface CommunityPerson extends ThreadPerson {
  /** LEVELS의 자리 */
  level: 0 | 1 | 2 | 3;
  staff?: boolean;
}

const person = (id: string, name: string, initials: string, level: CommunityPerson['level'], staff?: boolean): CommunityPerson => ({
  id,
  name,
  initials,
  level,
  staff,
  title: staff ? '운영진' : LEVELS[level],
});

export const ME = person('me', '서준', '서준', 1);
export const PEOPLE: CommunityPerson[] = [
  ME,
  person('mogwa', '모과나무', '모과', 3),
  person('dubu', '두부한모', '두부', 2),
  person('slow', '느린걸음', '느린', 3),
  person('window', '창가자리', '창가', 2),
  person('runner', '밤샘러너', '러너', 1),
  person('barley', '보리차', '보리', 1),
  person('sock', '양말한짝', '양말', 0),
  person('wood', '주말목수', '목수', 2),
  person('gate', '파란대문', '대문', 1),
  person('keeper', '마당지기', '지기', 3, true),
];
export const personOf = (id: string) => PEOPLE.find((item) => item.id === id) ?? person(id, '떠난 이웃', '?', 0);

/* ---- 글 -------------------------------------------------------------------------------- */

export interface CommunityCover {
  icon: IconName;
  tone: ThumbTone;
  /** 장면 그림이 있으면 아이콘 대신 */
  art?: SocialArtName;
}

export interface CommunityPost {
  id: number;
  boardId: BoardId;
  /** 말머리 */
  head: string;
  title: string;
  /** 간단한 마크다운(board-shared의 BoardBody) */
  body: string;
  authorId: string;
  createdAt: number;
  updatedAt?: number;
  views: number;
  likes: number;
  cover?: CommunityCover;
  /** 질문 게시판 — 답을 찾았나 */
  solved?: boolean;
  /** 맨 위 고정 글. 순위와 목록 수에서는 뺀다 */
  notice?: boolean;
  thread: ThreadComment[];
}

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

const REPLIES: Record<BoardId, string[]> = {
  free: ['저도 딱 그래요. 읽다가 웃었어요.', '이런 글 덕분에 마당에 자주 와요.', '저희 동네도 비슷해요!', '다음 이야기도 꼭 올려 주세요.', '마음이 편해지는 글이네요.'],
  ask: ['저는 구연산 물을 뿌리고 10분 뒤에 닦았더니 깨끗해졌어요.', '같은 걸로 고생했는데 설명서 맨 뒤에 방법이 있더라고요.', '사진도 올려 주시면 더 정확히 말씀드릴 수 있어요.', '저도 궁금했는데 덕분에 배워 가요.', '고객센터에 물어보니 무상으로 바꿔 줬어요.'],
  cook: ['오늘 저녁은 이걸로 정했어요.', '간장 대신 국간장을 조금 섞어도 맛있어요.', '불 세기를 알려 주셔서 바로 성공했어요.', '아이도 잘 먹을 것 같아요.', '남은 건 다음 날 볶음밥으로 먹었어요.'],
  home: ['조명 하나로 분위기가 이렇게 달라지네요.', '선반은 어디 제품인지 궁금해요.', '저도 주말에 가구를 옮겨 봐야겠어요.', '비용까지 적어 주셔서 큰 도움이 됐어요.', '창가 쪽이 정말 마음에 들어요.'],
  sport: ['저도 이번 주부터 다시 시작했어요.', '페이스 욕심을 버리니 오래가더라고요.', '무릎 보호대는 꼭 챙기세요!', '주말에 같이 뛰실 분 계신가요?', '기록보다 꾸준함이 멋져요.'],
  trip: ['지난달에 다녀왔는데 사진 보니 또 가고 싶어요.', '주차는 어디에 하셨어요?', '아이와 가기에도 괜찮을까요?', '해 뜨는 시간은 꼭 미리 확인하세요.', '지도에 저장해 뒀어요. 고맙습니다.'],
};
const AUTHORS = ['dubu', 'slow', 'barley', 'window', 'mogwa', 'gate', 'sock', 'wood', 'runner'];

/** 데모 댓글 n개 — 글 번호로 정해져 늘 같다. 4개를 넘으면 첫 댓글에 글쓴이가 답한다 */
function demoThread(id: number, boardId: BoardId, authorId: string, createdAt: number, n: number, now: number): ThreadComment[] {
  const people = AUTHORS.filter((name) => name !== authorId);
  const pool = [...REPLIES[boardId], ...(boardId === 'free' ? [] : REPLIES.free)];
  const answered = n > 4;
  const roots = Math.min(answered ? n - 1 : n, pool.length);
  const span = now - createdAt;
  return Array.from({ length: roots }, (_, i) => {
    const at = createdAt + (span * (i + 1)) / (roots + 2);
    return {
      id: `c-${id}-${i}`,
      authorId: people[(id + i * 2) % people.length]!,
      at,
      text: pool[(id + i) % pool.length]!,
      likes: (id * 3 + i * 5) % 9,
      replies:
        i === 0 && answered
          ? [{ id: `c-${id}-r`, authorId, at: at + span / (roots + 3), text: '읽어 주셔서 고마워요. 궁금한 건 편하게 물어봐 주세요!', likes: 2 }]
          : undefined,
    };
  });
}

type Seed = [
  boardId: BoardId,
  head: string,
  authorId: string,
  hoursAgo: number,
  views: number,
  likes: number,
  comments: number,
  title: string,
  body: string,
  extra?: Pick<CommunityPost, 'cover' | 'solved' | 'notice'>,
];

/** 새 글이 앞 — 번호는 뒤에서부터 매긴다 */
const SEEDS: Seed[] = [
  ['free', '일상', 'barley', 0.2, 41, 3, 1, '방금 첫눈 봤어요', '퇴근길에 올려다봤는데 조금씩 날리기 시작했어요. 다들 창밖 한번 보세요!'],
  ['ask', '생활', 'sock', 0.6, 58, 1, 0, '니트에 생긴 보풀, 면도기로 밀어도 되나요?', '아끼는 니트인데 팔꿈치에 보풀이 많이 생겼어요. 보풀 제거기를 사야 할지, 집에 있는 면도기로 해도 될지 궁금해요.', { solved: false }],
  ['cook', '집밥', 'dubu', 1.1, 312, 38, 4, '두부 한 모로 끝내는 저녁, 들기름 두부구이', '## 재료\n\n- 두부 한 모(단단한 것)\n- 들기름 두 숟갈\n- 간장 한 숟갈, 식초 조금\n\n## 만들기\n\n1. 두부는 키친타월로 감싸 10분 둬요.\n2. 들기름을 두르고 **약한 불에서 천천히** 구워요.\n3. 노릇해지면 간장과 식초를 섞어 한 번 둘러요.\n\n물기만 잘 빼도 절반은 성공이에요.', { cover: { icon: 'soup', tone: 2 } }],
  ['sport', '달리기', 'runner', 2.3, 486, 64, 6, '야근 끝나고 한강 5km, 밤에 뛰면 좋은 이유', '사람이 적고 바람이 시원해서 밤 달리기를 좋아해요. 다리 불빛을 하나씩 지나가는 재미도 있고요.\n\n## 챙기는 것\n\n- 반사띠가 있는 조끼\n- 작은 물병\n- 이어폰은 한쪽만\n\n> 빨리 뛰는 날보다 나온 날을 세는 게 오래가요.', { cover: { icon: 'footprints', tone: 1, art: 'night' } }],
  ['home', '수납', 'window', 3.5, 274, 29, 3, '현관이 좁아서 신발장을 세로로 바꿨어요', '문을 열면 신발이 먼저 보이는 게 늘 신경 쓰였어요. 폭 30cm짜리 세로 신발장으로 바꾸니 여섯 켤레가 더 들어가요.', { cover: { icon: 'door-open', tone: 3 } }],
  ['trip', '국내', 'slow', 5, 2140, 218, 11, '성산에서 새벽 다섯 시, 해가 뜨기까지 40분', '알람을 세 개 맞추고 나왔어요. 도착했을 때는 캄캄했는데, 바다 쪽부터 천천히 밝아졌어요.\n\n## 가기 전에\n\n- 해 뜨는 시간보다 **50분 일찍** 도착하면 여유로워요.\n- 정상은 바람이 세요. 얇은 옷을 여러 겹 입으세요.\n- 내려와서 먹는 해장국까지가 한 코스예요.\n\n## 기억에 남은 것\n\n다 같이 조용해지는 순간이 있어요. 해가 올라오기 직전 1분쯤, 아무도 말을 안 해요. 그게 제일 좋았어요.', { cover: { icon: 'sunrise', tone: 2, art: 'sunset' } }],
  ['ask', '디지털', 'gate', 6.5, 190, 4, 0, '공유기를 거실 말고 복도에 두면 나아질까요?', '안방에서만 자꾸 끊겨요. 집 구조가 길쭉한 편이에요. 공유기를 옮기는 것과 하나 더 사는 것 중에 무엇이 나을까요?', { solved: false }],
  ['free', '추천', 'mogwa', 7.2, 894, 97, 9, '올해 읽은 책 가운데 다시 펼친 세 권', '1. 짧은 산문집 — 자기 전에 두 쪽씩\n2. 오래된 여행기 — 지도와 함께 보면 두 배로 재미있어요\n3. 식물 도감 — 산책이 달라져요\n\n여러분의 올해 책도 알려 주세요.', { cover: { icon: 'book-open', tone: 4 } }],
  ['home', '방 소개', 'wood', 9, 1620, 176, 10, '여섯 평 원룸, 벽 하나 안 뚫고 나눈 세 자리', '자는 곳, 일하는 곳, 쉬는 곳을 나누고 싶었어요. 전셋집이라 못은 하나도 쓰지 않았어요.\n\n## 바꾼 것\n\n- 침대 머리맡에 낮은 책장을 돌려놓아 칸막이로\n- 천장등은 끄고 스탠드 세 개\n- 책상은 창을 옆에 두고\n\n## 든 돈\n\n모두 **18만 원**이고, 책장이 절반이에요.', { cover: { icon: 'armchair', tone: 1, art: 'arch' } }],
  ['cook', '베이킹', 'barley', 11, 540, 58, 5, '실패 없는 식빵, 물 온도만 지켰어요', '세 번 실패하고 알았어요. 문제는 반죽이 아니라 물 온도였어요. 손목에 떨어뜨렸을 때 따뜻하다 싶은 정도면 충분해요.', { cover: { icon: 'sandwich', tone: 3 } }],
  ['sport', '자전거', 'gate', 13, 233, 21, 2, '출퇴근 자전거 한 달, 교통비보다 좋은 것', '편도 7km를 한 달 탔어요. 교통비도 줄었지만 아침에 머리가 맑아지는 게 제일 좋아요.', { cover: { icon: 'bike', tone: 4 } }],
  ['free', '고민', 'sock', 15, 671, 44, 8, '이사 온 지 두 달, 이웃에게 인사해도 될까요?', '엘리베이터에서 눈인사만 하고 있어요. 귤이라도 조금 나누면 부담스러우실까요?'],
  ['ask', '구매', 'barley', 18, 402, 12, 4, '겨울 이불, 구스와 양모 가운데 뭐가 나을까요?', '추위를 많이 타는데 무거운 이불은 답답해요. 둘 다 써 보신 분 계신가요?', { solved: true }],
  ['trip', '캠핑', 'wood', 21, 1105, 121, 7, '겨울 캠핑 첫날 밤에 배운 다섯 가지', '1. 바닥 냉기가 공기보다 무서워요. 매트는 두 장.\n2. 침낭 안에 따뜻한 물통 하나.\n3. 난로를 켜면 **환기는 꼭**, 일산화탄소 경보기도 함께.\n4. 손전등 건전지는 주머니에.\n5. 아침 국물은 전날 준비해요.', { cover: { icon: 'tent', tone: 2 } }],
  ['free', '자랑', 'me', 26, 358, 33, 3, '1년 키운 로즈마리에 꽃이 폈어요', '작은 화분으로 시작했는데 드디어 연보라 꽃이 폈어요. 창을 열 때마다 향이 나요.', { cover: { icon: 'leaf', tone: 3, art: 'rings' } }],
  ['home', '가구', 'mogwa', 30, 912, 85, 6, '중고 의자를 사포질해서 새로 칠했어요', '만 원에 데려온 의자예요. 사포 두 장과 수성 페인트 한 통, 주말 하루면 충분했어요.', { cover: { icon: 'brush', tone: 4 } }],
  ['cook', '동네 맛집', 'slow', 34, 1330, 109, 9, '시장 안쪽 골목, 네 자리뿐인 칼국숫집', '간판이 작아서 두 번을 지나쳤어요. 면은 주문하면 그때 썰어요. 점심은 열한 시 반 전에 가야 앉을 수 있어요.', { cover: { icon: 'utensils', tone: 1 } }],
  ['sport', '근력', 'window', 40, 618, 52, 5, '턱걸이 0개에서 5개까지, 석 달 기록', '매달리기 30초부터 시작했어요. 내려올 때 천천히 버티는 연습이 가장 도움이 됐어요.', { cover: { icon: 'dumbbell', tone: 2 } }],
  ['ask', '생활', 'runner', 46, 276, 7, 3, '화장실 거울 물때, 무엇으로 지우세요?', '세제로 닦아도 하얗게 남아요. 흠집 없이 지우는 방법이 있을까요?', { solved: true }],
  ['trip', '해외', 'window', 52, 1487, 143, 8, '혼자 간 교토, 버스를 안 타고 걸은 사흘', '하루에 2만 보쯤 걸었어요. 골목마다 멈추다 보니 계획한 곳의 절반만 갔는데, 그래서 더 좋았어요.', { cover: { icon: 'map', tone: 3, art: 'rain' } }],
  ['free', '일상', 'slow', 60, 431, 40, 4, '동네 도서관 창가 자리의 단골들', '토요일 아침마다 같은 분들을 봐요. 한 번도 말을 해 본 적은 없는데 안 보이면 궁금해져요.'],
  ['home', '수납', 'dubu', 70, 705, 61, 4, '싱크대 아래 한 칸, 천 원짜리 바구니로 정리', '바구니 네 개로 나눴어요. 꺼낼 때 통째로 당기면 돼서 안쪽 물건도 잊지 않게 됐어요.', { cover: { icon: 'package', tone: 1 } }],
  ['cook', '집밥', 'me', 82, 389, 27, 3, '냉장고에 남은 채소로 끓인 카레', '양파를 오래 볶는 게 전부예요. 20분쯤 볶으니 따로 설탕을 넣지 않아도 달아요.', { cover: { icon: 'salad', tone: 4 } }],
  ['sport', '달리기', 'slow', 95, 1240, 132, 9, '마흔에 시작한 달리기, 첫 10km를 완주했어요', '처음에는 3분도 못 뛰었어요. 걷고 뛰기를 섞어 일곱 달, 드디어 쉬지 않고 10km를 채웠어요.\n\n기록은 **1시간 14분**. 저에게는 최고의 숫자예요.', { cover: { icon: 'trophy', tone: 2 } }],
  ['ask', '디지털', 'mogwa', 110, 344, 9, 2, '사진이 2만 장인데 어떻게 정리하세요?', '해마다 폴더를 나누다 포기했어요. 꾸준히 하고 계신 방법이 궁금해요.', { solved: false }],
  ['trip', '국내', 'dubu', 130, 978, 88, 6, '기차 타고 당일치기, 동해 바닷가 마을', '아침 일곱 시 기차로 가서 저녁 여덟 시에 돌아왔어요. 바다를 보며 먹은 물회가 하루의 절반이었어요.', { cover: { icon: 'train-front', tone: 4 } }],
  ['free', '추천', 'window', 150, 823, 72, 7, '비 오는 날 듣기 좋은 조용한 음악', '가사가 없는 피아노 곡을 자주 들어요. 창가에서 들으면 빗소리와 섞여서 좋아요.', { cover: { icon: 'music', tone: 1 } }],
  ['cook', '베이킹', 'mogwa', 176, 660, 54, 5, '오븐 없이 프라이팬으로 만든 스콘', '약한 불에 뚜껑을 덮고 앞뒤로 8분씩. 겉은 바삭하고 속은 촉촉해요.', { cover: { icon: 'coffee', tone: 2 } }],
  ['home', '방 소개', 'gate', 210, 1392, 127, 8, '창문 하나뿐인 방에 햇빛을 오래 두는 법', '거울을 창 맞은편에 두었더니 오후 네 시까지 밝아요. 커튼은 얇은 흰색으로 바꿨어요.', { cover: { icon: 'sun', tone: 3 } }],
  ['sport', '자전거', 'wood', 260, 512, 37, 3, '자전거 체인 청소, 20분이면 끝나요', '칫솔과 걸레, 체인 기름만 있으면 돼요. 소리가 사라지니 페달이 가벼워진 느낌이에요.', { cover: { icon: 'wrench', tone: 1 } }],
  ['ask', '구매', 'window', 310, 455, 11, 5, '혼자 쓰는 밥솥, 3인용이면 충분할까요?', '주말에 한꺼번에 해서 얼려 두는 편이에요. 3인용과 6인용 사이에서 고민이에요.', { solved: true }],
  ['trip', '캠핑', 'slow', 380, 1876, 164, 10, '아이와 첫 캠핑, 텐트보다 먼저 챙길 것', '텐트는 빌려도 괜찮아요. 여벌 양말, 손전등, 좋아하는 간식이 먼저예요. 밤에는 별자리 책 한 권이면 충분했어요.', { cover: { icon: 'tree-pine', tone: 2 } }],
  ['free', '고민', 'dubu', 450, 990, 66, 9, '퇴근하고 아무것도 못 하는 날이 많아요', '책상에 앉기까지가 제일 힘들어요. 10분만 하자고 정해도 그 10분이 어렵네요. 다들 어떻게 시작하세요?'],
  ['home', '가구', 'wood', 560, 1718, 151, 7, '합판 한 장으로 만든 벤치, 도면도 올려요', '재단은 목재상에서 해 줘요. 집에서는 사포질과 조립만 하면 돼요.\n\n- 합판 18mm 한 장\n- 나사 24개\n- 목공 본드\n\n두 시간이면 앉을 수 있어요.', { cover: { icon: 'crop', tone: 4 } }],
  ['cook', '집밥', 'window', 620, 1104, 93, 6, '일주일 반찬, 일요일 한 시간 반이면 돼요', '불을 쓰는 것 셋, 무치는 것 둘로 나눠요. 순서만 정해 두면 설거지도 한 번이에요.', { cover: { icon: 'utensils', tone: 3 } }],
  ['free', '일상', 'keeper', 50, 3210, 46, 2, '12월 마당 모임 안내 — 토요일 오후, 뜨개와 차', '이번 달 모임은 **뜨개와 차**예요.\n\n- 언제: 셋째 토요일 오후 두 시\n- 어디서: 마당 2층 작은 방\n- 준비물: 없어요. 실과 바늘은 저희가 챙겨요.\n\n처음 오셔도 괜찮아요. 혼자 오시는 분이 더 많아요.', { notice: true }],
  ['free', '일상', 'keeper', 190, 5480, 31, 1, '게시판 이용 규칙이 조금 바뀌었어요', '## 바뀐 점\n\n- 협찬받은 글은 제목에 꼭 밝혀 주세요.\n- 같은 질문이 있으면 그 글의 댓글로 이어 주세요.\n\n나머지는 그대로예요. 늘 다정하게 이야기해 주셔서 고맙습니다.', { notice: true }],
  ['free', '일상', 'keeper', 400, 4120, 22, 0, '처음 오신 분들께 — 마당을 편하게 쓰는 법', '1. 마음에 드는 게시판을 구독해요.\n2. 좋은 글에는 공감을 눌러요.\n3. 나중에 볼 글은 책갈피로 저장해요.\n\n궁금한 건 질문 게시판에 남겨 주세요.', { notice: true }],
];

export function demoPosts(now: number = Date.now()): CommunityPost[] {
  return SEEDS.map(([boardId, head, authorId, hoursAgo, views, likes, comments, title, body, extra], index) => {
    const id = 1000 + SEEDS.length - index;
    const createdAt = now - hoursAgo * HOUR;
    return { id, boardId, head, title, body, authorId, createdAt, views, likes, ...extra, thread: demoThread(id, boardId, authorId, createdAt, comments, now) };
  });
}

/* ---- 계산 ------------------------------------------------------------------------------ */

export const commentsIn = (thread: ThreadComment[]): number =>
  thread.reduce((sum, comment) => sum + (comment.deleted ? 0 : 1) + commentsIn(comment.replies ?? []), 0);

/** 인기글 모음에 들어오는 공감 수 */
export const HOT_LIKES = 80;

const heat = (post: CommunityPost) => post.likes * 4 + commentsIn(post.thread) * 6 + post.views / 20;

/** 기간 안의 글을 뜨거운 순서로(공지는 빼고) */
export function rankPosts(posts: CommunityPost[], period: number, now: number = Date.now()): CommunityPost[] {
  return posts.filter((post) => !post.notice && now - post.createdAt <= period).sort((a, b) => heat(b) - heat(a) || b.id - a.id);
}

/** 본문에서 마크다운 표시를 뺀 첫머리 — 목록의 한 줄 소개 */
export function excerptOf(body: string): string {
  return body
    .replace(/^#{1,4}\s.*$/gm, '')
    .replace(/^\s*(?:[-*>]|\d+\.)\s+/gm, '')
    .replace(/\*\*|`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 모아 보기(all · hot · saved · mine)나 게시판 */
export type CommunityScope = 'all' | 'hot' | 'saved' | 'mine' | BoardId;
export type CommunitySort = 'latest' | 'likes' | 'comments';

const SCOPES: readonly string[] = ['all', 'hot', 'saved', 'mine', ...BOARDS.map((board) => board.id)];
export const scopeFrom = (value: string | null | undefined): CommunityScope => (value && SCOPES.includes(value) ? (value as CommunityScope) : 'all');

const COLLECTIONS: Record<Exclude<CommunityScope, BoardId>, { name: string; icon: IconName; description: string }> = {
  all: { name: '전체글', icon: 'list', description: '모든 게시판의 글을 한 줄로 모아 봐요.' },
  hot: { name: '인기글', icon: 'flame', description: `공감을 ${HOT_LIKES}개 넘게 받은 글이 모여요.` },
  saved: { name: '저장한 글', icon: 'bookmark', description: '나중에 읽으려고 책갈피로 저장한 글이에요.' },
  mine: { name: '내가 쓴 글', icon: 'user-round', description: '내가 마당에 남긴 글이에요.' },
};
export const scopeInfo = (scope: CommunityScope) => (isBoardId(scope) ? boardOf(scope) : COLLECTIONS[scope]);

/** 게시판 표(board-post-list)가 받는 모양 — 분류는 게시판, 추천은 공감, 공지는 고정. 그림이 있으면 그림 표시가 붙는다 */
export const asBoardPost = (post: CommunityPost): BoardPost => ({
  id: post.id,
  categoryId: post.boardId,
  title: post.title,
  body: post.body,
  authorId: post.authorId,
  authorName: personOf(post.authorId).name,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
  views: post.views,
  recommends: post.likes,
  pinned: !!post.notice,
  secret: false,
  allowComments: true,
  attachments: post.cover ? [{ id: 'cover', name: '사진', size: 0, type: 'image/webp' }] : [],
});

export interface CommunityQuery {
  scope: CommunityScope;
  /** 말머리 — 게시판을 볼 때만 */
  head?: string;
  query?: string;
  sort?: CommunitySort;
  saved?: readonly number[];
}

const SORT_BY: Record<CommunitySort, (a: CommunityPost, b: CommunityPost) => number> = {
  latest: (a, b) => b.createdAt - a.createdAt,
  likes: (a, b) => b.likes - a.likes || b.createdAt - a.createdAt,
  comments: (a, b) => commentsIn(b.thread) - commentsIn(a.thread) || b.createdAt - a.createdAt,
};

const inScope = (post: CommunityPost, scope: CommunityScope, saved: readonly number[]) => {
  if (scope === 'saved') return saved.includes(post.id); // 저장한 공지도 보인다
  if (post.notice) return false;
  if (scope === 'all') return true;
  if (scope === 'hot') return post.likes >= HOT_LIKES;
  if (scope === 'mine') return post.authorId === ME.id;
  return post.boardId === scope;
};

/** 목록 — 낱말을 모두 담은 글만(제목 · 본문 · 말머리 · 게시판 · 글쓴이) */
export function queryPosts(posts: CommunityPost[], { scope, head, query = '', sort = 'latest', saved = [] }: CommunityQuery): CommunityPost[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return posts
    .filter((post) => {
      if (!inScope(post, scope, saved) || (head && post.head !== head)) return false;
      if (!words.length) return true;
      const text = `${post.title} ${post.body} ${post.head} ${boardOf(post.boardId).name} ${personOf(post.authorId).name}`.toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort(SORT_BY[sort]);
}

/** 이번 주에 글 · 댓글 · 받은 공감이 많은 이웃 */
export interface CommunityActivity {
  person: CommunityPerson;
  posts: number;
  comments: number;
  score: number;
}

export function activePeople(posts: CommunityPost[], period: number, now: number = Date.now()): CommunityActivity[] {
  const board = new Map<string, CommunityActivity>();
  const add = (id: string, patch: { posts?: number; comments?: number; score: number }) => {
    const entry = board.get(id) ?? { person: personOf(id), posts: 0, comments: 0, score: 0 };
    board.set(id, { ...entry, posts: entry.posts + (patch.posts ?? 0), comments: entry.comments + (patch.comments ?? 0), score: entry.score + patch.score });
  };
  const visit = (thread: ThreadComment[]) =>
    thread.forEach((comment) => {
      if (!comment.deleted && now - comment.at <= period) add(comment.authorId, { comments: 1, score: 2 + comment.likes });
      visit(comment.replies ?? []);
    });
  posts.forEach((post) => {
    if (!post.notice && now - post.createdAt <= period) add(post.authorId, { posts: 1, score: 10 + post.likes });
    visit(post.thread);
  });
  return [...board.values()].filter((entry) => !entry.person.staff).sort((a, b) => b.score - a.score);
}
