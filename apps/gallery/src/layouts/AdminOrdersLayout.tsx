import { useId, useRef, useState } from 'react';
import {
  ActionBar,
  Badge,
  Button,
  Card,
  EmptyState,
  Fieldset,
  HighlightText,
  Icon,
  Input,
  Label,
  Modal,
  NumberInput,
  Pagination,
  Select,
  Table,
  Tabs,
  type SortConfig,
  type TableColumn,
} from '@neowave/core';
import { downloadCsv } from '../shared/download';
import { won } from '../shared/format';
import { newId } from '../shared/ids';
import { dateTime, relativeTime } from '../shared/time';
import { notify } from '../shared/toast';
import { AdminConsole } from './AdminConsole';
import { MetricCards } from './MetricCards';
import {
  CARRIERS,
  NEXT,
  PAYMENT,
  PERIODS,
  REFUND_REASONS,
  STATUS,
  STATUS_TABS,
  canCancel,
  canRefund,
  createOrders,
  inPeriod,
  inTab,
  itemSummary,
  matchesQuery,
  refundable,
  total,
  trackingError,
  type Order,
  type OrderStatus,
  type Payment,
  type Period,
  type StatusTab,
} from './admin-orders-data';
import { OrderDetail } from './admin-orders-detail';
import './admin-orders.css';

/**
 * NW-L-ADMIN-ORDERS — 관리 콘솔 · 주문 관리(커머스).
 * 지표 카드 + 상태 탭(개수) · 검색 · 기간 · 결제 수단 → 주문 표(정렬·선택·페이지) → 주문 번호를 누르면 오른쪽 상세 시트.
 * 시트에서 다음 처리(배송 준비 → 송장 등록·발송 → 배송 완료), 취소(결제 완료·배송 준비), 환불(부분 환불 가능), 내부 메모.
 * 고르면 아래에서 일괄 작업 막대(배송 준비로 · 송장 내보내기 · 취소)가 떠오른다. 데이터는 메모리에만 있다.
 */

const PAGE_SIZE = 10;

const SORTS: Record<string, (a: Order, b: Order) => number> = {
  placedAt: (a, b) => a.placedAt - b.placedAt,
  total: (a, b) => total(a) - total(b),
};

const PAYMENT_OPTIONS = [{ value: 'all', label: '모든 결제 수단' }, ...Object.entries(PAYMENT).map(([value, label]) => ({ value, label }))];

/** 주문 하나면 번호, 여럿이면 건수 */
const subject = (list: Order[]) => (list.length === 1 ? `${list[0].id} 주문` : `주문 ${list.length}건`);

