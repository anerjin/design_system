import './usage-quota.css';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Alert,
  AutoHeight,
  Badge,
  Button,
  CountingNumber,
  Highlight,
  Icon,
  Progress,
  RadialProgress,
  Range,
  Select,
  SlidingNumber,
  type IconName,
} from '@neowave/core';

type ItemId = 'api' | 'storage' | 'seats';
type PeriodId = 'this' | 'last' | 'quarter';
type PlanId = 'team' | 'pro';
type Level = 'ok' | 'warning' | 'error';
type Stage = 'idle' | 'confirm' | 'upgrading' | 'done';

const ITEMS: { id: ItemId; label: string; icon: IconName }[] = [
  { id: 'api', label: 'API 호출', icon: 'zap' },
  { id: 'storage', label: '저장 공간', icon: 'hard-drive' },
  { id: 'seats', label: '좌석', icon: 'users' },
];

const PLANS: Record<PlanId, { label: string; price: number; limits: Record<ItemId, number> }> = {
  team: { label: 'Team', price: 39000, limits: { api: 1_000_000, storage: 100, seats: 25 } },
  pro: { label: 'Pro', price: 99000, limits: { api: 5_000_000, storage: 1000, seats: 100 } },
};

const NUMBER = new Intl.NumberFormat('ko-KR');
const COMPACT = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 });
const DECIMAL = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
const DAY = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' });
const won = (value: number) => `₩${NUMBER.format(value)}`;

/** 저장 공간은 GB 단위로 들고 있다 — 1,000GB부터 TB로 보여 준다 */
function amount(item: ItemId, value: number, limit = false) {
  if (item === 'api') return limit ? `${COMPACT.format(value)} 건` : `${NUMBER.format(value)}건`;
  if (item === 'storage') return value >= 1000 ? `${DECIMAL.format(value / 1000)}TB` : `${DECIMAL.format(value)}GB`;
  return `${NUMBER.format(value)}석`;
}

/** 오늘 날짜로 결제 기간을 만든다. API 호출은 기간 합계, 저장 공간·좌석은 기간 중 최고치다 */
function buildPeriods() {
  const today = new Date();
  const y = today.getFullYear();
  const m = today.getMonth();
  const range = (from: number, to: number) =>
    `${DAY.format(new Date(y, m + from, 1))} – ${DAY.format(new Date(y, m + to + 1, 0))}`;
  const daysLeft = new Date(y, m + 1, 0).getDate() - today.getDate() + 1;
  return {
    this: {
      label: '이번 달',
      range: `${range(0, 0)} · 초기화까지 ${daysLeft}일`,
      current: true,
      months: 1,
      used: { api: 412_800, storage: 87.6, seats: 25 },
    },
    last: {
      label: '지난달',
      range: range(-1, -1),
      current: false,
      months: 1,
      used: { api: 1_064_200, storage: 79.1, seats: 23 },
    },
    quarter: {
      label: '지난 3개월',
      range: `${range(-3, -1)} · API는 합계, 나머지는 최고치`,
      current: false,
      months: 3,
      used: { api: 2_618_900, storage: 79.1, seats: 24 },
    },
  } satisfies Record<
    PeriodId,
    { label: string; range: string; current: boolean; months: number; used: Record<ItemId, number> }
  >;
}

