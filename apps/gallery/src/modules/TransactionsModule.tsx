import './transactions.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import {
  Alert,
  AutoHeight,
  Button,
  CountingNumber,
  DescriptionList,
  EmptyState,
  FilterBar,
  HighlightText,
  Icon,
  IconTile,
  Input,
  Join,
  Select,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { downloadCsv } from '../shared/download';
import { won } from '../shared/format';
import { newId } from '../shared/ids';
import { clock, dateTime, dayLabel } from '../shared/time';
import {
  FINANCE_ACCOUNTS,
  FINANCE_CATEGORIES,
  categoryOf,
  demoTransactions,
  isTransfer,
  monthStart,
  totals,
  type FinanceAccount,
  type FinanceCategory,
  type Transaction,
  type TxnKind,
} from './financeData';

export type TransactionPeriod = 'month' | 'last' | 'quarter' | 'all';

const PERIODS: { value: TransactionPeriod; label: string }[] = [
  { value: 'month', label: '이번 달' },
  { value: 'last', label: '지난달' },
  { value: 'quarter', label: '최근 3개월' },
  { value: 'all', label: '전체 기간' },
];

const KINDS: { value: 'all' | TxnKind; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'out', label: '지출' },
  { value: 'in', label: '수입' },
];

const MONEY = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;

export interface TransactionsModuleProps {
  /** 내역(최신이 앞). 주면 제어 — 바뀔 때 onTransactionsChange */
  transactions?: Transaction[];
  /** 제어하지 않을 때 처음 내역 (기본: 데모). []를 주면 빈 상태부터 */
  defaultTransactions?: Transaction[];
  onTransactionsChange?: (next: Transaction[]) => void;
  categories?: FinanceCategory[];
  accounts?: FinanceAccount[];
  /** 기준 시각(이번 달 · 오늘) */
  now?: number;
  defaultPeriod?: TransactionPeriod;
  /** 한 번에 보여 줄 줄 수 */
  pageSize?: number;
  /** 방금 더한 내역 — 떠오르며 들어온다 */
  freshId?: string | null;
  /** "새 내역 불러오기" 버튼 (데모: 첫 번째는 연결 오류) */
  sync?: boolean;
  /** 합계 · 거르기 · 건수 · 더 보기 없이 최근 pageSize줄만 — 홈 화면의 최근 거래 미리보기 */
  compact?: boolean;
}

type Kind = 'all' | TxnKind;

function rangeOf(period: TransactionPeriod, now: number): [number, number] {
  if (period === 'month') return [monthStart(now), monthStart(now, 1)];
  if (period === 'last') return [monthStart(now, -1), monthStart(now)];
  if (period === 'quarter') return [monthStart(now, -2), Infinity];
  return [-Infinity, Infinity];
}

const dayKey = (at: number) => new Date(at).toDateString();

