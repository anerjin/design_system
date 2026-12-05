import { useId, useRef, useState } from 'react';
import {
  ActionBar,
  Badge,
  Button,
  Card,
  DatePicker,
  EmptyState,
  Fieldset,
  FilterBar,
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
import { InvoiceModule } from '../modules/InvoiceModule';
import { INVOICE_CLIENTS, findClient, invoiceDue, startOfDay, type InvoiceDraft } from '../modules/invoiceData';
import { downloadCsv } from '../shared/download';
import { won } from '../shared/format';
import { newId } from '../shared/ids';
import { longDate, shortDate } from '../shared/time';
import { notify } from '../shared/toast';
import { AdminConsole } from './AdminConsole';
import { MetricCards } from './MetricCards';
import { InvoiceDetail } from './invoices-detail';
import {
  PAYMENT_METHODS,
  PERIODS,
  STATUS,
  STATUS_TABS,
  balance,
  createInvoices,
  dueLabel,
  inPeriod,
  inTab,
  invoiceStatus,
  matchesQuery,
  methodLabel,
  nextNumber,
  paidAmount,
  remindedToday,
  total,
  type Invoice,
  type InvoiceEvent,
  type PaymentMethod,
  type Period,
  type StatusTab,
} from './invoices-data';
import './invoices.css';

/**
 * NW-L-INVOICES — 관리 콘솔 · 청구(재무).
 * 지표(받을 돈 · 연체 · 이번 달 받은 돈 · 평균 결제일) → 상태 탭 · 검색 · 거래처 · 기간 → 청구서 표(정렬·선택·페이지).
 * 번호를 누르면 오른쪽 상세 시트(청구서 종이 + 받은 돈 + 결제·처리 기록): 초안은 고치기·보내기, 결제 대기·연체는
 * 결제 기록(일부 결제 가능)·결제 안내 다시 보내기·취소, 끝난 것은 복제해서 새로 쓰기.
 * '새 청구서'와 '고치기'는 청구서 작성 모듈(NW-M-INVOICE)을 대화상자에 연다. 데이터는 메모리에만 있다.
 */

const PAGE_SIZE = 10;

const SORTS: Record<string, (a: Invoice, b: Invoice) => number> = {
  issued: (a, b) => a.issued - b.issued || a.number.localeCompare(b.number),
  due: (a, b) => invoiceDue(a) - invoiceDue(b),
  amount: (a, b) => total(a) - total(b),
};

const CLIENT_OPTIONS = [{ value: 'all', label: '모든 거래처' }, ...INVOICE_CLIENTS.map((client) => ({ value: client.id, label: client.name }))];

const subject = (list: Invoice[]) => (list.length === 1 ? `${list[0].number} 청구서` : `청구서 ${list.length}건`);
const clientName = (invoice: InvoiceDraft) => findClient(INVOICE_CLIENTS, invoice.clientId)?.name ?? '거래처 없음';

type Composer = { key: string; mode: 'new' | 'edit'; draft?: InvoiceDraft } | null;

export function InvoicesLayout() {
  const uid = useId();
  const [now] = useState(Date.now);
  const [invoices, setInvoices] = useState(() => createInvoices(now));
  const [tab, setTab] = useState<StatusTab>('all');
  const [query, setQuery] = useState('');
  const [client, setClient] = useState('all');
  const [period, setPeriod] = useState<Period>('all');
  const [sort, setSort] = useState<SortConfig>({ key: 'issued', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const lastDetail = useRef<Invoice | null>(null);
  const [composer, setComposer] = useState<Composer>(null);
  const lastComposer = useRef<NonNullable<Composer>>({ key: 'none', mode: 'new' });
  const [payFor, setPayFor] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payDate, setPayDate] = useState<Date>(() => new Date(now));
  const [payMethod, setPayMethod] = useState<PaymentMethod>('transfer');
  const [voidFor, setVoidFor] = useState<Invoice[] | null>(null);
  const lastVoid = useRef<Invoice[]>([]);
  const tableRef = useRef<HTMLDivElement>(null);

  /* ---- Derived ---------------------------------------------------------- */
  const filtered = invoices.filter(
    (invoice) => inPeriod(invoice, period, now) && matchesQuery(invoice, query) && (client === 'all' || invoice.clientId === client),
  );
  const visible = filtered.filter((invoice) => inTab(invoice, tab, now));
  const direction = sort.direction === 'asc' ? 1 : -1;
  const sorted = [...visible].sort((a, b) => (SORTS[sort.key] ?? SORTS.issued)(a, b) * direction);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filtersActive = query.trim() !== '' || client !== 'all' || period !== 'all';

  const selectedInvoices = invoices.filter((invoice) => selected.includes(invoice.id));
  const canRemind = (invoice: Invoice) =>
    ['sent', 'partial', 'overdue'].includes(invoiceStatus(invoice, now)) && !remindedToday(invoice, now);
  const canVoid = (invoice: Invoice) => invoice.state !== 'void' && paidAmount(invoice) === 0;
  const toRemind = selectedInvoices.filter(canRemind);
  const toVoid = selectedInvoices.filter(canVoid);

  const detail = invoices.find((invoice) => invoice.id === detailId) ?? null;
  if (detail) lastDetail.current = detail;
  const shownDetail = detail ?? lastDetail.current;
  if (composer) lastComposer.current = composer;
  if (voidFor) lastVoid.current = voidFor;

  const open = invoices.filter((invoice) => ['sent', 'partial', 'overdue'].includes(invoiceStatus(invoice, now)));
  const overdue = invoices.filter((invoice) => invoiceStatus(invoice, now) === 'overdue');
  const monthStart = new Date(now).setDate(1);
  const thisMonth = invoices
    .flatMap((invoice) => invoice.payments)
    .filter((payment) => payment.at >= startOfDay(monthStart))
    .reduce((sum, payment) => sum + payment.amount, 0);
  const settled = invoices.filter((invoice) => invoiceStatus(invoice, now) === 'paid' && invoice.payments.length);
  const avgDays = settled.length
    ? Math.round(
        settled.reduce((sum, invoice) => sum + (invoice.payments[invoice.payments.length - 1].at - invoice.issued) / 86_400_000, 0) /
          settled.length,
      )
    : 0;

  /* ---- Updates ---------------------------------------------------------- */
  const refilter = (next: { tab?: StatusTab; query?: string; client?: string; period?: Period }) => {
    const nextTab = next.tab ?? tab;
    const nextQuery = next.query ?? query;
    const nextClient = next.client ?? client;
    const nextPeriod = next.period ?? period;
    if (next.tab !== undefined) setTab(nextTab);
    if (next.query !== undefined) setQuery(nextQuery);
    if (next.client !== undefined) setClient(nextClient);
    if (next.period !== undefined) setPeriod(nextPeriod);
    setPage(1);
    const keep = new Set(
      invoices
        .filter(
          (invoice) =>
            inTab(invoice, nextTab, now) &&
            inPeriod(invoice, nextPeriod, now) &&
            matchesQuery(invoice, nextQuery) &&
            (nextClient === 'all' || invoice.clientId === nextClient),
        )
        .map((invoice) => invoice.id),
    );
    setSelected((list) => list.filter((key) => keep.has(key)));
  };
  const resetFilters = () => refilter({ query: '', client: 'all', period: 'all' });

  const event = (text: string, icon: InvoiceEvent['icon']): InvoiceEvent => ({ id: newId('event'), at: Date.now(), text, icon });

  const update = (ids: string[], change: (invoice: Invoice) => Partial<Invoice>, note?: (invoice: Invoice) => InvoiceEvent) =>
    setInvoices((list) =>
      list.map((invoice) =>
        ids.includes(invoice.id)
          ? { ...invoice, ...change(invoice), history: note ? [note(invoice), ...invoice.history] : invoice.history }
          : invoice,
      ),
    );

  /** 작성 모듈에서 저장·보내기 — 같은 번호면 고치고, 없으면 새로 넣는다 */
  const upsert = (draft: InvoiceDraft, send: boolean) => {
    const email = findClient(INVOICE_CLIENTS, draft.clientId)?.email;
    setInvoices((list) => {
      const found = list.find((invoice) => invoice.id === draft.number);
      const history = found?.history ?? [event('청구서를 만들었습니다', 'file-text')];
      const next: Invoice = {
        ...draft,
        id: draft.number,
        state: send ? 'sent' : 'draft',
        payments: found?.payments ?? [],
        history: send ? [event(`${email ?? '거래처'}로 보냈습니다`, 'send'), ...history] : found ? [event('초안을 고쳤습니다', 'pencil'), ...history] : history,
      };
      return found ? list.map((invoice) => (invoice.id === next.id ? next : invoice)) : [next, ...list];
    });
    if (send) notify.success(`${draft.number} 청구서를 보냈습니다.`);
  };

  const openNew = (copy?: Invoice) => {
    const number = nextNumber(invoices);
    setDetailId(null);
    setComposer({
      key: newId('composer'),
      mode: 'new',
      draft: {
        number,
        clientId: copy?.clientId ?? '',
        issued: startOfDay(Date.now()),
        terms: copy?.terms ?? 14,
        lines: copy ? copy.lines.map((line) => ({ ...line, id: newId('line') })) : [{ id: newId('line'), name: '', quantity: 1, price: 0 }],
        discountRate: copy?.discountRate ?? 0,
        vat: copy?.vat ?? true,
        memo: copy?.memo ?? invoices[0]?.memo ?? '',
      },
    });
  };

  const send = (invoice: Invoice) => {
    upsert(invoice, true);
  };

  const remind = (targets: Invoice[]) => {
    update(
      targets.map((invoice) => invoice.id),
      () => ({ remindedAt: Date.now() }),
      () => event('결제 안내를 다시 보냈습니다', 'bell'),
    );
    notify.success(`${subject(targets)}에 결제 안내를 다시 보냈습니다.`);
  };

  const openPay = (invoice: Invoice) => {
    setPayAmount(balance(invoice));
    setPayDate(new Date(now));
    setPayMethod('transfer');
    setPayFor(invoice);
  };

  const recordPayment = () => {
    if (!payFor) return;
    const amount = Math.min(payAmount, balance(payFor));
    if (amount <= 0) return;
    const full = amount >= balance(payFor);
    const at = Math.min(Date.now(), payDate.getTime() + 12 * 3_600_000);
    update(
      [payFor.id],
      (invoice) => ({ payments: [...invoice.payments, { id: newId('pay'), at, amount, method: payMethod }] }),
      () => event(`${full ? '남은 돈 모두' : '일부'} 결제 받음 · ${won(amount)} · ${methodLabel(payMethod)}`, 'credit-card'),
    );
    notify.success(full ? `${payFor.number} 청구서 결제를 마쳤습니다.` : `${payFor.number}에 ${won(amount)}을 받았습니다.`);
    setPayFor(null);
  };

  const clearSelection = () => {
    setSelected([]);
    requestAnimationFrame(() => tableRef.current?.querySelector<HTMLElement>('thead .nw-table__select input')?.focus());
  };

  const voidInvoices = (targets: Invoice[]) => {
    update(
      targets.map((invoice) => invoice.id),
      () => ({ state: 'void' }),
      (invoice) => event(invoice.state === 'draft' ? '초안을 취소했습니다' : '청구서를 취소했습니다', 'circle-x'),
    );
    notify.success(`${subject(targets)}을 취소했습니다.`);
    setVoidFor(null);
    if (targets.length > 1 || selected.length) clearSelection();
  };

  const exportCsv = (list: Invoice[], name: string) => {
    downloadCsv(name, [
      ['청구서 번호', '거래처', '발행일', '결제 기한', '청구 금액', '받은 돈', '남은 돈', '상태'],
      ...list.map((invoice) => [
        invoice.number,
        clientName(invoice),
        longDate(invoice.issued),
        longDate(invoiceDue(invoice)),
        total(invoice),
        paidAmount(invoice),
        balance(invoice),
        STATUS[invoiceStatus(invoice, now)].label,
      ]),
    ]);
    notify.success(`청구서 ${list.length}건을 CSV로 내보냈습니다.`);
  };

  /* ---- Table ------------------------------------------------------------ */
  const columns: TableColumn<Invoice>[] = [
    {
      key: 'number',
      label: '청구서',
      render: (_, invoice) => (
        <span className="admin-console-cell">
          <Button variant="link" inline aria-haspopup="dialog" aria-label={`${invoice.number} 청구서 상세`} onClick={() => setDetailId(invoice.id)}>
            <HighlightText text={invoice.number} query={query} />
          </Button>
          <span className="admin-console-sub">
            <HighlightText text={invoice.lines[0]?.name ?? ''} query={query} />
            {invoice.lines.length > 1 ? ` 외 ${invoice.lines.length - 1}건` : ''}
          </span>
        </span>
      ),
    },
    {
      key: 'client',
      label: '거래처',
      render: (_, invoice) => {
        const who = findClient(INVOICE_CLIENTS, invoice.clientId);
        return (
          <span className="admin-console-cell">
            <HighlightText text={who?.name ?? '—'} query={query} />
            <span className="admin-console-sub">{who ? `${who.contact} 님` : ''}</span>
          </span>
        );
      },
    },
    {
      key: 'issued',
      label: '발행일',
      sortable: true,
      sortFn: SORTS.issued,
      render: (_, invoice) => <span className="admin-console-sub">{shortDate(invoice.issued)}</span>,
    },
    {
      key: 'due',
      label: '결제 기한',
      sortable: true,
      sortFn: SORTS.due,
      render: (_, invoice) => {
        const status = invoiceStatus(invoice, now);
        const waiting = status === 'sent' || status === 'partial' || status === 'overdue';
        return (
          <span className="admin-console-cell">
            <span>{shortDate(invoiceDue(invoice))}</span>
            {waiting && (
              <span className={['admin-console-sub', status === 'overdue' ? 'invoices-late' : ''].filter(Boolean).join(' ')}>
                {dueLabel(invoice, now)}
              </span>
            )}
          </span>
        );
      },
    },
    {
      key: 'amount',
      label: '금액',
      align: 'right',
      sortable: true,
      sortFn: SORTS.amount,
      render: (_, invoice) => {
        const paid = paidAmount(invoice);
        const status = invoiceStatus(invoice, now);
        return (
          <span className="admin-console-cell admin-console-money">
            <span>{won(total(invoice))}</span>
            {paid > 0 && status !== 'paid' && <span className="admin-console-sub">{won(paid)} 받음</span>}
          </span>
        );
      },
    },
    {
      key: 'status',
      label: '상태',
      render: (_, invoice) => {
        const status = invoiceStatus(invoice, now);
        return (
          <Badge size="sm" variant="soft" color={STATUS[status].color}>
            {STATUS[status].label}
          </Badge>
        );
      },
    },
  ];

  const tableId = `${uid}-invoices`;
  const results = rows.length ? (
    <>
      <div ref={tableRef}>
        <Table
          aria-label="청구서 목록"
          size="sm"
          hoverable
          selectable
          animateSort
          columns={columns}
          data={rows}
          rowKey={(invoice) => invoice.id}
          selectedRowKeys={selected}
          onSelectionChange={(keys) => setSelected((list) => [...list.filter((key) => !rows.some((row) => row.id === key)), ...keys])}
          sortConfig={sort}
          onSortChange={(key, next) => {
            setSort({ key, direction: next });
            setPage(1);
          }}
        />
      </div>
      <div className="admin-console-table-foot">
        <p className="admin-console-range">
          {sorted.length}건 중 {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, sorted.length)}
        </p>
        {pages > 1 && <Pagination size="sm" currentPage={current} totalPages={pages} onPageChange={setPage} visiblePages={5} />}
      </div>
    </>
  ) : (
    <EmptyState
      variant="dashed"
      icon={<Icon name="receipt" />}
      title={filtersActive ? '조건에 맞는 청구서가 없습니다' : `${STATUS_TABS.find((item) => item.key === tab)?.label} 청구서가 없습니다`}
      description={filtersActive ? '검색어나 거래처, 기간을 바꿔 보세요.' : tab === 'overdue' ? '기한을 넘긴 청구서가 없어요.' : '새 청구서를 만들면 여기에 나타납니다.'}
      actions={
        filtersActive ? (
          <Button size="sm" variant="surface" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={resetFilters}>
            필터 초기화
          </Button>
        ) : (
          <Button size="sm" color="primary" leftIcon={<Icon name="plus" size={14} />} onClick={() => openNew()}>
            새 청구서
          </Button>
        )
      }
    />
  );

  /* ---- Detail sheet footer ---------------------------------------------- */
  const detailStatus = shownDetail ? invoiceStatus(shownDetail, now) : 'draft';
  const detailOpen = detailStatus === 'sent' || detailStatus === 'partial' || detailStatus === 'overdue';
  const shownComposer = composer ?? lastComposer.current;
  const shownVoid = voidFor ?? lastVoid.current;

  return (
    <AdminConsole
      section="billing"
      title="청구"
      titleId={`${uid}-title`}
      description="거래처에 보낸 청구서와 받을 돈을 관리합니다."
      actions={
        <>
          <Button size="sm" variant="outline" leftIcon={<Icon name="download" size={15} />} disabled={!sorted.length} onClick={() => exportCsv(sorted, 'neowave-invoices.csv')}>
            CSV 내보내기
          </Button>
          <Button size="sm" color="primary" leftIcon={<Icon name="plus" size={15} />} onClick={() => openNew()}>
            새 청구서
          </Button>
        </>
      }
    >
      <MetricCards
        label="청구 지표"
        items={[
          { id: 'open', title: '받을 돈', value: won(open.reduce((sum, invoice) => sum + balance(invoice), 0)), description: `청구서 ${open.length}건`, icon: 'receipt' },
          { id: 'overdue', title: '연체', value: won(overdue.reduce((sum, invoice) => sum + balance(invoice), 0)), description: `${overdue.length}건 기한 지남`, icon: 'clock' },
          { id: 'month', title: '이번 달 받은 돈', value: won(thisMonth), description: `${new Date(now).getMonth() + 1}월 1일부터`, icon: 'credit-card' },
          { id: 'days', title: '평균 결제일', value: `${avgDays}일`, description: '발행부터 결제 완료까지', icon: 'calendar' },
        ]}
      />

      <Card className="invoices-card">
        <Card.Body className="admin-console-card-body">
          <FilterBar
            search={
              <Input
                type="search"
                size="sm"
                aria-label="청구서 번호, 거래처, 항목으로 검색"
                placeholder="번호·거래처·항목 검색"
                leftIcon={<Icon name="search" size={16} />}
                clearable
                value={query}
                onChange={(event) => refilter({ query: event.target.value })}
              />
            }
          >
            <Select size="sm" aria-label="거래처" value={client} options={CLIENT_OPTIONS} onChange={(event) => refilter({ client: event.target.value })} />
            <Select size="sm" aria-label="기간" value={period} options={PERIODS} onChange={(event) => refilter({ period: event.target.value as Period })} />
          </FilterBar>

          <Tabs
            id={`${uid}-status`}
            size="sm"
            listLabel="청구서 상태"
            activeKey={tab}
            onChange={(key) => refilter({ tab: key as StatusTab })}
            panels={false}
            controls={tableId}
            items={STATUS_TABS.map((item) => ({
              key: item.key,
              label: item.label,
              count: filtered.filter((invoice) => inTab(invoice, item.key, now)).length,
            }))}
          />
          <div id={tableId} role="tabpanel" aria-labelledby={`${uid}-status-tab-${tab}`} className="admin-console-results">
            {results}
          </div>

          <ActionBar
            open={selected.length > 0}
            count={selected.length}
            label="건 선택됨"
            aria-label="선택한 청구서 일괄 작업"
            onClear={clearSelection}
            actions={
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Icon name="bell" size={16} />}
                  disabled={!toRemind.length}
                  onClick={() => {
                    remind(toRemind);
                    clearSelection();
                  }}
                >
                  결제 안내{toRemind.length ? ` ${toRemind.length}` : ''}
                </Button>
                <Button size="sm" variant="ghost" leftIcon={<Icon name="download" size={16} />} onClick={() => exportCsv(selectedInvoices, 'neowave-invoices-selected.csv')}>
                  내보내기
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  color="error"
                  leftIcon={<Icon name="circle-x" size={16} />}
                  disabled={!toVoid.length}
                  onClick={() => setVoidFor(toVoid)}
                >
                  취소{toVoid.length ? ` ${toVoid.length}` : ''}
                </Button>
              </>
            }
          />
        </Card.Body>
      </Card>

      {/* 청구서 상세 */}
      <Modal
        open={detail !== null}
        onClose={() => setDetailId(null)}
        placement="end"
        size="lg"
        title={shownDetail ? `청구서 ${shownDetail.number}` : ''}
        footer={
          shownDetail && (
            <>
              {canVoid(shownDetail) && (
                <Button variant="soft" color="error" onClick={() => setVoidFor([shownDetail])}>
                  {shownDetail.state === 'draft' ? '초안 취소' : '청구 취소'}
                </Button>
              )}
              {detailStatus === 'draft' && (
                <>
                  <Button
                    variant="surface"
                    leftIcon={<Icon name="pencil" size={16} />}
                    onClick={() => {
                      setDetailId(null);
                      setComposer({ key: newId('composer'), mode: 'edit', draft: shownDetail });
                    }}
                  >
                    고치기
                  </Button>
                  <Button color="primary" leftIcon={<Icon name="send" size={16} />} disabled={!shownDetail.clientId} onClick={() => send(shownDetail)}>
                    보내기
                  </Button>
                </>
              )}
              {detailOpen && (
                <>
                  <Button
                    variant="surface"
                    leftIcon={<Icon name="bell" size={16} />}
                    disabled={!canRemind(shownDetail)}
                    onClick={() => remind([shownDetail])}
                  >
                    {remindedToday(shownDetail, now) ? '오늘 안내함' : '결제 안내'}
                  </Button>
                  <Button color="primary" leftIcon={<Icon name="credit-card" size={16} />} onClick={() => openPay(shownDetail)}>
                    결제 기록
                  </Button>
                </>
              )}
              {(detailStatus === 'paid' || detailStatus === 'void') && (
                <Button variant="surface" leftIcon={<Icon name="copy" size={16} />} onClick={() => openNew(shownDetail)}>
                  복제해서 새로 쓰기
                </Button>
              )}
            </>
          )
        }
      >
        {shownDetail && <InvoiceDetail key={shownDetail.id} invoice={shownDetail} now={now} idPrefix={uid} />}
      </Modal>

      {/* 새 청구서 · 초안 고치기 */}
      <Modal
        open={composer !== null}
        onClose={() => setComposer(null)}
        size="lg"
        title={shownComposer.mode === 'edit' ? '초안 고치기' : '새 청구서'}
      >
        <InvoiceModule
          key={shownComposer.key}
          initialDraft={shownComposer.draft}
          onSave={(draft) => upsert(draft, false)}
          onSend={(draft) => upsert(draft, true)}
          hideRestart
          doneActions={
            <>
              <Button size="sm" variant="surface" onClick={() => setComposer(null)}>
                닫기
              </Button>
              <Button
                size="sm"
                color="primary"
                onClick={() => {
                  const number = shownComposer.draft?.number ?? null;
                  setComposer(null);
                  setDetailId(number);
                }}
              >
                청구서 보기
              </Button>
            </>
          }
        />
      </Modal>

      {/* 결제 기록 */}
      <Modal
        open={payFor !== null}
        onClose={() => setPayFor(null)}
        size="sm"
        title="결제 기록"
        footer={
          <>
            <Button variant="surface" onClick={() => setPayFor(null)}>
              닫기
            </Button>
            <Button color="primary" type="submit" form={`${uid}-pay`} disabled={payAmount <= 0}>
              {won(payAmount)} 받음
            </Button>
          </>
        }
      >
        {payFor && (
          <form
            id={`${uid}-pay`}
            className="admin-console-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              recordPayment();
            }}
          >
            <Fieldset>
              <Label htmlFor={`${uid}-pay-amount`}>받은 금액</Label>
              <NumberInput
                id={`${uid}-pay-amount`}
                min={0}
                max={balance(payFor)}
                step={10_000}
                grouping
                value={payAmount}
                onChange={setPayAmount}
                aria-describedby={`${uid}-pay-hint`}
              />
              <Fieldset.Hint id={`${uid}-pay-hint`}>
                남은 돈 {won(balance(payFor))} · 일부만 받았다면 받은 만큼 적어 주세요.
              </Fieldset.Hint>
            </Fieldset>
            <Fieldset>
              <Label htmlFor={`${uid}-pay-date`}>받은 날</Label>
              <DatePicker
                id={`${uid}-pay-date`}
                clearable={false}
                maxDate={new Date(now)}
                minDate={new Date(payFor.issued)}
                className="module-fill"
                value={payDate}
                onChange={(date) => date && setPayDate(date)}
              />
            </Fieldset>
            <Fieldset>
              <Label htmlFor={`${uid}-pay-method`}>결제 수단</Label>
              <Select
                id={`${uid}-pay-method`}
                value={payMethod}
                options={PAYMENT_METHODS}
                onChange={(event) => setPayMethod(event.target.value as PaymentMethod)}
              />
            </Fieldset>
          </form>
        )}
      </Modal>

      {/* 취소 확인 */}
      <Modal
        open={voidFor !== null}
        onClose={() => setVoidFor(null)}
        size="sm"
        title={shownVoid.length === 1 ? `${shownVoid[0].number} 청구서를 취소할까요?` : `청구서 ${shownVoid.length}건을 취소할까요?`}
        footer={
          <>
            <Button variant="surface" onClick={() => setVoidFor(null)}>
              닫기
            </Button>
            <Button color="error" onClick={() => voidFor && voidInvoices(voidFor)}>
              청구 취소
            </Button>
          </>
        }
      >
        <p className="admin-console-note">
          취소한 청구서는 결제를 받을 수 없고, 거래처가 연 링크에는 "취소된 청구서"라고 보입니다. 되돌릴 수 없습니다 — 다시 청구하려면
          복제해서 새로 쓰세요.
        </p>
      </Modal>
    </AdminConsole>
  );
}
