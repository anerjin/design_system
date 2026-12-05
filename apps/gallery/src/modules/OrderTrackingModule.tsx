import './order-tracking.css';
import { useId, useRef, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, CopyButton, EmptyState, FieldsetHint, Icon, Input, Select, Skeleton, Steps, Timeline, type IconName } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { clock, dayLabel } from '../shared/time';

/*
 * 배송 조회 — 택배사 + 운송장 번호로 지금 어디쯤인지, 언제 오는지 본다.
 * 단계(접수 → 집화 → 이동 중 → 배송 출발 → 배송 완료), 도착 예정일, 처리 기록(최신이 위), 문제(부재 보관) 알림.
 * 예시 번호 셋: 이동 중(새로 고침하면 한 단계씩 나아간다) · 배송 완료 · 부재로 보관 중.
 * 잘못된 번호 형식, 조회 결과 없음, 다른 택배사 번호(그 택배사로 다시 조회)까지 동작한다.
 */

export type TrackingStage = 0 | 1 | 2 | 3 | 4;

export interface TrackingEvent {
  id: string;
  at: number;
  stage: TrackingStage;
  text: string;
  place: string;
}

export interface TrackingShipment {
  /** 숫자만 */
  number: string;
  carrier: string;
  item: string;
  /** 도착 예정(배송 완료 전) */
  eta: number;
  /** 문제 — 부재 보관 등 */
  issue?: string;
  /** 처리 기록 — 오래된 것부터 */
  events: TrackingEvent[];
}

export interface TrackingCarrier {
  value: string;
  label: string;
}

export interface OrderTrackingModuleProps {
  /** 조회할 수 있는 배송(기본: 데모 셋) */
  shipments?: TrackingShipment[];
  carriers?: TrackingCarrier[];
  /** 처음 조회해 둘 번호(기본: 이동 중인 데모). ''이면 빈 상태부터 */
  initialNumber?: string;
  /** 조회했을 때 — 찾지 못하면 null */
  onTrack?: (shipment: TrackingShipment | null, number: string) => void;
}

export const TRACKING_STAGES = ['접수', '집화', '이동 중', '배송 출발', '배송 완료'] as const;
const STAGE_ICON: Record<TrackingStage, IconName> = {
  0: 'file-text',
  1: 'package',
  2: 'truck',
  3: 'map-pin',
  4: 'package-check',
};

const DEFAULT_CARRIERS: TrackingCarrier[] = [
  { value: 'neo', label: '네오 택배' },
  { value: 'hanbit', label: '한빛 로지스' },
  { value: 'baro', label: '바로 배송' },
];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** 오늘 0시에서 n일 · h시 · m분 */
const atDay = (days: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime() + days * DAY + hour * HOUR + minute * 60_000;
};

const PLACES = ['판매자 물류센터', '경기 이천 터미널', '대전 허브', '서울 송파 대리점', '받는 분'];
const TEXTS: Record<TrackingStage, string> = {
  0: '판매자가 상품을 보낼 준비를 마쳤어요',
  1: '택배 기사님이 상품을 받아 갔어요',
  2: '간선 터미널에서 다음 터미널로 옮기고 있어요',
  3: '배송 기사님이 상품을 싣고 출발했어요',
  4: '상품을 전달했어요',
};
const event = (number: string, stage: TrackingStage, at: number, text = TEXTS[stage], place = PLACES[stage]): TrackingEvent => ({
  id: `${number}-${stage}-${at}`,
  at,
  stage,
  text,
  place,
});

const demoShipments = (): TrackingShipment[] => [
  {
    number: '601234567890',
    carrier: 'neo',
    item: '무선 키보드 외 1건',
    eta: atDay(1, 18),
    events: [event('601234567890', 0, atDay(-2, 16, 20)), event('601234567890', 1, atDay(-1, 9, 5)), event('601234567890', 2, atDay(0, 3, 40))],
  },
  {
    number: '601234567801',
    carrier: 'neo',
    item: '린넨 쿠션 커버',
    eta: atDay(-1, 18),
    events: [
      event('601234567801', 0, atDay(-4, 11)),
      event('601234567801', 1, atDay(-3, 15, 30)),
      event('601234567801', 2, atDay(-2, 2, 10)),
      event('601234567801', 3, atDay(-1, 8, 45)),
      event('601234567801', 4, atDay(-1, 14, 12), '문 앞에 두고 사진을 남겼어요', '받는 분 · 문 앞'),
    ],
  },
  {
    number: '512098765432',
    carrier: 'hanbit',
    item: '원목 트레이',
    eta: atDay(1, 12),
    issue: '받는 분이 안 계셔서 경비실에 맡겼어요. 오늘 찾아가시거나 내일 다시 받으세요.',
    events: [
      event('512098765432', 0, atDay(-3, 10)),
      event('512098765432', 1, atDay(-2, 13)),
      event('512098765432', 2, atDay(-1, 1, 30)),
      event('512098765432', 3, atDay(0, 8, 10)),
      event('512098765432', 3, atDay(0, 13, 25), '받는 분 부재 — 경비실 보관', '서울 마포 대리점'),
    ],
  },
];

