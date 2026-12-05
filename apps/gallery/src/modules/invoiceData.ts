/*
 * 청구서 — 모듈(NW-M-INVOICE)과 청구 화면(NW-L-INVOICES)이 함께 쓰는 모양과 계산.
 * React 없이 쓰는 순수 함수만 둔다. 금액은 원 단위 정수, 날짜는 ms.
 */
import { startOfDay as dayStart } from '../shared/time';

export interface InvoiceLine {
  id: string;
  name: string;
  quantity: number;
  /** 하나 값(공급가) */
  price: number;
}

export interface InvoiceClient {
  id: string;
  name: string;
  /** 담당자 */
  contact: string;
  email: string;
}

/** 결제 기한 — 발행일로부터 며칠 */
export type InvoiceTerms = 0 | 7 | 14 | 30;

export interface InvoiceDraft {
  /** 청구서 번호 "INV-2026-0142" */
  number: string;
  clientId: string;
  issued: number;
  terms: InvoiceTerms;
  lines: InvoiceLine[];
  /** 할인율 0–100 */
  discountRate: number;
  /** 부가세 10%를 붙이나 */
  vat: boolean;
  memo: string;
}

export interface InvoiceTotals {
  supply: number;
  discount: number;
  vat: number;
  total: number;
}

export const INVOICE_TERMS: { value: InvoiceTerms; label: string }[] = [
  { value: 0, label: '받는 즉시' },
  { value: 7, label: '7일 안에' },
  { value: 14, label: '14일 안에' },
  { value: 30, label: '30일 안에' },
];

export const INVOICE_VAT_RATE = 0.1;

/** 보내는 곳(데모 회사) */
export const INVOICE_SENDER = {
  name: '네오웨이브 스튜디오',
  registration: '000-00-00000',
  email: 'billing@neowave.example',
  account: '네오은행 000-000-000000 (네오웨이브 스튜디오)',
};

export const INVOICE_CLIENTS: InvoiceClient[] = [
  { id: 'harbor', name: '하버 커피', contact: '이도윤', email: 'doyun@harbor.example' },
  { id: 'pine', name: '파인 리서치', contact: '최서아', email: 'seoa@pine.example' },
  { id: 'orbit', name: '오르빗 모빌리티', contact: '정하준', email: 'hajun@orbit.example' },
  { id: 'maple', name: '메이플 출판', contact: '강지유', email: 'jiyu@maple.example' },
  { id: 'river', name: '리버 피트니스', contact: '윤시우', email: 'siwoo@river.example' },
  { id: 'atelier', name: '아틀리에 모노', contact: '한유나', email: 'yuna@atelier.example' },
];

export const DAY = 86_400_000;

/** 그날 0시(ms) — 청구서 날짜는 ms라서 shared/time의 startOfDay(Date)를 ms로 감싼다 */
export const startOfDay = (at: number) => dayStart(at).getTime();

export function invoiceTotals(draft: Pick<InvoiceDraft, 'lines' | 'discountRate' | 'vat'>): InvoiceTotals {
  const supply = draft.lines.reduce((sum, line) => sum + Math.max(0, line.quantity) * Math.max(0, line.price), 0);
  const discount = Math.round((supply * Math.min(100, Math.max(0, draft.discountRate))) / 100);
  const vat = draft.vat ? Math.round((supply - discount) * INVOICE_VAT_RATE) : 0;
  return { supply, discount, vat, total: supply - discount + vat };
}

export const invoiceDue = (draft: Pick<InvoiceDraft, 'issued' | 'terms'>) => startOfDay(draft.issued) + draft.terms * DAY;

export const findClient = (clients: InvoiceClient[], id: string) => clients.find((client) => client.id === id);

export interface InvoiceProblems {
  client?: string;
  /** 줄 id → 이름·단가 문제 */
  lines: Record<string, { name?: string; price?: string }>;
}

/** 보내기 전에 막을 것 — 받는 곳, 줄마다 이름과 단가 */
export function invoiceProblems(draft: InvoiceDraft): InvoiceProblems {
  const problems: InvoiceProblems = { lines: {} };
  if (!draft.clientId) problems.client = '받는 곳을 골라 주세요.';
  for (const line of draft.lines) {
    const issue: { name?: string; price?: string } = {};
    if (!line.name.trim()) issue.name = '항목 이름을 적어 주세요.';
    if (line.price <= 0) issue.price = '단가를 넣어 주세요.';
    if (line.quantity <= 0) issue.price = '수량은 1 이상이에요.';
    if (issue.name || issue.price) problems.lines[line.id] = issue;
  }
  return problems;
}

export const hasProblems = (problems: InvoiceProblems) => Boolean(problems.client) || Object.keys(problems.lines).length > 0;

export const DEFAULT_MEMO = `입금 계좌: ${INVOICE_SENDER.account}\n문의: ${INVOICE_SENDER.email}`;

export function emptyInvoice(number: string, issued: number, lineId: string): InvoiceDraft {
  return {
    number,
    clientId: '',
    issued: startOfDay(issued),
    terms: 14,
    lines: [{ id: lineId, name: '', quantity: 1, price: 0 }],
    discountRate: 0,
    vat: true,
    memo: DEFAULT_MEMO,
  };
}

/** 모듈 그리드에서 처음 보이는 작성 중 청구서 */
export function demoInvoice(issued: number): InvoiceDraft {
  return {
    number: 'INV-2026-0148',
    clientId: 'harbor',
    issued: startOfDay(issued),
    terms: 14,
    lines: [
      { id: 'l1', name: '브랜드 리뉴얼 — 로고·컬러 가이드', quantity: 1, price: 1_800_000 },
      { id: 'l2', name: '메뉴판 디자인', quantity: 3, price: 150_000 },
      { id: 'l3', name: '매장 사이니지 시안', quantity: 2, price: 220_000 },
    ],
    discountRate: 5,
    vat: true,
    memo: DEFAULT_MEMO,
  };
}
