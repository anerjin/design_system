import type { IconName } from '@neowave/core';
import { DAY, INVOICE_CLIENTS, demoInvoice, invoiceDue, invoiceTotals, startOfDay, type InvoiceDraft } from '../modules/invoiceData';

/*
 * 청구(NW-L-INVOICES) — 청구서 목록의 상태·결제·기록. 순수 함수와 샘플만(React 없음).
 * 저장 상태는 draft · sent · void 셋이고, 결제 완료·일부 결제·연체는 결제 기록과 오늘 날짜로 정해진다.
 */

export type InvoiceState = 'draft' | 'sent' | 'void';
export type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'overdue' | 'paid' | 'void';
export type PaymentMethod = 'transfer' | 'card' | 'other';

export interface InvoicePayment {
  id: string;
  at: number;
  amount: number;
  method: PaymentMethod;
}

export interface InvoiceEvent {
  id: string;
  at: number;
  text: string;
  icon: IconName;
}

export interface Invoice extends InvoiceDraft {
  id: string;
  state: InvoiceState;
  /** 받는 사람이 열어 본 때 */
  viewedAt?: number;
  /** 마지막으로 결제 안내를 다시 보낸 때 */
  remindedAt?: number;
  payments: InvoicePayment[];
  /** 최근 것이 앞 */
  history: InvoiceEvent[];
}

export const STATUS: Record<InvoiceStatus, { label: string; color?: 'info' | 'success' | 'warning' | 'error' }> = {
  draft: { label: '초안' },
  sent: { label: '결제 대기', color: 'info' },
  partial: { label: '일부 결제', color: 'warning' },
  overdue: { label: '연체', color: 'error' },
  paid: { label: '결제 완료', color: 'success' },
  void: { label: '취소' },
};

export type StatusTab = 'all' | 'draft' | 'open' | 'overdue' | 'paid' | 'void';

export const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'draft', label: '초안' },
  { key: 'open', label: '결제 대기' },
  { key: 'overdue', label: '연체' },
  { key: 'paid', label: '결제 완료' },
  { key: 'void', label: '취소' },
];

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'transfer', label: '계좌 이체' },
  { value: 'card', label: '카드' },
  { value: 'other', label: '기타' },
];

export const methodLabel = (method: PaymentMethod) => PAYMENT_METHODS.find((item) => item.value === method)?.label ?? '';

export type Period = 'all' | '30' | '90';
export const PERIODS: { value: Period; label: string }[] = [
  { value: 'all', label: '모든 기간' },
  { value: '30', label: '최근 30일 발행' },
  { value: '90', label: '최근 90일 발행' },
];

export const total = (invoice: InvoiceDraft) => invoiceTotals(invoice).total;
export const paidAmount = (invoice: Invoice) => invoice.payments.reduce((sum, payment) => sum + payment.amount, 0);
export const balance = (invoice: Invoice) => Math.max(0, total(invoice) - paidAmount(invoice));

export function invoiceStatus(invoice: Invoice, now: number): InvoiceStatus {
  if (invoice.state === 'void') return 'void';
  if (invoice.state === 'draft') return 'draft';
  if (balance(invoice) === 0) return 'paid';
  if (invoiceDue(invoice) < startOfDay(now)) return 'overdue';
  return paidAmount(invoice) > 0 ? 'partial' : 'sent';
}

export function inTab(invoice: Invoice, tab: StatusTab, now: number) {
  const status = invoiceStatus(invoice, now);
  if (tab === 'all') return true;
  if (tab === 'open') return status === 'sent' || status === 'partial';
  return status === tab;
}

export const inPeriod = (invoice: Invoice, period: Period, now: number) =>
  period === 'all' || invoice.issued >= startOfDay(now) - Number(period) * DAY;

export function matchesQuery(invoice: Invoice, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const client = INVOICE_CLIENTS.find((item) => item.id === invoice.clientId);
  return [invoice.number, client?.name, client?.contact, ...invoice.lines.map((line) => line.name)]
    .filter(Boolean)
    .some((text) => String(text).toLowerCase().includes(q));
}

/** "D-3" · "오늘 마감" · "5일 지남" — 결제를 기다리는 청구서만 */
export function dueLabel(invoice: Invoice, now: number): string {
  const days = Math.round((invoiceDue(invoice) - startOfDay(now)) / DAY);
  if (days > 0) return `D-${days}`;
  if (days === 0) return '오늘 마감';
  return `${-days}일 지남`;
}

export const daysLate = (invoice: Invoice, now: number) => Math.max(0, Math.round((startOfDay(now) - invoiceDue(invoice)) / DAY));

/** 다음 청구서 번호 — 지금 목록에서 가장 큰 번호 + 1 */
export function nextNumber(list: Invoice[]): string {
  const max = list.reduce((top, invoice) => Math.max(top, Number(invoice.number.split('-').pop()) || 0), 0);
  return `INV-2026-${String(max + 1).padStart(4, '0')}`;
}

/** 오늘 안에 이미 다시 보냈나 */
export const remindedToday = (invoice: Invoice, now: number) =>
  invoice.remindedAt !== undefined && invoice.remindedAt >= startOfDay(now);

/* ---- 샘플 ------------------------------------------------------------------- */