export function AdminOrdersLayout() {
  const uid = useId();
  const [now] = useState(Date.now);
  const [orders, setOrders] = useState(() => createOrders(now));
  const [tab, setTab] = useState<StatusTab>('all');
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState<Period>('all');
  const [payment, setPayment] = useState<'all' | Payment>('all');
  const [sort, setSort] = useState<SortConfig>({ key: 'placedAt', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const lastDetail = useRef<Order | null>(null);
  const [cancelFor, setCancelFor] = useState<Order[] | null>(null);
  const lastCancel = useRef<Order[]>([]);
  const [shipFor, setShipFor] = useState<Order | null>(null);
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [tracking, setTracking] = useState('');
  const [trackingProblem, setTrackingProblem] = useState('');
  const trackingRef = useRef<HTMLInputElement>(null);
  const [refundFor, setRefundFor] = useState<Order | null>(null);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState(REFUND_REASONS[0].value);
  const tableRef = useRef<HTMLDivElement>(null);

  /* ---- Derived ---------------------------------------------------------- */
  const filtered = orders.filter(
    (order) => inPeriod(order, period, now) && matchesQuery(order, query) && (payment === 'all' || order.payment === payment),
  );
  const visible = filtered.filter((order) => inTab(order, tab));
  const direction = sort.direction === 'asc' ? 1 : -1;
  const sorted = [...visible].sort((a, b) => (SORTS[sort.key] ?? SORTS.placedAt)(a, b) * direction);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filtersActive = query.trim() !== '' || period !== 'all' || payment !== 'all';

  const selectedOrders = orders.filter((order) => selected.includes(order.id));
  const toPrepare = selectedOrders.filter((order) => order.status === 'paid');
  const toCancel = selectedOrders.filter(canCancel);

  const detail = orders.find((order) => order.id === detailId) ?? null;
  if (detail) lastDetail.current = detail;
  const shownDetail = detail ?? lastDetail.current;
  if (cancelFor) lastCancel.current = cancelFor;

  const startOfToday = new Date(now).setHours(0, 0, 0, 0);
  const today = orders.filter((order) => order.placedAt >= startOfToday);
  const todaySales = today.filter((order) => order.status !== 'canceled').reduce((sum, order) => sum + total(order), 0);
  const waiting = orders.filter((order) => order.status === 'paid').length;
  const shipping = orders.filter((order) => order.status === 'shipping').length;
  const closed = orders.filter((order) => order.status === 'canceled' || order.status === 'refunded').length;

  /* ---- Updates ---------------------------------------------------------- */
  /** 필터가 바뀌면 첫 페이지로, 더는 보이지 않는 주문은 선택에서 뺀다 — 일괄 작업이 숨은 주문에 닿지 않게 */
  const refilter = (next: { tab?: StatusTab; query?: string; period?: Period; payment?: 'all' | Payment }) => {
    const nextTab = next.tab ?? tab;
    const nextQuery = next.query ?? query;
    const nextPeriod = next.period ?? period;
    const nextPayment = next.payment ?? payment;
    if (next.tab !== undefined) setTab(nextTab);
    if (next.query !== undefined) setQuery(nextQuery);
    if (next.period !== undefined) setPeriod(nextPeriod);
    if (next.payment !== undefined) setPayment(nextPayment);
    setPage(1);
    const keep = new Set(
      orders
        .filter(
          (order) =>
            inTab(order, nextTab) &&
            inPeriod(order, nextPeriod, now) &&
            matchesQuery(order, nextQuery) &&
            (nextPayment === 'all' || order.payment === nextPayment),
        )
        .map((order) => order.id),
    );
    setSelected((list) => list.filter((key) => keep.has(key)));
  };

  const resetFilters = () => refilter({ query: '', period: 'all', payment: 'all' });

  /** 주문들을 바꾸고 처리 기록에 남긴다 */
  const update = (ids: string[], change: (order: Order) => Partial<Order>, text: (order: Order) => string) => {
    const at = Date.now();
    setOrders((list) =>
      list.map((order) =>
        ids.includes(order.id)
          ? { ...order, ...change(order), history: [{ id: newId('event'), at, text: text(order) }, ...order.history] }
          : order,
      ),
    );
  };

  /** 일괄 작업 뒤에는 막대가 사라지므로 포커스를 표의 전체 선택으로 */
  const clearSelection = () => {
    setSelected([]);
    requestAnimationFrame(() => tableRef.current?.querySelector<HTMLElement>('thead .nw-table__select input')?.focus());
  };

  const advance = (targets: Order[], to: OrderStatus) => {
    update(
      targets.map((order) => order.id),
      () => ({ status: to }),
      () => (to === 'preparing' ? '배송 준비 시작' : to === 'delivered' ? '배송 완료' : STATUS[to].label),
    );
    notify.success(`${subject(targets)}을 ${STATUS[to].label}(으)로 바꿨습니다.`);
  };

  const openShip = (order: Order) => {
    setCarrier(CARRIERS[0]);
    setTracking('');
    setTrackingProblem('');
    setShipFor(order);
  };

  const ship = () => {
    if (!shipFor) return;
    const problem = trackingError(tracking);
    if (problem) {
      setTrackingProblem(problem);
      trackingRef.current?.focus();
      return;
    }
    const number = tracking.replace(/[\s-]/g, '');
    update([shipFor.id], () => ({ status: 'shipping', tracking: { carrier, number } }), () => `${carrier} 송장 등록·발송`);
    notify.success(`${shipFor.id} 주문을 ${carrier}로 발송했습니다.`);
    setShipFor(null);
  };

  const cancel = (targets: Order[]) => {
    update(
      targets.map((order) => order.id),
      (order) => ({ status: 'canceled', refunded: total(order) }),
      (order) => `관리자가 주문 취소 · ${won(total(order))} 환불`,
    );
    notify.success(`${subject(targets)}을 취소하고 결제 금액을 돌려보냈습니다.`);
    setCancelFor(null);
    if (targets.length > 1 || selected.length) clearSelection();
  };

  const openRefund = (order: Order) => {
    setRefundAmount(refundable(order));
    setRefundReason(REFUND_REASONS[0].value);
    setRefundFor(order);
  };

  const refund = () => {
    if (!refundFor) return;
    const amount = Math.min(refundAmount, refundable(refundFor));
    const reason = REFUND_REASONS.find((item) => item.value === refundReason)?.label ?? '';
    const full = refundFor.refunded + amount >= total(refundFor);
    update(
      [refundFor.id],
      (order) => ({ refunded: order.refunded + amount, status: full ? 'refunded' : order.status }),
      () => `${reason}로 ${full ? '전액' : '부분'} 환불 ${won(amount)}`,
    );
    notify.success(`${refundFor.id} 주문에 ${won(amount)}을 환불했습니다.`);
    setRefundFor(null);
  };

  const exportCsv = (list: Order[], name: string) => {
    downloadCsv(name, [
      ['주문 번호', '주문 일시', '고객', '연락처', '배송지', '상품', '결제 금액', '결제 수단', '상태', '택배사', '송장 번호'],
      ...list.map((order) => [
        order.id,
        dateTime(order.placedAt),
        order.customer.name,
        order.customer.phone,
        order.address,
        itemSummary(order),
        total(order),
        PAYMENT[order.payment],
        STATUS[order.status].label,
        order.tracking?.carrier ?? '',
        order.tracking?.number ?? '',
      ]),
    ]);
    notify.success(`주문 ${list.length}건을 CSV로 내보냈습니다.`);
  };

  /* ---- Table ------------------------------------------------------------ */
  const columns: TableColumn<Order>[] = [
    {
      key: 'id',
      label: '주문',
      render: (_, order) => (
        <span className="admin-orders-cell">
          <Button
            variant="link"
            inline
            aria-haspopup="dialog"
            aria-label={`${order.id} 주문 상세`}
            onClick={() => setDetailId(order.id)}
          >
            <HighlightText text={order.id} query={query} />
          </Button>
          <span className="admin-orders-sub">{itemSummary(order)}</span>
        </span>
      ),
    },
    {
      key: 'customer',
      label: '고객',
      render: (_, order) => (
        <span className="admin-orders-cell">
          <span>
            <HighlightText text={order.customer.name} query={query} />
            {order.customer.vip && (
              <Badge size="xs" variant="outline" className="admin-orders-vip">
                VIP
              </Badge>
            )}
          </span>
          <span className="admin-orders-sub">{order.customer.phone}</span>
        </span>
      ),
    },
    {
      key: 'placedAt',
      label: '주문 일시',
      sortable: true,
      sortFn: SORTS.placedAt,
      render: (_, order) => (
        <time className="admin-orders-sub" dateTime={new Date(order.placedAt).toISOString()} title={dateTime(order.placedAt)}>
          {relativeTime(order.placedAt, now)}
        </time>
      ),
    },
    {
      key: 'total',
      label: '결제 금액',
      align: 'right',
      sortable: true,
      sortFn: SORTS.total,
      render: (_, order) => (
        <span className="admin-orders-cell admin-orders-money">
          <span>{won(total(order))}</span>
          <span className="admin-orders-sub">{PAYMENT[order.payment]}</span>
        </span>
      ),
    },
    {
      key: 'status',
      label: '상태',
      render: (_, order) => (
        <Badge size="sm" variant="soft" color={STATUS[order.status].color}>
          {STATUS[order.status].label}
        </Badge>
      ),
    },
  ];

  const tableId = `${uid}-orders`;
  const results = rows.length ? (
    <>
      <div ref={tableRef}>
        <Table
          className="admin-orders-table"
          aria-label="주문 목록"
          size="sm"
          hoverable
          selectable
          animateSort
          columns={columns}
          data={rows}
          rowKey={(order) => order.id}
          selectedRowKeys={selected}
          onSelectionChange={(keys) =>
            // 다른 페이지에서 고른 주문은 남긴다
            setSelected((list) => [...list.filter((key) => !rows.some((row) => row.id === key)), ...keys])
          }
          sortConfig={sort}
          onSortChange={(key, next) => {
            setSort({ key, direction: next });
            setPage(1);
          }}
        />
      </div>
      <div className="admin-orders-foot">
        <p className="admin-orders-range">
          {sorted.length}건 중 {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, sorted.length)}
        </p>
        {pages > 1 && (
          <Pagination size="sm" currentPage={current} totalPages={pages} onPageChange={setPage} visiblePages={5} />
        )}
      </div>
    </>
  ) : (
    <EmptyState
      variant="dashed"
      icon={<Icon name="receipt" />}
      title={filtersActive ? '조건에 맞는 주문이 없습니다' : `${STATUS_TABS.find((item) => item.key === tab)?.label} 주문이 없습니다`}
      description={filtersActive ? '검색어나 기간, 결제 수단을 바꿔 보세요.' : '새 주문이 들어오면 여기에 나타납니다.'}
      actions={
        filtersActive ? (
          <Button size="sm" variant="surface" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={resetFilters}>
            필터 초기화
          </Button>
        ) : undefined
      }
    />
  );

  /* ---- Detail sheet actions --------------------------------------------- */
  const next = shownDetail ? NEXT[shownDetail.status] : undefined;
  const shownCancel = cancelFor ?? lastCancel.current;

  return (
    <AdminConsole
      section="orders"
      title="주문"
      titleId={`${uid}-title`}
      description="결제된 주문을 확인하고 배송·취소·환불을 처리합니다."
      actions={
        <Button
          size="sm"
          variant="outline"
          leftIcon={<Icon name="download" size={15} />}
          disabled={!sorted.length}
          onClick={() => exportCsv(sorted, 'neowave-orders.csv')}
        >
          CSV 내보내기
        </Button>
      }
    >
      <MetricCards
        label="주문 지표"
        items={[
          { id: 'today', title: '오늘 주문', value: today.length, description: `매출 ${won(todaySales)}`, icon: 'receipt' },
          { id: 'waiting', title: '처리 대기', value: waiting, description: '결제 완료, 배송 준비 전', icon: 'package' },
          { id: 'shipping', title: '배송 중', value: shipping, description: '송장 등록을 마친 주문', icon: 'truck' },
          { id: 'closed', title: '취소·환불', value: closed, description: '전체 기간', icon: 'undo-2' },
        ]}
      />

      <Card className="admin-orders-card">
        <Card.Body className="admin-orders-body">
          <div className="admin-orders-toolbar">
            <Input
              type="search"
              size="sm"
              className="admin-orders-search"
              aria-label="주문 번호, 고객, 연락처, 상품으로 검색"
              placeholder="주문 번호·고객·상품 검색"
              leftIcon={<Icon name="search" size={16} />}
              clearable
              value={query}
              onChange={(event) => refilter({ query: event.target.value })}
            />
            <Select
              size="sm"
              aria-label="기간"
              className="admin-orders-filter"
              value={period}
              options={PERIODS}
              onChange={(event) => refilter({ period: event.target.value as Period })}
            />
            <Select
              size="sm"
              aria-label="결제 수단"
              className="admin-orders-filter"
              value={payment}
              options={PAYMENT_OPTIONS}
              onChange={(event) => refilter({ payment: event.target.value as 'all' | Payment })}
            />
          </div>

          <Tabs
            id={`${uid}-status`}
            size="sm"
            className="admin-orders-tabs"
            listLabel="주문 상태"
            activeKey={tab}
            onChange={(key) => refilter({ tab: key as StatusTab })}
            panels={false}
            controls={tableId}
            items={STATUS_TABS.map((item) => ({
              key: item.key,
              label: item.label,
              count: filtered.filter((order) => inTab(order, item.key)).length,
            }))}
          />
          <div id={tableId} role="tabpanel" aria-labelledby={`${uid}-status-tab-${tab}`} className="admin-orders-results">
            {results}
          </div>

          <ActionBar
            open={selected.length > 0}
            count={selected.length}
            label="건 선택됨"
            aria-label="선택한 주문 일괄 작업"
            onClear={clearSelection}
            actions={
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Icon name="package" size={16} />}
                  disabled={!toPrepare.length}
                  onClick={() => {
                    advance(toPrepare, 'preparing');
                    clearSelection();
                  }}
                >
                  배송 준비로{toPrepare.length ? ` ${toPrepare.length}` : ''}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Icon name="download" size={16} />}
                  onClick={() => exportCsv(selectedOrders, 'neowave-orders-selected.csv')}
                >
                  내보내기
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  color="error"
                  leftIcon={<Icon name="circle-x" size={16} />}
                  disabled={!toCancel.length}
                  onClick={() => setCancelFor(toCancel)}
                >
                  취소{toCancel.length ? ` ${toCancel.length}` : ''}
                </Button>
              </>
            }
          />
        </Card.Body>
      </Card>

      {/* 주문 상세 */}
      <Modal
        open={detail !== null}
        onClose={() => setDetailId(null)}
        placement="end"
        size="md"
        title={shownDetail ? `주문 ${shownDetail.id}` : ''}
        footer={
          shownDetail && (
            <>
              {canCancel(shownDetail) && (
                <Button variant="soft" color="error" onClick={() => setCancelFor([shownDetail])}>
                  주문 취소
                </Button>
              )}
              {canRefund(shownDetail) && (
                <Button variant="soft" color="error" leftIcon={<Icon name="undo-2" size={16} />} onClick={() => openRefund(shownDetail)}>
                  환불
                </Button>
              )}
              {next && (
                <Button
                  color="primary"
                  leftIcon={<Icon name={next.icon} size={16} />}
                  onClick={() => (next.to === 'shipping' ? openShip(shownDetail) : advance([shownDetail], next.to))}
                >
                  {next.label}
                </Button>
              )}
            </>
          )
        }
      >
        {shownDetail && (
          <OrderDetail
            key={shownDetail.id}
            order={shownDetail}
            onNote={(text) => {
              update([shownDetail.id], () => ({}), () => `메모: ${text}`);
              notify.success('메모를 남겼습니다.');
            }}
          />
        )}
      </Modal>

      {/* 송장 등록 */}
      <Modal
        open={shipFor !== null}
        onClose={() => setShipFor(null)}
        onOpen={() => requestAnimationFrame(() => trackingRef.current?.focus())}
        size="sm"
        title="송장 등록·발송"
        footer={
          <>
            <Button variant="surface" onClick={() => setShipFor(null)}>
              취소
            </Button>
            <Button color="primary" type="submit" form={`${uid}-ship`} leftIcon={<Icon name="truck" size={16} />}>
              발송 처리
            </Button>
          </>
        }
      >
        <form
          id={`${uid}-ship`}
          className="admin-orders-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            ship();
          }}
        >
          <Fieldset>
            <Label htmlFor={`${uid}-carrier`}>택배사</Label>
            <Select
              id={`${uid}-carrier`}
              value={carrier}
              options={CARRIERS.map((name) => ({ value: name, label: name }))}
              onChange={(event) => setCarrier(event.target.value)}
            />
          </Fieldset>
          <Fieldset>
            <Label htmlFor={`${uid}-tracking`} required>
              송장 번호
            </Label>
            <Input
              ref={trackingRef}
              id={`${uid}-tracking`}
              inputMode="numeric"
              autoComplete="off"
              placeholder="숫자 10~14자리"
              value={tracking}
              aria-invalid={trackingProblem ? true : undefined}
              aria-describedby={`${uid}-tracking-hint`}
              onChange={(event) => {
                setTracking(event.target.value);
                setTrackingProblem('');
              }}
            />
            <Fieldset.Hint
              id={`${uid}-tracking-hint`}
              color={trackingProblem ? 'error' : undefined}
              icon={Boolean(trackingProblem)}
            >
              {trackingProblem || '발송하면 고객에게 배송 조회 링크가 문자로 갑니다.'}
            </Fieldset.Hint>
          </Fieldset>
        </form>
      </Modal>

      {/* 환불 */}
      <Modal
        open={refundFor !== null}
        onClose={() => setRefundFor(null)}
        size="sm"
        title="환불"
        footer={
          <>
            <Button variant="surface" onClick={() => setRefundFor(null)}>
              닫기
            </Button>
            <Button color="error" disabled={refundAmount <= 0} onClick={refund}>
              {won(refundAmount)} 환불
            </Button>
          </>
        }
      >
        {refundFor && (
          <div className="admin-orders-form">
            <Fieldset>
              <Label htmlFor={`${uid}-refund-amount`}>환불 금액</Label>
              <NumberInput
                id={`${uid}-refund-amount`}
                min={0}
                max={refundable(refundFor)}
                step={1000}
                value={refundAmount}
                onChange={setRefundAmount}
                aria-describedby={`${uid}-refund-hint`}
              />
              <Fieldset.Hint id={`${uid}-refund-hint`}>
                최대 {won(refundable(refundFor))} · {PAYMENT[refundFor.payment]}로 돌려보냅니다.
              </Fieldset.Hint>
            </Fieldset>
            <Fieldset>
              <Label htmlFor={`${uid}-refund-reason`}>사유</Label>
              <Select
                id={`${uid}-refund-reason`}
                value={refundReason}
                options={REFUND_REASONS}
                onChange={(event) => setRefundReason(event.target.value)}
              />
            </Fieldset>
          </div>
        )}
      </Modal>

      {/* 취소 확인 */}
      <Modal
        open={cancelFor !== null}
        onClose={() => setCancelFor(null)}
        size="sm"
        title={shownCancel.length === 1 ? `${shownCancel[0].id} 주문을 취소할까요?` : `주문 ${shownCancel.length}건을 취소할까요?`}
        footer={
          <>
            <Button variant="surface" onClick={() => setCancelFor(null)}>
              닫기
            </Button>
            <Button color="error" onClick={() => cancelFor && cancel(cancelFor)}>
              주문 취소
            </Button>
          </>
        }
      >
        <p className="admin-orders-note">
          결제 금액 {won(shownCancel.reduce((sum, order) => sum + total(order), 0))}을 결제 수단으로 돌려보내고, 고객에게 취소 안내가
          갑니다. 되돌릴 수 없습니다.
        </p>
      </Modal>
    </AdminConsole>
  );
}
