import { Alert, Badge, EmptyState, Icon, List, Progress, Timeline } from '@neowave/core';
import { InvoicePaper } from '../modules/InvoiceModule';
import { won } from '../shared/format';
import { dateTime, longDate, relativeTime } from '../shared/time';
import { invoiceDue } from '../modules/invoiceData';
import { STATUS, balance, daysLate, dueLabel, invoiceStatus, methodLabel, paidAmount, total, type Invoice } from './invoices-data';

/**
 * 청구서 상세 시트의 본문 — 상태·기한 → (연체 알림) → 받은 돈 막대 → 청구서 종이(도장) → 결제 기록 → 처리 기록.
 * 버튼(보내기·결제 기록·다시 안내·취소)은 시트 아래(레이아웃).
 */
export function InvoiceDetail({ invoice, now, idPrefix }: { invoice: Invoice; now: number; idPrefix: string }) {
  const status = invoiceStatus(invoice, now);
  const paid = paidAmount(invoice);
  const amount = total(invoice);
  const open = status === 'sent' || status === 'partial' || status === 'overdue';

  return (
    <div className="admin-console-sheet">
      <div className="admin-console-sheet-meta">
        <Badge size="sm" variant="soft" color={STATUS[status].color}>
          {STATUS[status].label}
        </Badge>
        <span>
          {longDate(invoice.issued)} 발행 · {longDate(invoiceDue(invoice))} 마감
        </span>
        {open && <span className={status === 'overdue' ? 'invoices-late' : undefined}>{dueLabel(invoice, now)}</span>}
      </div>

      {status === 'overdue' && (
        <Alert
          color="error"
          variant="soft"
          title={`결제 기한이 ${daysLate(invoice, now)}일 지났어요`}
          description={
            invoice.remindedAt
              ? `${relativeTime(invoice.remindedAt, now)} 결제 안내를 다시 보냈어요. 남은 돈 ${won(balance(invoice))}.`
              : `남은 돈 ${won(balance(invoice))}. 결제 안내를 다시 보내 보세요.`
          }
        />
      )}

      {status !== 'draft' && status !== 'void' && (
        <Progress
          size="sm"
          color={status === 'paid' ? 'success' : undefined}
          value={paid}
          max={amount}
          label="받은 돈"
          showValue
          formatValue={(value, max) => `${won(value)} / ${won(max)}`}
        />
      )}

      <InvoicePaper
        draft={invoice}
        stamp={status === 'paid' ? { label: '결제 완료', tone: 'success' } : status === 'void' ? { label: '취소', tone: 'error' } : undefined}
      />

      {status !== 'draft' && (
        <section className="admin-console-sheet-section" aria-labelledby={`${idPrefix}-payments`}>
          <h3 id={`${idPrefix}-payments`} className="admin-console-sheet-heading">
            결제 기록
          </h3>
          {invoice.payments.length ? (
            <List
              items={invoice.payments.map((payment) => ({
                id: payment.id,
                leading: <Icon name="credit-card" size={16} />,
                content: (
                  <span className="admin-console-cell">
                    <strong>{won(payment.amount)}</strong>
                    <span className="admin-console-sub">
                      {dateTime(payment.at)} · {methodLabel(payment.method)}
                    </span>
                  </span>
                ),
              }))}
            />
          ) : (
            <EmptyState size="sm" variant="dashed" title="아직 받은 돈이 없어요" description="입금을 확인하면 '결제 기록'으로 남겨 주세요." />
          )}
        </section>
      )}

      <section className="admin-console-sheet-section" aria-labelledby={`${idPrefix}-history`}>
        <h3 id={`${idPrefix}-history`} className="admin-console-sheet-heading">
          처리 기록
        </h3>
        <Timeline
          compact
          snapIcon
          items={invoice.history.map((event) => ({
            id: event.id,
            icon: <Icon name={event.icon} size={14} />,
            start: (
              <time dateTime={new Date(event.at).toISOString()} title={dateTime(event.at)}>
                {relativeTime(event.at, now)}
              </time>
            ),
            end: event.text,
            box: false,
          }))}
        />
      </section>
    </div>
  );
}
