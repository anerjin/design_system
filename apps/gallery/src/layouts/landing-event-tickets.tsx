import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  CopyButton,
  DescriptionList,
  Fieldset,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Modal,
  NumberInput,
  Progress,
  Radio,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { emailError } from '../shared/validate';
import { notify } from '../shared/toast';
import { TIERS, type Tier } from './landing-event-data';
import { FakeQr } from './fake-qr';

/* 행사 랜딩의 티켓: 종류 고르기 → 수량 → 합계 → 구매 창(구매자 검사 → 결제 중 → 티켓 발급). 서버로 보내지 않는다. */

const MAX_PER_ORDER = 10;
const TEAM_MAX = 30;

type Order = { code: string; tier: Tier; qty: number; total: number; email: string };
type Phase = 'form' | 'paying' | 'done';

const orderCode = () => `F27-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

export function EventTickets() {
  const uid = useId();
  const [seats, setSeats] = useState<Record<string, number>>(() =>
    Object.fromEntries(TIERS.map((tier) => [tier.id, tier.seats])),
  );
  const [tierId, setTierId] = useState('early');
  const [qty, setQty] = useState(1);
  const [checkout, setCheckout] = useState(false);
  const [phase, setPhase] = useState<Phase>('form');
  const [buyer, setBuyer] = useState({ name: '', email: '' });
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [order, setOrder] = useState<Order | null>(null);
  const [message, announce] = useAnnouncer();
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const tier = TIERS.find((item) => item.id === tierId)!;
  const left = seats[tier.id];
  const min = tier.min ?? 1;
  const max = Math.max(min, Math.min(tier.min ? TEAM_MAX : MAX_PER_ORDER, left));
  const regular = TIERS.find((item) => item.id === 'regular')!.price;
  const total = tier.price * qty;
  const saving = (regular - tier.price) * qty;
  const notEnough = qty > left;

  const choose = (next: Tier) => {
    setTierId(next.id);
    const nextMin = next.min ?? 1;
    setQty((current) => Math.max(nextMin, Math.min(current, next.min ? TEAM_MAX : MAX_PER_ORDER)));
    announce(`${next.name} ${won(next.price)}${next.min ? `, ${next.min}명부터` : ''}`);
  };

  const closeCheckout = () => {
    window.clearTimeout(timer.current);
    setCheckout(false);
    if (phase !== 'done') setPhase('form');
  };

  const pay = (event: FormEvent) => {
    event.preventDefault();
    const next = {
      name: buyer.name.trim().length < 2 ? '이름을 두 글자 이상 입력해 주세요.' : undefined,
      email: emailError(buyer.email) || undefined,
    };
    setErrors(next);
    if (next.name || next.email) {
      (next.name ? nameRef : emailRef).current?.focus();
      return;
    }
    setPhase('paying');
    timer.current = window.setTimeout(() => {
      setSeats((current) => ({ ...current, [tier.id]: current[tier.id] - qty }));
      setOrder({ code: orderCode(), tier, qty, total, email: buyer.email.trim() });
      setPhase('done');
    }, 1200);
  };

  return (
    <div className="landing-event-tickets">
      <fieldset className="landing-event-tiers">
        <legend className="nw-sr-only">티켓 종류</legend>
        {TIERS.map((item) => {
          const remaining = seats[item.id];
          const soldOut = remaining === 0;
          return (
            <Card
              key={item.id}
              variant={soldOut ? 'dash' : 'normal'}
              selected={tierId === item.id}
              className="landing-event-tier"
              data-sold-out={soldOut || undefined}
              data-reveal
            >
              {/* 카드 전체가 라디오의 라벨. 매진 카드의 대기 신청 버튼은 라벨 밖에 둔다 */}
              <label className="landing-event-tier-choice">
              <span className="landing-event-tier-head">
                <Radio
                  name={`${uid}-tier`}
                  value={item.id}
                  checked={tierId === item.id}
                  disabled={soldOut}
                  onChange={() => choose(item)}
                  data-card-focus=""
                  aria-describedby={`${uid}-${item.id}-seats`}
                />
                <span className="landing-event-tier-name">{item.name}</span>
                {item.note && (
                  <Badge color="warning" variant="soft">
                    {item.note}
                  </Badge>
                )}
                {soldOut && (
                  <Badge variant="solid">
                    매진
                  </Badge>
                )}
              </span>
              <span className="landing-event-tier-price">
                {won(item.price)}
                {item.min && <small> / 1인</small>}
              </span>
              <ul className="landing-event-tier-perks">
                {item.perks.map((perk) => (
                  <li key={perk}>
                    <Icon name="check" size={14} />
                    {perk}
                  </li>
                ))}
              </ul>
              <span className="landing-event-tier-seats" id={`${uid}-${item.id}-seats`}>
                <Progress
                  size="xs"
                  value={item.total - remaining}
                  max={item.total}
                  color={soldOut ? undefined : remaining < 50 ? 'warning' : undefined}
                  aria-label={`${item.name} 판매율`}
                />
                {soldOut ? '모두 판매됐어요' : `${remaining}석 남음`}
              </span>
              </label>
              {soldOut && (
                <Button
                  size="xs"
                  variant="outline"
                  className="landing-event-tier-wait"
                  onClick={() => notify.info('빈 자리가 생기면 메일로 알려 드릴게요.', { autoClose: 3200 })}
                >
                  대기 신청
                </Button>
              )}
            </Card>
          );
        })}
      </fieldset>

      <aside className="landing-event-summary" aria-label="주문 요약" data-reveal>
        <p className="landing-event-summary-title">{tier.name}</p>
        <div className="landing-event-summary-qty">
          <Label htmlFor={`${uid}-qty`}>인원</Label>
          <NumberInput
            id={`${uid}-qty`}
            size="sm"
            min={min}
            max={max}
            value={qty}
            onChange={(value) => setQty(value)}
            decrementLabel="한 명 줄이기"
            incrementLabel="한 명 늘리기"
          />
        </div>
        {notEnough && (
          <FieldsetHint color="error" icon>
            남은 좌석은 {left}석이에요. 인원을 줄여 주세요.
          </FieldsetHint>
        )}
        <DescriptionList
          layout="side"
          divided
          size="sm"
          items={[
            { label: `${won(tier.price)} × ${qty}명`, value: won(tier.price * qty) },
            ...(saving > 0 ? [{ label: '일반가 대비', value: `−${won(saving)}` }] : []),
            { label: '합계', value: won(total), emphasis: true },
          ]}
        />
        <Button
          color="primary"
          size="lg"
          block
          aria-haspopup="dialog"
          disabled={notEnough || left === 0}
          onClick={() => {
            setOrder(null);
            setPhase('form');
            setCheckout(true);
          }}
        >
          {won(total)} 결제하기
        </Button>
        <p className="landing-event-summary-note">행사 14일 전까지 전액 환불돼요.</p>
      </aside>
      <LiveRegion message={message} />

      <Modal
        open={checkout}
        size="sm"
        title={phase === 'done' ? '티켓이 발급됐어요' : '티켓 구매'}
        onClose={closeCheckout}
        onOpen={() => requestAnimationFrame(() => nameRef.current?.focus())}
      >
        {phase === 'done' && order ? (
          <div className="landing-event-issued" role="status">
            <div className="landing-event-ticket">
              <div className="landing-event-ticket-main">
                <span className="landing-event-ticket-brand">FORM 27</span>
                <strong>{order.tier.name}</strong>
                <span>
                  3월 18–19일 · 성수 아트홀 · {order.qty}명
                </span>
              </div>
              <FakeQr seed={order.code} className="landing-event-ticket-qr" />
            </div>
            <p>
              <strong>{order.email}</strong>로 티켓과 영수증을 보냈어요. 입장할 때 QR을 보여 주세요.
            </p>
            <span className="landing-event-issued-code">
              주문 번호
              <CopyButton value={order.code} showValue feedback="bubble" size="xs" variant="surface" />
            </span>
            <Button variant="surface" onClick={closeCheckout}>
              닫기
            </Button>
          </div>
        ) : (
          <form className="landing-event-checkout" noValidate onSubmit={pay}>
            <DescriptionList
              layout="side"
              divided
              size="sm"
              items={[
                { label: '티켓', value: `${tier.name} × ${qty}명` },
                { label: '결제 금액', value: won(total), emphasis: true },
              ]}
            />
            <Fieldset disabled={phase === 'paying'} className="landing-event-checkout-fields">
              <div className="landing-event-field">
                <Label htmlFor={`${uid}-buyer`} required>
                  구매자 이름
                </Label>
                <Input
                  ref={nameRef}
                  id={`${uid}-buyer`}
                  autoComplete="name"
                  value={buyer.name}
                  color={errors.name ? 'error' : undefined}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? `${uid}-buyer-hint` : undefined}
                  onChange={(event) => {
                    setBuyer({ ...buyer, name: event.target.value });
                    setErrors({ ...errors, name: undefined });
                  }}
                />
                {errors.name && (
                  <FieldsetHint id={`${uid}-buyer-hint`} color="error" icon>
                    {errors.name}
                  </FieldsetHint>
                )}
              </div>
              <div className="landing-event-field">
                <Label htmlFor={`${uid}-mail`} required>
                  티켓 받을 이메일
                </Label>
                <Input
                  ref={emailRef}
                  id={`${uid}-mail`}
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={buyer.email}
                  color={errors.email ? 'error' : undefined}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? `${uid}-mail-hint` : undefined}
                  onChange={(event) => {
                    setBuyer({ ...buyer, email: event.target.value });
                    setErrors({ ...errors, email: undefined });
                  }}
                />
                {errors.email && (
                  <FieldsetHint id={`${uid}-mail-hint`} color="error" icon>
                    {errors.email}
                  </FieldsetHint>
                )}
              </div>
            </Fieldset>
            <div className="landing-event-checkout-actions">
              <Button type="button" variant="surface" onClick={closeCheckout}>
                취소
              </Button>
              <Button type="submit" color="primary" loading={phase === 'paying'}>
                {phase === 'paying' ? '결제하는 중' : `${won(total)} 결제`}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
