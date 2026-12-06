import './mb-bank-home.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Alert,
  AppBar,
  AppBarAction,
  BottomSheet,
  Button,
  CopyButton,
  CountingNumber,
  EmptyState,
  Icon,
  List,
  Modal,
  Progress,
  SectionHeading,
  Skeleton,
  Toggle,
  type DockItem,
  type IconName,
} from '@neowave/core';
import { BudgetModule } from '../modules/BudgetModule';
import { TransactionsModule } from '../modules/TransactionsModule';
import {
  DEMO_BUDGETS,
  FINANCE_ACCOUNTS,
  FINANCE_CATEGORIES,
  balanceOf,
  demoTransactions,
  monthLabel,
  monthStart,
  spentByCategory,
  totals,
  type BudgetLine,
  type FinanceCategory,
  type Transaction,
} from '../modules/financeData';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { newId } from '../shared/ids';
import { notify } from '../shared/toast';
import { MobileApp, MobilePage, useMobileStack } from './mobile-app';
import { TransferScreen, type TransferSent } from './TransferScreen';

/*
 * NW-MB-BANK-HOME — 뱅킹 홈(웨이브뱅크). 탭: 홈 · 내역(TransactionsModule) · 예산(BudgetModule) · 전체.
 * 홈 = 내 자산(숨기기) · 바로가기 · 계좌 목록(core List 누르는 행 → 계좌 상세) · 이번 달 예산 · 최근 거래(TransactionsModule compact).
 * 송금은 송금 화면(TransferScreen)을 그대로 열고, 보낸 돈이 잔액 · 내역 · 예산에 바로 반영된다.
 * 상태: 처음 불러오기(Skeleton), 새로고침 첫 번째는 연결 오류(Alert), 새 입금은 내역 탭 badge, 로그아웃 확인 · 로그아웃 화면.
 */

type Tab = 'home' | 'history' | 'budget' | 'more';
type Page = { kind: 'root' } | { kind: 'account'; id: string };

const TABS: { id: Tab; label: string; icon: IconName; title: string }[] = [
  { id: 'home', label: '홈', icon: 'house', title: '웨이브뱅크' },
  { id: 'history', label: '내역', icon: 'receipt', title: '거래 내역' },
  { id: 'budget', label: '예산', icon: 'piggy-bank', title: '예산' },
  { id: 'more', label: '전체', icon: 'menu', title: '전체' },
];

/** 다른 사람에게 보낸 돈 — 이 화면에만 있는 카테고리(가계부 카테고리에 더한다) */
const CATEGORIES: FinanceCategory[] = [...FINANCE_CATEGORIES, { id: 'send', label: '송금', icon: 'send', kind: 'out' }];
const MONEY = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;
const HIDDEN = '••••••원';
const ME = '정우진';

