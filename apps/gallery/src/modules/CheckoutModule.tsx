import './checkout.css';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { won } from '../shared/format';
import {
  Alert,
  Button,
  Checkbox,
  DescriptionList,
  Fieldset,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Radio,
  RadioGroup,
  Select,
  SlidingNumber,
  StepPanel,
  Steps,
  Validator,
  type IconName,
} from '@neowave/core';

export interface CheckoutItem {
  id: string;
  name: string;
  /** 옵션·수량 한 줄 */
  detail?: string;
  price: number;
  /** @default 'package' */
  icon?: IconName;
}

export interface CheckoutShippingOption {
  id: string;
  label: string;
  fee: number;
}

export type CheckoutPaymentMethod = 'card' | 'transfer' | 'easy';

export interface CheckoutAddress {
  name: string;
  phone: string;
  address: string;
  detail: string;
  /** 배송 방법(shippingOptions의 id) */
  method: string;
  /** 요청사항 */
  note: string;
}

export interface CheckoutOrder {
  orderId: string;
  items: CheckoutItem[];
  /** 배송이 없는 주문(shipping={false})이면 null */
  address: CheckoutAddress | null;
  payment: CheckoutPaymentMethod;
  /** 카드 결제일 때 끝 네 자리와 할부 개월(0 = 일시불) */
  card?: { last4: string; months: number };
  coupon: string | null;
  subtotal: number;
  discount: number;
  fee: number;
  total: number;
}

export interface CheckoutModuleProps {
  /** 주문 상품 */
  items?: CheckoutItem[];
  /**
   * 배송 단계가 있는 주문. false면 강의·서비스 같은 디지털 상품 — 결제 → 확인 두 단계, 배송비 줄이 없다
   * @default true
   */
  shipping?: boolean;
  /** 상품 합계 줄 이름 @default '상품 금액' */
  subtotalLabel?: string;
  /** 완료 화면 제목 @default '주문이 완료되었습니다' */
  doneTitle?: string;
  /** 완료 화면의 동작. 없으면 '처음으로' */
  doneActions?: ReactNode;
  /** 배송 방법 — 첫 항목이 기본 */
  shippingOptions?: CheckoutShippingOption[];
  /** 배송지 처음 값 */
  address?: Partial<CheckoutAddress>;
  /** 요청사항 고르기 */
  deliveryNotes?: string[];
  /**
   * 보일 결제 방법(순서대로)
   * @default ['card', 'transfer', 'easy']
   */
  paymentMethods?: CheckoutPaymentMethod[];
  /** 쿠폰 코드 → 할인율(0–1). 빈 객체면 쿠폰 칸을 숨긴다 */
  coupons?: Record<string, number>;
  /** 쿠폰 칸 placeholder 괄호 속 예시(데모 코드). 빈 문자열이면 괄호 없이 */
  couponHint?: string;
  /** 결제를 마쳤을 때 — 주문 내용과 주문 번호 */
  onComplete?: (order: CheckoutOrder) => void;
}

const DEFAULT_ITEMS: CheckoutItem[] = [
  { id: 'lamp', name: '데스크 램프', detail: '샌드 · 1개', price: 59000 },
  { id: 'mat', name: '울 데스크 매트', detail: '차콜 · 1개', price: 34000 },
];
const DEFAULT_SHIPPING: CheckoutShippingOption[] = [
  { id: 'standard', label: '일반 배송 (2~3일)', fee: 0 },
  { id: 'express', label: '빠른 배송 (내일 도착)', fee: 3000 },
];
const DEFAULT_ADDRESS: CheckoutAddress = {
  name: '김서준',
  phone: '010-2468-1357',
  address: '서울시 성동구 성수이로 113',
  detail: '',
  method: 'standard',
  note: '문 앞에 놓아 주세요',
};
const DEFAULT_NOTES = ['문 앞에 놓아 주세요', '경비실에 맡겨 주세요', '배송 전에 연락해 주세요'];
const DEFAULT_COUPONS: Record<string, number> = { NEOWAVE10: 0.1 };
/** SlidingNumber가 받는 서식(합계가 자리마다 굴러간다) — 글자는 shared won과 같다 */
const WON_FORMAT = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;

const PAY_LABEL: Record<CheckoutPaymentMethod, string> = { card: '신용·체크카드', transfer: '계좌이체', easy: '간편결제' };
const ALL_PAYMENTS: CheckoutPaymentMethod[] = ['card', 'transfer', 'easy'];

/** 1234567812345678 → 1234-5678-1234-5678 */
const formatCard = (value: string) =>
  value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1-');

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

