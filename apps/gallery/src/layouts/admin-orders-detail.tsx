import { useId, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  CopyButton,
  DescriptionList,
  Icon,
  List,
  Steps,
  Textarea,
  Timeline,
} from '@neowave/core';
import { won } from '../shared/format';
import { dateTime, relativeTime } from '../shared/time';
import { FLOW, PAYMENT, STATUS, itemCount, subtotal, total, type Order } from './admin-orders-data';

/** 주문 상세 시트의 본문 — 진행 단계, 상품, 결제, 고객·배송, 처리 기록, 내부 메모. 버튼(다음 처리·취소·환불)은 시트 아래(레이아웃) */
export function OrderDetail({ order, onNote }: { order: Order; onNote: (text: string) => void }) {
  const id = useId();
  const [note, setNote] = useState('');
  const step = FLOW.indexOf(order.status);
  const closed = order.status === 'canceled' || order.status === 'refunded';

  return (
    <div className="admin-orders-detail">
      <div className="admin-orders-detail-meta">
        <Badge size="sm" variant="soft" color={STATUS[order.status].color}>
          {STATUS[order.status].label}
        </Badge>
        <time dateTime={new Date(order.placedAt).toISOString()}>{dateTime(order.placedAt)} 주문</time>
      </div>

      {closed ? (
        <Alert
          color={order.status === 'refunded' ? 'error' : undefined}
          variant="soft"
          title={order.status === 'refunded' ? '환불한 주문입니다' : '취소한 주문입니다'}
          description={`${won(order.refunded)}을 ${PAYMENT[order.payment]}로 돌려보냈습니다.`}
        />
      ) : (
        <Steps
          className="admin-orders-detail-steps"
          steps={FLOW.map((status) => STATUS[status].label)}
          currentStep={step}
        />
      )}

      <section className="admin-orders-detail-section" aria-labelledby={`${id}-items`}>
        <h3 id={`${id}-items`} className="admin-orders-detail-heading">
          상품 {itemCount(order)}개
        </h3>
        <List
          items={order.lines.map((line) => ({
            id: line.sku,
            leading: (
              <span className="admin-orders-thumb" aria-hidden="true">
                <Icon name={line.icon} size={18} />
              </span>
            ),
            content: (
              <span className="admin-orders-line">
                <strong>{line.name}</strong>
                <span>
                  {line.option} · {line.qty}개
                </span>
              </span>
            ),
            trailing: <span className="admin-orders-amount">{won(line.price * line.qty)}</span>,
          }))}
        />
      </section>

      <section className="admin-orders-detail-section" aria-labelledby={`${id}-payment`}>
        <h3 id={`${id}-payment`} className="admin-orders-detail-heading">
          결제
        </h3>
        <DescriptionList
          layout="row"
          divided
          items={[
            { key: 'subtotal', label: '상품 금액', value: won(subtotal(order)) },
            { key: 'shipping', label: '배송비', value: order.shipping ? won(order.shipping) : '무료' },
            ...(order.discount ? [{ key: 'discount', label: '쿠폰 할인', value: `−${won(order.discount)}` }] : []),
            { key: 'total', label: <strong>결제 금액</strong>, value: <strong>{won(total(order))}</strong> },
            { key: 'method', label: '결제 수단', value: PAYMENT[order.payment] },
            ...(order.refunded
              ? [{ key: 'refunded', label: '환불 금액', value: <span className="admin-orders-refunded">−{won(order.refunded)}</span> }]
              : []),
          ]}
        />
      </section>

      <section className="admin-orders-detail-section" aria-labelledby={`${id}-customer`}>
        <h3 id={`${id}-customer`} className="admin-orders-detail-heading">
          고객·배송
        </h3>
        <DescriptionList
          items={[
            {
              key: 'name',
              label: '고객',
              value: (
                <>
                  {order.customer.name}
                  {order.customer.vip && (
                    <Badge size="xs" variant="outline">
                      VIP
                    </Badge>
                  )}
                </>
              ),
            },
            { key: 'email', label: '이메일', value: order.customer.email },
            { key: 'phone', label: '연락처', value: order.customer.phone },
            { key: 'address', label: '배송지', value: order.address },
            {
              key: 'tracking',
              label: '송장',
              value: order.tracking ? (
                <>
                  {order.tracking.carrier} {order.tracking.number}
                  <CopyButton value={order.tracking.number} iconOnly label="송장 번호 복사" size="xs" />
                </>
              ) : (
                '아직 없음'
              ),
            },
          ]}
        />
      </section>

      <section className="admin-orders-detail-section" aria-labelledby={`${id}-history`}>
        <h3 id={`${id}-history`} className="admin-orders-detail-heading">
          처리 기록
        </h3>
        <Timeline
          compact
          snapIcon
          items={order.history.map((event) => ({
            id: event.id,
            start: (
              <time dateTime={new Date(event.at).toISOString()} title={dateTime(event.at)}>
                {relativeTime(event.at)}
              </time>
            ),
            end: event.text,
            box: false,
          }))}
        />
      </section>

      <form
        className="admin-orders-detail-section"
        onSubmit={(event) => {
          event.preventDefault();
          if (!note.trim()) return;
          onNote(note.trim());
          setNote('');
        }}
      >
        <label htmlFor={`${id}-note`} className="admin-orders-detail-heading">
          내부 메모
        </label>
        <Textarea
          id={`${id}-note`}
          rows={2}
          maxLength={200}
          showCount
          placeholder="고객에게는 보이지 않습니다. 예: 문앞 배송 요청 확인함"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <Button type="submit" size="sm" variant="outline" disabled={!note.trim()} className="admin-orders-note-save">
          메모 남기기
        </Button>
      </form>
    </div>
  );
}