export function BankHomeScreen() {
  const [now] = useState(() => Date.now());
  const [txns, setTxns] = useState<Transaction[]>(() => demoTransactions(now));
  const [budgets, setBudgets] = useState<BudgetLine[]>(DEMO_BUDGETS);
  const [tab, setTab] = useState<Tab>('home');
  const stack = useMobileStack<Page>({ kind: 'root' });
  const [hidden, setHidden] = useState(false);
  const [alerts, setAlerts] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const refreshes = useRef(0);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [unseen, setUnseen] = useState(0);
  const [receiveFor, setReceiveFor] = useState<string | null>(null);
  const [transfer, setTransfer] = useState<{ from: string; returnTo: Page } | null>(null);
  const keepScroll = useRef<number | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [announcement, announce] = useAnnouncer();

  // 처음 불러오기 — 잠깐 자리 표시
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 700);
    return () => window.clearTimeout(timer);
  }, []);

  const balances = useMemo(() => Object.fromEntries(FINANCE_ACCOUNTS.map((account) => [account.id, balanceOf(account, txns)])), [txns]);
  const netWorth = FINANCE_ACCOUNTS.reduce((sum, account) => sum + balances[account.id], 0);
  const month = totals(txns, monthStart(now), monthStart(now, 1));
  const spent = useMemo(() => spentByCategory(txns, now), [txns, now]);
  const lastSpent = useMemo(() => spentByCategory(txns, monthStart(now, -1)), [txns, now]);
  const budgetTotal = budgets.reduce((sum, line) => sum + line.amount, 0);
  const budgetUsed = budgets.reduce((sum, line) => sum + (spent[line.category] ?? 0), 0);

  // 송금을 닫으면 열기 전 스크롤 자리로
  useLayoutEffect(() => {
    if (transfer || keepScroll.current === null) return;
    window.scrollTo({ top: keepScroll.current });
    keepScroll.current = null;
  }, [transfer]);

  const money = (value: number) => (hidden ? HIDDEN : won(value));

  const goTab = (next: Tab) => {
    setTab(next);
    stack.reset({ kind: 'root' });
    if (next === 'history') setUnseen(0);
    window.scrollTo({ top: 0 });
  };

  const openTransfer = (from = 'daily') => {
    keepScroll.current = stack.depth === 1 ? window.scrollY : 0;
    const returnTo = stack.top;
    stack.reset({ kind: 'root' });
    setTransfer({ from, returnTo });
    window.scrollTo({ top: 0 });
  };

  const closeTransfer = () => {
    const back = transfer?.returnTo;
    setTransfer(null);
    if (back && back.kind !== 'root') stack.push(back);
  };

  const onSent = ({ from, amount, payee, at }: TransferSent) => {
    const out: Transaction = {
      id: newId('txn'),
      at,
      title: payee.name,
      category: payee.ownAccount ? 'transfer' : 'send',
      kind: 'out',
      amount,
      account: from,
      memo: `${payee.bank} ${payee.account}`,
    };
    const added = [out];
    if (payee.ownAccount) {
      added.push({ id: newId('txn'), at, title: `${FINANCE_ACCOUNTS.find((account) => account.id === from)?.name}에서`, category: 'transfer', kind: 'in', amount, account: payee.ownAccount });
    }
    setTxns((list) => [...added, ...list]);
    setFreshId(out.id);
    setUnseen((count) => count + added.length);
  };

  const refresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshError(false);
    window.setTimeout(() => {
      setRefreshing(false);
      refreshes.current += 1;
      // 데모: 처음 한 번은 연결이 끊긴다
      if (refreshes.current === 1) {
        setRefreshError(true);
        announce('잔액을 새로 불러오지 못했어요.');
        return;
      }
      if (refreshes.current > 2) {
        notify.info('지금 잔액이 최신이에요.');
        return;
      }
      const deposit: Transaction = { id: newId('txn'), at: Date.now() - 60_000, title: '한서연', category: 'extra', kind: 'in', amount: 35_000, account: 'daily', memo: '중고 책 값' };
      setTxns((list) => [deposit, ...list]);
      setFreshId(deposit.id);
      setUnseen((count) => count + 1);
      if (alerts) notify.success(`한서연님이 ${won(deposit.amount)}을 보냈어요.`, { title: '입금' });
      announce('새 입금 1건을 불러왔어요.');
    }, 800);
  };

  const signIn = () => {
    setSigningIn(true);
    window.setTimeout(() => {
      setSigningIn(false);
      setLoggedOut(false);
      goTab('home');
      announce(`${ME}님, 다시 오셨어요.`);
    }, 700);
  };

  /* ---- 송금(다른 화면을 그대로) ---- */
  if (transfer) {
    return <TransferScreen onExit={closeTransfer} defaultFrom={transfer.from} balances={balances} onSent={onSent} />;
  }

  /* ---- 로그아웃 ---- */
  if (loggedOut) {
    return (
      <MobileApp appBar={<AppBar title="웨이브뱅크" />}>
        <div className="mb-bank-home-center">
          <EmptyState
            icon={<Icon name="lock" size={28} />}
            title="로그아웃했어요"
            description="다시 쓰려면 로그인해 주세요."
            actions={
              <Button color="primary" loading={signingIn} onClick={signIn}>
                다시 로그인
              </Button>
            }
          />
        </div>
      </MobileApp>
    );
  }

  const page = stack.top;
  const account = page.kind === 'account' ? FINANCE_ACCOUNTS.find((item) => item.id === page.id) : undefined;
  const current = TABS.find((item) => item.id === tab) ?? TABS[0];

  // AppBar(4b) 연결 자리 — 탭 첫 화면은 큰 제목, 계좌 상세는 뒤로
  const appBar = account ? (
    <AppBar title={account.name} subtitle={account.type} onBack={stack.pop} />
  ) : (
    <AppBar
      large
      title={current.title}
      actions={
        tab === 'home' ? (
          <AppBarAction icon={<Icon name="refresh-cw" size={20} />} label="잔액 새로고침" loading={refreshing} onClick={refresh} />
        ) : undefined
      }
    />
  );

  const tabBar: DockItem[] | undefined =
    page.kind === 'root'
      ? TABS.map((item) => ({
          id: item.id,
          icon: <Icon name={item.icon} size="1em" />,
          label: item.label,
          active: tab === item.id,
          badge: item.id === 'history' && unseen > 0 ? unseen : undefined,
          onClick: () => goTab(item.id),
        }))
      : undefined;

  const receiveAccount = FINANCE_ACCOUNTS.find((item) => item.id === receiveFor);

  let body: ReactNode;
  if (account) {
    const accountTxns = txns.filter((txn) => txn.account === account.id);
    const balance = balances[account.id];
    body = (
      <>
        <section className="mb-bank-home-hero" aria-label={`${account.name} 잔액`}>
          <span className="mb-bank-home-icon" data-size="lg">
            <Icon name={account.icon} size={24} />
          </span>
          {account.number && (
            <span className="mb-bank-home-number">
              {account.number}
              {!account.card && <CopyButton value={account.number} iconOnly size="xs" label="계좌번호 복사" copiedLabel="복사했어요" />}
            </span>
          )}
          <span className="mb-bank-home-hero-label">{account.card ? '결제 예정 금액' : '잔액'}</span>
          <strong className="mb-bank-home-figure">{hidden ? HIDDEN : <CountingNumber value={account.card ? -balance : balance} format={MONEY} locale="ko-KR" />}</strong>
          {account.card ? (
            <span className="mb-bank-home-hero-label">매달 14일에 생활비 통장에서 나가요</span>
          ) : account.number ? (
            <div className="mb-bank-home-hero-actions">
              <Button color="primary" leftIcon={<Icon name="send" size={16} />} onClick={() => openTransfer(account.id)}>
                보내기
              </Button>
              <Button variant="soft" leftIcon={<Icon name="qr-code" size={16} />} onClick={() => setReceiveFor(account.id)}>
                받기
              </Button>
            </div>
          ) : (
            <span className="mb-bank-home-hero-label">지갑의 현금은 직접 적은 내역만 셈해요</span>
          )}
        </section>
        <div className="mb-bank-home-pad">
          <TransactionsModule
            transactions={accountTxns}
            onTransactionsChange={(next) => setTxns((list) => [...next, ...list.filter((txn) => txn.account !== account.id)].sort((a, b) => b.at - a.at))}
            categories={CATEGORIES}
            now={now}
            sync={false}
            freshId={freshId}
          />
        </div>
      </>
    );
  } else if (tab === 'history') {
    body = (
      <div className="mb-bank-home-pad">
        <TransactionsModule transactions={txns} onTransactionsChange={setTxns} categories={CATEGORIES} now={now} freshId={freshId} />
      </div>
    );
  } else if (tab === 'budget') {
    body = (
      <div className="mb-bank-home-pad">
        <BudgetModule budgets={budgets} onBudgetsChange={setBudgets} spent={spent} lastMonthSpent={lastSpent} categories={CATEGORIES} now={now} />
      </div>
    );
  } else if (tab === 'more') {
    body = (
      <div className="mb-bank-home-more">
        <List
          variant="plain"
          title="보기"
          items={[
            {
              id: 'hide',
              leading: <ListIcon name="eye-off" />,
              content: '잔액 숨기기',
              trailing: <Toggle size="sm" aria-label="잔액 숨기기" checked={hidden} onChange={(event) => setHidden(event.target.checked)} />,
            },
            {
              id: 'alerts',
              leading: <ListIcon name="bell" />,
              content: '입출금 알림',
              trailing: <Toggle size="sm" aria-label="입출금 알림" checked={alerts} onChange={(event) => setAlerts(event.target.checked)} />,
            },
          ]}
        />
        <List
          variant="plain"
          title="서비스"
          items={[
            { id: 'send', leading: <ListIcon name="send" />, content: '송금', chevron: true, onClick: () => openTransfer() },
            { id: 'receive', leading: <ListIcon name="qr-code" />, content: '내 계좌로 받기', chevron: true, onClick: () => setReceiveFor('daily') },
            { id: 'budget', leading: <ListIcon name="piggy-bank" />, content: '이번 달 예산', chevron: true, onClick: () => goTab('budget') },
            {
              id: 'help',
              leading: <ListIcon name="phone" />,
              content: '고객센터',
              chevron: true,
              onClick: () => notify.info('데모라서 상담을 연결하지 않아요. 평일 9시~18시에 도와드려요.', { title: '고객센터' }),
            },
          ]}
        />
        <List variant="plain" items={[{ id: 'logout', leading: <ListIcon name="log-out" />, content: '로그아웃', tone: 'error', onClick: () => setLogoutOpen(true) }]} />
      </div>
    );
  } else if (loading) {
    body = (
      <div className="mb-bank-home-pad mb-bank-home-stack" aria-busy="true" aria-label="자산을 불러오는 중">
        <Skeleton height="7.5rem" />
        <Skeleton height="4.5rem" />
        <Skeleton height="12rem" />
        <Skeleton height="9rem" />
      </div>
    );
  } else {
    body = (
      <div className="mb-bank-home-pad mb-bank-home-stack">
        {refreshError && (
          <Alert
            color="error"
            variant="soft"
            title="잔액을 새로 불러오지 못했어요"
            description="연결이 잠깐 끊겼어요. 보이는 잔액은 마지막으로 받은 값이에요."
            actions={
              <Button size="sm" loading={refreshing} onClick={refresh}>
                다시 시도
              </Button>
            }
          />
        )}

        <section className="mb-bank-home-total" aria-labelledby="mb-bank-home-total">
          <div className="mb-bank-home-total-head">
            <h2 id="mb-bank-home-total" className="mb-bank-home-label">
              내 자산
            </h2>
            <Button size="sm" variant="ghost" shape="circle" aria-label="잔액 숨기기" pressed={hidden} onClick={() => setHidden((value) => !value)}>
              <Icon name={hidden ? 'eye-off' : 'eye'} size={18} />
            </Button>
          </div>
          <strong className="mb-bank-home-figure">{hidden ? HIDDEN : <CountingNumber value={netWorth} format={MONEY} locale="ko-KR" />}</strong>
          <p className="mb-bank-home-month">
            {monthLabel(now, now)} 들어온 돈 <span data-kind="in">{hidden ? '••••' : `+${won(month.income)}`}</span> · 나간 돈{' '}
            <span>{hidden ? '••••' : `−${won(month.expense)}`}</span>
          </p>
        </section>

        <nav className="mb-bank-home-quick" aria-label="바로가기">
          {(
            [
              { id: 'send', icon: 'send', label: '송금', onClick: () => openTransfer() },
              { id: 'receive', icon: 'qr-code', label: '받기', onClick: () => setReceiveFor('daily') },
              { id: 'history', icon: 'receipt', label: '내역', onClick: () => goTab('history') },
              { id: 'budget', icon: 'piggy-bank', label: '예산', onClick: () => goTab('budget') },
            ] as const
          ).map((item, index) => (
            <button key={item.id} type="button" className="mb-bank-home-quick-item" style={{ '--i': index } as CSSProperties} onClick={item.onClick}>
              <span className="mb-bank-home-icon">
                <Icon name={item.icon} size={20} />
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <section className="mb-bank-home-section" aria-labelledby="mb-bank-home-accounts">
          <SectionHeading size="sm" title="내 계좌" titleProps={{ id: 'mb-bank-home-accounts' }} />
          <List
            items={FINANCE_ACCOUNTS.map((item) => ({
              id: item.id,
              leading: (
                <span className="mb-bank-home-icon">
                  <Icon name={item.icon} size={18} />
                </span>
              ),
              content: (
                <>
                  <span className="mb-bank-home-name">{item.name}</span>
                  <span className="mb-bank-home-sub">{item.card ? item.type : (item.number ?? item.type)}</span>
                </>
              ),
              trailing: (
                <span className="mb-bank-home-money" data-kind={item.card ? 'due' : undefined}>
                  {item.card ? `${hidden ? '' : '−'}${money(-balances[item.id])}` : money(balances[item.id])}
                </span>
              ),
              chevron: true,
              label: `${item.name}, ${item.card ? '결제 예정' : '잔액'} ${hidden ? '숨김' : won(Math.abs(balances[item.id]))}`,
              onClick: () => stack.push({ kind: 'account', id: item.id }),
            }))}
          />
        </section>

        <section className="mb-bank-home-section" aria-labelledby="mb-bank-home-budget">
          <SectionHeading
            size="sm"
            title={`${monthLabel(now, now)} 예산`}
            titleProps={{ id: 'mb-bank-home-budget' }}
            actions={
              <Button size="sm" variant="ghost" onClick={() => goTab('budget')}>
                자세히
              </Button>
            }
          />
          <div className="mb-bank-home-card">
            <Progress
              value={Math.min(budgetUsed, budgetTotal)}
              max={Math.max(budgetTotal, 1)}
              color={budgetUsed > budgetTotal ? 'error' : budgetUsed >= budgetTotal * 0.85 ? 'warning' : undefined}
              label="쓴 돈"
              showValue
              formatValue={() => (hidden ? '••••' : `${won(budgetUsed)} / ${won(budgetTotal)}`)}
            />
            <p className="mb-bank-home-sub">
              {budgetUsed > budgetTotal ? `예산을 ${hidden ? '••••' : won(budgetUsed - budgetTotal)} 넘었어요.` : `남은 예산 ${hidden ? '••••' : won(budgetTotal - budgetUsed)}`}
            </p>
          </div>
        </section>

        <section className="mb-bank-home-section" aria-labelledby="mb-bank-home-recent">
          <SectionHeading
            size="sm"
            title="최근 거래"
            titleProps={{ id: 'mb-bank-home-recent' }}
            actions={
              <Button size="sm" variant="ghost" onClick={() => goTab('history')}>
                전체 보기
              </Button>
            }
          />
          <TransactionsModule transactions={txns} onTransactionsChange={setTxns} categories={CATEGORIES} now={now} compact pageSize={5} freshId={freshId} />
        </section>
      </div>
    );
  }

  return (
    <MobileApp appBar={appBar} tabBar={tabBar}>
      <MobilePage stack={stack} key={tab} className="mb-bank-home">
        {body}
      </MobilePage>

      <BottomSheet open={!!receiveAccount} onClose={() => setReceiveFor(null)} title="내 계좌로 받기">
        {receiveAccount?.number && (
          <div className="mb-bank-home-receive">
            <p className="mb-bank-home-sub">이 계좌번호를 보내는 분에게 알려 주세요.</p>
            <strong className="mb-bank-home-receive-number">
              웨이브뱅크 {receiveAccount.number}
            </strong>
            <span className="mb-bank-home-sub">
              예금주 {ME} · {receiveAccount.name}
            </span>
            <CopyButton value={`웨이브뱅크 ${receiveAccount.number} ${ME}`} label="계좌번호 복사" copiedLabel="복사했어요" />
          </div>
        )}
      </BottomSheet>

      <Modal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="로그아웃할까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setLogoutOpen(false)}>
              취소
            </Button>
            <Button
              color="error"
              onClick={() => {
                setLogoutOpen(false);
                setLoggedOut(true);
                announce('로그아웃했어요.');
              }}
            >
              로그아웃
            </Button>
          </>
        }
      >
        다시 쓰려면 로그인해야 해요.
      </Modal>
      <LiveRegion message={announcement} />
    </MobileApp>
  );
}

function ListIcon({ name }: { name: IconName }) {
  return (
    <span className="mb-bank-home-icon" data-size="sm">
      <Icon name={name} size={16} />
    </span>
  );
}