/** 배송 → 결제 → 확인 → 완료. 기본값은 데모(상품 2개, 쿠폰 NEOWAVE10) */
export function CheckoutModule({
  items = DEFAULT_ITEMS,
  shipping: hasShipping = true,
  subtotalLabel = '상품 금액',
  doneTitle = '주문이 완료되었습니다',
  doneActions,
  shippingOptions = DEFAULT_SHIPPING,
  address: initialAddress,
  deliveryNotes = DEFAULT_NOTES,
  paymentMethods = ALL_PAYMENTS,
  coupons = DEFAULT_COUPONS,
  couponHint = 'NEOWAVE10',
  onComplete,
}: CheckoutModuleProps = {}) {
  const id = useId();
  // 단계 번호는 배송(0) · 결제(1) · 확인(2) 그대로 두고, 배송이 없으면 결제부터 시작한다
  const firstStep = hasShipping ? 0 : 1;
  const [step, setStep] = useState(firstStep);
  const [done, setDone] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [ship, setShip] = useState<CheckoutAddress>(() => ({
    ...DEFAULT_ADDRESS,
    method: shippingOptions[0]?.id ?? DEFAULT_ADDRESS.method,
    note: deliveryNotes[0] ?? '',
    ...initialAddress,
  }));
  const [pay, setPay] = useState<CheckoutPaymentMethod>(paymentMethods[0] ?? 'card');
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', plan: '0' });
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');
  const [agree, setAgree] = useState(false);

  const hasCoupons = Object.keys(coupons).length > 0;
  const shipping = shippingOptions.find((option) => option.id === ship.method) ?? shippingOptions[0] ?? DEFAULT_SHIPPING[0];
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const discount = coupon ? Math.round(subtotal * (coupons[coupon] ?? 0)) : 0;
  const fee = hasShipping ? shipping.fee : 0;
  const total = subtotal - discount + fee;

  // 단계가 바뀌면 StepPanel이 새 단계 제목으로 포커스를 옮겨 스크린리더가 알게 한다
  const go = setStep;

  /** 브라우저 말풍선 대신 Validator 힌트로 보이고, 처음 틀린 칸으로 간다 */
  const formProps = (onValid: () => void) => ({
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      onValid();
    },
    onInvalidCapture: (event: FormEvent) => {
      event.preventDefault();
      const form = (event.target as HTMLElement).closest('form');
      const firstInvalid = form?.querySelector<HTMLElement>(':invalid:not(fieldset)');
      if (firstInvalid && event.target === firstInvalid) firstInvalid.focus();
    },
  });

  const reset = () => {
    setStep(firstStep);
    setDone(null);
    setAgree(false);
    setCard({ number: '', expiry: '', cvc: '', plan: '0' });
    setCoupon(null);
    setCouponInput('');
  };

  if (done) {
    return (
      <div className="checkout-done" role="status">
        <span className="checkout-done-icon">
          <Icon name="circle-check-big" size={32} />
        </span>
        <strong>{doneTitle}</strong>
        <span className="module-muted">
          주문번호 {done} · {won(total)}
        </span>
        {hasShipping && (
          <span className="module-small">
            {shipping.label} · {ship.address}
          </span>
        )}
        {doneActions ?? (
          <Button size="sm" variant="surface" onClick={reset}>
            처음으로
          </Button>
        )}
      </div>
    );
  }

  const panel = (title: string, body: ReactNode) => (
    <div className="checkout-panel">
      <h3 className="checkout-title">
        {title}
      </h3>
      {body}
    </div>
  );

  return (
    <div className="checkout">
      <Steps className="module-fill" steps={hasShipping ? ['배송', '결제', '확인'] : ['결제', '확인']} currentStep={step - firstStep} />
      <div className="checkout-layout">
        <StepPanel step={step} className="checkout-main">
          {step === 0 &&
            panel(
              '배송지',
              <form className="module-form" {...formProps(() => go(1))}>
                <Fieldset>
                  <div className="module-inline-fields">
                    <div className="module-field">
                      <Label htmlFor={`${id}-name`} required>
                        받는 분
                      </Label>
                      <Validator hint="이름을 두 글자 이상 입력해 주세요.">
                        <Input id={`${id}-name`} required minLength={2} autoComplete="name" value={ship.name} onChange={(e) => setShip({ ...ship, name: e.target.value })} />
                      </Validator>
                    </div>
                    <div className="module-field">
                      <Label htmlFor={`${id}-phone`} required>
                        연락처
                      </Label>
                      <Validator hint="010-1234-5678 형식으로 입력해 주세요.">
                        <Input
                          id={`${id}-phone`}
                          type="tel"
                          required
                          pattern="01[0-9]-?[0-9]{3,4}-?[0-9]{4}"
                          autoComplete="tel"
                          value={ship.phone}
                          onChange={(e) => setShip({ ...ship, phone: e.target.value })}
                        />
                      </Validator>
                    </div>
                  </div>
                  <Label htmlFor={`${id}-address`} required>
                    주소
                  </Label>
                  <Validator hint="배송받을 주소를 입력해 주세요.">
                    <Input id={`${id}-address`} required autoComplete="street-address" value={ship.address} onChange={(e) => setShip({ ...ship, address: e.target.value })} />
                  </Validator>
                  <Input aria-label="상세 주소" placeholder="상세 주소 (선택)" value={ship.detail} onChange={(e) => setShip({ ...ship, detail: e.target.value })} />
                  <div className="module-inline-fields checkout-select-row">
                    <div className="module-field">
                      <Label htmlFor={`${id}-method`}>배송 방법</Label>
                      <Select
                        id={`${id}-method`}
                        value={ship.method}
                        onChange={(e) => setShip({ ...ship, method: e.target.value })}
                        options={shippingOptions.map((option) => ({
                          value: option.id,
                          label: `${option.label}${option.fee ? ` +${won(option.fee)}` : ' 무료'}`,
                        }))}
                      />
                    </div>
                    <div className="module-field">
                      <Label htmlFor={`${id}-note`}>요청사항</Label>
                      <Select
                        id={`${id}-note`}
                        value={ship.note}
                        onChange={(e) => setShip({ ...ship, note: e.target.value })}
                        options={deliveryNotes.map((v) => ({ value: v, label: v }))}
                      />
                    </div>
                  </div>
                </Fieldset>
                <div className="checkout-actions">
                  <span />
                  <Button type="submit" color="primary" rightIcon={<Icon name="arrow-right" size={16} />}>
                    결제 수단 선택
                  </Button>
                </div>
              </form>,
            )}

          {step === 1 &&
            panel(
              '결제 수단',
              <form className="module-form" {...formProps(() => go(2))}>
                <RadioGroup label="결제 방법" name={`${id}-pay`} value={pay} onChange={(e) => setPay(e.target.value as CheckoutPaymentMethod)} inline>
                  {paymentMethods.map((value) => (
                    <Radio key={value} value={value} label={PAY_LABEL[value]} />
                  ))}
                </RadioGroup>
                {pay === 'card' ? (
                  <Fieldset hint="데모입니다. 실제 카드 번호를 입력하지 마세요. 형식만 확인합니다.">
                    <Label htmlFor={`${id}-card`} required>
                      카드 번호
                    </Label>
                    <Validator hint="카드 번호 16자리를 입력해 주세요.">
                      <Input
                        id={`${id}-card`}
                        inputMode="numeric"
                        required
                        pattern="\d{4}-\d{4}-\d{4}-\d{4}"
                        placeholder="0000-0000-0000-0000"
                        autoComplete="off"
                        value={card.number}
                        onChange={(e) => setCard({ ...card, number: formatCard(e.target.value) })}
                        leftIcon={<Icon name="credit-card" size={16} />}
                      />
                    </Validator>
                    <div className="module-inline-fields">
                      <div className="module-field">
                        <Label htmlFor={`${id}-exp`} required>
                          유효기간
                        </Label>
                        <Validator hint="MM/YY 형식">
                          <Input
                            id={`${id}-exp`}
                            inputMode="numeric"
                            required
                            pattern="(0[1-9]|1[0-2])/\d{2}"
                            placeholder="MM/YY"
                            autoComplete="off"
                            value={card.expiry}
                            onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
                          />
                        </Validator>
                      </div>
                      <div className="module-field">
                        <Label htmlFor={`${id}-cvc`} required>
                          CVC
                        </Label>
                        <Validator hint="숫자 3자리">
                          <Input
                            id={`${id}-cvc`}
                            inputMode="numeric"
                            required
                            pattern="\d{3}"
                            maxLength={3}
                            placeholder="000"
                            autoComplete="off"
                            value={card.cvc}
                            onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '') })}
                          />
                        </Validator>
                      </div>
                      <div className="module-field">
                        <Label htmlFor={`${id}-plan`}>할부</Label>
                        <Select
                          id={`${id}-plan`}
                          value={card.plan}
                          onChange={(e) => setCard({ ...card, plan: e.target.value })}
                          options={[
                            { value: '0', label: '일시불' },
                            { value: '3', label: '3개월 무이자' },
                            { value: '6', label: '6개월' },
                          ]}
                        />
                      </div>
                    </div>
                  </Fieldset>
                ) : (
                  <Alert
                    color="info"
                    description={
                      pay === 'transfer'
                        ? '주문 후 안내되는 가상계좌로 24시간 안에 입금해 주세요.'
                        : '다음 단계에서 결제하기를 누르면 간편결제 창이 열립니다.'
                    }
                  />
                )}
                <div className="checkout-actions">
                  {hasShipping && (
                    <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => go(0)}>
                      배송지
                    </Button>
                  )}
                  <Button type="submit" color="primary" rightIcon={<Icon name="arrow-right" size={16} />}>
                    주문 확인
                  </Button>
                </div>
              </form>,
            )}

          {step === 2 &&
            panel(
              '주문 확인',
              <form
                className="module-form"
                {...formProps(() => {
                  setPaying(true);
                  window.setTimeout(() => {
                    const orderId = `NW-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 89999))}`;
                    setPaying(false);
                    setDone(orderId);
                    onComplete?.({
                      orderId,
                      items,
                      address: hasShipping ? ship : null,
                      payment: pay,
                      card: pay === 'card' ? { last4: card.number.replace(/\D/g, '').slice(-4), months: Number(card.plan) } : undefined,
                      coupon,
                      subtotal,
                      discount,
                      fee,
                      total,
                    });
                  }, 1200);
                })}
              >
                <DescriptionList
                  className="checkout-review"
                  divided
                  items={[
                    ...(hasShipping
                      ? [
                    {
                      key: 'ship',
                      label: '배송지',
                      value: (
                        <span className="checkout-review-value">
                          <span>
                            {ship.name} · {ship.phone}
                            <br />
                            {ship.address} {ship.detail}
                            <br />
                            <span className="module-small">
                              {shipping.label} · {ship.note}
                            </span>
                          </span>
                          <Button size="xs" variant="ghost" aria-label="배송지 변경" onClick={() => go(0)}>
                            변경
                          </Button>
                        </span>
                      ),
                    },
                        ]
                      : []),
                    {
                      key: 'pay',
                      label: '결제',
                      value: (
                        <span className="checkout-review-value">
                          <span>
                            {PAY_LABEL[pay]}
                            {pay === 'card' && card.number && ` · ****-${card.number.slice(-4)}`}
                            {pay === 'card' && card.plan !== '0' && ` · ${card.plan}개월`}
                          </span>
                          <Button size="xs" variant="ghost" aria-label="결제 수단 변경" onClick={() => go(1)}>
                            변경
                          </Button>
                        </span>
                      ),
                    },
                  ]}
                />
                <Validator hint="결제를 진행하려면 동의가 필요합니다.">
                  <Checkbox required label="주문 내용을 확인했으며 결제에 동의합니다" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                </Validator>
                <div className="checkout-actions">
                  <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => go(1)}>
                    결제 수단
                  </Button>
                  <Button type="submit" color="primary" loading={paying}>
                    {won(total)} 결제하기
                  </Button>
                </div>
              </form>,
            )}
        </StepPanel>

        <aside className="checkout-summary" aria-label="주문 요약">
          <h3 className="checkout-title">주문 요약</h3>
          <ul className="checkout-items">
            {items.map((item) => (
              <li key={item.id}>
                <span className="checkout-item-icon">
                  <Icon name={item.icon ?? 'package'} size={18} />
                </span>
                <span className="checkout-item-text">
                  <strong>{item.name}</strong>
                  <span className="module-small">{item.detail}</span>
                </span>
                <span>{won(item.price)}</span>
              </li>
            ))}
          </ul>
          {hasCoupons && (
            <>
              <form
                className="checkout-coupon"
                onSubmit={(event) => {
                  event.preventDefault();
                  const entered = couponInput.trim().toUpperCase();
                  if (Object.prototype.hasOwnProperty.call(coupons, entered)) {
                    setCoupon(entered);
                    setCouponError('');
                  } else {
                    setCouponError('사용할 수 없는 쿠폰입니다.');
                  }
                }}
              >
                <Input
                  size="sm"
                  aria-label="쿠폰 코드"
                  placeholder={couponHint ? `쿠폰 코드 (${couponHint})` : '쿠폰 코드'}
                  value={couponInput}
                  disabled={!!coupon}
                  aria-invalid={couponError ? true : undefined}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    setCouponError('');
                  }}
                />
                {coupon ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    type="button"
                    onClick={() => {
                      setCoupon(null);
                      setCouponInput('');
                    }}
                  >
                    취소
                  </Button>
                ) : (
                  <Button size="sm" variant="surface" type="submit">
                    적용
                  </Button>
                )}
              </form>
              <FieldsetHint key={couponError} color="error" className="checkout-coupon-error" role="alert">
                {couponError}
              </FieldsetHint>
            </>
          )}
          <DescriptionList
            className="checkout-totals"
            layout="row"
            items={[
              { key: 'subtotal', label: subtotalLabel, value: won(subtotal) },
              ...(discount ? [{ key: 'discount', label: '쿠폰 할인', value: `−${won(discount)}` }] : []),
              ...(hasShipping ? [{ key: 'fee', label: '배송비', value: fee ? won(fee) : '무료' }] : []),
              {
                key: 'total',
                label: '결제 금액',
                value: <SlidingNumber value={total} locale="ko-KR" format={WON_FORMAT} />,
                emphasis: true,
              },
            ]}
          />
        </aside>
      </div>
    </div>
  );
}
