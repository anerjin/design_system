import type { Agent, MessageKind } from './helpdesk-data';
import { CONTACT_MAP, lastActivity, lastMessage, timings, type Conversation } from './support-inbox-data';

/** 상담 현황판(support-inbox-board)이 쓰는 셈과 샘플. React 없음 */

const DAY = 24 * 3_600_000;

/* ---- 지금 대화에서 세는 것 ------------------------------------------------------ */

/** 열려 있고 마지막 글이 고객의 글인 대화 — 오래 기다린 순서 */
export function waitingConversations(list: Conversation[]): Conversation[] {
  return list.filter((item) => item.status === 'open' && lastMessage(item)?.kind === 'customer').sort((a, b) => lastActivity(a) - lastActivity(b));
}

/** 첫 답장까지 걸린 시간 — 하루 안의 비율(%)과 중간값(ms). 고객이 먼저 쓴 대화만 센다 */
export function replyStats(list: Conversation[]): { rate: number; median: number } {
  const took = list
    .filter((item) => item.messages[0]?.kind === 'customer')
    .flatMap((item) => {
      const { started, firstReply } = timings(item);
      return started !== undefined && firstReply !== undefined ? [firstReply - started] : [];
    })
    .sort((a, b) => a - b);
  if (!took.length) return { rate: 0, median: 0 };
  return { rate: Math.round((took.filter((ms) => ms <= DAY).length / took.length) * 100), median: took[Math.floor(took.length / 2)] };
}

export interface Activity {
  id: string;
  conversationId: string;
  who: string;
  what: string;
  text: string;
  at: number;
}

const WHAT: Record<MessageKind, string> = { customer: '새 글', reply: '답장', note: '메모', event: '처리' };

/** 모든 대화의 최근 글 · 메모 · 처리 기록, 새것부터 */
export function recentActivity(list: Conversation[], agents: Map<string, Agent>, count = 8): Activity[] {
  return list
    .flatMap((item) =>
      item.messages.map((message) => ({
        id: message.id,
        conversationId: item.id,
        who: (message.kind === 'customer' ? CONTACT_MAP.get(item.contactId)?.name : agents.get(message.authorId ?? '')?.name) ?? '상담원',
        what: `${WHAT[message.kind]} #${item.number}`,
        text: message.text,
        at: message.at,
      })),
    )
    .sort((a, b) => b.at - a.at)
    .slice(0, count);
}

/* ---- 샘플 --------------------------------------------------------------------- */

/** 0~1, 같은 값에는 같은 결과 */
const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

/** 흐름의 `index`번째 막대 — 천천히 오르내리는 물결에 잔물결 */
export const trafficAt = (index: number) => Math.round(9 + Math.sin(index / 7) * 4 + noise(index) * 6);

export const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** 요일 × 24시간 상담량(0~1) — 평일 오전 10시와 오후 2시에 몰리고, 주말과 밤은 한산하다 */
export const BUSY_HOURS: number[] = WEEKDAYS.flatMap((_, day) =>
  Array.from({ length: 24 }, (_unused, hour) => {
    const bell = (center: number, width: number) => Math.exp(-((hour - center) ** 2) / width);
    const shape = Math.max(bell(10, 5), bell(14.5, 8) * 0.95, bell(20, 6) * 0.45);
    const weight = [1, 0.86, 0.8, 0.84, 0.72, 0.34, 0.26][day];
    const value = shape * weight * (0.72 + noise(day * 24 + hour + 1) * 0.4);
    return value < 0.06 ? 0 : Math.min(1, Math.round(value * 100) / 100);
  }),
);

/* ---- 에이전트의 점 얼굴 ----------------------------------------------------------- */

interface AgentFace {
  /** `#` 켜진 점, `o` 중간 밝기 */
  rows: string[];
  /** 눈을 감을 때 바뀌는 줄 */
  shut: Record<number, string>;
  /** 오늘 한 일(샘플) */
  done: number;
}

/** 헤더의 다섯 캐릭터(support-inbox-agents)를 13 × 11점 윤곽선으로 — 안은 비우고 눈 · 코만 켠다 */
const FACES: Record<string, AgentFace> = {
  neo: {
    rows: [
      '......#......',
      '......#......',
      '..#########..',
      '.#.........#.',
      '##..##.##..##',
      '##..##.##..##',
      '.#.........#.',
      '.#..ooooo..#.',
      '..#########..',
      '....o...o....',
      '..#########..',
    ],
    shut: { 4: '##.........##' },
    done: 38,
  },
  moa: {
    rows: [
      '.#.........#.',
      '#.#.......#.#',
      '#..#######..#',
      '#...........#',
      '#..##...##..#',
      '#..##...##..#',
      '#.....o.....#',
      '#...o.o.o...#',
      '.#...o.o...#.',
      '..#.......#..',
      '...#######...',
    ],
    shut: { 4: '#...........#' },
    done: 52,
  },
  tori: {
    rows: [
      '..##.....##..',
      '.#..#...#..#.',
      '.#..#...#..#.',
      '.#..#...#..#.',
      '..#..###..#..',
      '.#.........#.',
      '#...#...#...#',
      '#...#...#...#',
      '#.....o.....#',
      '.#...o.o...#.',
      '..#########..',
    ],
    shut: { 6: '#...........#' },
    done: 17,
  },
  bugi: {
    rows: [
      '##.........##',
      '#.#########.#',
      '#...........#',
      '#..##...##..#',
      '#.#..#.#..#.#',
      '#.#..#.#..#.#',
      '#..##.o.##..#',
      '#....ooo....#',
      '#.....o.....#',
      '.#.........#.',
      '..#########..',
    ],
    shut: { 3: '#...........#', 4: '#...........#', 5: '#.####.####.#', 6: '#.....o.....#' },
    done: 29,
  },
  gomi: {
    rows: [
      '.###.....###.',
      '#...#...#...#',
      '#....###....#',
      '.#.........#.',
      '#...#...#...#',
      '#...#...#...#',
      '#....ooo....#',
      '#...o.#.o...#',
      '#....ooo....#',
      '.#.........#.',
      '..#########..',
    ],
    shut: { 4: '#...........#' },
    done: 44,
  },
};

const LEVEL: Record<string, number> = { '#': 1, o: 0.5, '.': 0 };

export function agentFrame(id: string, blink: boolean): { cols: number; values: number[]; done: number } {
  const face = FACES[id];
  const rows = face.rows.map((row, index) => (blink && face.shut[index]) || row);
  return { cols: rows[0].length, values: rows.flatMap((row) => Array.from(row, (cell) => LEVEL[cell])), done: face.done };
}
