import type { IconName } from '@neowave/core';

/*
 * 가계부 데모 데이터 — 거래 내역 · 예산 모듈과 가계부 화면이 함께 쓴다.
 * 금액은 원 단위 양수, 들어오고 나가는 방향은 kind. 날짜는 now를 기준으로 만든다(데모를 연 날이 "오늘").
 */

export type TxnKind = 'in' | 'out';

/** 카테고리가 쓰이는 쪽 — 이체는 양쪽(수입 · 지출 합계에서 빠진다) */
export type CategoryKind = TxnKind | 'both';

export interface FinanceCategory {
  id: string;
  label: string;
  icon: IconName;
  kind: CategoryKind;
  /** 달마다 한 번 나가는 고정비 — 지금 속도로 말일 지출을 어림하지 않는다 */
  fixed?: boolean;
}

export interface FinanceAccount {
  id: string;
  name: string;
  /** 계좌 종류 한 줄(입출금 · 저축 · 카드 …) */
  type: string;
  icon: IconName;
  /** 데모 내역 앞의 잔액 */
  opening: number;
  /** 카드 — 잔액 대신 갚을 돈(음수 잔액)을 보여 준다 */
  card?: boolean;
  /** 계좌 · 카드 번호(데모, 만든 번호) — 모바일 뱅킹 · 송금이 보여 준다 */
  number?: string;
}

export interface Transaction {
  id: string;
  at: number;
  title: string;
  category: string;
  kind: TxnKind;
  /** 원, 양수 */
  amount: number;
  account: string;
  memo?: string;
}

export interface BudgetLine {
  category: string;
  /** 이번 달 예산(원) */
  amount: number;
}

export const FINANCE_CATEGORIES: FinanceCategory[] = [
  { id: 'food', label: '식비', icon: 'utensils', kind: 'out' },
  { id: 'cafe', label: '카페·간식', icon: 'coffee', kind: 'out' },
  { id: 'transport', label: '교통', icon: 'car', kind: 'out' },
  { id: 'shopping', label: '쇼핑', icon: 'shopping-bag', kind: 'out' },
  { id: 'living', label: '주거·통신', icon: 'house', kind: 'out', fixed: true },
  { id: 'culture', label: '문화·여가', icon: 'film', kind: 'out' },
  { id: 'health', label: '의료', icon: 'heart', kind: 'out' },
  { id: 'salary', label: '급여', icon: 'briefcase', kind: 'in' },
  { id: 'extra', label: '부수입', icon: 'gift', kind: 'in' },
  { id: 'transfer', label: '내 계좌 이체', icon: 'repeat', kind: 'both' },
];

/** 수입 · 지출 합계에서 빠지는 카테고리 */
export const isTransfer = (txn: Pick<Transaction, 'category'>) => txn.category === 'transfer';

export const FINANCE_ACCOUNTS: FinanceAccount[] = [
  { id: 'daily', name: '생활비 통장', type: '입출금', icon: 'landmark', opening: 620_000, number: '110-482-337120' },
  { id: 'card', name: '신용카드', type: '매달 14일 결제', icon: 'credit-card', opening: 0, card: true, number: '4512-••••-••••-2048' },
  { id: 'saving', name: '비상금', type: '자유 적금', icon: 'piggy-bank', opening: 4_300_000, number: '220-019-558301' },
  { id: 'cash', name: '현금', type: '지갑', icon: 'wallet', opening: 150_000 },
];

export const DEMO_BUDGETS: BudgetLine[] = [
  { category: 'food', amount: 450_000 },
  { category: 'cafe', amount: 80_000 },
  { category: 'transport', amount: 120_000 },
  { category: 'shopping', amount: 150_000 },
  { category: 'living', amount: 720_000 },
  { category: 'culture', amount: 100_000 },
  { category: 'health', amount: 50_000 },
];

export const categoryOf = (id: string, list: readonly FinanceCategory[] = FINANCE_CATEGORIES) =>
  list.find((category) => category.id === id) ?? { id, label: '기타', icon: 'circle-help' as IconName, kind: 'both' as CategoryKind };