/** 상태별로 사용자가 겪게 될 결과를 설명한다. 지난 기간은 과거형 */
function explain(item: ItemId, used: number, limit: number, level: Level, current: boolean) {
  const left = limit - used;
  const over = used - limit;
  const pct = Math.round((used / limit) * 100);
  if (item === 'api') {
    if (level === 'error')
      return current
        ? `한도를 ${NUMBER.format(over)}건 넘었습니다. 초기화될 때까지 새 API 요청은 429 오류로 거부됩니다.`
        : `한도를 ${NUMBER.format(over)}건 넘어, 넘친 요청은 429 오류로 거부되었습니다.`;
    if (level === 'warning')
      return current
        ? `${NUMBER.format(left)}건 남았습니다. 한도에 닿으면 API 요청이 거부됩니다.`
        : `한도까지 ${NUMBER.format(left)}건 남기고 마감했습니다.`;
    return current ? `${NUMBER.format(left)}건 남았습니다.` : '한도 안에서 사용했습니다.';
  }
  if (item === 'storage') {
    if (level === 'error')
      return current
        ? '저장 공간이 가득 찼습니다. 파일을 지우거나 요금제를 올리기 전까지 새 파일을 올릴 수 없습니다.'
        : '저장 공간이 가득 차 업로드가 막혔던 기간이 있습니다.';
    if (level === 'warning')
      return current
        ? `${amount('storage', left)} 남았습니다. 가득 차면 새 파일을 올릴 수 없습니다.`
        : `가장 많을 때 ${pct}%까지 찼습니다.`;
    return current ? `${amount('storage', left)} 남았습니다.` : '한도 안에서 사용했습니다.';
  }
  if (level === 'error')
    return current
      ? '좌석이 모두 찼습니다. 좌석을 늘리기 전까지 새 멤버를 초대할 수 없습니다.'
      : '좌석이 모두 차 새 멤버를 초대할 수 없던 기간이 있습니다.';
  if (level === 'warning')
    return current ? `${left}석 남았습니다. 다 차면 새 멤버를 초대할 수 없습니다.` : `가장 많을 때 ${used}석을 썼습니다.`;
  return current ? `${left}석 남았습니다.` : '한도 안에서 사용했습니다.';
}

const THRESHOLD_TICKS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95];

const LEVEL_COLOR = { ok: undefined, warning: 'warning', error: 'error' } as const;

