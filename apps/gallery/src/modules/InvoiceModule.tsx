import './invoice.css';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Button,
  DatePicker,
  DescriptionList,
  EmptyState,
  Fieldset,
  Icon,
  Input,
  Join,
  Label,
  NumberInput,
  Select,
  Table,
  Textarea,
  Toggle,
  type DescriptionListItem,
  type TableColumn,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { newId } from '../shared/ids';
import { longDate, shortDate } from '../shared/time';
import {
  INVOICE_CLIENTS,
  INVOICE_SENDER,
  INVOICE_TERMS,
  demoInvoice,
  emptyInvoice,
  findClient,
  hasProblems,
  invoiceDue,
  invoiceProblems,
  invoiceTotals,
  startOfDay,
  type InvoiceClient,
  type InvoiceDraft,
  type InvoiceLine,
  type InvoiceTerms,
} from './invoiceData';

/* ---- 청구서 종이(미리보기) -------------------------------------------------- */

export interface InvoicePaperProps {
  draft: InvoiceDraft;
  clients?: InvoiceClient[];
  /** 머리 오른쪽(상태 뱃지 등) */
  status?: ReactNode;
  /** 종이 위 도장 — 결제 완료·취소. 글자는 화면 낭독기가 읽지 않으니 상태는 `status`로도 준다 */
  stamp?: { label: string; tone: 'success' | 'error' };
  className?: string;
}

/** 받는 사람이 보는 청구서 한 장. 모듈의 미리보기와 청구 화면(NW-L-INVOICES)의 상세가 같은 종이다. */
export function InvoicePaper({ draft, clients = INVOICE_CLIENTS, status, stamp, className }: InvoicePaperProps) {
  const client = findClient(clients, draft.clientId);
  const totals = invoiceTotals(draft);
  const lines = draft.lines.filter((line) => line.name.trim() || line.price > 0);
  const terms = INVOICE_TERMS.find((item) => item.value === draft.terms)?.label;

  const columns: TableColumn<InvoiceLine>[] = [
    { key: 'name', label: '항목', render: (_, line) => line.name.trim() || '이름 없는 항목' },
    { key: 'quantity', label: '수량', align: 'right' },
    { key: 'price', label: '단가', align: 'right', render: (_, line) => won(line.price) },
    { key: 'amount', label: '금액', align: 'right', render: (_, line) => won(line.price * line.quantity) },
  ];

  const sums: DescriptionListItem[] = [{ key: 'supply', label: '공급가액', value: won(totals.supply) }];
  if (totals.discount) sums.push({ key: 'discount', label: `할인 ${draft.discountRate}%`, value: `− ${won(totals.discount)}` });
  if (draft.vat) sums.push({ key: 'vat', label: '부가세 10%', value: won(totals.vat) });
  sums.push({ key: 'total', label: '청구 금액', value: won(totals.total), emphasis: true });

  return (
    <article className={['invoice-paper', className].filter(Boolean).join(' ')} aria-label={`청구서 ${draft.number}`}>
      <header className="invoice-paper-head">
        <div>
          <p className="invoice-paper-kind">청구서</p>
          <p className="invoice-paper-number">{draft.number}</p>
        </div>
        {status}
      </header>

      <div className="invoice-paper-parties">
        <div>
          <p className="invoice-paper-label">보내는 곳</p>
          <p className="invoice-paper-name">{INVOICE_SENDER.name}</p>
          <p className="invoice-paper-sub">사업자 {INVOICE_SENDER.registration}</p>
          <p className="invoice-paper-sub">{INVOICE_SENDER.email}</p>
        </div>
        <div>
          <p className="invoice-paper-label">받는 곳</p>
          {client ? (
            <>
              <p className="invoice-paper-name">{client.name}</p>
              <p className="invoice-paper-sub">{client.contact} 님</p>
              <p className="invoice-paper-sub">{client.email}</p>
            </>
          ) : (
            <p className="invoice-paper-sub">아직 고르지 않았어요</p>
          )}
        </div>
      </div>

      <DescriptionList
        size="sm"
        layout="row"
        className="invoice-paper-dates"
        items={[
          { key: 'issued', label: '발행일', value: longDate(draft.issued) },
          { key: 'due', label: `결제 기한${terms ? ` (${terms})` : ''}`, value: longDate(invoiceDue(draft)) },
        ]}
      />

      {lines.length ? (
        <Table
          className="invoice-paper-lines"
          size="sm"
          aria-label="청구 항목"
          columns={columns}
          data={lines}
          rowKey={(line) => line.id}
        />
      ) : (
        <p className="invoice-paper-sub">아직 항목이 없어요.</p>
      )}

      <DescriptionList size="sm" layout="row" className="invoice-paper-totals" items={sums} />

      {draft.memo.trim() && <p className="invoice-paper-memo">{draft.memo}</p>}

      {stamp && (
        <span className="invoice-paper-stamp" data-tone={stamp.tone} aria-hidden="true">
          {stamp.label}
        </span>
      )}
    </article>
  );
}

