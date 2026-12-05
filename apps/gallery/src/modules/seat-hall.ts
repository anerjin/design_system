import type { BadgeCategory } from '@neowave/core';

/*
 * 좌석 배치도 데이터 — 좌석 선택 모듈(NW-M-SEAT-PICKER)과 좌석 예매 레이아웃(NW-L-EVENT-SEATS)이 함께 쓴다.
 * 공연장 = 등급 + 구역(층). 구역은 줄(A열 …)마다 블록(통로로 나뉜 좌석 묶음) 폭으로 만든다.
 * 팔린 좌석은 회차 번호(seed)로 정해지는 가짜 값이다 — 같은 회차면 늘 같은 좌석이 팔려 있다.
 */

export interface SeatGrade {
  id: string;
  name: string;
  price: number;
  /** 등급은 종류 — 분류색 번호(--nw-cat-N). 배치도 · 범례 · 목록이 같은 색 */
  category: BadgeCategory;
}

export interface Seat {
  /** `1F-B-7` */
  id: string;
  section: string;
  row: string;
  number: number;
  /** 줄 안의 칸 번호(1부터) — 통로 칸도 센다. 위아래 이동은 이 값으로 가장 가까운 좌석을 찾는다 */
  col: number;
  grade: string;
  wheelchair?: boolean;
}

export interface SeatRow {
  label: string;
  seats: Seat[];
}

export interface SeatSection {
  id: string;
  name: string;
  /** 한 줄의 칸 수(통로 포함) */
  cols: number;
  /** 통로 칸 번호 */
  aisles: number[];
  rows: SeatRow[];
}

export interface SeatHall {
  name: string;
  grades: SeatGrade[];
  sections: SeatSection[];
}

interface SectionSpec {
  id: string;
  name: string;
  rows: string[];
  /** 통로로 나뉜 블록마다 좌석 수 */
  blocks: number[];
  grade: (rowIndex: number, block: number) => string;
  /** 휠체어석 — 줄 이름 → 좌석 번호 */
  wheelchair?: Record<string, number[]>;
}

export function buildSection({ id, name, rows, blocks, grade, wheelchair = {} }: SectionSpec): SeatSection {
  const aisles: number[] = [];
  let col = 0;
  blocks.forEach((size, block) => {
    col += size;
    if (block < blocks.length - 1) aisles.push(++col);
  });
  return {
    id,
    name,
    cols: col,
    aisles,
    rows: rows.map((label, rowIndex) => {
      const seats: Seat[] = [];
      let at = 0;
      let number = 0;
      blocks.forEach((size, block) => {
        for (let i = 0; i < size; i += 1) {
          at += 1;
          number += 1;
          seats.push({
            id: `${id}-${label}-${number}`,
            section: id,
            row: label,
            number,
            col: at,
            grade: grade(rowIndex, block),
            wheelchair: wheelchair[label]?.includes(number) || undefined,
          });
        }
        at += 1; // 통로
      });
      return { label, seats };
    }),
  };
}

const ROWS = (from: string, count: number) => Array.from({ length: count }, (_, i) => String.fromCharCode(from.charCodeAt(0) + i));

/** 데모 공연장 — 1층 10줄(5 · 10 · 5), 2층 5줄(7 · 8 · 7) */
export const DEMO_HALL: SeatHall = {
  name: '네오웨이브 아트홀 대극장',
  grades: [
    { id: 'vip', name: 'VIP석', price: 154000, category: 2 },
    { id: 'r', name: 'R석', price: 132000, category: 1 },
    { id: 's', name: 'S석', price: 99000, category: 3 },
    { id: 'a', name: 'A석', price: 66000, category: 4 },
  ],
  sections: [
    buildSection({
      id: '1F',
      name: '1층',
      rows: ROWS('A', 10),
      blocks: [5, 10, 5],
      grade: (row, block) => (block === 1 ? (row < 5 ? 'vip' : 'r') : row < 5 ? 'r' : 's'),
      wheelchair: { J: [1, 2, 19, 20] },
    }),
    buildSection({
      id: '2F',
      name: '2층',
      rows: ROWS('A', 5),
      blocks: [7, 8, 7],
      grade: (row) => (row < 2 ? 's' : 'a'),
      wheelchair: { A: [7, 16] },
    }),
  ],
};

/* ---- 찾기 · 이름 ---------------------------------------------------------- */

export const allSeats = (hall: SeatHall) => hall.sections.flatMap((section) => section.rows.flatMap((row) => row.seats));

export const seatIndex = (hall: SeatHall) => new Map(allSeats(hall).map((seat) => [seat.id, seat]));

export const gradeOf = (hall: SeatHall, id: string) => hall.grades.find((grade) => grade.id === id) ?? hall.grades[0];

export const sectionName = (hall: SeatHall, id: string) => hall.sections.find((section) => section.id === id)?.name ?? id;

/** "1층 B열 7번" */
export const seatName = (hall: SeatHall, seat: Seat) => `${sectionName(hall, seat.section)} ${seat.row}열 ${seat.number}번`;

/** 구역 → 줄 → 번호 순 */
export function sortSeats(hall: SeatHall, ids: string[]) {
  const order = new Map(allSeats(hall).map((seat, index) => [seat.id, index]));
  return [...ids].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
}

/** 고른 좌석 이름 줄 — "1층 B열 7번, 8번" 처럼 줄이 같으면 번호만 잇는다 */
export function seatListText(hall: SeatHall, ids: string[]) {
  const index = seatIndex(hall);
  const parts: string[] = [];
  let last = '';
  for (const id of sortSeats(hall, ids)) {
    const seat = index.get(id);
    if (!seat) continue;
    const key = `${seat.section}-${seat.row}`;
    parts.push(key === last ? `${seat.number}번` : `${sectionName(hall, seat.section)} ${seat.row}열 ${seat.number}번`);
    last = key;
  }
  return parts.join(', ');
}

/* ---- 팔린 좌석(가짜) ------------------------------------------------------- */

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** 등급마다 팔린 비율 — 앞쪽 좋은 자리가 먼저 팔린다 */
const SOLD_RATE: Record<string, number> = { vip: 0.5, r: 0.36, s: 0.24, a: 0.14 };

/**
 * 회차(seed)마다 팔린 좌석. `fill`은 0~1로 더 팔린 정도(매진 임박 회차는 0.4쯤).
 * 휠체어석은 덜 팔린다.
 */
export function soldSeats(hall: SeatHall, seed: number | string, fill = 0) {
  const sold = new Set<string>();
  for (const seat of allSeats(hall)) {
    const base = SOLD_RATE[seat.grade] ?? 0.3;
    const rate = Math.min(0.97, (seat.wheelchair ? base / 3 : base) + fill);
    if (hash(`${seed}:${seat.id}`) < rate) sold.add(seat.id);
  }
  return sold;
}

/** 남은 좌석 수 — 등급별 */
export function remainingByGrade(hall: SeatHall, sold: ReadonlySet<string>) {
  const left = new Map(hall.grades.map((grade) => [grade.id, 0]));
  for (const seat of allSeats(hall)) if (!sold.has(seat.id)) left.set(seat.grade, (left.get(seat.grade) ?? 0) + 1);
  return left;
}
