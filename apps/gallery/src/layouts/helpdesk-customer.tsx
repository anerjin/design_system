import { Avatar, Badge, CopyButton, DescriptionList, Icon } from '@neowave/core';
import { dayLabel } from '../shared/time';
import { STATUS_COLOR, STATUS_LABEL, type Customer, type PastTicket, type Ticket } from './helpdesk-data';

/* 고객 지원의 오른쪽 칸(좁으면 Drawer 안) — 고객 정보, 태그, 이 고객의 다른 문의(목록에 있으면 바로 연다). */

export interface HelpdeskCustomerProps {
  customer: Customer;
  /** 지금 목록에 있는 이 고객의 티켓(지금 연 것 포함) */
  tickets: Ticket[];
  currentId: string;
  onOpen: (id: string) => void;
  now: number;
  headingId: string;
}

export function HelpdeskCustomer({ customer, tickets, currentId, onOpen, now, headingId }: HelpdeskCustomerProps) {
  const others: (PastTicket & { open: boolean })[] = [
    ...tickets
      .filter((ticket) => ticket.id !== currentId)
      .map((ticket) => ({ id: ticket.id, subject: ticket.subject, status: ticket.status, at: ticket.createdAt, open: true })),
    ...customer.history.map((ticket) => ({ ...ticket, open: false })),
  ].sort((a, b) => b.at - a.at);

  return (
    <div className="helpdesk-customer">
      <div className="helpdesk-customer-head">
        <Avatar size="sm" initials={customer.initials} alt="" />
        <div>
          <h3 id={headingId}>{customer.name}</h3>
          <p>{customer.company ?? '개인 고객'}</p>
        </div>
      </div>
      <Badge size="sm" variant="outline" className="helpdesk-customer-plan">
        {customer.plan}
      </Badge>

      <DescriptionList
        size="sm"
        layout="side"
        className="helpdesk-customer-facts"
        items={[
          {
            key: 'email',
            label: '이메일',
            value: (
              <span className="helpdesk-customer-copy">
                <span className="helpdesk-customer-email">{customer.email}</span>
                <CopyButton value={customer.email} size="xs" label="복사" copiedLabel="복사됨" />
              </span>
            ),
          },
          { key: 'phone', label: '전화', value: customer.phone },
          { key: 'where', label: '지역', value: customer.location },
          { key: 'since', label: '가입', value: customer.since },
        ]}
      />

      {customer.tags.length > 0 && (
        <ul className="helpdesk-customer-tags" aria-label="고객 태그">
          {customer.tags.map((tag) => (
            <li key={tag}>
              <Badge size="sm" variant="soft">
                {tag}
              </Badge>
            </li>
          ))}
        </ul>
      )}

      <section className="helpdesk-customer-history" aria-labelledby={`${headingId}-history`}>
        <h4 id={`${headingId}-history`}>
          다른 문의 <span className="helpdesk-customer-count">{others.length}</span>
        </h4>
        {others.length === 0 ? (
          <p className="helpdesk-customer-none">첫 문의예요.</p>
        ) : (
          <ul>
            {others.map((ticket) => {
              const body = (
                <>
                  <span className="helpdesk-customer-ticket-subject">{ticket.subject}</span>
                  <span className="helpdesk-customer-ticket-meta">
                    #{ticket.id} · {dayLabel(ticket.at, now, { weekday: false })}
                    <Badge size="xs" variant="soft" color={STATUS_COLOR[ticket.status]}>
                      {STATUS_LABEL[ticket.status]}
                    </Badge>
                  </span>
                </>
              );
              return (
                <li key={ticket.id}>
                  {ticket.open ? (
                    <button type="button" className="helpdesk-customer-ticket" onClick={() => onOpen(ticket.id)}>
                      {body}
                      <Icon name="chevron-right" size={14} className="helpdesk-customer-ticket-go" />
                    </button>
                  ) : (
                    <div className="helpdesk-customer-ticket">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