/* ---- 청구서 작성 모듈 ------------------------------------------------------- */

export interface InvoiceModuleProps {
  /** 처음 채워 둘 청구서 (기본: 작성 중인 데모) */
  initialDraft?: InvoiceDraft;
  clients?: InvoiceClient[];
  /** 보냈을 때 — 페이지가 목록에 넣는다 */
  onSend?: (draft: InvoiceDraft) => void;
  /** 임시 저장 */
  onSave?: (draft: InvoiceDraft) => void;
  /** 완료 화면에 더할 버튼 */
  doneActions?: ReactNode;
  /** 완료 화면의 '새 청구서 쓰기'를 숨긴다(페이지가 닫기로 대신할 때) */
  hideRestart?: boolean;
}

type View = 'edit' | 'preview';

/** "INV-2026-0148" → "INV-2026-0149" */
const nextNumber = (number: string) =>
  number.replace(/(\d+)$/, (digits) => String(Number(digits) + 1).padStart(digits.length, '0'));

/**
 * 청구서 작성(NW-M-INVOICE). 받는 곳 · 발행일 · 결제 기한 → 항목 줄(이름·수량·단가, 금액 자동) → 할인·부가세 → 합계 → 메모.
 * 작성 ↔ 미리보기(받는 사람이 보는 종이)를 오가고, 보내기 전에 받는 곳·줄마다 이름과 단가를 검사한다.
 * 청구 화면(NW-L-INVOICES)의 '새 청구서'·'초안 고치기'도 이 모듈이다.
 */
