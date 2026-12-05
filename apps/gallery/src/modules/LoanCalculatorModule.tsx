import './loan-calculator.css';
import { useId, useMemo, useRef, useState } from 'react';
import {
  AutoHeight,
  Button,
  CountingNumber,
  DescriptionList,
  EmptyState,
  FieldsetHint,
  Icon,
  Join,
  NumberInput,
  Progress,
  Range,
  Table,
  type TableColumn,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber, won } from '../shared/format';
import { newId } from '../shared/ids';

export type RepayMethod = 'level' | 'principal';

export interface LoanTerms {
  /** 원 */
  amount: number;
  /** 연 이자율(%) */
  rate: number;
  /** 개월 */
  months: number;
  method: RepayMethod;
}

export interface LoanScheduleRow {
  [key: string]: unknown;
  no: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface LoanCalculatorModuleProps {
  defaultTerms?: Partial<LoanTerms>;
  /** 저장해 비교할 수 있는 조건 수 @default 3 */
  maxSaved?: number;
  /** 처음 펼쳐 보일 상환표 줄 수 @default 12 */
  previewRows?: number;
  onTermsChange?: (terms: LoanTerms) => void;
}

const METHODS: { value: RepayMethod; label: string; hint: string }[] = [
  { value: 'level', label: '원리금 균등', hint: '매달 같은 금액을 갚아요' },
  { value: 'principal', label: '원금 균등', hint: '원금을 똑같이 나눠 갚아 이자가 줄어요' },
];

const LIMITS = {
  amount: { min: 1_000_000, max: 1_000_000_000, step: 1_000_000 },
  rate: { min: 0, max: 20, step: 0.1 },
  years: { min: 1, max: 40, step: 1 },
};

const MONEY = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;

/** 120,000,000 → "1억 2,000만 원" */
export function koreanWon(value: number): string {
  const eok = Math.floor(value / 100_000_000);
  const man = Math.floor((value % 100_000_000) / 10_000);
  const rest = Math.round(value % 10_000);
  const parts = [eok ? `${formatNumber(eok)}억` : '', man ? `${formatNumber(man)}만` : '', rest ? formatNumber(rest) : ''].filter(Boolean);
  return `${parts.join(' ') || '0'} 원`;
}

/** 매달 상환표 — 원 단위 소수는 마지막 회차가 받는다 */
export function loanSchedule({ amount, rate, months, method }: LoanTerms): LoanScheduleRow[] {
  const r = rate / 100 / 12;
  const level = r === 0 ? amount / months : (amount * r * (1 + r) ** months) / ((1 + r) ** months - 1);
  const rows: LoanScheduleRow[] = [];
  let balance = amount;
  for (let no = 1; no <= months; no++) {
    const interest = balance * r;
    let principal = method === 'level' ? level - interest : amount / months;
    if (no === months) principal = balance;
    balance -= principal;
    rows.push({ no, payment: principal + interest, principal, interest, balance: Math.max(0, balance) });
  }
  return rows;
}

const DEFAULTS: LoanTerms = { amount: 120_000_000, rate: 4.2, months: 360, method: 'level' };

interface Saved extends LoanTerms {
  id: string;
  monthly: number;
  interest: number;
}

const summary = (rows: LoanScheduleRow[]) => ({
  first: rows[0]?.payment ?? 0,
  last: rows.at(-1)?.payment ?? 0,
  interest: rows.reduce((sum, row) => sum + row.interest, 0),
});

export function LoanCalculatorModule({ defaultTerms, maxSaved = 3, previewRows = 12, onTermsChange }: LoanCalculatorModuleProps) {
  const uid = useId();
  const [terms, setTerms] = useState<LoanTerms>({ ...DEFAULTS, ...defaultTerms });
  const [view, setView] = useState<'month' | 'year'>('month');
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [freshId, setFreshId] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const [announcement, announce] = useAnnouncer();

  const set = (patch: Partial<LoanTerms>) => {
    const next = { ...terms, ...patch };
    setTerms(next);
    setSaveError('');
    onTermsChange?.(next);
  };

  const rows = useMemo(() => loanSchedule(terms), [terms]);
  const result = summary(rows);
  const other = useMemo(() => summary(loanSchedule({ ...terms, method: terms.method === 'level' ? 'principal' : 'level' })), [terms]);
  const total = terms.amount + result.interest;
  const years = terms.months / 12;

  const yearly = useMemo(() => {
    const list: LoanScheduleRow[] = [];
    for (let start = 0; start < rows.length; start += 12) {
      const chunk = rows.slice(start, start + 12);
      list.push({
        no: start / 12 + 1,
        payment: chunk.reduce((sum, row) => sum + row.payment, 0),
        principal: chunk.reduce((sum, row) => sum + row.principal, 0),
        interest: chunk.reduce((sum, row) => sum + row.interest, 0),
        balance: chunk.at(-1)?.balance ?? 0,
      });
    }
    return list;
  }, [rows]);
  const tableRows = view === 'month' ? rows : yearly;
  const shownRows = expanded ? tableRows : tableRows.slice(0, previewRows);

  const columns: TableColumn<LoanScheduleRow>[] = [
    { key: 'no', label: view === 'month' ? '회차' : '연차', width: '4.5rem', render: (_, row) => (view === 'month' ? `${row.no}회` : `${row.no}년`) },
    { key: 'payment', label: '갚는 돈', align: 'right', render: (_, row) => won(row.payment) },
    { key: 'principal', label: '원금', align: 'right', render: (_, row) => won(row.principal) },
    { key: 'interest', label: '이자', align: 'right', render: (_, row) => won(row.interest) },
    { key: 'balance', label: '남은 원금', align: 'right', render: (_, row) => won(row.balance) },
  ];

  const save = () => {
    if (saving) return;
    if (saved.length >= maxSaved) {
      setSaveError(`비교할 조건은 ${maxSaved}개까지 저장할 수 있어요. 하나를 지운 뒤 저장해 주세요.`);
      return;
    }
    if (saved.some((item) => item.amount === terms.amount && item.rate === terms.rate && item.months === terms.months && item.method === terms.method)) {
      setSaveError('같은 조건이 이미 저장돼 있어요.');
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      const item: Saved = { ...terms, id: newId('loan'), monthly: result.first, interest: result.interest };
      setSaved((list) => [...list, item]);
      setSaving(false);
      setFreshId(item.id);
      announce('지금 조건을 비교 목록에 저장했습니다.');
    }, 450);
  };

