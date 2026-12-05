import './finance.css';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Badge, Button, Card, CountingNumber, Drawer, Icon, Modal, ShortcutList, Tooltip, TooltipShortcut } from '@neowave/core';
import { BudgetModule } from '../modules/BudgetModule';
import { TransactionsModule } from '../modules/TransactionsModule';
import {
  DEMO_BUDGETS,
  FINANCE_ACCOUNTS,
  FINANCE_CATEGORIES,
  balanceOf,
  categoryOf,
  daysInMonth,
  demoTransactions,
  monthLabel,
  monthStart,
  spentByCategory,
  type BudgetLine,
  type Transaction,
} from '../modules/financeData';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { newId } from '../shared/ids';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { notify } from '../shared/toast';
import { MetricCards, type MetricCardItem } from './MetricCards';
import { FinanceAddDialog, type NewTransaction } from './finance-add';
import { FinanceChart } from './finance-chart';

/*
 * 가계부 — 계좌 잔액(MetricCards), 월별 수입 · 지출(Chart), 거래 내역(TransactionsModule) + 예산(BudgetModule).
 * 내역과 예산은 이 화면이 가지고 두 모듈은 제어한다 — 거래를 더하거나 카테고리를 바꾸면 잔액 · 차트 · 예산이 함께 바뀐다.
 * 1080 이상은 예산이 옆 칸, 아래는 Drawer(B). N 거래 더하기, / 검색, ? 단축키.
 */

const SIDE = 1080;
const MONEY = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;

const SHORTCUTS = [
  { label: '거래 더하기', keys: ['N'] },
  { label: '내역 검색', keys: ['/'] },
  { label: '예산 보기', keys: ['B'] },
  { label: '내역 줄 사이 옮기기', keys: [['↑'], ['↓']] },
  { label: '단축키 보기', keys: ['?'] },
];

