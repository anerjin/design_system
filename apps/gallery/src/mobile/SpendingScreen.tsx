import './mb-spending.css';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Alert,
  AppBar,
  Badge,
  Button,
  Chart,
  CountingNumber,
  DescriptionList,
  EmptyState,
  Icon,
  List,
  Modal,
  Progress,
  Skeleton,
  Tilt,
  Toggle,
  type ChartProps,
  type DockItem,
  type IconName,
} from '@neowave/core';
import { TransactionsModule } from '../modules/TransactionsModule';
import { FINANCE_ACCOUNTS, FINANCE_CATEGORIES, categoryOf, demoTransactions, monthLabel, monthStart, type Transaction } from '../modules/financeData';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { notify } from '../shared/toast';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';

/*
 * NW-MB-SPENDING — 카드 지출(웨이브 카드). 탭: 지출 · 내역 · 카드.
 * 지출 = 달 넘기기 · 이번 달 합계(지난달 같은 기간과 견줌) · 분류별 도넛(core Chart, 분류색 고정) · 분류 목록(core List → 분류 상세).
 * 분류 상세 = 그 달 그 분류의 합계 · 지난달과 견줌 · 결제 내역(TransactionsModule). 내역 = 카드 내역 전체(TransactionsModule).
 * 카드 = 카드 그림(core Tilt) · 결제 예정 · 한도 · 해외 결제 · 온라인 결제 · 잠시 멈추기 · 분실 신고(확인 Modal).
 * 상태: 첫 불러오기 Skeleton, 쓴 돈이 없는 달은 EmptyState, 잠시 멈춤 · 분실 신고 Alert.
 */

type Tab = 'overview' | 'history' | 'card';
type Page = { kind: 'root' } | { kind: 'category'; id: string };

const TABS: { id: Tab; label: string; icon: IconName; title: string }[] = [
  { id: 'overview', label: '지출', icon: 'chart-bar', title: '카드 지출' },
  { id: 'history', label: '내역', icon: 'receipt', title: '결제 내역' },
  { id: 'card', label: '카드', icon: 'credit-card', title: '내 카드' },
];

/** 카드로 쓰는 분류와 분류색 번호(순서 = Chart 기본 팔레트 cat-1…6, 데이터에 고정) */
const SPEND: { id: string; cat: 1 | 2 | 3 | 4 | 5 | 6 }[] = [
  { id: 'food', cat: 1 },
  { id: 'cafe', cat: 2 },
  { id: 'transport', cat: 3 },
  { id: 'shopping', cat: 4 },
  { id: 'culture', cat: 5 },
  { id: 'health', cat: 6 },
];
const CAT_VAR: Record<number, string> = {
  1: 'var(--nw-cat-1)',
  2: 'var(--nw-cat-2)',
  3: 'var(--nw-cat-3)',
  4: 'var(--nw-cat-4)',
  5: 'var(--nw-cat-5)',
  6: 'var(--nw-cat-6)',
};
const CAT_SOFT: Record<number, string> = {
  1: 'var(--nw-cat-1-soft)',
  2: 'var(--nw-cat-2-soft)',
  3: 'var(--nw-cat-3-soft)',
  4: 'var(--nw-cat-4-soft)',
  5: 'var(--nw-cat-5-soft)',
  6: 'var(--nw-cat-6-soft)',
};
const CAT_STRONG: Record<number, string> = {
  1: 'var(--nw-cat-1-strong)',
  2: 'var(--nw-cat-2-strong)',
  3: 'var(--nw-cat-3-strong)',
  4: 'var(--nw-cat-4-strong)',
  5: 'var(--nw-cat-5-strong)',
  6: 'var(--nw-cat-6-strong)',
};

const CARD = FINANCE_ACCOUNTS.find((account) => account.card) ?? FINANCE_ACCOUNTS[0];
const PAY_FROM = FINANCE_ACCOUNTS.find((account) => account.id === 'daily');
const LIMIT = 3_000_000;
/** 데모 내역이 있는 가장 앞 달(이번 달 기준 -5) 한 달 더 앞까지 넘길 수 있다 — 빈 달 화면 */
const OLDEST = -6;
const MONEY = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;
const DONUT_OPTIONS = { cutout: '68%' } as ChartProps['options'];