export function TransactionsModule({
  transactions,
  defaultTransactions,
  onTransactionsChange,
  categories = FINANCE_CATEGORIES,
  accounts = FINANCE_ACCOUNTS,
  now: nowProp,
  defaultPeriod = 'month',
  pageSize = 30,
  freshId = null,
  sync = true,
  compact = false,
}: TransactionsModuleProps) {
  const uid = useId();
  const [initialNow] = useState(() => Date.now());
  const now = nowProp ?? initialNow;
  // 제어되면 데모를 만들지 않는다
  const [inner, setInner] = useState<Transaction[]>(() => (transactions ? [] : (defaultTransactions ?? demoTransactions(now))));
  const list = transactions ?? inner;
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState<TransactionPeriod>(defaultPeriod);
  const [kind, setKind] = useState<Kind>('all');
  const [category, setCategory] = useState('all');
  const [shown, setShown] = useState(pageSize);
  const [loadingMore, setLoadingMore] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [memo, setMemo] = useState('');
  const [savingMemo, setSavingMemo] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [synced, setSynced] = useState(0);
  const [fresh, setFresh] = useState<string[]>([]);
  const [changed, setChanged] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();

  const update = (next: Transaction[]) => {
    if (!transactions) setInner(next);
    onTransactionsChange?.(next);
  };

  const [from, to] = rangeOf(period, now);
  const q = query.trim().toLowerCase();
  const accountName = (id: string) => accounts.find((account) => account.id === id)?.name ?? id;
  const filtered = useMemo(
    () =>
      list.filter((txn) => {
        if (txn.at < from || txn.at >= to) return false;
        if (kind !== 'all' && txn.kind !== kind) return false;
        if (category !== 'all' && txn.category !== category) return false;
        if (!q) return true;
        const label = categoryOf(txn.category, categories).label;
        return `${txn.title} ${txn.memo ?? ''} ${label}`.toLowerCase().includes(q);
      }),
    [list, from, to, kind, category, q, categories],
  );
  const sum = totals(filtered);
  const visible = filtered.slice(0, shown);
  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const txn of visible) {
      const key = dayKey(txn.at);
      map.set(key, [...(map.get(key) ?? []), txn]);
    }
    return [...map.values()];
  }, [visible]);

  // 거르기가 바뀌면 처음 쪽부터, 열린 줄은 닫는다
  const filterKey = `${period}|${kind}|${category}|${q}`;
  const lastKey = useRef(filterKey);
  useEffect(() => {
    if (lastKey.current === filterKey) return;
    lastKey.current = filterKey;
    setShown(pageSize);
    setOpen(null);
  }, [filterKey, pageSize]);

  // 바깥에서 더한 내역(freshId)도 반짝인다
  useEffect(() => {
    if (!freshId) return;
    setFresh([freshId]);
    const timer = window.setTimeout(() => setFresh([]), 1600);
    return () => window.clearTimeout(timer);
  }, [freshId]);

  const filtering = q !== '' || kind !== 'all' || category !== 'all' || period !== defaultPeriod;
  const reset = () => {
    setQuery('');
    setKind('all');
    setCategory('all');
    setPeriod(defaultPeriod);
    announce('거르기를 모두 풀었습니다.');
    searchRef.current?.focus();
  };

  const toggle = (txn: Transaction) => {
    const next = open === txn.id ? null : txn.id;
    setOpen(next);
    setMemo(txn.memo ?? '');
  };

  const changeCategory = (txn: Transaction, value: string) => {
    update(list.map((item) => (item.id === txn.id ? { ...item, category: value } : item)));
    setChanged(txn.id);
    window.setTimeout(() => setChanged((id) => (id === txn.id ? null : id)), 900);
    announce(`${txn.title} 카테고리를 ${categoryOf(value, categories).label}(으)로 바꿨습니다.`);
  };

  const saveMemo = (txn: Transaction) => {
    if (savingMemo) return;
    setSavingMemo(true);
    window.setTimeout(() => {
      const text = memo.trim();
      update(list.map((item) => (item.id === txn.id ? { ...item, memo: text || undefined } : item)));
      setSavingMemo(false);
      announce(text ? '메모를 저장했습니다.' : '메모를 지웠습니다.');
    }, 450);
  };

  const loadMore = () => {
    setLoadingMore(true);
    window.setTimeout(() => {
      const before = shown;
      setShown((count) => count + pageSize);
      setLoadingMore(false);
      announce(`내역 ${Math.min(pageSize, filtered.length - before)}건을 더 불러왔습니다.`);
      // 새로 붙은 첫 줄로
      requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLElement>('[data-txn]')[before]?.focus());
    }, 500);
  };

  const pull = () => {
    if (syncing) return;
    setSyncing(true);
    setSyncError(false);
    window.setTimeout(() => {
      setSyncing(false);
      // 데모: 처음 한 번은 연결이 끊긴다
      if (synced === 0) {
        setSynced(1);
        setSyncError(true);
        announce('은행 연결이 끊겨 새 내역을 불러오지 못했습니다.');
        return;
      }
      if (synced > 1) {
        announce('새 내역이 없습니다.');
        return;
      }
      const at = Date.now();
      const added: Transaction[] = [
        { id: newId('txn'), at: at - 4 * 60_000, title: '모퉁이 커피', category: 'cafe', kind: 'out', amount: 4_800, account: 'card' },
        { id: newId('txn'), at: at - 38 * 60_000, title: '한끼 식당', category: 'food', kind: 'out', amount: 9_500, account: 'card' },
      ];
      update([...added, ...list]);
      setSynced(2);
      setFresh(added.map((txn) => txn.id));
      window.setTimeout(() => setFresh([]), 1600);
      if (period !== 'month' && period !== 'quarter' && period !== 'all') setPeriod('month');
      announce('새 내역 2건을 불러왔습니다.');
    }, 700);
  };

  const exportCsv = () => {
    downloadCsv('거래내역.csv', [
      ['일시', '내용', '카테고리', '계좌', '구분', '금액', '메모'],
      ...filtered.map((txn) => [
        dateTime(txn.at),
        txn.title,
        categoryOf(txn.category, categories).label,
        accountName(txn.account),
        txn.kind === 'in' ? '수입' : '지출',
        txn.kind === 'in' ? txn.amount : -txn.amount,
        txn.memo ?? '',
      ]),
    ]);
    announce(`${filtered.length}건을 CSV로 내려받았습니다.`);
  };

  // ↑↓ · Home · End로 줄 사이를 옮긴다(펼친 줄 안의 칸에서는 쓰지 않는다)
  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!target.matches('[data-txn]')) return;
    const rows = [...(listRef.current?.querySelectorAll<HTMLElement>('[data-txn]') ?? [])];
    const index = rows.indexOf(target);
    const next =
      event.key === 'ArrowDown' ? rows[index + 1] : event.key === 'ArrowUp' ? rows[index - 1] : event.key === 'Home' ? rows[0] : event.key === 'End' ? rows.at(-1) : undefined;
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const categoryOptions = [
    { value: 'all', label: '모든 카테고리' },
    ...categories.filter((item) => kind === 'all' || item.kind === kind || item.kind === 'both').map((item) => ({ value: item.id, label: item.label })),
  ];

  return (
    <div className="transactions">
      {!compact && (
        <>
          <div className="transactions-totals" aria-label="고른 기간 합계">
            <div className="transactions-total" data-kind="in">
              <span className="module-small module-muted">수입</span>
              <strong>
                <CountingNumber value={sum.income} format={MONEY} locale="ko-KR" />
              </strong>
            </div>
            <div className="transactions-total" data-kind="out">
              <span className="module-small module-muted">지출</span>
              <strong>
                <CountingNumber value={sum.expense} format={MONEY} locale="ko-KR" />
              </strong>
            </div>
            <div className="transactions-total" data-kind={sum.net < 0 ? 'minus' : 'plus'}>
              <span className="module-small module-muted">합계</span>
              <strong>
                <CountingNumber value={sum.net} format={{ ...MONEY, signDisplay: 'exceptZero' }} locale="ko-KR" />
              </strong>
            </div>
          </div>

          <FilterBar
            search={
              <Input
                ref={searchRef}
                size="sm"
                aria-label="내역 검색"
                placeholder="가게 · 메모 · 카테고리"
                leftIcon={<Icon name="search" size={14} />}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                clearable
                clearLabel="검색어 지우기"
                onClear={() => setQuery('')}
              />
            }
            actions={
              <>
                {sync && (
                  <Button size="sm" variant="ghost" shape="square" aria-label="새 내역 불러오기" title="새 내역 불러오기" loading={syncing} onClick={pull}>
                    <Icon name="refresh-cw" size={16} />
                  </Button>
                )}
                <Button size="sm" variant="ghost" shape="square" aria-label="CSV로 내려받기" title="CSV로 내려받기" disabled={!filtered.length} onClick={exportCsv}>
                  <Icon name="download" size={16} />
                </Button>
              </>
            }
          >
            <Select size="sm" aria-label="기간" options={PERIODS} value={period} onChange={(event) => setPeriod(event.target.value as TransactionPeriod)} />
            <Select size="sm" aria-label="카테고리" options={categoryOptions} value={category} onChange={(event) => setCategory(event.target.value)} />
            <Join segmented role="group" aria-label="수입 · 지출">
              {KINDS.map((item) => (
                <Button
                  key={item.value}
                  size="sm"
                  aria-pressed={kind === item.value}
                  onClick={() => {
                    setKind(item.value);
                    if (item.value !== 'all' && category !== 'all' && !['both', item.value].includes(categoryOf(category, categories).kind)) setCategory('all');
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Join>
          </FilterBar>

          {syncError && (
            <Alert
              color="error"
              variant="soft"
              title="은행 연결이 끊겼어요"
              description="잠시 뒤 다시 불러와 주세요. 이미 받은 내역은 그대로 있어요."
              actions={
                <Button size="sm" loading={syncing} onClick={pull}>
                  다시 시도
                </Button>
              }
            />
          )}

          <div className="transactions-meta module-small module-muted">
            {filtered.length ? `${filtered.length}건` : ''}
          </div>
        </>
      )}

      {list.length === 0 ? (
        <EmptyState
          size="sm"
          variant="dashed"
          icon={<Icon name="receipt" size={22} />}
          title="아직 거래 내역이 없어요"
          description="계좌를 연결하면 내역이 여기에 쌓여요."
          actions={
            sync ? (
              <Button size="sm" loading={syncing} onClick={pull}>
                새 내역 불러오기
              </Button>
            ) : undefined
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          size="sm"
          variant="dashed"
          icon={<Icon name="search" size={22} />}
          title="조건에 맞는 내역이 없어요"
          description={q ? `‘${query.trim()}’와 맞는 내역을 찾지 못했어요.` : '기간이나 카테고리를 바꿔 보세요.'}
          actions={
            filtering ? (
              <Button size="sm" onClick={reset}>
                거르기 초기화
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div ref={listRef} className="transactions-list" onKeyDown={onListKey}>
          {groups.map((day, groupIndex) => {
            const daySum = totals(day);
            const headingId = `${uid}-day-${groupIndex}`;
            return (
              <section key={dayKey(day[0].at)} className="transactions-day" aria-labelledby={headingId}>
                <h3 id={headingId} className="transactions-day-head">
                  <span>{dayLabel(day[0].at, now)}</span>
                  {daySum.net !== 0 && <span className="transactions-day-sum">{daySum.net > 0 ? '+' : '−'}{won(Math.abs(daySum.net))}</span>}
                </h3>
                <ul className="transactions-rows">
                  {day.map((txn, index) => {
                    const cat = categoryOf(txn.category, categories);
                    const expanded = open === txn.id;
                    const detailId = `${uid}-${txn.id}`;
                    const transfer = isTransfer(txn);
                    return (
                      <li
                        key={txn.id}
                        className="transactions-item"
                        data-fresh={fresh.includes(txn.id) || undefined}
                        data-open={expanded || undefined}
                        style={{ '--i': Math.min(index, 8) } as CSSProperties}
                      >
                        <button
                          type="button"
                          className="transactions-row"
                          data-txn={txn.id}
                          aria-expanded={expanded}
                          aria-controls={expanded ? detailId : undefined}
                          onClick={() => toggle(txn)}
                        >
                          <IconTile
                            name={cat.icon}
                            size="sm"
                            shape="circle"
                            tone={!transfer && txn.kind === 'in' ? 'success' : undefined}
                            className="transactions-icon"
                            data-changed={changed === txn.id || undefined}
                          />
                          <span className="transactions-main">
                            <span className="transactions-title">
                              <HighlightText text={txn.title} query={query.trim()} />
                            </span>
                            <span className="transactions-sub">
                              {cat.label} · {accountName(txn.account)} · {clock(txn.at)}
                              {txn.memo ? ` · ${txn.memo}` : ''}
                            </span>
                          </span>
                          <span className="transactions-amount" data-kind={transfer ? 'transfer' : txn.kind}>
                            <span className="nw-sr-only">{txn.kind === 'in' ? '들어옴' : '나감'} </span>
                            <span aria-hidden="true">{txn.kind === 'in' ? '+' : '−'}</span>
                            {won(txn.amount)}
                          </span>
                          <Icon name="chevron-down" size={16} className="transactions-chevron" />
                        </button>
                        <AutoHeight>
                          {expanded && (
                            <div id={detailId} className="transactions-detail" role="group" aria-label={`${txn.title} 자세히`}>
                              <DescriptionList
                                size="sm"
                                layout="side"
                                items={[
                                  { key: 'at', label: '일시', value: dateTime(txn.at) },
                                  { key: 'account', label: '계좌', value: accountName(txn.account) },
                                  { key: 'kind', label: '구분', value: transfer ? '내 계좌 사이 이체' : txn.kind === 'in' ? '수입' : '지출' },
                                ]}
                              />
                              <div className="transactions-detail-fields">
                                <label className="transactions-field">
                                  <span className="module-small module-muted">카테고리</span>
                                  <Select
                                    size="sm"
                                    options={categories.filter((item) => item.kind === txn.kind || item.kind === 'both').map((item) => ({ value: item.id, label: item.label }))}
                                    value={txn.category}
                                    onChange={(event) => changeCategory(txn, event.target.value)}
                                  />
                                </label>
                                <form
                                  className="transactions-field transactions-memo"
                                  onSubmit={(event) => {
                                    event.preventDefault();
                                    saveMemo(txn);
                                  }}
                                >
                                  <label className="module-small module-muted" htmlFor={`${detailId}-memo`}>
                                    메모
                                  </label>
                                  <div className="module-row">
                                    <Input
                                      id={`${detailId}-memo`}
                                      size="sm"
                                      className="module-fill"
                                      maxLength={40}
                                      placeholder="이 내역에 남길 말"
                                      value={memo}
                                      onChange={(event) => setMemo(event.target.value)}
                                    />
                                    <Button type="submit" size="sm" loading={savingMemo} disabled={memo.trim() === (txn.memo ?? '')}>
                                      저장
                                    </Button>
                                  </div>
                                </form>
                              </div>
                              <Button
                                size="xs"
                                variant="link"
                                inline
                                className="transactions-same"
                                onClick={() => {
                                  setQuery(txn.title);
                                  setPeriod('all');
                                  setKind('all');
                                  setCategory('all');
                                  announce(`${txn.title} 내역만 봅니다.`);
                                }}
                              >
                                ‘{txn.title}’ 내역 모두 보기
                              </Button>
                            </div>
                          )}
                        </AutoHeight>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          {!compact && filtered.length > shown && (
            <Button size="sm" variant="ghost" className="transactions-more" loading={loadingMore} onClick={loadMore}>
              더 보기 · {filtered.length - shown}건 남음
            </Button>
          )}
        </div>
      )}
      <LiveRegion message={announcement} />
    </div>
  );
}