  const load = (item: Saved) => {
    set({ amount: item.amount, rate: item.rate, months: item.months, method: item.method });
    announce(`${koreanWon(item.amount)}, 연 ${item.rate}%, ${item.months / 12}년 조건을 불러왔습니다.`);
  };

  const remove = (item: Saved, index: number) => {
    setSaved((list) => list.filter((entry) => entry.id !== item.id));
    setSaveError('');
    announce('저장한 조건을 지웠습니다.');
    // 지운 버튼 대신 다음(없으면 앞) 조건의 불러오기 버튼으로
    requestAnimationFrame(() => {
      const buttons = document.querySelectorAll<HTMLElement>(`[data-loan-saved="${uid}"]`);
      (buttons[index] ?? buttons[index - 1] ?? document.getElementById(`${uid}-save`))?.focus();
    });
  };

  const toggleTable = () => {
    setExpanded((open) => !open);
    announce(expanded ? '상환표를 접었습니다.' : `상환표 ${tableRows.length}줄을 모두 펼쳤습니다.`);
    if (expanded) requestAnimationFrame(() => tableRef.current?.scrollIntoView({ block: 'nearest' }));
  };

  const cheaper = other.interest < result.interest - 1;
  const ids = { amount: `${uid}-amount`, rate: `${uid}-rate`, years: `${uid}-years`, method: `${uid}-method` };