export function UsageQuotaModule() {
  const id = useId();
  const [periods] = useState(buildPeriods);
  const [periodId, setPeriodId] = useState<PeriodId>('this');
  const [selected, setSelected] = useState<ItemId>('seats');
  const [threshold, setThreshold] = useState(80);
  const [plan, setPlan] = useState<PlanId>('team');
  const [stage, setStage] = useState<Stage>('idle');
  const ctaRef = useRef<HTMLElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const period = periods[periodId];
  // 지난 기간에는 그때 쓰던 Team 한도가 적용된다
  const limitPlan = period.current ? plan : 'team';
  const rows = ITEMS.map((item) => {
    const used = period.used[item.id];
    const limit = PLANS[limitPlan].limits[item.id] * (item.id === 'api' ? period.months : 1);
    const ratio = (used / limit) * 100;
    const level: Level = ratio >= 100 ? 'error' : ratio >= threshold ? 'warning' : 'ok';
    return { ...item, used, limit, ratio, pct: Math.round(ratio), level };
  });
  const active = rows.find((row) => row.id === selected) ?? rows[0];
  const blocked = rows.filter((row) => row.level === 'error');
  const warned = rows.filter((row) => row.level === 'warning');
  const offerUpgrade = plan === 'team' && blocked.length > 0;

  // 단계가 바뀌면 새로 나타난 영역으로 포커스를 옮긴다
  useEffect(() => {
    if (stage === 'confirm') confirmRef.current?.focus();
    if (stage === 'done') doneRef.current?.focus();
  }, [stage]);

  const levelBadge = (row: (typeof rows)[number], size: 'xs' | 'sm' = 'sm') =>
    row.level === 'ok' ? null : (
      <Badge size={size} variant="soft" color={row.level}>
        {row.level === 'warning' ? '주의' : row.used > row.limit ? '한도 초과' : '한도 도달'}
      </Badge>
    );

  const upgrade = () => {
    setStage('upgrading');
    timer.current = window.setTimeout(() => {
      setPlan('pro');
      setStage('done');
    }, 900);
  };

  const names = blocked.map((row) => row.label).join(' · ');
  let notice: ReactNode = null;
  if (stage === 'confirm' || stage === 'upgrading') {
    notice = (
      <div
        ref={confirmRef}
        className="usage-quota-confirm"
        role="group"
        aria-labelledby={`${id}-confirm`}
        tabIndex={-1}
      >
        <p id={`${id}-confirm`} className="usage-quota-confirm-title">
          <Icon name="rocket" size={16} />
          Pro 요금제로 업그레이드
        </p>
        <dl className="usage-quota-compare">
          {ITEMS.map((item) => (
            <div key={item.id}>
              <dt>{item.label}</dt>
              <dd>
                <span className="usage-quota-compare-old">{amount(item.id, PLANS.team.limits[item.id], true)}</span>
                <Icon name="arrow-right" size={12} />
                <strong>{amount(item.id, PLANS.pro.limits[item.id], true)}</strong>
              </dd>
            </div>
          ))}
        </dl>
        <p className="module-small">
          월 {won(PLANS.pro.price)} (지금보다 {won(PLANS.pro.price - PLANS.team.price)} 추가). 이번 달 남은 기간은 일할
          계산해 다음 청구서에 더합니다.
        </p>
        <div className="usage-quota-confirm-actions">
          <Button
            size="sm"
            variant="surface"
            disabled={stage === 'upgrading'}
            onClick={() => {
              setStage('idle');
              requestAnimationFrame(() => ctaRef.current?.focus());
            }}
          >
            취소
          </Button>
          <Button size="sm" color="primary" loading={stage === 'upgrading'} onClick={upgrade}>
            업그레이드
          </Button>
        </div>
      </div>
    );
  } else if (stage === 'done' && period.current) {
    notice = (
      <div ref={doneRef} tabIndex={-1} className="usage-quota-notice">
        <Alert
          color="success"
          title="Pro 요금제로 바꿨습니다"
          description="이번 달부터 API 호출 500만 건, 저장 공간 1TB, 좌석 100석이 적용됩니다."
          actions={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPlan('team');
                setStage('idle');
              }}
            >
              변경 취소
            </Button>
          }
        />
      </div>
    );
  } else if (blocked.length) {
    notice = (
      <Alert
        className="usage-quota-notice"
        color="error"
        title={
          period.current
            ? `${names} 한도에 도달했습니다`
            : `${period.label}에 ${names} 한도를 넘었습니다`
        }
        description={
          offerUpgrade
            ? `Pro 요금제는 API 호출 500만 건, 저장 공간 1TB, 좌석 100석을 제공합니다. 월 ${won(PLANS.pro.price)}.`
            : '그때 쓰던 Team 요금제 한도 기준입니다. 지금은 Pro 요금제라 한도가 늘었습니다.'
        }
        actions={
          offerUpgrade && (
            <Button
              ref={ctaRef}
              size="sm"
              color="primary"
              leftIcon={<Icon name="rocket" size={14} />}
              onClick={() => setStage('confirm')}
            >
              업그레이드
            </Button>
          )
        }
      />
    );
  } else {
    notice = (
      <p className="usage-quota-calm module-small">
        <Icon name={warned.length ? 'triangle-alert' : 'circle-check'} size={14} />
        {warned.length
          ? `${warned.map((row) => row.label).join(' · ')} 사용량이 알림 기준을 넘었습니다.`
          : '모든 항목이 알림 기준 아래입니다.'}
      </p>
    );
  }

  return (
    <div className="usage-quota">
      <div className="usage-quota-head">
        <Select
          size="sm"
          className="usage-quota-period"
          aria-label="결제 기간"
          value={periodId}
          onChange={(event) => {
            setPeriodId(event.target.value as PeriodId);
            if (stage === 'done') setStage('idle');
          }}
          options={(Object.keys(periods) as PeriodId[]).map((key) => ({ value: key, label: periods[key].label }))}
        />
        <Badge variant="outline" size="sm">
          {`${PLANS[limitPlan].label} 요금제`}
        </Badge>
        <p className="usage-quota-range module-small">{period.range}</p>
      </div>

      <section className="usage-quota-detail" data-level={active.level} aria-labelledby={`${id}-detail`}>
        <RadialProgress
          className="usage-quota-radial"
          value={Math.min(active.ratio, 100)}
          color={LEVEL_COLOR[active.level] ?? 'primary'}
          size="5.5rem"
          thickness="0.5rem"
          aria-label={`${active.label} 사용률`}
          aria-valuetext={`${active.pct}%`}
        >
          <span className="usage-quota-radial-value">
            <CountingNumber value={active.pct} locale="ko-KR" />
            <small>%</small>
          </span>
        </RadialProgress>
        <div className="usage-quota-detail-body">
          <p className="usage-quota-detail-title">
            <strong id={`${id}-detail`}>{active.label}</strong>
            {levelBadge(active)}
          </p>
          <p className="usage-quota-detail-amount">
            <strong>
              {active.id === 'api' ? (
                <CountingNumber value={active.used} locale="ko-KR" />
              ) : (
                amount(active.id, active.used)
              )}
              {active.id === 'api' && '건'}
            </strong>
            <span> / {amount(active.id, active.limit, true)}</span>
          </p>
          <p key={`${active.id}-${periodId}-${active.level}-${limitPlan}`} className="usage-quota-detail-text">
            {explain(active.id, active.used, active.limit, active.level, period.current)}
          </p>
        </div>
      </section>

      <Highlight mode="active" role="radiogroup" aria-label="자세히 볼 항목" className="usage-quota-items">
        {rows.map((row) => (
          <div
            key={row.id}
            className="usage-quota-item"
            data-active={row.id === selected || undefined}
            data-level={row.level}
            onClick={() => setSelected(row.id)}
          >
            <label className="usage-quota-item-label">
              <input
                type="radio"
                className="nw-sr-only usage-quota-radio"
                name={`${id}-item`}
                value={row.id}
                checked={row.id === selected}
                onChange={() => setSelected(row.id)}
              />
              <span className="usage-quota-item-icon">
                <Icon name={row.icon} size={16} />
              </span>
              <span className="usage-quota-item-name">{row.label}</span>
              {levelBadge(row, 'xs')}
              <span className="usage-quota-item-amount">
                {amount(row.id, row.used)} / {amount(row.id, row.limit, true)}
                <span className="usage-quota-item-pct"> · {row.pct}%</span>
              </span>
            </label>
            <div className="usage-quota-bar" style={{ '--usage-quota-threshold': threshold } as CSSProperties}>
              <Progress
                size="sm"
                value={Math.min(row.used, row.limit)}
                max={row.limit}
                color={LEVEL_COLOR[row.level]}
                aria-label={`${row.label} 사용량`}
                aria-valuetext={`${row.pct}%, ${amount(row.id, row.used)} / ${amount(row.id, row.limit, true)}`}
              />
              <span className="usage-quota-marker" aria-hidden="true" />
            </div>
          </div>
        ))}
      </Highlight>

      <div className="usage-quota-threshold">
        <div className="usage-quota-threshold-head">
          <label htmlFor={`${id}-threshold`} className="usage-quota-label">
            사용량 알림 기준
          </label>
          <span className="usage-quota-threshold-value" aria-hidden="true">
            <SlidingNumber value={threshold} />%
          </span>
        </div>
        <Range
          id={`${id}-threshold`}
          size="sm"
          min={50}
          max={95}
          step={5}
          showTicks
          tickLabels={THRESHOLD_TICKS.map((value) => (value % 15 === 5 ? String(value) : ''))}
          value={threshold}
          aria-valuetext={`${threshold}%`}
          aria-describedby={`${id}-threshold-hint`}
          onChange={(event) => setThreshold(Number(event.target.value))}
        />
        <p id={`${id}-threshold-hint`} className="module-small">
          {threshold}%를 넘으면 소유자와 관리자에게 이메일로 알립니다. 막대의 세로선이 이 기준입니다.
        </p>
      </div>

      <AutoHeight className="usage-quota-slot">{notice}</AutoHeight>

      <p role="status" className="nw-sr-only">
        {`${period.label} 사용량: 주의 ${warned.length}개, 한도 도달 ${blocked.length}개`}
      </p>
    </div>
  );
}