export function FinanceLayout() {
  const root = useRef<HTMLDivElement>(null);
  const width = useElementWidth(root);
  const side = width === 0 || width >= SIDE;
  const [now] = useState(() => Date.now());
  const [transactions, setTransactions] = useState<Transaction[]>(() => demoTransactions(now));
  const [budgets, setBudgets] = useState<BudgetLine[]>(DEMO_BUDGETS);
  const [adding, setAdding] = useState(false);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [announcement, announce] = useAnnouncer();

  const spent = useMemo(() => spentByCategory(transactions, now), [transactions, now]);
  const lastSpent = useMemo(() => spentByCategory(transactions, monthStart(now, -1)), [transactions, now]);
  const balances = FINANCE_ACCOUNTS.map((account) => ({ account, balance: balanceOf(account, transactions) }));
  const netWorth = balances.reduce((sum, item) => sum + item.balance, 0);
  const overCount = budgets.filter((line) => (spent[line.category] ?? 0) > line.amount).length;
  const daysLeft = daysInMonth(now) - new Date(now).getDate() + 1;

  const accountCards: MetricCardItem[] = balances.map(({ account, balance }) => ({
    id: account.id,
    title: account.name,
    icon: account.icon,
    value: <CountingNumber value={account.card ? -balance : balance} format={MONEY} locale="ko-KR" />,
    description: account.card ? `${account.type} 예정` : account.type,
  }));

  const add = (input: NewTransaction) => {
    const txn: Transaction = { ...input, id: newId('txn') };
    const before = spent[txn.category] ?? 0;
    setTransactions((list) => [txn, ...list].sort((a, b) => b.at - a.at));
    setFreshId(txn.id);
    setAdding(false);
    const label = categoryOf(txn.category).label;
    notify.success(`${label} ${won(txn.amount)}을 ${txn.kind === 'out' ? '지출' : '수입'}로 더했어요.`);
    announce(`${txn.title} ${won(txn.amount)}을 더했습니다.`);
    const line = budgets.find((item) => item.category === txn.category);
    if (txn.kind === 'out' && txn.at >= monthStart(now) && line && before <= line.amount && before + txn.amount > line.amount) {
      notify.warning(`${label} 예산을 ${won(before + txn.amount - line.amount)} 넘었어요.`);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
    if (isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
    if (event.key === '?') {
      event.preventDefault();
      setHelp(true);
    } else if (event.key === '/') {
      event.preventDefault();
      root.current?.querySelector<HTMLInputElement>('.transactions input[aria-label="내역 검색"]')?.focus();
    } else if (event.code === 'KeyN') {
      event.preventDefault();
      setAdding(true);
    } else if (event.code === 'KeyB') {
      event.preventDefault();
      if (side) root.current?.querySelector<HTMLElement>('.finance-side .budget-title')?.focus();
      else setBudgetOpen(true);
    }
  };

  const budget = (
    <BudgetModule budgets={budgets} onBudgetsChange={setBudgets} spent={spent} lastMonthSpent={lastSpent} categories={FINANCE_CATEGORIES} now={now} />
  );

  return (
    <div ref={root} className="finance" onKeyDown={onKeyDown}>
      <header className="finance-head">
        <h1 className="finance-title">
          <Icon name="wallet" size={20} />
          가계부
        </h1>
        <span className="finance-month">
          {monthLabel(now, now)} · 오늘 포함 {daysLeft}일 남음
        </span>
        <p className="finance-net">
          <span>순자산</span>
          <strong>
            <CountingNumber value={netWorth} format={MONEY} locale="ko-KR" />
          </strong>
          <span className="finance-net-note">카드 대금을 뺀 금액</span>
        </p>
        <div className="finance-actions">
          {!side && (
            <Button size="sm" variant="surface" leftIcon={<Icon name="piggy-bank" size={16} />} aria-keyshortcuts="B" onClick={() => setBudgetOpen(true)}>
              예산
              {overCount > 0 && (
                <Badge size="xs" color="error" count={overCount} aria-label={`넘은 카테고리 ${overCount}개`} />
              )}
            </Button>
          )}
          <Tooltip content={<TooltipShortcut label="단축키" keys={['?']} />} placement="bottom">
            <Button size="sm" variant="ghost" shape="circle" aria-label="단축키 보기" aria-keyshortcuts="?" onClick={() => setHelp(true)}>
              <Icon name="circle-help" size={18} />
            </Button>
          </Tooltip>
          <Button size="sm" color="primary" leftIcon={<Icon name="plus" size={16} />} aria-keyshortcuts="N" onClick={() => setAdding(true)}>
            거래 더하기
          </Button>
        </div>
      </header>

      <Drawer
        side="end"
        className="finance-drawer"
        open={!side && budgetOpen}
        onOpenChange={setBudgetOpen}
        sidebar={!side ? <div className="finance-drawer-budget">{budget}</div> : null}
        sidebarClassName="finance-drawer-panel"
        sidebarProps={{ 'aria-label': '예산' }}
      >
        <div className="finance-body" data-side={side || undefined}>
          <div className="finance-main">
            <MetricCards label="계좌 잔액" items={accountCards} className="finance-accounts" />
            <Card variant="border" className="finance-card">
              <Card.Header>
                <Card.Title>월별 수입 · 지출</Card.Title>
              </Card.Header>
              <Card.Body>
                <FinanceChart transactions={transactions} now={now} />
              </Card.Body>
            </Card>
            <Card variant="border" className="finance-card">
              <Card.Header>
                <Card.Title>거래 내역</Card.Title>
              </Card.Header>
              <Card.Body>
                <TransactionsModule transactions={transactions} onTransactionsChange={setTransactions} now={now} freshId={freshId} />
              </Card.Body>
            </Card>
          </div>
          {side && (
            <aside className="finance-side" aria-label="예산">
              <Card variant="border" className="finance-card">
                <Card.Body>{budget}</Card.Body>
              </Card>
            </aside>
          )}
        </div>
      </Drawer>

      <FinanceAddDialog open={adding} onClose={() => setAdding(false)} categories={FINANCE_CATEGORIES} accounts={FINANCE_ACCOUNTS} now={now} onAdd={add} />
      <Modal open={help} onClose={() => setHelp(false)} title="가계부 단축키" size="sm">
        <ShortcutList items={SHORTCUTS} />
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