/** 그 달의 첫날 0시 */
export function monthStart(at: number, offset = 0): number {
  const day = new Date(at);
  return new Date(day.getFullYear(), day.getMonth() + offset, 1).getTime();
}

/** 그 달의 날 수 */
export function daysInMonth(at: number): number {
  const day = new Date(at);
  return new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
}

/** "12월" · 해가 다르면 "2025년 12월" */
export function monthLabel(at: number, now: number = Date.now()): string {
  const day = new Date(at);
  const sameYear = day.getFullYear() === new Date(now).getFullYear();
  return day.toLocaleDateString('ko-KR', sameYear ? { month: 'long' } : { year: 'numeric', month: 'long' });
}

/** 거래 하나가 계좌 잔액에 주는 변화 */
export const signed = (txn: Transaction) => (txn.kind === 'in' ? txn.amount : -txn.amount);

/** 기간 [from, to) 안의 수입 · 지출 합 */
export function totals(list: readonly Transaction[], from = -Infinity, to = Infinity) {
  let income = 0;
  let expense = 0;
  for (const txn of list) {
    if (txn.at < from || txn.at >= to || isTransfer(txn)) continue;
    if (txn.kind === 'in') income += txn.amount;
    else expense += txn.amount;
  }
  return { income, expense, net: income - expense };
}

/** 이번 달 카테고리별 지출 */
export function spentByCategory(list: readonly Transaction[], now: number): Record<string, number> {
  const from = monthStart(now);
  const to = monthStart(now, 1);
  const spent: Record<string, number> = {};
  for (const txn of list) if (txn.kind === 'out' && txn.at >= from && txn.at < to) spent[txn.category] = (spent[txn.category] ?? 0) + txn.amount;
  return spent;
}

/** 계좌 잔액 = 시작 잔액 + 그 계좌 거래 */
export function balanceOf(account: FinanceAccount, list: readonly Transaction[]): number {
  return list.reduce((sum, txn) => (txn.account === account.id ? sum + signed(txn) : sum), account.opening);
}

/* ---- 데모 내역 ------------------------------------------------------------------------- */

const PLACES: Record<string, string[]> = {
  food: ['한끼 식당', '골목 국수', '바다 초밥', '동네 마트', '반찬가게 오늘', '김밥 한 줄'],
  cafe: ['모퉁이 커피', '빵 굽는 언덕', '오후 세시', '편의점'],
  transport: ['지하철', '시내버스', '택시', '주유소'],
  shopping: ['온라인 쇼핑', '생활용품점', '서점 한 권', '옷가게 단정'],
  culture: ['영화관', '전시회', '볼링장', '공연 예매'],
  health: ['약국', '튼튼 치과', '동네 의원'],
};

const AMOUNTS: Record<string, [number, number]> = {
  food: [7_000, 38_000],
  cafe: [3_200, 9_800],
  transport: [1_450, 26_000],
  shopping: [12_000, 89_000],
  culture: [9_000, 45_000],
  health: [4_500, 42_000],
};

/** 같은 데모가 매번 같게 — 작은 의사 난수 */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const pick = <T,>(rand: () => number, list: readonly T[]) => list[Math.floor(rand() * list.length)];
const roundTo = (value: number, unit: number) => Math.max(unit, Math.round(value / unit) * unit);