const WORK: { name: string; price: number }[][] = [
  [
    { name: '월간 콘텐츠 운영', price: 1_200_000 },
    { name: '카드 뉴스 제작', price: 90_000 },
  ],
  [
    { name: '사용성 테스트 설계·진행', price: 2_400_000 },
    { name: '인터뷰 녹취 정리', price: 60_000 },
  ],
  [
    { name: '앱 화면 개선(주행 기록)', price: 3_200_000 },
    { name: 'QA 지원', price: 400_000 },
  ],
  [
    { name: '표지 일러스트', price: 650_000 },
    { name: '본문 조판', price: 12_000 },
  ],
  [
    { name: '회원 관리 페이지 유지보수', price: 900_000 },
    { name: '긴급 대응', price: 150_000 },
  ],
  [
    { name: '전시 그래픽', price: 1_500_000 },
    { name: '도록 디자인', price: 1_100_000 },
  ],
];

interface Seed {
  client: number;
  /** 발행이 오늘로부터 며칠 전 */
  ago: number;
  terms: InvoiceDraft['terms'];
  state: InvoiceState;
  /** 결제한 비율(0–1)과 발행 뒤 며칠에 */
  paid?: [number, number];
  viewed?: boolean;
  discount?: number;
  qty?: [number, number];
}

const SEEDS: Seed[] = [
  { client: 0, ago: 62, terms: 14, state: 'sent', paid: [1, 9], viewed: true, qty: [1, 6] },
  { client: 1, ago: 55, terms: 30, state: 'sent', paid: [1, 21], viewed: true, qty: [1, 18] },
  { client: 2, ago: 48, terms: 30, state: 'sent', paid: [1, 26], viewed: true, discount: 10, qty: [1, 3] },
  { client: 3, ago: 41, terms: 14, state: 'void', viewed: true, qty: [1, 220] },
  { client: 4, ago: 37, terms: 14, state: 'sent', viewed: true, qty: [1, 4] },
  { client: 5, ago: 33, terms: 14, state: 'sent', paid: [0.5, 12], viewed: true, qty: [1, 1] },
  { client: 0, ago: 31, terms: 14, state: 'sent', paid: [1, 8], viewed: true, qty: [1, 8] },
  { client: 2, ago: 26, terms: 14, state: 'sent', viewed: false, qty: [1, 2] },
  { client: 1, ago: 21, terms: 30, state: 'sent', paid: [1, 17], viewed: true, qty: [1, 12] },
  { client: 4, ago: 18, terms: 7, state: 'sent', viewed: true, qty: [1, 2] },
  { client: 3, ago: 14, terms: 30, state: 'sent', paid: [0.3, 5], viewed: true, discount: 5, qty: [1, 180] },
  { client: 5, ago: 11, terms: 14, state: 'sent', viewed: true, qty: [1, 1] },
  { client: 0, ago: 7, terms: 14, state: 'sent', paid: [1, 4], viewed: true, qty: [1, 10] },
  { client: 2, ago: 5, terms: 30, state: 'sent', viewed: false, qty: [1, 4] },
  { client: 1, ago: 3, terms: 14, state: 'sent', viewed: false, qty: [1, 20] },
  { client: 4, ago: 2, terms: 7, state: 'draft', qty: [1, 3] },
  { client: 5, ago: 1, terms: 14, state: 'draft', qty: [1, 1] },
];

export function createInvoices(now: number): Invoice[] {
  const today = startOfDay(now);
  return SEEDS.map((seed, index) => {
    const client = INVOICE_CLIENTS[seed.client];
    const issued = today - seed.ago * DAY;
    const work = WORK[seed.client];
    const number = `INV-2026-${String(130 + index).padStart(4, '0')}`;
    const base: InvoiceDraft = {
      ...demoInvoice(issued),
      number,
      clientId: client.id,
      issued,
      terms: seed.terms,
      discountRate: seed.discount ?? 0,
      lines: work.map((item, i) => ({ id: `${number}-${i}`, name: item.name, quantity: seed.qty?.[i] ?? 1, price: item.price })),
    };
    const amount = invoiceTotals(base).total;
    const at = (days: number, hour: number) => Math.min(now - 60_000, issued + days * DAY + hour * 3_600_000);
    const history: InvoiceEvent[] = [{ id: `${number}-made`, at: at(0, 9), text: '청구서를 만들었습니다', icon: 'file-text' }];
    let viewedAt: number | undefined;
    const payments: InvoicePayment[] = [];
    if (seed.state !== 'draft') {
      history.unshift({ id: `${number}-sent`, at: at(0, 10), text: `${client.email}로 보냈습니다`, icon: 'send' });
      if (seed.viewed) {
        viewedAt = at(1, 14);
        history.unshift({ id: `${number}-viewed`, at: viewedAt, text: `${client.contact} 님이 열어 봤습니다`, icon: 'eye' });
      }
      if (seed.paid) {
        const [share, day] = seed.paid;
        const paid = share >= 1 ? amount : Math.round((amount * share) / 10_000) * 10_000;
        payments.push({ id: `${number}-pay`, at: at(day, 15), amount: paid, method: index % 3 === 1 ? 'card' : 'transfer' });
        history.unshift({ id: `${number}-paid`, at: at(day, 15), text: `${paid === amount ? '전액' : '일부'} 결제 받음`, icon: 'credit-card' });
      }
      if (seed.state === 'void') {
        history.unshift({ id: `${number}-void`, at: at(6, 11), text: '청구서를 취소했습니다 — 범위 변경으로 다시 발행', icon: 'circle-x' });
      }
    }
    return { ...base, id: number, state: seed.state, viewedAt, payments, history };
  }).reverse();
}