const digits = (text: string) => text.replace(/[\s-]/g, '');
const pretty = (number: string) => number.replace(/(\d{4})(?=\d)/g, '$1-');
const stageOf = (shipment: TrackingShipment) => shipment.events[shipment.events.length - 1].stage;
const shortDay = (at: number) => new Date(at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });

type Result =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'found'; number: string }
  | { kind: 'missing'; number: string }
  | { kind: 'other-carrier'; number: string; carrier: string };

export function OrderTrackingModule({ shipments: initial, carriers = DEFAULT_CARRIERS, initialNumber, onTrack }: OrderTrackingModuleProps) {
  const id = useId();
  const [shipments, setShipments] = useState<TrackingShipment[]>(() => initial ?? demoShipments());
  const first = initialNumber ?? shipments[0]?.number ?? '';
  const firstShipment = shipments.find((s) => s.number === digits(first));
  const [carrier, setCarrier] = useState(firstShipment?.carrier ?? carriers[0]?.value ?? '');
  const [number, setNumber] = useState(first ? pretty(digits(first)) : '');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>(firstShipment ? { kind: 'found', number: firstShipment.number } : { kind: 'idle' });
  const [recent, setRecent] = useState<string[]>(firstShipment ? [firstShipment.number] : []);
  const [refreshing, setRefreshing] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>();

  const carrierName = (value: string) => carriers.find((c) => c.value === value)?.label ?? value;

  const lookup = (raw: string, via: string) => {
    const value = digits(raw);
    if (!value) {
      setError('운송장 번호를 입력해 주세요.');
      inputRef.current?.focus();
      return;
    }
    if (!/^\d{10,14}$/.test(value)) {
      setError('운송장 번호는 숫자 10~14자리예요.');
      inputRef.current?.focus();
      return;
    }
    setError('');
    setNumber(pretty(value));
    setResult({ kind: 'loading' });
    announce('조회하는 중입니다.');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const shipment = shipments.find((s) => s.number === value);
      if (!shipment) {
        setResult({ kind: 'missing', number: value });
        announce('조회 결과가 없습니다.');
        onTrack?.(null, value);
        return;
      }
      if (shipment.carrier !== via) {
        setResult({ kind: 'other-carrier', number: value, carrier: shipment.carrier });
        announce(`${carrierName(via)}에서는 찾지 못했습니다.`);
        return;
      }
      setResult({ kind: 'found', number: value });
      setRecent((list) => [value, ...list.filter((n) => n !== value)].slice(0, 3));
      announce(`${TRACKING_STAGES[stageOf(shipment)]} — ${shipment.item}`);
      onTrack?.(shipment, value);
    }, 650);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    lookup(number, carrier);
  };

  const shipment = result.kind === 'found' ? shipments.find((s) => s.number === result.number) : undefined;

  // 새로 고침 — 이동 중인 배송은 한 단계 나아간다(데모)
  const refresh = () => {
    if (!shipment) return;
    setRefreshing(true);
    window.setTimeout(() => {
      const stage = stageOf(shipment);
      if (shipment.issue || stage >= 4) {
        announce('새 소식이 없습니다.');
      } else {
        const next = (stage + 1) as TrackingStage;
        const added = event(shipment.number, next, Date.now());
        setShipments((list) => list.map((s) => (s.number === shipment.number ? { ...s, events: [...s.events, added] } : s)));
        setFresh(added.id);
        announce(`${TRACKING_STAGES[next]}: ${added.text}`);
      }
      setRefreshing(false);
    }, 600);
  };

  const errorId = `${id}-error`;
  const stage = shipment ? stageOf(shipment) : 0;
  const delivered = stage === 4;

  return (
    <div className="order-tracking">
      <form className="order-tracking-form" onSubmit={submit} noValidate>
        <div className="order-tracking-fields">
          <Select
            size="sm"
            aria-label="택배사"
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
            options={carriers.map((c) => ({ value: c.value, label: c.label }))}
          />
          <Input
            ref={inputRef}
            size="sm"
            aria-label="운송장 번호"
            placeholder="운송장 번호 (숫자 10~14자리)"
            inputMode="numeric"
            autoComplete="off"
            clearable
            value={number}
            onChange={(e) => {
              setNumber(e.target.value);
              if (error) setError('');
            }}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <Button type="submit" size="sm" color="primary" loading={result.kind === 'loading'}>
            조회
          </Button>
        </div>
        {error && (
          <FieldsetHint id={errorId} color="error" icon>
            {error}
          </FieldsetHint>
        )}
        <div className="order-tracking-samples">
          <span className="module-small order-tracking-samples-label">{recent.length ? '최근 조회' : '예시 번호'}</span>
          {(recent.length ? recent : shipments.slice(0, 3).map((s) => s.number)).map((n) => (
            <Button
              key={n}
              size="xs"
              variant="ghost"
              onClick={() => {
                const s = shipments.find((x) => x.number === n);
                const via = s?.carrier ?? carrier;
                setCarrier(via);
                lookup(n, via);
              }}
            >
              {pretty(n)}
            </Button>
          ))}
          {recent.length > 0 && recent.length < 3 && (
            <Button
              size="xs"
              variant="link"
              inline
              onClick={() => {
                const next = shipments.find((s) => !recent.includes(s.number));
                if (next) {
                  setCarrier(next.carrier);
                  lookup(next.number, next.carrier);
                }
              }}
            >
              다른 예시
            </Button>
          )}
        </div>
      </form>

      <div className="order-tracking-result" aria-busy={result.kind === 'loading'}>
        {result.kind === 'idle' && (
          <EmptyState size="sm" variant="dashed" icon={<Icon name="package-search" size={28} />} title="운송장 번호로 배송 상황을 확인하세요" description="택배사를 고르고 번호를 넣으면 지금 위치와 도착 예정일을 보여 드려요." />
        )}
        {result.kind === 'loading' && (
          <div className="order-tracking-skeleton" aria-hidden="true">
            <Skeleton style={{ height: 18, width: '55%' }} />
            <Skeleton style={{ height: 40 }} />
            <Skeleton style={{ height: 14, width: '80%' }} />
            <Skeleton style={{ height: 14, width: '65%' }} />
          </div>
        )}
        {result.kind === 'missing' && (
          <EmptyState
            size="sm"
            color="error"
            icon={<Icon name="search-x" size={28} />}
            title="조회 결과가 없어요"
            description={`${pretty(result.number)} — 택배사와 번호를 다시 확인해 주세요. 보낸 직후에는 몇 시간 뒤에 조회될 수 있어요.`}
            actions={
              <Button size="sm" variant="surface" onClick={() => inputRef.current?.select()}>
                번호 고치기
              </Button>
            }
          />
        )}
        {result.kind === 'other-carrier' && (
          <EmptyState
            size="sm"
            color="warning"
            icon={<Icon name="truck" size={28} />}
            title={`${carrierName(carrier)}에는 없는 번호예요`}
            description={`이 번호는 ${carrierName(result.carrier)}에서 조회돼요.`}
            actions={
              <Button
                size="sm"
                color="primary"
                onClick={() => {
                  setCarrier(result.carrier);
                  lookup(result.number, result.carrier);
                }}
              >
                {carrierName(result.carrier)}로 조회
              </Button>
            }
          />
        )}
        {shipment && (
          <section key={shipment.number} className="order-tracking-card" aria-labelledby={`${id}-item`}>
            <div className="order-tracking-head">
              <div className="order-tracking-title">
                <h3 id={`${id}-item`}>{shipment.item}</h3>
                <span className="module-small order-tracking-number">
                  {carrierName(shipment.carrier)} · {pretty(shipment.number)}
                  <CopyButton value={shipment.number} iconOnly size="xs" variant="ghost" label="운송장 번호 복사" copiedLabel="복사했어요" />
                </span>
              </div>
              <Badge key={stage} size="sm" color={shipment.issue ? 'warning' : delivered ? 'success' : 'info'} variant="soft" className="order-tracking-badge">
                {shipment.issue ? '보관 중' : TRACKING_STAGES[stage]}
              </Badge>
            </div>

            <p className="order-tracking-eta">
              <Icon name={delivered ? 'circle-check' : 'clock'} size={18} />
              {delivered ? (
                <span>
                  <strong>{dayLabel(shipment.events[shipment.events.length - 1].at)} {clock(shipment.events[shipment.events.length - 1].at)}</strong> 배송 완료
                </span>
              ) : (
                <span>
                  <strong>{dayLabel(shipment.eta)}</strong> 도착 예정
                </span>
              )}
            </p>

            <Steps
              className="order-tracking-steps"
              currentStep={stage}
              color={shipment.issue ? 'warning' : undefined}
              steps={TRACKING_STAGES.map((label, i) => ({ label, content: <Icon name={STAGE_ICON[i as TrackingStage]} size={14} /> }))}
            />

            {shipment.issue && (
              <Alert color="warning" icon={<Icon name="triangle-alert" size={18} />} className="order-tracking-issue">
                {shipment.issue}
              </Alert>
            )}

            <div className="order-tracking-log-head">
              <h4>처리 기록</h4>
              <Button size="xs" variant="ghost" leftIcon={<Icon name="refresh-cw" size={14} />} loading={refreshing} onClick={refresh}>
                새로 고침
              </Button>
            </div>
            <Timeline
              compact
              snapIcon
              className="order-tracking-log"
              items={[...shipment.events].reverse().map((e, i) => ({
                id: e.id,
                done: true,
                icon: <Icon name={STAGE_ICON[e.stage]} size={14} />,
                start: (
                  <time dateTime={new Date(e.at).toISOString()} className="order-tracking-time">
                    {shortDay(e.at)} {clock(e.at, { hour12: false })}
                  </time>
                ),
                end: (
                  <span className={i === 0 ? 'order-tracking-event order-tracking-event--latest' : 'order-tracking-event'} data-fresh={e.id === fresh ? '' : undefined}>
                    <strong>{e.text}</strong>
                    <span className="module-small">{e.place}</span>
                  </span>
                ),
                box: false,
              }))}
            />
          </section>
        )}
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