  return (
    <div className="loan-calculator">
      <div className="loan-calculator-inputs">
        <div className="loan-calculator-field">
          <div className="loan-calculator-field-head">
            <label htmlFor={ids.amount}>대출 금액</label>
            <span className="module-small module-muted">{koreanWon(terms.amount)}</span>
          </div>
          <NumberInput id={ids.amount} size="sm" grouping {...LIMITS.amount} value={terms.amount} onChange={(amount) => set({ amount })} className="loan-calculator-number" />
          <Range
            size="xs"
            aria-label="대출 금액 조절"
            aria-valuetext={koreanWon(terms.amount)}
            {...LIMITS.amount}
            value={terms.amount}
            onChange={(event) => set({ amount: Number(event.target.value) })}
          />
        </div>
        <div className="loan-calculator-field">
          <div className="loan-calculator-field-head">
            <label htmlFor={ids.rate}>연 이자율 (%)</label>
            <span className="module-small module-muted">월 {formatNumber(terms.rate / 12, { maximumFractionDigits: 3 })}%</span>
          </div>
          <NumberInput id={ids.rate} size="sm" {...LIMITS.rate} value={terms.rate} onChange={(rate) => set({ rate: Math.round(rate * 100) / 100 })} className="loan-calculator-number" />
          <Range size="xs" aria-label="연 이자율 조절" aria-valuetext={`${terms.rate}%`} {...LIMITS.rate} value={terms.rate} onChange={(event) => set({ rate: Number(event.target.value) })} />
        </div>
        <div className="loan-calculator-field">
          <div className="loan-calculator-field-head">
            <label htmlFor={ids.years}>기간 (년)</label>
            <span className="module-small module-muted">{terms.months}개월</span>
          </div>
          <NumberInput id={ids.years} size="sm" {...LIMITS.years} value={years} onChange={(value) => set({ months: Math.round(value) * 12 })} className="loan-calculator-number" />
          <Range size="xs" aria-label="기간 조절" aria-valuetext={`${years}년`} {...LIMITS.years} value={years} onChange={(event) => set({ months: Number(event.target.value) * 12 })} />
        </div>
        <div className="loan-calculator-field">
          <span id={ids.method} className="loan-calculator-label">
            갚는 방법
          </span>
          <Join segmented fill role="group" aria-labelledby={ids.method}>
            {METHODS.map((method) => (
              <Button key={method.value} size="sm" aria-pressed={terms.method === method.value} onClick={() => set({ method: method.value })}>
                {method.label}
              </Button>
            ))}
          </Join>
          <span className="module-small module-muted">{METHODS.find((method) => method.value === terms.method)?.hint}</span>
        </div>
      </div>

      <section className="loan-calculator-result" aria-label="계산 결과">
        <div className="loan-calculator-headline">
          <span className="module-small module-muted">{terms.method === 'level' ? '매달 갚는 돈' : '첫 달 갚는 돈'}</span>
          <strong className="loan-calculator-monthly">
            <CountingNumber value={Math.round(result.first)} format={MONEY} locale="ko-KR" />
          </strong>
          {terms.method === 'principal' && <span className="module-small module-muted">마지막 달 {won(result.last)}까지 줄어요</span>}
        </div>
        <DescriptionList
          size="sm"
          layout="row"
          items={[
            { key: 'principal', label: '원금', value: won(terms.amount) },
            { key: 'interest', label: '총 이자', value: <CountingNumber value={Math.round(result.interest)} format={MONEY} locale="ko-KR" /> },
            { key: 'total', label: '갚을 돈 합계', value: <CountingNumber value={Math.round(total)} format={MONEY} locale="ko-KR" />, emphasis: true },
          ]}
        />
        <Progress
          size="sm"
          value={terms.amount}
          max={Math.max(total, 1)}
          label="원금 · 이자 비율"
          showValue
          formatValue={(value, max) => `원금 ${Math.round((value / max) * 100)}% · 이자 ${100 - Math.round((value / max) * 100)}%`}
        />
        {Math.abs(other.interest - result.interest) >= 1 && (
          <p className="loan-calculator-tip module-small" data-better={cheaper || undefined}>
            <Icon name="lightbulb" size={14} />
            {cheaper
              ? `${METHODS.find((method) => method.value !== terms.method)?.label}으로 갚으면 이자가 ${won(result.interest - other.interest)} 줄어요.`
              : `${METHODS.find((method) => method.value !== terms.method)?.label}보다 이자가 ${won(other.interest - result.interest)} 적어요.`}
          </p>
        )}
      </section>

      <section className="loan-calculator-saved" aria-labelledby={`${uid}-saved`}>
        <div className="module-row loan-calculator-saved-head">
          <h3 id={`${uid}-saved`} className="loan-calculator-heading">
            비교할 조건 <span className="module-muted">{saved.length}/{maxSaved}</span>
          </h3>
          <Button id={`${uid}-save`} size="sm" leftIcon={<Icon name="plus" size={14} />} loading={saving} onClick={save}>
            지금 조건 저장
          </Button>
        </div>
        {saveError && (
          <FieldsetHint key={saveError} color="error" icon role="alert">
            {saveError}
          </FieldsetHint>
        )}
        {saved.length === 0 ? (
          <EmptyState size="sm" variant="dashed" title="저장한 조건이 없어요" description="금액 · 금리 · 기간을 바꿔 가며 저장하면 나란히 비교할 수 있어요." />
        ) : (
          <ul className="loan-calculator-saved-list">
            {saved.map((item, index) => {
              const current = item.amount === terms.amount && item.rate === terms.rate && item.months === terms.months && item.method === terms.method;
              return (
                <li key={item.id} className="loan-calculator-saved-item" data-fresh={item.id === freshId || undefined} data-current={current || undefined}>
                  <button type="button" className="loan-calculator-saved-load" data-loan-saved={uid} aria-current={current || undefined} onClick={() => load(item)}>
                    <span className="loan-calculator-saved-terms">
                      {koreanWon(item.amount)} · 연 {item.rate}% · {item.months / 12}년 · {METHODS.find((method) => method.value === item.method)?.label}
                    </span>
                    <span className="module-small module-muted">
                      월 {won(item.monthly)} · 이자 {won(item.interest)}
                    </span>
                  </button>
                  <Button size="xs" variant="ghost" shape="square" aria-label="이 조건 지우기" title="지우기" onClick={() => remove(item, index)}>
                    <Icon name="x" size={14} />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="loan-calculator-schedule" aria-labelledby={`${uid}-schedule`}>
        <div className="module-row loan-calculator-schedule-head">
          <h3 id={`${uid}-schedule`} className="loan-calculator-heading">
            상환표
          </h3>
          <Join segmented role="group" aria-label="상환표 단위">
            <Button size="xs" aria-pressed={view === 'month'} onClick={() => setView('month')}>
              월별
            </Button>
            <Button size="xs" aria-pressed={view === 'year'} onClick={() => setView('year')}>
              연도별
            </Button>
          </Join>
        </div>
        <div ref={tableRef} className="loan-calculator-table">
          <AutoHeight>
            <Table<LoanScheduleRow>
              size="xs"
              zebra
              pinRows
              columns={columns}
              data={shownRows}
              rowKey={(row) => `${view}-${row.no}`}
              maxHeight={expanded ? '22rem' : undefined}
              aria-label={`${view === 'month' ? '월별' : '연도별'} 상환표`}
            />
          </AutoHeight>
        </div>
        {tableRows.length > previewRows && (
          <Button size="sm" variant="ghost" className="loan-calculator-more" aria-expanded={expanded} onClick={toggleTable}>
            {expanded ? '접기' : `모두 보기 · ${tableRows.length}${view === 'month' ? '회' : '년'}`}
            <Icon name="chevron-down" size={14} className="loan-calculator-more-icon" />
          </Button>
        )}
      </section>
      <LiveRegion message={announcement} />
    </div>
  );
}