const isSpend = (txn: Transaction) => txn.account === CARD.id && txn.kind === 'out' && txn.category !== 'transfer';
const sumOf = (list: readonly Transaction[]) => list.reduce((sum, txn) => sum + txn.amount, 0);

export function SpendingScreen() {
  const [now] = useState(() => Date.now());
  const [txns, setTxns] = useState<Transaction[]>(() => demoTransactions(now));
  const [tab, setTab] = useState<Tab>('overview');
  const stack = useMobileStack<Page>({ kind: 'root' });
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [abroad, setAbroad] = useState(false);
  const [online, setOnline] = useState(true);
  const [paused, setPaused] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);
  const [lost, setLost] = useState(false);
  const [reissuing, setReissuing] = useState(false);
  const [announcement, announce] = useAnnouncer();

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const from = monthStart(now, offset);
  const to = monthStart(now, offset + 1);
  const current = offset === 0;
  // 이번 달은 오늘까지와 지난달 같은 날 수까지를, 지난 달은 달 전체를 견준다
  const prevTo = current ? monthStart(now, -1) + (now - from) + 1 : from;
  const spends = useMemo(() => txns.filter(isSpend), [txns]);
  const inMonth = useMemo(() => spends.filter((txn) => txn.at >= from && txn.at < to), [spends, from, to]);
  const total = sumOf(inMonth);
  const prevTotal = sumOf(spends.filter((txn) => txn.at >= monthStart(now, offset - 1) && txn.at < prevTo));
  const diff = total - prevTotal;
  const byCategory = SPEND.map((item) => {
    const list = inMonth.filter((txn) => txn.category === item.id);
    return { ...item, category: categoryOf(item.id), amount: sumOf(list), count: list.length };
  });
  const ranked = byCategory.filter((item) => item.amount > 0).sort((a, b) => b.amount - a.amount);
  const cardTxns = useMemo(() => txns.filter((txn) => txn.account === CARD.id), [txns]);
  const thisMonthCard = sumOf(spends.filter((txn) => txn.at >= monthStart(now)));
  const due = sumOf(spends.filter((txn) => txn.at >= monthStart(now, -1) && txn.at < monthStart(now)));
  const dueDay = new Date(new Date(now).getFullYear(), new Date(now).getMonth() + (new Date(now).getDate() > 14 ? 1 : 0), 14);
  const blocked = paused || lost;

  const goTab = (next: Tab) => {
    setTab(next);
    stack.reset({ kind: 'root' });
    window.scrollTo({ top: 0 });
  };

  const moveMonth = (step: number) => {
    const next = Math.min(0, Math.max(OLDEST, offset + step));
    setOffset(next);
    announce(`${monthLabel(monthStart(now, next), now)} 지출을 봅니다.`);
  };

  const page = stack.top;
  const detail = page.kind === 'category' ? byCategory.find((item) => item.id === page.id) : undefined;
  const tabInfo = TABS.find((item) => item.id === tab) ?? TABS[0];

  // AppBar(4b) 연결 자리
  const appBar = detail ? (
    <AppBar title={detail.category.label} subtitle={`${monthLabel(from, now)} 카드 지출`} onBack={stack.pop} />
  ) : (
    <AppBar large title={tabInfo.title} />
  );
  const tabBar: DockItem[] | undefined =
    page.kind === 'root'
      ? TABS.map((item) => ({
          id: item.id,
          icon: <Icon name={item.icon} size="1em" />,
          label: item.label,
          active: tab === item.id,
          badge: item.id === 'card' && blocked ? true : undefined,
          badgeLabel: item.id === 'card' && blocked ? '카드가 멈춰 있음' : undefined,
          onClick: () => goTab(item.id),
        }))
      : undefined;

  let body: ReactNode;
  if (detail) {
    const list = inMonth.filter((txn) => txn.category === detail.id);
    const prev = sumOf(spends.filter((txn) => txn.category === detail.id && txn.at >= monthStart(now, offset - 1) && txn.at < prevTo));
    const share = total ? Math.round((detail.amount / total) * 100) : 0;
    body = (
      <MobileBody>
        <MobileSection emphasis aria-label={`${detail.category.label} 지출`}>
          <div className="mb-spending-hero" style={{ '--mb-spending-cat': CAT_SOFT[detail.cat], '--mb-spending-cat-ink': CAT_STRONG[detail.cat] } as CSSProperties}>
            <span className="mb-spending-cat-icon" data-size="lg">
              <Icon name={detail.category.icon} size={24} />
            </span>
            <strong className="mb-spending-figure">
              <CountingNumber value={detail.amount} format={MONEY} locale="ko-KR" />
            </strong>
            <span className="mb-spending-sub">
              전체 지출의 {share}% · {detail.count}건
            </span>
            <Compare diff={detail.amount - prev} current={current} />
          </div>
        </MobileSection>
        <MobileSection title="거래" description={`${list.length}건`}>
          <TransactionsModule transactions={list} defaultPeriod="all" sync={false} now={now} pageSize={20} />
        </MobileSection>
      </MobileBody>
    );
  } else if (tab === 'history') {
    body = (
      <MobileBody>
        <MobileSection>
          <TransactionsModule
            transactions={cardTxns}
            onTransactionsChange={(next) => setTxns((list) => [...next, ...list.filter((txn) => txn.account !== CARD.id)].sort((a, b) => b.at - a.at))}
            categories={FINANCE_CATEGORIES}
            now={now}
          />
        </MobileSection>
      </MobileBody>
    );
  } else if (tab === 'card') {
    body = (
      <MobileBody>
        {lost ? (
          <Alert
            color="error"
            variant="soft"
            title="분실 신고를 접수했어요"
            description="이 카드로는 결제할 수 없어요. 새 카드를 받으면 다시 쓸 수 있어요."
            actions={
              <Button
                size="sm"
                loading={reissuing}
                onClick={() => {
                  setReissuing(true);
                  window.setTimeout(() => {
                    setReissuing(false);
                    setLost(false);
                    setPaused(false);
                    notify.success('새 카드를 신청했어요. 5일 안에 받으실 수 있어요.', { title: '재발급 신청' });
                  }, 900);
                }}
              >
                새 카드 신청
              </Button>
            }
          />
        ) : (
          paused && <Alert color="warning" variant="soft" title="카드를 잠시 멈췄어요" description="다시 켜기 전까지 모든 결제가 막혀요." />
        )}

        <MobileSection box="none">
          <Tilt max={8} className="mb-spending-card-tilt">
            <div className="mb-spending-card" data-blocked={blocked || undefined} role="img" aria-label={`웨이브 카드, 끝자리 2048${blocked ? ', 사용 멈춤' : ''}`}>
              <span className="mb-spending-card-brand">WAVE</span>
              <span className="mb-spending-card-chip" />
              <span className="mb-spending-card-number">•••• •••• •••• 2048</span>
              <span className="mb-spending-card-name">JEONG WOOJIN</span>
              {blocked && (
                <Badge className="mb-spending-card-lock" variant="solid" size="sm">
                  <Icon name="lock" size={12} /> {lost ? '분실 신고' : '멈춤'}
                </Badge>
              )}
            </div>
          </Tilt>
        </MobileSection>

        <MobileSection title="결제 예정">
          <div className="mb-spending-due">
            <strong className="mb-spending-figure">
              <CountingNumber value={due} format={MONEY} locale="ko-KR" />
            </strong>
            <span className="mb-spending-sub">
              {dueDay.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}에 {PAY_FROM?.name}에서 나가요
            </span>
            <Progress
              value={Math.min(thisMonthCard, LIMIT)}
              max={LIMIT}
              color={thisMonthCard > LIMIT * 0.85 ? 'warning' : undefined}
              label="이번 달 한도"
              showValue
              formatValue={() => `${won(thisMonthCard)} / ${won(LIMIT)}`}
            />
          </div>
        </MobileSection>

        <MobileSection title="카드 정보">
          <DescriptionList
            layout="row"
            divided
            size="sm"
            items={[
              { key: 'day', label: '결제일', value: '매달 14일' },
              { key: 'from', label: '결제 계좌', value: `${PAY_FROM?.name} ${PAY_FROM?.number ?? ''}` },
              { key: 'limit', label: '한 달 한도', value: won(LIMIT) },
            ]}
          />
        </MobileSection>

        <MobileSection title="결제 설정" box="flush">
          <List
            variant="plain"
            items={[
              {
                id: 'pause',
                leading: <SettingIcon name="snowflake" />,
                content: (
                  <>
                    <span className="mb-spending-name">잠시 멈추기</span>
                    <span className="mb-spending-sub">잃어버린 것 같을 때 먼저 멈춰 두세요</span>
                  </>
                ),
                trailing: (
                  <Toggle
                    size="sm"
                    aria-label="카드 잠시 멈추기"
                    checked={paused}
                    disabled={lost}
                    onChange={(event) => {
                      if (event.target.checked) setPauseOpen(true);
                      else {
                        setPaused(false);
                        notify.success('카드를 다시 쓸 수 있어요.');
                      }
                    }}
                  />
                ),
              },
              {
                id: 'online',
                leading: <SettingIcon name="globe" />,
                content: '온라인 결제',
                trailing: (
                  <Toggle
                    size="sm"
                    aria-label="온라인 결제"
                    checked={online}
                    disabled={blocked}
                    onChange={(event) => {
                      setOnline(event.target.checked);
                      announce(event.target.checked ? '온라인 결제를 켰어요.' : '온라인 결제를 껐어요.');
                    }}
                  />
                ),
              },
              {
                id: 'abroad',
                leading: <SettingIcon name="languages" />,
                content: (
                  <>
                    <span className="mb-spending-name">해외 결제</span>
                    <span className="mb-spending-sub">여행 갈 때만 켜 두면 안전해요</span>
                  </>
                ),
                trailing: (
                  <Toggle
                    size="sm"
                    aria-label="해외 결제"
                    checked={abroad}
                    disabled={blocked}
                    onChange={(event) => {
                      setAbroad(event.target.checked);
                      announce(event.target.checked ? '해외 결제를 켰어요.' : '해외 결제를 껐어요.');
                    }}
                  />
                ),
              },
              { id: 'lost', leading: <SettingIcon name="triangle-alert" />, content: '분실 · 도난 신고', tone: 'error', disabled: lost, onClick: () => setLostOpen(true) },
            ]}
          />
        </MobileSection>
      </MobileBody>
    );
  } else if (loading) {
    body = (
      <MobileBody>
        <p className="nw-sr-only" role="status">
          지출을 불러오는 중
        </p>
        <Skeleton height="10rem" className="mb-spending-skeleton" />
        <Skeleton height="20rem" className="mb-spending-skeleton" />
        <Skeleton height="14rem" className="mb-spending-skeleton" />
      </MobileBody>
    );
  } else {
    body = (
      <MobileBody>
        <MobileSection emphasis>
          <div className="mb-spending-month" role="group" aria-label="달 고르기">
            <Button size="sm" variant="ghost" shape="circle" aria-label="지난달" disabled={offset <= OLDEST} onClick={() => moveMonth(-1)}>
              <Icon name="chevron-left" size={18} />
            </Button>
            <h2 key={offset} className="mb-spending-month-label" aria-live="polite">
              {monthLabel(from, now)}
            </h2>
            <Button size="sm" variant="ghost" shape="circle" aria-label="다음 달" disabled={current} onClick={() => moveMonth(1)}>
              <Icon name="chevron-right" size={18} />
            </Button>
          </div>
          <div className="mb-spending-total" role="group" aria-label={`${monthLabel(from, now)} 카드 지출`}>
            <span className="mb-spending-sub">{current ? '이번 달 쓴 돈' : `${monthLabel(from, now)}에 쓴 돈`}</span>
            <strong className="mb-spending-figure">
              <CountingNumber value={total} format={MONEY} locale="ko-KR" />
            </strong>
            {total > 0 && <Compare diff={diff} current={current} />}
          </div>
        </MobileSection>

        {total === 0 ? (
          <MobileSection>
            <EmptyState
              size="sm"
              icon={<Icon name="credit-card" size={28} />}
              title="이 달에는 카드를 쓰지 않았어요"
              description="다른 달을 골라 보세요."
              actions={
                <Button size="sm" onClick={() => setOffset(0)}>
                  이번 달로
                </Button>
              }
            />
          </MobileSection>
        ) : (
          <MobileSection title="분류별" description="도넛이나 줄을 누르면 그 분류의 거래를 봐요" box="flush">
            <div className="mb-spending-donut">
              <Chart
                type="doughnut"
                title={`${monthLabel(from, now)} 분류별 카드 지출`}
                hideTitle
                height={184}
                data={byCategory.map((item) => ({ label: item.category.label, value: item.amount }))}
                options={DONUT_OPTIONS}
                showLegend={false}
                onClick={(_, index) => index >= 0 && byCategory[index].amount > 0 && stack.push({ kind: 'category', id: byCategory[index].id })}
              />
              <div className="mb-spending-donut-center" aria-hidden="true">
                <span className="mb-spending-sub">가장 많이</span>
                <strong>{ranked[0]?.category.label}</strong>
              </div>
            </div>
            <List
              variant="plain"
              items={ranked.map((item, index) => ({
                id: item.id,
                leading: (
                  <span className="mb-spending-cat-icon" style={{ '--mb-spending-cat': CAT_SOFT[item.cat], '--mb-spending-cat-ink': CAT_STRONG[item.cat] } as CSSProperties}>
                    <Icon name={item.category.icon} size={18} />
                  </span>
                ),
                content: (
                  <>
                    <span className="mb-spending-name">{item.category.label}</span>
                    <span className="mb-spending-bar" style={{ '--mb-spending-share': `${(item.amount / ranked[0].amount) * 100}%`, '--mb-spending-fill': CAT_VAR[item.cat], '--i': index } as CSSProperties} />
                  </>
                ),
                trailing: (
                  <span className="mb-spending-amount">
                    <span className="mb-spending-money">{won(item.amount)}</span>
                    <span className="mb-spending-sub">{Math.round((item.amount / total) * 100)}%</span>
                  </span>
                ),
                chevron: true,
                label: `${item.category.label} ${won(item.amount)}, ${Math.round((item.amount / total) * 100)}%, ${item.count}건 — 자세히`,
                onClick: () => stack.push({ kind: 'category', id: item.id }),
              }))}
            />
          </MobileSection>
        )}
      </MobileBody>
    );
  }

  return (
    <MobileApp appBar={appBar} tabBar={tabBar}>
      <MobilePage stack={stack} key={tab} className="mb-spending">
        {body}
      </MobilePage>

      <Modal
        open={pauseOpen}
        onClose={() => setPauseOpen(false)}
        title="카드를 잠시 멈출까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setPauseOpen(false)}>
              취소
            </Button>
            <Button
              color="error"
              onClick={() => {
                setPauseOpen(false);
                setPaused(true);
                notify.warning('카드를 잠시 멈췄어요. 다시 켜면 바로 쓸 수 있어요.');
              }}
            >
              멈추기
            </Button>
          </>
        }
      >
        멈춘 동안에는 정기 결제를 포함한 모든 결제가 거절돼요.
      </Modal>

      <Modal
        open={lostOpen}
        onClose={() => setLostOpen(false)}
        title="분실 신고할까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setLostOpen(false)}>
              취소
            </Button>
            <Button
              color="error"
              onClick={() => {
                setLostOpen(false);
                setLost(true);
                announce('분실 신고를 접수했어요. 이 카드로는 결제할 수 없어요.');
              }}
            >
              신고하기
            </Button>
          </>
        }
      >
        신고하면 이 카드는 다시 쓸 수 없고 새 카드를 받아야 해요.
      </Modal>
      <LiveRegion message={announcement} />
    </MobileApp>
  );
}

function Compare({ diff, current }: { diff: number; current: boolean }) {
  if (diff === 0) return <span className="mb-spending-sub">{current ? '지난달 이맘때와 같아요' : '지난달과 같아요'}</span>;
  const more = diff > 0;
  return (
    <span className="mb-spending-compare" data-tone={more ? 'more' : 'less'}>
      <Icon name={more ? 'trending-up' : 'trending-down'} size={14} />
      {current ? '지난달 이맘때보다' : '지난달보다'} {won(Math.abs(diff))} {more ? '더 썼어요' : '덜 썼어요'}
    </span>
  );
}

function SettingIcon({ name }: { name: IconName }) {
  return (
    <span className="mb-spending-cat-icon" data-size="sm">
      <Icon name={name} size={16} />
    </span>
  );
}
