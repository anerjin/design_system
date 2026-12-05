/*
 * 화상 회의(NW-L-MEETING) — 참여자 · 채팅 · 자막 데이터와 순수 함수. React 없음.
 */
import type { VideoTone } from '../modules/video-tile';

export const ME = 'me';

export interface Person {
  id: string;
  name: string;
  tone: VideoTone;
  mic: boolean;
  cam: boolean;
  /** 손 든 순서(작을수록 먼저) — 안 들었으면 null */
  hand: number | null;
  host?: boolean;
}

export type ChatLine =
  | { id: string; kind: 'message'; from: string; text: string; at: number }
  | { id: string; kind: 'system'; text: string; at: number };

export const DEMO_PEOPLE: Person[] = [
  { id: 'jihun', name: '김지훈', tone: 1, mic: true, cam: true, hand: null },
  { id: 'seoyeon', name: '박서연', tone: 3, mic: true, cam: true, hand: null },
  { id: 'doyun', name: '이도윤', tone: 4, mic: false, cam: true, hand: null },
  { id: 'haeun', name: '정하은', tone: 0, mic: true, cam: false, hand: null },
  { id: 'minjun', name: '최민준', tone: 2, mic: false, cam: true, hand: null },
];

/** 회의 중에 늦게 들어오는 사람 */
export const LATE_JOINER: Person = { id: 'sua', name: '한수아', tone: 1, mic: false, cam: true, hand: null };

export const MEETING_TITLE = '주간 제품 회의';

/** 말하는 사람마다 돌아가며 나오는 자막 */
export const CAPTIONS: Record<string, string[]> = {
  jihun: ['다음 주 배포 일정부터 볼게요.', '결제 화면은 목요일까지 마무리하면 될 것 같아요.', '질문 있으면 손 들어 주세요.'],
  seoyeon: ['디자인 시안은 어제 공유드린 링크에 있어요.', '모바일에서 버튼 간격을 조금 넓혔어요.', '피드백은 오늘 안에 주시면 반영할게요.'],
  haeun: ['고객 문의는 지난주보다 12% 줄었어요.', '자주 묻는 질문을 도움말에 추가했어요.'],
  me: ['네, 그렇게 진행하면 좋겠어요.', '제가 정리해서 채팅에 올릴게요.'],
};

export const REACTIONS = ['👍', '👏', '😂', '🎉', '❤️', '🤔'] as const;

export const CHAT_REPLIES = ['좋아요!', '확인했습니다 🙂', '링크 감사합니다.', '저도 같은 생각이에요.', '회의 끝나고 이야기해요.'];

export const DEMO_CHAT = (now: number): ChatLine[] => [
  { id: 'c1', kind: 'message', from: 'seoyeon', text: '시안 링크 다시 올려요: design.example.com/q3', at: now - 6 * 60_000 },
  { id: 'c2', kind: 'message', from: 'jihun', text: '감사합니다. 10분 뒤에 같이 볼게요.', at: now - 5 * 60_000 },
];

/**
 * 격자 칸 수 — 사람 수와 넓이로. 좁으면 많아야 2칸.
 * 1 → 1, 2 → 2, 3–4 → 2, 5–9 → 3, 10+ → 4
 */
export function gridColumns(count: number, narrow: boolean): number {
  if (count <= 1) return 1;
  if (narrow) return 2;
  if (count <= 4) return 2;
  if (count <= 9) return 3;
  return 4;
}

/** 참여자 목록 순서: 손 든 사람(먼저 든 순) → 나 → 주최자 → 나머지 이름순 */
export function sortPeople<T extends Person>(people: T[]): T[] {
  return [...people].sort((a, b) => {
    if (a.hand !== null || b.hand !== null) {
      if (a.hand === null) return 1;
      if (b.hand === null) return -1;
      return a.hand - b.hand;
    }
    if (a.id === ME || b.id === ME) return a.id === ME ? -1 : 1;
    if (a.host || b.host) return a.host ? -1 : 1;
    return a.name.localeCompare(b.name, 'ko');
  });
}

/** 다음에 말할 사람 — 마이크가 켜진 사람을 차례로 돈다 */
export function nextSpeaker(people: Person[], current: string | null): string | null {
  const live = people.filter((person) => person.mic);
  if (!live.length) return null;
  const index = live.findIndex((person) => person.id === current);
  return live[(index + 1) % live.length].id;
}

export function matches(person: Person, query: string): boolean {
  const q = query.trim();
  return !q || person.name.includes(q);
}
