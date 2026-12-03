import './pricing.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  Badge,
  Button,
  Card,
  Collapse,
  Icon,
  Range,
  Shine,
  SlidingNumber,
  Table,
  Tilt,
  Toggle,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

type PlanId = 'free' | 'pro' | 'team';
const plans: {
  id: PlanId;
  name: string;
  summary: string;
  monthly: number; // per month (per seat for Team)
  features: { label: string; included: boolean }[];
}[] = [
  {
    id: 'free',
    name: 'Free',
    summary: '개인 프로젝트를 가볍게 시작할 때',
    monthly: 0,
    features: [
      { label: '프로젝트 3개', included: true },
      { label: '저장 공간 2GB', included: true },
      { label: '기본 컴포넌트 62종', included: true },
      { label: '버전 기록', included: false },
      { label: '팀 협업', included: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    summary: '혼자서 제품을 만들고 운영할 때',
    monthly: 19000,
    features: [
      { label: '프로젝트 무제한', included: true },
      { label: '저장 공간 100GB', included: true },
      { label: '효과 포함 컴포넌트 72종', included: true },
      { label: '버전 기록 30일', included: true },
      { label: '팀 협업', included: false },
    ],
  },
  {
    id: 'team',
    name: 'Team',
    summary: '여러 명이 함께 디자인 시스템을 쓸 때',
    monthly: 15000,
    features: [
      { label: 'Pro의 모든 기능', included: true },
      { label: '저장 공간 1TB 공유', included: true },
      { label: '역할·권한 관리, SSO', included: true },
      { label: '버전 기록 무제한', included: true },
      { label: '20석부터 전담 매니저', included: true },
    ],
  },
];
const order: PlanId[] = ['free', 'pro', 'team'];
const comparison = [
  { feature: '프로젝트', free: '3개', pro: '무제한', team: '무제한' },
  { feature: '저장 공간', free: '2GB', pro: '100GB', team: '1TB 공유' },
  { feature: '컴포넌트', free: '62종', pro: '72종', team: '72종' },
  { feature: '버전 기록', free: false, pro: '30일', team: '무제한' },
  { feature: '역할·권한 관리', free: false, pro: false, team: true },
  { feature: 'SSO (SAML)', free: false, pro: false, team: true },
  { feature: '지원', free: '커뮤니티', pro: '이메일 24시간', team: '전담 매니저' },
];
type Row = (typeof comparison)[number];
const won = (value: number) => value.toLocaleString('ko-KR');
const SEAT_MIN = 2;
const SEAT_MAX = 50;
const VOLUME = 20; // seats from which Team gets 10% off

/* ---- Module ---------------------------------------------------------- */

export function PricingModule() {
  const uid = useId();
  const timer = useRef(0);
  const [yearly, setYearly] = useState(false);
  const [seats, setSeats] = useState(5);
  const [current, setCurrent] = useState<PlanId>('free');
  const [pending, setPending] = useState<PlanId | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const volume = seats >= VOLUME;
  /** Undiscounted monthly total (Team = seats × seat price, 10% off from 20 seats) */
  const monthlyTotal = (id: PlanId) => {
    const plan = plans.find((item) => item.id === id)!;
    return id === 'team' ? Math.round(plan.monthly * seats * (volume ? 0.9 : 1)) : plan.monthly;
  };
  /** Yearly = 10 months billed once ("2개월 무료"); the card shows the per-month equivalent */
  const perMonth = (id: PlanId) => (yearly ? Math.round((monthlyTotal(id) * 10) / 12) : monthlyTotal(id));
  const billed = (id: PlanId) => (yearly ? monthlyTotal(id) * 10 : monthlyTotal(id));

  const choose = (id: PlanId) => {
    setPending(id);
    setMessage('');
    timer.current = window.setTimeout(() => {
      setPending(null);
      setCurrent(id);
      const plan = plans.find((item) => item.id === id)!;
      setMessage(
        id === 'free'
          ? 'Free 플랜으로 변경했습니다. 다음 결제일부터 요금이 청구되지 않습니다.'
          : `${plan.name} 플랜을 시작했습니다${id === 'team' ? ` (${seats}석)` : ''} · ${
              yearly ? '연' : '월'
            } ₩${won(billed(id))} 결제 예정`,
      );
    }, 900);
  };

  return (
    <div className="pricing">
      <div className="pricing-billing">
        <div className="pricing-switch">
          <label htmlFor={`${uid}-yearly`} className="pricing-period" data-active={!yearly || undefined}>
            월간
          </label>
          <Toggle
            id={`${uid}-yearly`}
            color="primary"
            checked={yearly}
            aria-label="연간 결제"
            onChange={(event) => setYearly(event.target.checked)}
          />
          <label htmlFor={`${uid}-yearly`} className="pricing-period" data-active={yearly || undefined}>
            연간
          </label>
          <Badge
            color="success"
            variant="soft"
            size="sm"
            className="pricing-save"
            data-visible={yearly || undefined}
            aria-hidden={!yearly}
          >
            <Icon name="sparkles" size={12} />
            2개월 무료
          </Badge>
        </div>
        <p className="nw-sr-only" role="status">
          {yearly ? '연간 결제 가격을 보고 있습니다. 2개월이 무료입니다.' : '월간 결제 가격을 보고 있습니다.'}
        </p>
        <span className="module-small">부가세 별도 · 언제든 해지할 수 있어요</span>
      </div>

      <div className="pricing-plans">
        {plans.map((plan, index) => {
          const featured = plan.id === 'pro';
          const isCurrent = current === plan.id;
          const busy = pending === plan.id;
          const upgrade = order.indexOf(plan.id) > order.indexOf(current);
          const price = perMonth(plan.id);
          const cta = (
            <Button
              block
              color={featured ? 'primary' : undefined}
              variant={featured ? 'solid' : 'outline'}
              loading={busy}
              disabled={isCurrent || (pending !== null && !busy)}
              onClick={() => choose(plan.id)}
            >
              {isCurrent
                ? '사용 중인 플랜'
                : busy
                  ? '변경하는 중…'
                  : upgrade
                    ? `${plan.name} 시작하기`
                    : `${plan.name}로 변경`}
            </Button>
          );
          const card = (
            <Card
              variant={featured ? 'normal' : 'border'}
              className="pricing-card"
              data-featured={featured || undefined}
              data-current={isCurrent || undefined}
              aria-labelledby={`${uid}-${plan.id}`}
              role="group"
            >
              <Card.Body className="pricing-card-body">
                <div className="pricing-card-head">
                  <h3 id={`${uid}-${plan.id}`} className="pricing-plan-name">
                    {plan.name}
                  </h3>
                  {featured && (
                    <Badge size="sm" color="primary" className="pricing-pick">
                      추천
                    </Badge>
                  )}
                  {isCurrent && (
                    <Badge key={current} size="sm" variant="outline" className="pricing-current">
                      <Icon name="check" size={12} />
                      현재 플랜
                    </Badge>
                  )}
                </div>
                <p className="module-small pricing-summary">{plan.summary}</p>
                <div className="pricing-price">
                  <span className="pricing-currency">₩</span>
                  <SlidingNumber value={price} locale="ko-KR" className="pricing-amount" />
                  <span className="pricing-unit">/월</span>
                </div>
                <p key={`${yearly}-${plan.id === 'team' ? seats : ''}`} className="pricing-note">
                  {plan.monthly === 0
                    ? '카드 등록 없이 무료'
                    : yearly
                      ? `연 ₩${won(billed(plan.id))} 한 번 결제 · ₩${won(monthlyTotal(plan.id) * 2)} 절약`
                      : plan.id === 'team'
                        ? `좌석당 ₩${won(plan.monthly)} × ${seats}석${volume ? ' · 10% 할인' : ''}`
                        : '매월 결제'}
                </p>

                {plan.id === 'team' && (
                  <div className="pricing-seats">
                    <div className="pricing-seats-head">
                      <label htmlFor={`${uid}-seats`}>좌석 수</label>
                      <strong>
                        <SlidingNumber value={seats} />석
                      </strong>
                    </div>
                    <Range
                      id={`${uid}-seats`}
                      size="sm"
                      color="primary"
                      min={SEAT_MIN}
                      max={SEAT_MAX}
                      step={1}
                      value={seats}
                      aria-valuetext={`${seats}석`}
                      onChange={(event) => setSeats(Number(event.target.value))}
                    />
                    <div className="pricing-seats-scale module-small" aria-hidden="true">
                      <span>{SEAT_MIN}</span>
                      <span className="pricing-volume" data-on={volume || undefined}>
                        {volume ? '볼륨 할인 적용됨' : `${VOLUME}석부터 10% 할인`}
                      </span>
                      <span>{SEAT_MAX}</span>
                    </div>
                  </div>
                )}

                <ul className="pricing-features" aria-label={`${plan.name} 포함 기능`}>
                  {plan.features.map((feature, featureIndex) => (
                    <li
                      key={feature.label}
                      data-included={feature.included || undefined}
                      style={{ '--i': featureIndex + index * 2 } as CSSProperties}
                    >
                      <Icon name={feature.included ? 'check' : 'minus'} size={14} />
                      {feature.label}
                      {!feature.included && <span className="nw-sr-only"> (미포함)</span>}
                    </li>
                  ))}
                </ul>
                {featured ? (
                  <Shine trigger="loop" interval={4200} radius="pill" className="pricing-cta">
                    {cta}
                  </Shine>
                ) : (
                  <div className="pricing-cta">{cta}</div>
                )}
              </Card.Body>
            </Card>
          );
          return (
            <div key={plan.id} className="pricing-slot" data-featured={featured || undefined}>
              {featured ? <Tilt max={4}>{card}</Tilt> : card}
            </div>
          );
        })}
      </div>

      {message && (
        <p key={message} className="pricing-message" role="status">
          <Icon name="circle-check" size={16} />
          {message}
        </p>
      )}

      <Collapse
        variant="bordered"
        icon="arrow"
        className="pricing-compare"
        title={
          <span className="pricing-compare-title">
            <Icon name="table" size={16} />
            전체 기능 비교
          </span>
        }
      >
        <Table<Row>
          size="sm"
          className="pricing-table"
          aria-label="플랜별 기능 비교"
          rowKey={(row) => row.feature}
          data={comparison}
          columns={[
            { key: 'feature', label: '기능' },
            ...order.map((id) => ({
              key: id,
              label: plans.find((plan) => plan.id === id)!.name,
              align: 'center' as const,
              render: (value: unknown) =>
                value === true ? (
                  <Icon name="check" size={16} aria-label="포함" />
                ) : value === false ? (
                  <Icon name="minus" size={16} aria-label="미포함" className="pricing-no" />
                ) : (
                  String(value)
                ),
            })),
          ]}
        />
      </Collapse>
    </div>
  );
}
