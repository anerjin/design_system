/*
 * 송금(NW-MB-TRANSFER) 데모 데이터 — 받는 사람, 은행 이름(모두 만든 이름), 금액 읽기.
 * 내 계좌와 잔액은 가계부 데이터(modules/financeData)를 쓴다.
 */

export interface Payee {
  id: string;
  name: string;
  bank: string;
  account: string;
  /** 마지막으로 보낸 지 며칠 — 있으면 "최근" 목록 */
  lastDays?: number;
  favorite?: boolean;
  /** 받는 은행이 점검 중 — 첫 송금은 실패한다(오류 화면 데모) */
  flaky?: boolean;
}

export const BANKS = ['웨이브뱅크', '한빛은행', '새벽은행', '바다저축은행', '구름증권', '마루은행'] as const;

export const PAYEES: Payee[] = [
  { id: 'minji', name: '김민지', bank: '한빛은행', account: '302-1188-4410-21', lastDays: 2, favorite: true },
  { id: 'junho', name: '박준호', bank: '웨이브뱅크', account: '110-204-889120', lastDays: 5, favorite: true },
  { id: 'doyun', name: '이도윤', bank: '바다저축은행', account: '0217-33-091822', lastDays: 12, flaky: true },
  { id: 'minseo', name: '정민서', bank: '새벽은행', account: '356-0921-7731-03', lastDays: 30 },
  { id: 'yuna', name: '최유나', bank: '구름증권', account: '7010-2234-01' },
  { id: 'office', name: '해든빌 관리사무소', bank: '마루은행', account: '521-08-114790', favorite: true },
];

/** 계좌번호로 찾은 예금주(데모) — 번호 끝자리로 정한다 */
const OWNERS = ['이서윤', '한지호', '오세린', '윤태오', '서하람'];
export const ownerOf = (digits: string) => OWNERS[Number(digits.at(-1) ?? 0) % OWNERS.length];

/** 1회 보낼 수 있는 돈 */
export const SEND_LIMIT = 5_000_000;
/** 데모 송금 비밀번호 */
export const DEMO_PIN = '123456';

/** 50000 → "5만 원", 1234500 → "123만 4,500원" — 큰 숫자를 읽기 쉽게 */
export function moneyWords(value: number): string {
  if (value <= 0) return '';
  const eok = Math.floor(value / 100_000_000);
  const man = Math.floor((value % 100_000_000) / 10_000);
  const rest = value % 10_000;
  const parts = [eok && `${eok.toLocaleString('ko-KR')}억`, man && `${man.toLocaleString('ko-KR')}만`, rest && rest.toLocaleString('ko-KR')].filter(Boolean);
  return `${parts.join(' ')}원`;
}