/** 지난 6개월 + 이번 달 오늘까지의 데모 내역(최신이 앞) */
export function demoTransactions(now: number = Date.now()): Transaction[] {
  const rand = seeded(20261206);
  const list: Transaction[] = [];
  const today = new Date(now);
  const start = monthStart(now, -5);
  let n = 0;
  const add = (at: number, title: string, category: string, kind: TxnKind, amount: number, account: string, memo?: string) => {
    if (at > now) return;
    list.push({ id: `t${++n}`, at, title, category, kind, amount, account, memo });
  };
  for (let at = start; at <= now; at += 86_400_000) {
    const day = new Date(at);
    const date = day.getDate();
    const weekday = day.getDay();
    const atHour = (hour: number, minute = 0) => new Date(day.getFullYear(), day.getMonth(), date, hour, minute).getTime();
    // 고정 — 월세 1일, 통신 10일, 구독 15일, 급여 25일, 적금 26일
    if (date === 1) add(atHour(9, 10), '월세 · 관리비', 'living', 'out', 650_000, 'daily', '12평 원룸');
    if (date === 10) add(atHour(8, 30), '휴대폰 요금', 'living', 'out', 59_000, 'daily');
    if (date === 14) {
      // 지난달 카드 사용액을 통장에서 갚는다
      const from = monthStart(at, -1);
      const due = list.reduce((sum, txn) => (txn.account === 'card' && txn.kind === 'out' && txn.at >= from && txn.at < monthStart(at) ? sum + txn.amount : sum), 0);
      if (due > 0) {
        add(atHour(7), '신용카드 대금', 'transfer', 'out', due, 'daily', '자동 납부');
        add(atHour(7), '생활비 통장에서', 'transfer', 'in', due, 'card', '자동 납부');
      }
    }
    if (date === 15) add(atHour(0, 5), '음악 구독', 'culture', 'out', 10_900, 'card');
    if (date === 25) add(atHour(9), '네오웨이브 주식회사', 'salary', 'in', 3_450_000, 'daily', '급여');
    if (date === 26) add(atHour(10), '비상금으로', 'transfer', 'out', 300_000, 'daily', '자동 이체');
    if (date === 26) add(atHour(10), '생활비 통장에서', 'transfer', 'in', 300_000, 'saving', '자동 이체');
    // 평일 점심 · 출퇴근, 주말 장보기 · 여가
    const workday = weekday > 0 && weekday < 6;
    if (workday) {
      add(atHour(8, 20), '지하철', 'transport', 'out', 1_450, 'card');
      if (rand() < 0.85) add(atHour(12, 10 + Math.floor(rand() * 40)), pick(rand, PLACES.food.slice(0, 3)), 'food', 'out', roundTo(8_000 + rand() * 5_000, 500), 'card');
      if (rand() < 0.55) add(atHour(13, 5), pick(rand, PLACES.cafe), 'cafe', 'out', roundTo(3_200 + rand() * 3_800, 100), 'card');
    } else {
      if (rand() < 0.7) add(atHour(11, 30), '동네 마트', 'food', 'out', roundTo(18_000 + rand() * 46_000, 100), 'card');
      if (rand() < 0.35) add(atHour(15), pick(rand, PLACES.culture), 'culture', 'out', roundTo(9_000 + rand() * 30_000, 1_000), 'card');
    }
    for (const category of ['food', 'shopping', 'transport', 'health'] as const) {
      const chance = { food: 0.25, shopping: 0.12, transport: 0.12, health: 0.05 }[category];
      if (rand() < chance) {
        const [low, high] = AMOUNTS[category];
        const place = pick(rand, PLACES[category]);
        add(atHour(18 + Math.floor(rand() * 4), Math.floor(rand() * 60)), place, category, 'out', roundTo(low + rand() * (high - low), 100), place === '택시' ? 'cash' : 'card');
      }
    }
    if (date === 18 && rand() < 0.8) add(atHour(20), '중고 거래 판매', 'extra', 'in', roundTo(20_000 + rand() * 60_000, 1_000), 'daily', '안 쓰는 모니터');
  }
  // 이번 달 초 큰 지출 — 예산 경고 · 초과를 데모에서 바로 보이게
  const thisMonth = monthStart(now);
  const early = (day: number, hour: number) => thisMonth + (Math.min(day, today.getDate()) - 1) * 86_400_000 + hour * 3_600_000;
  add(early(2, 19), '겨울 외투', 'shopping', 'out', 129_000, 'card', '세일');
  add(early(3, 20), '생활용품점', 'shopping', 'out', 38_400, 'card');
  add(early(4, 21), '튼튼 치과', 'health', 'out', 46_000, 'card', '스케일링');
  return list.sort((a, b) => b.at - a.at);
}