export function InvoiceModule({
  initialDraft,
  clients = INVOICE_CLIENTS,
  onSend,
  onSave,
  doneActions,
  hideRestart = false,
}: InvoiceModuleProps = {}) {
  const uid = useId();
  const [draft, setDraft] = useState<InvoiceDraft>(() => initialDraft ?? demoInvoice(Date.now()));
  const [view, setView] = useState<View>('edit');
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<InvoiceDraft | null>(null);
  const [announcement, announce] = useAnnouncer();
  const doneRef = useRef<HTMLDivElement>(null);
  /** 다음 렌더 뒤 포커스할 요소 id */
  const focusNext = useRef<string | null>(null);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    const id = focusNext.current;
    if (!id) return;
    focusNext.current = null;
    document.getElementById(id)?.focus();
  });
  useEffect(() => {
    if (sent) doneRef.current?.focus();
  }, [sent]);

  const problems = checked ? invoiceProblems(draft) : { lines: {} as ReturnType<typeof invoiceProblems>['lines'] };
  const totals = invoiceTotals(draft);
  const client = findClient(clients, draft.clientId);
  const lineId = (id: string, part: 'name' | 'qty' | 'price' | 'remove' | 'error') => `${uid}-${part}-${id}`;

  const patch = (change: Partial<InvoiceDraft>) => setDraft((current) => ({ ...current, ...change }));
  const patchLine = (id: string, change: Partial<InvoiceLine>) =>
    setDraft((current) => ({ ...current, lines: current.lines.map((line) => (line.id === id ? { ...line, ...change } : line)) }));

  const addLine = () => {
    const line: InvoiceLine = { id: newId('line'), name: '', quantity: 1, price: 0 };
    patch({ lines: [...draft.lines, line] });
    focusNext.current = lineId(line.id, 'name');
    announce(`${draft.lines.length + 1}번 항목을 더했어요.`);
  };

  const removeLine = (index: number) => {
    const lines = draft.lines.filter((_, i) => i !== index);
    patch({ lines });
    const target = lines[Math.min(index, lines.length - 1)];
    focusNext.current = lines.length > 1 ? lineId(target.id, 'remove') : `${uid}-add`;
    announce(`${index + 1}번 항목을 뺐어요. 합계 ${won(invoiceTotals({ ...draft, lines }).total)}.`);
  };

  const save = () => {
    setSaving(true);
    timer.current = window.setTimeout(() => {
      setSaving(false);
      onSave?.(draft);
      announce(`${draft.number} 청구서를 임시 저장했어요.`);
    }, 500);
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    const found = invoiceProblems(draft);
    if (hasProblems(found)) {
      setChecked(true);
      setView('edit');
      const first = found.client
        ? `${uid}-client`
        : (() => {
            const line = draft.lines.find((item) => found.lines[item.id]);
            if (!line) return null;
            return lineId(line.id, found.lines[line.id].name ? 'name' : 'price');
          })();
      focusNext.current = first;
      const count = (found.client ? 1 : 0) + Object.keys(found.lines).length;
      announce(`보내기 전에 고칠 곳이 ${count}곳 있어요.`);
      return;
    }
    setSending(true);
    timer.current = window.setTimeout(() => {
      setSending(false);
      setSent(draft);
      onSend?.(draft);
    }, 700);
  };

  const restart = () => {
    setDraft(emptyInvoice(nextNumber(draft.number), Date.now(), newId('line')));
    setChecked(false);
    setView('edit');
    setSent(null);
    focusNext.current = `${uid}-client`;
  };

  if (sent) {
    const to = findClient(clients, sent.clientId);
    return (
      <div ref={doneRef} tabIndex={-1} className="invoice-done">
        <EmptyState
          size="sm"
          color="success"
          icon={<Icon name="send" />}
          title="청구서를 보냈어요"
          description={`${to ? `${to.name} ${to.contact} 님(${to.email})께 ` : ''}${sent.number} · ${won(invoiceTotals(sent).total)}을 보냈어요. 열어 보면 기록에 남아요.`}
          actions={
            <>
              {!hideRestart && (
                <Button size="sm" variant="surface" leftIcon={<Icon name="plus" size={15} />} onClick={restart}>
                  새 청구서 쓰기
                </Button>
              )}
              {doneActions}
            </>
          }
        />
      </div>
    );
  }

  const clientHint = problems.client ?? (client ? `${client.contact} 님 · ${client.email}` : '청구서를 받을 거래처');

  return (
    <form className="invoice" noValidate onSubmit={send} aria-label={`청구서 ${draft.number} 작성`}>
      <div className="invoice-top">
        <p className="invoice-number">
          <Icon name="receipt" size={16} />
          {draft.number}
        </p>
        <Join segmented role="group" aria-label="보기">
          <Button size="sm" aria-pressed={view === 'edit'} leftIcon={<Icon name="pencil" size={14} />} onClick={() => setView('edit')}>
            작성
          </Button>
          <Button size="sm" aria-pressed={view === 'preview'} leftIcon={<Icon name="eye" size={14} />} onClick={() => setView('preview')}>
            미리보기
          </Button>
        </Join>
      </div>

      {view === 'preview' ? (
        <InvoicePaper key="paper" draft={draft} clients={clients} />
      ) : (
        <div key="edit" className="invoice-edit">
          <div className="invoice-meta">
            <Fieldset>
              <Label htmlFor={`${uid}-client`} required>
                받는 곳
              </Label>
              <Select
                id={`${uid}-client`}
                size="sm"
                value={draft.clientId}
                aria-invalid={problems.client ? true : undefined}
                aria-describedby={`${uid}-client-hint`}
                options={[{ value: '', label: '거래처 고르기' }, ...clients.map((item) => ({ value: item.id, label: item.name }))]}
                onChange={(event) => patch({ clientId: event.target.value })}
              />
              <Fieldset.Hint id={`${uid}-client-hint`} color={problems.client ? 'error' : undefined} icon={Boolean(problems.client)}>
                {clientHint}
              </Fieldset.Hint>
            </Fieldset>
            <Fieldset>
              <Label htmlFor={`${uid}-issued`}>발행일</Label>
              <DatePicker
                id={`${uid}-issued`}
                size="sm"
                clearable={false}
                className="module-fill"
                value={new Date(draft.issued)}
                onChange={(date) => date && patch({ issued: startOfDay(date.getTime()) })}
              />
            </Fieldset>
            <Fieldset>
              <Label htmlFor={`${uid}-terms`}>결제 기한</Label>
              <Select
                id={`${uid}-terms`}
                size="sm"
                value={String(draft.terms)}
                aria-describedby={`${uid}-terms-hint`}
                options={INVOICE_TERMS.map((item) => ({ value: String(item.value), label: item.label }))}
                onChange={(event) => patch({ terms: Number(event.target.value) as InvoiceTerms })}
              />
              <Fieldset.Hint id={`${uid}-terms-hint`}>{shortDate(invoiceDue(draft))}까지</Fieldset.Hint>
            </Fieldset>
          </div>

          <fieldset className="invoice-lines-set">
            <legend className="invoice-legend">청구 항목</legend>
            <div className="invoice-lines-head" aria-hidden="true">
              <span>항목</span>
              <span>수량</span>
              <span>단가</span>
              <span>금액</span>
            </div>
            <ol className="invoice-lines">
              {draft.lines.map((line, index) => {
                const issue = problems.lines[line.id];
                const n = index + 1;
                return (
                  <li key={line.id} className="invoice-line">
                    <Input
                      id={lineId(line.id, 'name')}
                      size="sm"
                      className="invoice-line-name"
                      aria-label={`${n}번 항목 이름`}
                      placeholder="예: 로고 디자인"
                      value={line.name}
                      aria-invalid={issue?.name ? true : undefined}
                      aria-describedby={issue ? lineId(line.id, 'error') : undefined}
                      onChange={(event) => patchLine(line.id, { name: event.target.value })}
                    />
                    <NumberInput
                      id={lineId(line.id, 'qty')}
                      size="sm"
                      className="invoice-line-qty"
                      aria-label={`${n}번 항목 수량`}
                      min={1}
                      max={999}
                      value={line.quantity}
                      onChange={(quantity) => patchLine(line.id, { quantity })}
                    />
                    <NumberInput
                      id={lineId(line.id, 'price')}
                      size="sm"
                      className="invoice-line-price"
                      aria-label={`${n}번 항목 단가(원)`}
                      min={0}
                      max={100_000_000}
                      step={10_000}
                      grouping
                      value={line.price}
                      aria-invalid={issue?.price ? true : undefined}
                      aria-describedby={issue ? lineId(line.id, 'error') : undefined}
                      onChange={(price) => patchLine(line.id, { price })}
                    />
                    <output className="invoice-line-amount" htmlFor={`${lineId(line.id, 'qty')} ${lineId(line.id, 'price')}`} aria-label={`${n}번 항목 금액`}>
                      {won(line.quantity * line.price)}
                    </output>
                    <Button
                      id={lineId(line.id, 'remove')}
                      size="sm"
                      variant="ghost"
                      shape="square"
                      className="invoice-line-remove"
                      aria-label={`${n}번 항목 빼기`}
                      disabled={draft.lines.length === 1}
                      onClick={() => removeLine(index)}
                    >
                      <Icon name="trash-2" size={15} />
                    </Button>
                    {issue && (
                      <Fieldset.Hint id={lineId(line.id, 'error')} color="error" icon className="invoice-line-error">
                        {[issue.name, issue.price].filter(Boolean).join(' ')}
                      </Fieldset.Hint>
                    )}
                  </li>
                );
              })}
            </ol>
            <Button id={`${uid}-add`} size="sm" variant="outline" className="invoice-add" leftIcon={<Icon name="plus" size={15} />} onClick={addLine}>
              항목 추가
            </Button>
          </fieldset>

          <div className="invoice-adjust">
            <Fieldset>
              <Label htmlFor={`${uid}-discount`}>할인율(%)</Label>
              <NumberInput
                id={`${uid}-discount`}
                size="sm"
                className="invoice-discount"
                min={0}
                max={100}
                step={5}
                value={draft.discountRate}
                onChange={(discountRate) => patch({ discountRate })}
              />
            </Fieldset>
            <Toggle
              size="sm"
              color="primary"
              label="부가세 10% 붙이기"
              checked={draft.vat}
              onChange={(event) => patch({ vat: event.target.checked })}
            />
          </div>

          <DescriptionList
            size="sm"
            layout="row"
            className="invoice-totals"
            aria-label="합계"
            items={[
              { key: 'supply', label: '공급가액', value: won(totals.supply) },
              ...(totals.discount ? [{ key: 'discount', label: `할인 ${draft.discountRate}%`, value: `− ${won(totals.discount)}` }] : []),
              ...(draft.vat ? [{ key: 'vat', label: '부가세 10%', value: won(totals.vat) }] : []),
              { key: 'total', label: '청구 금액', value: won(totals.total), emphasis: true },
            ]}
          />

          <Fieldset>
            <Label htmlFor={`${uid}-memo`}>메모</Label>
            <Textarea
              id={`${uid}-memo`}
              rows={2}
              maxLength={200}
              showCount
              value={draft.memo}
              onChange={(event) => patch({ memo: event.target.value })}
            />
          </Fieldset>
        </div>
      )}

      <div className="invoice-actions">
        <p className="invoice-sum">
          청구 금액 <strong>{won(totals.total)}</strong>
        </p>
        <Button size="sm" variant="surface" loading={saving} disabled={sending} onClick={save}>
          임시 저장
        </Button>
        <Button type="submit" size="sm" color="primary" loading={sending} leftIcon={<Icon name="send" size={15} />}>
          보내기
        </Button>
      </div>
      <LiveRegion message={announcement} />
    </form>
  );
}
