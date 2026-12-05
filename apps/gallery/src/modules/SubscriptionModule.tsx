import './subscription.css';
import { useId, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  DescriptionList,
  FieldsetHint,
  Icon,
  Join,
  Modal,
  Radio,
  RadioGroup,
  StepPanel,
  Textarea,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { longDate } from '../shared/time';
import { newId } from '../shared/ids';
import { notify } from '../shared/toast';

/*
 * 구독 관리 — 지금 플랜 · 다음 결제 · 결제 수단 · 혜택, 플랜 바꾸기(올리면 남은 기간 차액을 지금, 내리면 다음 결제일부터),
 * 일시 정지(1~3개월, 다시 시작), 해지(이유 → 붙잡는 혜택 → 확인 → 해지 예정, 해지 취소), 최근 결제(영수증).
 */

export interface SubscriptionPlan {
  id: string;
  name: string;
  /** 월 요금 */
  price: number;
  perks: string[];
}

export type SubscriptionStatus = 'active' | 'paused' | 'canceling';

export interface SubscriptionState {
  planId: string;
  status: SubscriptionStatus;
  nextBilling: number;
  since: number;
  card: string;
  /** 일시 정지 — 이 날 다시 시작 */
  pausedUntil?: number;
  /** 해지 예정 — 이 날까지 이용 */
  endsAt?: number;
  /** 다음 결제일부터 바뀔 플랜(내리기) */
  scheduledPlan?: string;
  /** 붙잡는 혜택으로 받은 할인 */
  discount?: { percent: number; months: number };
}

export interface SubscriptionModuleProps {
  plans?: SubscriptionPlan[];
  initial?: SubscriptionState;
  onChange?: (state: SubscriptionState) => void;
  /** 멤버십 이름 @default '네오 멤버십' */
  name?: string;
}

const DAY = 86_400_000;
const today = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
const addMonths = (at: number, months: number) => {
  const d = new Date(at);
  d.setMonth(d.getMonth() + months);
  return d.getTime();
};

const DEFAULT_PLANS: SubscriptionPlan[] = [
  { id: 'lite', name: '라이트', price: 4900, perks: ['무료 배송 월 3회', '구매 적립 1%'] },
  { id: 'standard', name: '스탠다드', price: 9900, perks: ['무료 배송 무제한', '구매 적립 3%', '매달 할인 쿠폰 2장'] },
  { id: 'premium', name: '프리미엄', price: 14900, perks: ['무료 배송 무제한 · 당일 배송', '구매 적립 5%', '매달 할인 쿠폰 4장', '반품 배송비 무료'] },
];

const defaultState = (): SubscriptionState => ({
  planId: 'standard',
  status: 'active',
  nextBilling: today() + 13 * DAY,
  since: addMonths(today(), -21),
  card: '신용카드 •••• 4242',
});

const REASONS = [
  { id: 'price', label: '가격이 부담돼요' },
  { id: 'unused', label: '요즘 잘 안 써요' },
  { id: 'other-service', label: '다른 서비스를 써요' },
  { id: 'perks', label: '혜택이 부족해요' },
  { id: 'etc', label: '기타' },
] as const;
type ReasonId = (typeof REASONS)[number]['id'];

const STATUS_LABEL: Record<SubscriptionStatus, string> = { active: '이용 중', paused: '일시 정지', canceling: '해지 예정' };
const STATUS_COLOR = { active: 'success', paused: 'warning', canceling: 'error' } as const;
interface Payment {
  id: string;
  at: number;
  amount: number;
  note?: string;
}

export function SubscriptionModule({ plans = DEFAULT_PLANS, initial, onChange, name = '네오 멤버십' }: SubscriptionModuleProps) {
  const id = useId();
  const [state, setStateRaw] = useState<SubscriptionState>(() => initial ?? defaultState());
  // 지난 결제는 그때 요금 그대로 — 지금 플랜이 바뀌어도 다시 계산하지 않는다
  const [history, setHistory] = useState<Payment[]>(() => {
    const price = plans.find((p) => p.id === state.planId)?.price ?? 0;
    return [1, 2, 3].map((n) => ({ id: `p${n}`, at: addMonths(state.nextBilling, -n), amount: price }));
  });
  const [modal, setModal] = useState<'plan' | 'pause' | 'cancel' | null>(null);
  const [busy, setBusy] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const agreeRef = useRef<HTMLInputElement>(null);

  // 플랜 바꾸기
  const [pickPlan, setPickPlan] = useState(state.planId);
  // 일시 정지
  const [pauseMonths, setPauseMonths] = useState(1);
  // 해지 흐름
  const [step, setStep] = useState(0);
  const [reason, setReason] = useState<ReasonId | ''>('');
  const [note, setNote] = useState('');
  const [reasonError, setReasonError] = useState(false);
  const [agree, setAgree] = useState(false);
  const [agreeError, setAgreeError] = useState(false);

  const plan = plans.find((p) => p.id === state.planId) ?? plans[0];
  const scheduled = plans.find((p) => p.id === state.scheduledPlan);
  const price = state.discount ? Math.round((plan.price * (100 - state.discount.percent)) / 100) : plan.price;

  const setState = (next: SubscriptionState, message: string) => {
    setStateRaw(next);
    onChange?.(next);
    announce(message);
    notify.success(message);
    // 누른 버튼이 사라질 수 있다 — 플랜 제목으로
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  const later = (fn: () => void) => {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setModal(null);
      fn();
    }, 600);
  };

  /* ---- 플랜 바꾸기 ---------------------------------------------------- */
  const target = plans.find((p) => p.id === pickPlan) ?? plan;
  const daysLeft = Math.max(1, Math.round((state.nextBilling - today()) / DAY));
  const upgrade = target.price > plan.price;
  const prorated = upgrade ? Math.round(((target.price - plan.price) * daysLeft) / 30 / 10) * 10 : 0;
  const changePlan = () => {
    if (target.id === plan.id) {
      if (state.scheduledPlan) later(() => setState({ ...state, scheduledPlan: undefined }, '예약한 플랜 변경을 취소했어요.'));
      else setModal(null);
      return;
    }
    later(() => {
      if (upgrade) setHistory((h) => [{ id: newId(), at: Date.now(), amount: prorated, note: `${target.name} 차액` }, ...h]);
      return upgrade
        ? setState({ ...state, planId: target.id, scheduledPlan: undefined }, `${target.name}로 바꿨어요. 차액 ${won(prorated)}을 결제했어요.`)
        : setState({ ...state, scheduledPlan: target.id }, `${longDate(state.nextBilling)}부터 ${target.name}로 바뀌어요.`);
    });
  };

  /* ---- 일시 정지 · 다시 시작 -------------------------------------------- */
  const pauseUntil = addMonths(today(), pauseMonths);
  const pause = () =>
    later(() =>
      setState(
        { ...state, status: 'paused', pausedUntil: pauseUntil, nextBilling: addMonths(state.nextBilling, pauseMonths) },
        `${longDate(pauseUntil)}까지 일시 정지했어요.`,
      ),
    );
  const resume = () =>
    later(() => setState({ ...state, status: 'active', pausedUntil: undefined, nextBilling: today() + 30 * DAY }, '구독을 다시 시작했어요. 혜택을 바로 쓸 수 있어요.'));

  /* ---- 해지 흐름 -------------------------------------------------------- */
  const openCancel = () => {
    setStep(0);
    setReason('');
    setNote('');
    setReasonError(false);
    setAgree(false);
    setAgreeError(false);
    setModal('cancel');
  };
  const offer =
    reason === 'price'
      ? { icon: 'badge-percent' as const, title: '3개월 동안 30% 할인해 드릴게요', text: `매달 ${won(Math.round(plan.price * 0.7))}에 지금 혜택을 그대로 쓰세요.`, accept: '할인 받기' }
      : reason === 'unused'
        ? { icon: 'pause' as const, title: '해지 대신 잠시 쉬어 가세요', text: '최대 3개월 일시 정지할 수 있어요. 그동안은 결제되지 않아요.', accept: '일시 정지하기' }
        : { icon: 'gift' as const, title: '다음 달 무료 배송 쿠폰 3장을 드릴게요', text: '한 달 더 써 보시고 결정하셔도 늦지 않아요.', accept: '쿠폰 받기' };
  const acceptOffer = () => {
    if (reason === 'unused') {
      setPauseMonths(1);
      setModal('pause');
      return;
    }
    if (reason === 'price') later(() => setState({ ...state, discount: { percent: 30, months: 3 } }, '3개월 동안 30% 할인을 적용했어요.'));
    else later(() => setState({ ...state }, '무료 배송 쿠폰 3장을 드렸어요.'));
  };
  const confirmCancel = () => {
    if (!agree) {
      setAgreeError(true);
      agreeRef.current?.focus();
      return;
    }
    later(() => setState({ ...state, status: 'canceling', endsAt: state.nextBilling, scheduledPlan: undefined }, `해지를 예약했어요. ${longDate(state.nextBilling)}까지 이용할 수 있어요.`));
  };
  const undoCancel = () => later(() => setState({ ...state, status: 'active', endsAt: undefined }, '해지를 취소했어요. 구독이 이어져요.'));

  const statusLine =
    state.status === 'paused'
      ? { label: '다시 시작', value: `${longDate(state.pausedUntil!)} (그동안 결제 없음)` }
      : state.status === 'canceling'
        ? { label: '이용 기간', value: `${longDate(state.endsAt!)}까지 · 다음 결제 없음` }
        : { label: '다음 결제', value: `${longDate(state.nextBilling)} · ${won(price)}` };
  const months = Math.max(1, Math.round((today() - state.since) / (30 * DAY)));

  return (
    <div className="subscription">
      <section className="subscription-plan" aria-labelledby={`${id}-plan`}>
        <div className="subscription-plan-head">
          <div>
            <span className="module-small">{name}</span>
            <h3 id={`${id}-plan`} ref={headingRef} tabIndex={-1} className="subscription-plan-name">
              {plan.name}
            </h3>
          </div>
          <Badge key={state.status} size="sm" variant="soft" color={STATUS_COLOR[state.status]} className="subscription-status">
            {STATUS_LABEL[state.status]}
          </Badge>
        </div>
        <p className="subscription-price">
          <strong key={price}>{won(price)}</strong>
          <span className="module-small">/ 월</span>
          {state.discount && (
            <>
              <s className="module-small">{won(plan.price)}</s>
              <Badge size="sm" color="error" variant="soft">
                {state.discount.months}개월 {state.discount.percent}% 할인
              </Badge>
            </>
          )}
        </p>
        <ul className="subscription-perks" aria-label="혜택">
          {plan.perks.map((perk) => (
            <li key={perk} data-off={state.status === 'paused' ? '' : undefined}>
              <Icon name="check" size={14} />
              {perk}
            </li>
          ))}
        </ul>
        <DescriptionList
          size="sm"
          layout="side"
          items={[
            { label: statusLine.label, value: statusLine.value },
            { label: '결제 수단', value: state.card },
            { label: '함께한 기간', value: `${longDate(state.since)}부터 · ${months}개월` },
          ]}
        />
      </section>

      {scheduled && state.status === 'active' && (
        <Alert color="info" icon={<Icon name="info" size={18} />} className="subscription-notice">
          <span>
            {longDate(state.nextBilling)}부터 <strong>{scheduled.name}</strong>({won(scheduled.price)}/월)로 바뀌어요.
          </span>
          <Button size="xs" variant="link" inline onClick={() => setState({ ...state, scheduledPlan: undefined }, '예약한 플랜 변경을 취소했어요.')}>
            변경 취소
          </Button>
        </Alert>
      )}
      {state.status === 'paused' && (
        <Alert color="warning" icon={<Icon name="pause" size={18} />} className="subscription-notice">
          일시 정지 중에는 혜택을 쓸 수 없어요. {longDate(state.pausedUntil!)}에 자동으로 다시 시작해요.
        </Alert>
      )}
      {state.status === 'canceling' && (
        <Alert color="error" icon={<Icon name="calendar" size={18} />} className="subscription-notice">
          {longDate(state.endsAt!)}까지 지금 혜택을 쓸 수 있어요. 그 뒤에는 적립과 쿠폰이 멈춰요.
        </Alert>
      )}

      <div className="subscription-actions">
        {state.status === 'canceling' ? (
          <Button size="sm" color="primary" loading={busy} onClick={undoCancel}>
            해지 취소
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={state.status === 'paused'}
              onClick={() => {
                setPickPlan(state.scheduledPlan ?? state.planId);
                setModal('plan');
              }}
            >
              플랜 바꾸기
            </Button>
            {state.status === 'paused' ? (
              <Button size="sm" color="primary" loading={busy} onClick={resume}>
                지금 다시 시작
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setModal('pause')}>
                일시 정지
              </Button>
            )}
            <Button size="sm" variant="ghost" color="error" className="subscription-cancel" onClick={openCancel}>
              해지
            </Button>
          </>
        )}
      </div>

      <section className="subscription-history" aria-labelledby={`${id}-history`}>
        <h4 id={`${id}-history`}>최근 결제</h4>
        <ul>
          {history.map((payment) => (
            <li key={payment.id}>
              <span>
                {longDate(payment.at)}
                {payment.note && <span className="module-small"> · {payment.note}</span>}
              </span>
              <span className="subscription-amount">{won(payment.amount)}</span>
              <Button size="xs" variant="ghost" onClick={() => notify.info(`${longDate(payment.at)} 영수증을 메일로 보냈어요.`)}>
                영수증
              </Button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- 플랜 바꾸기 ---- */}
      <Modal
        open={modal === 'plan'}
        onClose={() => !busy && setModal(null)}
        size="sm"
        title="플랜 바꾸기"
        footer={
          <>
            <Button variant="surface" disabled={busy} onClick={() => setModal(null)}>
              닫기
            </Button>
            <Button color="primary" loading={busy} onClick={changePlan}>
              {target.id === plan.id ? (state.scheduledPlan ? '지금 플랜 유지' : '확인') : upgrade ? `${won(prorated)} 결제하고 바꾸기` : '다음 결제일부터 바꾸기'}
            </Button>
          </>
        }
      >
        <RadioGroup label="플랜" name={`${id}-plan-pick`} value={pickPlan} onChange={(e) => setPickPlan(e.target.value)}>
          {plans.map((p) => (
            <Radio
              key={p.id}
              value={p.id}
              label={
                <span className="subscription-option">
                  {p.name} <strong>{won(p.price)}</strong>/월 {p.id === plan.id && <Badge size="sm" variant="outline">지금 플랜</Badge>}
                </span>
              }
              description={p.perks.join(' · ')}
            />
          ))}
        </RadioGroup>
        <p className="module-note subscription-change-note" aria-live="polite">
          {target.id === plan.id
            ? '지금 플랜이에요.'
            : upgrade
              ? `남은 ${daysLeft}일 몫의 차액 ${won(prorated)}을 지금 결제하고 바로 바뀌어요. 다음 결제부터 ${won(target.price)}이에요.`
              : `${longDate(state.nextBilling)} 결제부터 ${won(target.price)}으로 바뀌어요. 그때까지는 지금 혜택을 그대로 써요.`}
        </p>
      </Modal>

      {/* ---- 일시 정지 ---- */}
      <Modal
        open={modal === 'pause'}
        onClose={() => !busy && setModal(null)}
        size="sm"
        title="얼마나 쉬어 갈까요?"
        footer={
          <>
            <Button variant="surface" disabled={busy} onClick={() => setModal(null)}>
              닫기
            </Button>
            <Button color="primary" loading={busy} onClick={pause}>
              {pauseMonths}개월 일시 정지
            </Button>
          </>
        }
      >
        <div className="subscription-pause">
          <Join segmented role="group" aria-label="정지 기간">
            {[1, 2, 3].map((m) => (
              <Button key={m} size="sm" aria-pressed={pauseMonths === m} onClick={() => setPauseMonths(m)}>
                {m}개월
              </Button>
            ))}
          </Join>
          <p className="module-muted">
            {longDate(pauseUntil)}에 다시 시작하고, 다음 결제는 {longDate(addMonths(state.nextBilling, pauseMonths))}로 미뤄져요. 쉬는 동안에는 혜택을 쓸 수 없어요.
          </p>
        </div>
      </Modal>

      {/* ---- 해지: 이유 → 혜택 → 확인 ---- */}
      <Modal open={modal === 'cancel'} onClose={() => !busy && setModal(null)} size="sm" title="구독 해지">
        <StepPanel step={step}>
          {step === 0 && (
            <div className="subscription-step">
              <h3 className="subscription-step-title">해지하시는 이유를 알려 주세요</h3>
              <RadioGroup
                label="해지 이유"
                name={`${id}-reason`}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value as ReasonId);
                  setReasonError(false);
                }}
                error={reasonError ? '이유를 하나 골라 주세요.' : undefined}
              >
                {REASONS.map((r) => (
                  <Radio key={r.id} value={r.id} label={r.label} variant="chip" />
                ))}
              </RadioGroup>
              {reason === 'etc' && (
                <Textarea aria-label="기타 이유" rows={2} maxLength={200} showCount placeholder="불편했던 점을 알려 주시면 고쳐 볼게요." value={note} onChange={(e) => setNote(e.target.value)} />
              )}
              <div className="subscription-step-actions">
                <Button variant="surface" onClick={() => setModal(null)}>
                  계속 쓸게요
                </Button>
                <Button
                  color="primary"
                  onClick={() => {
                    if (!reason) {
                      setReasonError(true);
                      document.querySelector<HTMLInputElement>(`input[name="${id}-reason"]`)?.focus();
                      return;
                    }
                    setStep(1);
                  }}
                >
                  다음
                </Button>
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="subscription-step">
              <span className="subscription-offer-icon" aria-hidden="true">
                <Icon name={offer.icon} size={26} />
              </span>
              <h3 className="subscription-step-title">{offer.title}</h3>
              <p className="module-muted">{offer.text}</p>
              <div className="subscription-step-actions">
                <Button variant="surface" onClick={() => setStep(2)}>
                  그래도 해지할게요
                </Button>
                <Button color="primary" loading={busy} onClick={acceptOffer}>
                  {offer.accept}
                </Button>
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="subscription-step">
              <h3 className="subscription-step-title">정말 해지할까요?</h3>
              <ul className="subscription-lose">
                <li>{longDate(state.nextBilling)}까지는 지금처럼 쓸 수 있어요.</li>
                <li>그 뒤에는 무료 배송 · 적립 · 쿠폰이 멈춰요.</li>
                <li>남은 쿠폰은 {longDate(state.nextBilling)}에 사라져요.</li>
              </ul>
              <Checkbox
                ref={agreeRef}
                label="위 내용을 확인했어요"
                checked={agree}
                onChange={(e) => {
                  setAgree(e.target.checked);
                  setAgreeError(false);
                }}
                aria-invalid={agreeError || undefined}
                aria-describedby={agreeError ? `${id}-agree-error` : undefined}
              />
              {agreeError && (
                <FieldsetHint id={`${id}-agree-error`} color="error" icon>
                  확인란을 체크해 주세요.
                </FieldsetHint>
              )}
              <div className="subscription-step-actions">
                <Button variant="surface" disabled={busy} onClick={() => setStep(1)}>
                  이전
                </Button>
                <Button color="error" loading={busy} onClick={confirmCancel}>
                  해지하기
                </Button>
              </div>
            </div>
          )}
        </StepPanel>
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
