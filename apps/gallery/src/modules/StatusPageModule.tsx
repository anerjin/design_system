import './status-page.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import {
  Alert,
  AutoHeight,
  Badge,
  Button,
  Icon,
  Legend,
  SlidingNumber,
  Status,
  Timeline,
  Tooltip,
  cx,
  type StatusColor,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { durationText } from '../shared/time';

/* ---- Data ------------------------------------------------------------------------------------ */

type State = 'ok' | 'degraded' | 'outage' | 'maintenance';
type ServiceId = 'api' | 'web' | 'pay' | 'notify' | 'storage';
type Scope = ServiceId | 'all';

const SERVICES: { id: ServiceId; name: string; detail: string }[] = [
  { id: 'api', name: 'API', detail: 'REST · 웹훅' },
  { id: 'web', name: '웹 앱', detail: '대시보드 · 관리 콘솔' },
  { id: 'pay', name: '결제', detail: '카드 · 간편결제' },
  { id: 'notify', name: '알림', detail: '푸시 · 이메일 · 문자' },
  { id: 'storage', name: '파일 저장소', detail: '업로드 · CDN' },
];

type Incident = {
  id: string;
  service: ServiceId;
  title: string;
  state: Exclude<State, 'ok'>;
  daysAgo: number;
  start: string;
  /** 지속 시간(분). 진행 중이면 지금까지 */
  minutes: number;
  resolved: boolean;
  summary: string;
  /** 진행 중 항목의 다음 안내 (예정 종료 시각 등) */
  note?: string;
};

/* 기준일을 고정해 화면이 날마다 바뀌지 않게 한다 (2026년 12월 4일 금요일 14:32) */
const TODAY = new Date(2026, 11, 4);

const INCIDENTS: Incident[] = [
  {
    id: 'pay-latency',
    service: 'pay',
    title: '카드 결제 승인 지연',
    state: 'degraded',
    daysAgo: 0,
    start: '13:48',
    minutes: 44,
    resolved: false,
    summary: '일부 카드사의 승인 응답이 평소보다 3~5초 늦습니다. 원인을 확인해 복구 중입니다.',
    note: '다음 업데이트 14:45',
  },
  {
    id: 'storage-maintenance',
    service: 'storage',
    title: '스토리지 노드 정기 점검',
    state: 'maintenance',
    daysAgo: 0,
    start: '14:00',
    minutes: 32,
    resolved: false,
    summary: '점검 중에는 대용량 업로드가 잠시 지연될 수 있습니다. 다운로드는 정상입니다.',
    note: '16:00 종료 예정',
  },
  {
    id: 'api-5xx',
    service: 'api',
    title: 'API 5xx 오류 증가',
    state: 'outage',
    daysAgo: 7,
    start: '09:12',
    minutes: 38,
    resolved: true,
    summary: '배포 후 연결 풀 설정 오류로 요청 일부가 실패했습니다. 이전 버전으로 되돌려 복구했습니다.',
  },
  {
    id: 'web-login',
    service: 'web',
    title: '로그인 페이지 접속 불가',
    state: 'outage',
    daysAgo: 28,
    start: '11:05',
    minutes: 52,
    resolved: true,
    summary: 'CDN 인증서 갱신 오류로 일부 지역에서 로그인 페이지가 열리지 않았습니다.',
  },
  {
    id: 'storage-upload',
    service: 'storage',
    title: '대용량 업로드 실패율 상승',
    state: 'degraded',
    daysAgo: 43,
    start: '16:20',
    minutes: 85,
    resolved: true,
    summary: '1GB 이상 파일의 업로드가 간헐적으로 실패했습니다. 분할 업로드 설정을 조정했습니다.',
  },
  {
    id: 'pay-card',
    service: 'pay',
    title: '카드 결제 실패',
    state: 'outage',
    daysAgo: 62,
    start: '19:31',
    minutes: 24,
    resolved: true,
    summary: '결제 대행사 장애로 카드 결제가 실패했습니다. 간편결제는 정상이었습니다.',
  },
  {
    id: 'api-db',
    service: 'api',
    title: '데이터베이스 업그레이드',
    state: 'maintenance',
    daysAgo: 81,
    start: '02:00',
    minutes: 120,
    resolved: true,
    summary: '예정된 점검으로 쓰기 요청이 잠시 거부되었습니다. 읽기는 정상이었습니다.',
  },
];

const STATE_LABEL: Record<State, string> = { ok: '정상', degraded: '성능 저하', outage: '장애', maintenance: '점검 중' };
const DAY_LABEL: Record<State, string> = { ok: '정상', degraded: '성능 저하', outage: '장애', maintenance: '예정 점검' };
const STATE_COLOR: Record<State, StatusColor> = {
  ok: 'success',
  degraded: 'warning',
  outage: 'error',
  maintenance: 'info',
};
const STATE_TEXT: Record<State, string> = {
  ok: 'status-page-tone--ok',
  degraded: 'status-page-tone--degraded',
  outage: 'status-page-tone--outage',
  maintenance: 'status-page-tone--maintenance',
};
const CELL: Record<State, string> = {
  ok: 'status-page-cell--ok',
  degraded: 'status-page-cell--degraded',
  outage: 'status-page-cell--outage',
  maintenance: 'status-page-cell--maintenance',
};
const SEVERITY: Record<State, number> = { ok: 0, maintenance: 1, degraded: 2, outage: 3 };

/* The bar cells and the legend chips share these colors (status-page.css on .status-page) */
const CELL_COLOR: Record<State, string> = {
  ok: 'var(--status-page-ok)',
  degraded: 'var(--status-page-degraded)',
  outage: 'var(--status-page-outage)',
  maintenance: 'var(--status-page-maintenance)',
};

type Level = 'ok' | 'partial' | 'outage';
const LEVEL: Record<Level, { title: string; icon: 'circle-check' | 'triangle-alert' | 'circle-x'; color: StatusColor }> = {
  ok: { title: '전체 정상', icon: 'circle-check', color: 'success' },
  partial: { title: '일부 장애', icon: 'triangle-alert', color: 'warning' },
  outage: { title: '장애', icon: 'circle-x', color: 'error' },
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const dateOf = (daysAgo: number) => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - daysAgo);
const dayLabel = (daysAgo: number) => {
  const date = dateOf(daysAgo);
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;
};
const isoDate = (daysAgo: number) => {
  const date = dateOf(daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
/** 가동률: 소수 둘째 자리까지 */
const percent = { format: (value: number) => formatNumber(value, { maximumFractionDigits: 2 }) };
const duration = (minutes: number) => durationText(minutes * 60);
const worst = (states: State[]) =>
  states.reduce<State>((top, state) => (SEVERITY[state] > SEVERITY[top] ? state : top), 'ok');

type Day = { daysAgo: number; label: string; state: State; uptime: number; notes: string[] };

/** 서비스 하나의 하루: 장애 시간은 전부, 성능 저하는 절반을 가동 중단으로 본다. 예정 점검은 집계에서 뺀다. */
function serviceDay(service: ServiceId, daysAgo: number, incidents: Incident[]) {
  const today = incidents.filter((item) => item.service === service && item.daysAgo === daysAgo);
  const down = today.reduce(
    (sum, item) => sum + (item.state === 'outage' ? item.minutes : item.state === 'degraded' ? item.minutes / 2 : 0),
    0,
  );
  return {
    state: worst(today.map((item) => item.state)),
    uptime: Math.max(0, 100 - (down / 1440) * 100),
    notes: today.map((item) => item.title),
  };
}

function buildDays(scope: Scope, range: number, incidents: Incident[]): Day[] {
  const ids = scope === 'all' ? SERVICES.map((service) => service.id) : [scope];
  return Array.from({ length: range }, (_, index) => {
    const daysAgo = range - 1 - index;
    const parts = ids.map((id) => serviceDay(id, daysAgo, incidents));
    return {
      daysAgo,
      label: daysAgo === 0 ? `오늘 · ${dayLabel(0)}` : dayLabel(daysAgo),
      state: worst(parts.map((part) => part.state)),
      uptime: parts.reduce((sum, part) => sum + part.uptime, 0) / parts.length,
      notes: parts.flatMap((part) => part.notes),
    };
  });
}

const average = (days: Day[]) => Math.round((days.reduce((sum, day) => sum + day.uptime, 0) / days.length) * 100) / 100;

/* ---- Module ---------------------------------------------------------------------------------- */

export function StatusPageModule() {
  const uid = useId();
  const [scope, setScope] = useState<Scope>('all');
  const [recovered, setRecovered] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState('14:32 확인');
  const [announcement, announce] = useAnnouncer();
  const [refreshes, setRefreshes] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [range, setRange] = useState(90);
  const [cursorAgo, setCursorAgo] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const barWrap = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  // 막대가 좁으면(모바일) 최근 30일만 보여 준다 — 90칸이면 한 칸이 3px 아래로 줄어든다
  useEffect(() => {
    const node = barWrap.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setRange(node.clientWidth < 400 ? 30 : 90));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // 새로고침에서 결제 장애가 복구된 것으로 갱신된다 (실시간 갱신을 흉내 낸 예제 데이터)
  const incidents = useMemo(
    () =>
      INCIDENTS.map((item) =>
        item.id === 'pay-latency' && recovered
          ? { ...item, resolved: true, minutes: 47, note: undefined, summary: '카드사 승인 서버 연결을 재설정해 14:35에 복구했습니다.' }
          : item,
      ),
    [recovered],
  );
  const current = useMemo(() => {
    const map = {} as Record<ServiceId, State>;
    SERVICES.forEach((service) => {
      map[service.id] = worst(
        incidents.filter((item) => item.service === service.id && !item.resolved).map((item) => item.state),
      );
    });
    return map;
  }, [incidents]);

  const issues = SERVICES.filter((service) => current[service.id] === 'degraded' || current[service.id] === 'outage');
  const maintenance = SERVICES.filter((service) => current[service.id] === 'maintenance');
  const level: Level = issues.some((service) => current[service.id] === 'outage')
    ? 'outage'
    : issues.length
      ? 'partial'
      : 'ok';
  const summary = [
    issues.map((service) => `${service.name} ${STATE_LABEL[current[service.id]]}`).join(', '),
    maintenance.length ? `${maintenance.map((service) => service.name).join(', ')} 예정 점검 중` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const bannerText =
    level === 'ok'
      ? maintenance.length
        ? `${summary} · 그 밖의 서비스는 모두 정상입니다.`
        : '모든 서비스가 정상 작동 중입니다.'
      : `${summary}`;

  const scopeName = scope === 'all' ? '전체 서비스' : SERVICES.find((service) => service.id === scope)!.name;
  const days = useMemo(() => buildDays(scope, range, incidents), [scope, range, incidents]);
  const uptime = average(days);
  const serviceUptime = useMemo(() => {
    const map = {} as Record<ServiceId, number>;
    SERVICES.forEach((service) => {
      map[service.id] = average(buildDays(service.id, range, incidents));
    });
    return map;
  }, [range, incidents]);

  const cursorIndex = days.length - 1 - Math.min(cursorAgo, days.length - 1);
  const cursorDay = days[cursorIndex];
  const tipOpen = (hovering || focused) && !dismissed;
  const valueText = `${cursorDay.label}: ${DAY_LABEL[cursorDay.state]}, 가동률 ${percent.format(cursorDay.uptime)}%${
    cursorDay.notes.length ? `, ${cursorDay.notes.join(', ')}` : ''
  }`;

  const scoped = incidents.filter((item) => scope === 'all' || item.service === scope);
  const visible = showAll ? scoped : scoped.slice(0, 3);

  const moveTo = (index: number) => {
    const clamped = Math.max(0, Math.min(days.length - 1, index));
    setCursorAgo(days.length - 1 - clamped);
    setDismissed(false);
  };
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    moveTo(Math.floor(((event.clientX - rect.left) / rect.width) * days.length));
  };
  const onBarKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = {
      ArrowLeft: cursorIndex - 1,
      ArrowDown: cursorIndex - 1,
      ArrowRight: cursorIndex + 1,
      ArrowUp: cursorIndex + 1,
      PageDown: cursorIndex - 7,
      PageUp: cursorIndex + 7,
      Home: 0,
      End: days.length - 1,
    };
    if (event.key === 'Escape') {
      setDismissed(true);
      return;
    }
    if (!(event.key in steps)) return;
    event.preventDefault();
    moveTo(steps[event.key]);
  };

  const refresh = () => {
    if (checking) return;
    setChecking(true);
    announce('상태를 확인하는 중입니다.');
    timer.current = window.setTimeout(() => {
      setChecking(false);
      setChecked('방금 확인');
      if (!recovered) {
        setRecovered(true);
        announce('결제 서비스가 복구되었습니다. 전체 정상입니다.');
      } else {
        // 같은 문장을 다시 넣으면 스크린 리더가 읽지 않으므로 횟수를 붙인다
        setRefreshes(refreshes + 1);
        announce(`다시 확인했습니다. 변경 사항이 없습니다. (${refreshes + 1}회째)`);
      }
    }, 900);
  };

  return (
    <div className="status-page">
      {/* The LiveRegion below announces changes, so the banner is not an alert of its own */}
      <Alert
        role="none"
        color={LEVEL[level].color}
        title={LEVEL[level].title}
        description={bannerText}
        icon={<Icon key={level} name={LEVEL[level].icon} className="status-page-banner-icon" />}
        actions={
          <span className="status-page-banner-side">
            <span className="module-small">{checking ? '확인 중…' : checked}</span>
            <Button
              size="xs"
              variant="ghost"
              shape="circle"
              className="status-page-refresh"
              data-checking={checking ? '' : undefined}
              aria-busy={checking}
              aria-label="상태 새로고침"
              title="상태 새로고침"
              onClick={refresh}
            >
              <Icon name="refresh-cw" size={14} />
            </Button>
          </span>
        }
      />
      <LiveRegion message={announcement} />

      <section className="status-page-section" aria-labelledby={`${uid}-services`}>
        <div className="module-row">
          <h3 id={`${uid}-services`} className="status-page-heading">
            서비스
          </h3>
          <span className="module-small">눌러서 가동 기록 보기</span>
        </div>
        <ul className="status-page-services">
          {SERVICES.map((service) => {
            const state = current[service.id];
            const selected = scope === service.id;
            return (
              <li key={service.id}>
                <button
                  type="button"
                  className="status-page-service"
                  aria-pressed={selected}
                  onClick={() => setScope(selected ? 'all' : service.id)}
                >
                  <Status
                    className="status-page-dot"
                    color={STATE_COLOR[state]}
                    pulse={state === 'degraded' || state === 'outage'}
                    aria-hidden="true"
                  />
                  <span className="status-page-service-name">
                    <strong>{service.name}</strong>
                    <span className="status-page-service-detail">{service.detail}</span>
                  </span>
                  <span className="status-page-service-uptime" title={`최근 ${range}일 가동률`}>
                    {percent.format(serviceUptime[service.id])}%
                  </span>
                  <span className={cx('status-page-state', STATE_TEXT[state])}>{STATE_LABEL[state]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="status-page-section" aria-labelledby={`${uid}-uptime`}>
        <div className="module-row">
          <h3 id={`${uid}-uptime`} className="status-page-heading">
            가동 기록 <span className="status-page-scope">· {scopeName}</span>
          </h3>
          {scope !== 'all' && (
            <Button size="xs" variant="ghost" onClick={() => setScope('all')}>
              전체 보기
            </Button>
          )}
        </div>
        <div ref={barWrap} className="status-page-bar-wrap">
          <div
            className="status-page-bar"
            role="slider"
            tabIndex={0}
            aria-label={`${scopeName} 최근 ${range}일 가동 기록`}
            aria-describedby={`${uid}-bar-hint`}
            aria-valuemin={1}
            aria-valuemax={days.length}
            aria-valuenow={cursorIndex + 1}
            aria-valuetext={valueText}
            data-active={tipOpen ? '' : undefined}
            onKeyDown={onBarKey}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              setDismissed(false);
            }}
            onPointerDown={pick}
            onPointerMove={(event) => {
              if (event.pointerType !== 'mouse') return;
              pick(event);
              setHovering(true);
            }}
            onPointerLeave={() => setHovering(false)}
          >
            {days.map((day, index) => (
              <Tooltip
                key={day.daysAgo}
                className="status-page-tip"
                align={index < days.length / 3 ? 'start' : index >= (days.length * 2) / 3 ? 'end' : 'center'}
                style={{ '--i': index, '--n': days.length } as CSSProperties}
                open={tipOpen && index === cursorIndex}
                content={
                  <span className="status-page-tip-body">
                    <strong>{day.label}</strong>
                    <span>
                      {DAY_LABEL[day.state]} · 가동률 {percent.format(day.uptime)}%
                    </span>
                    {day.notes.map((note) => (
                      <span key={note} className="status-page-tip-note">
                        {note}
                      </span>
                    ))}
                  </span>
                }
              >
                <span
                  className={cx('status-page-cell', CELL[day.state], index === cursorIndex && 'is-current')}
                />
              </Tooltip>
            ))}
          </div>
        </div>
        <p id={`${uid}-bar-hint`} className="nw-sr-only">
          왼쪽·오른쪽 화살표로 하루씩, Page Up·Page Down으로 일주일씩 이동합니다. Esc로 툴팁을 닫습니다.
        </p>
        <div className="status-page-axis">
          <span>{range}일 전</span>
          <span className="status-page-axis-uptime" aria-hidden="true">
            <span>
              가동률{' '}
              <strong className="status-page-axis-value">
                <SlidingNumber value={uptime} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} />%
              </strong>
            </span>
          </span>
          <span>오늘</span>
        </div>
        <LiveRegion message={`${scopeName} 최근 ${range}일 가동률 ${percent.format(uptime)}%`} />
        <Legend
          shape="rect"
          aria-label="막대 색 범례"
          items={(['ok', 'degraded', 'outage', 'maintenance'] as State[]).map((state) => ({
            key: state,
            label: DAY_LABEL[state],
            color: CELL_COLOR[state],
          }))}
        />
      </section>

      <section className="status-page-section" aria-labelledby={`${uid}-incidents`}>
        <div className="module-row">
          <h3 id={`${uid}-incidents`} className="status-page-heading">
            최근 장애 <span className="status-page-scope">· {scopeName}</span>
          </h3>
          <Badge variant="outline" size="sm">
            90일 {scoped.length}건
          </Badge>
        </div>
        <AutoHeight>
          <div key={scope} className="status-page-incidents">
            {visible.length ? (
              <Timeline
                compact
                snapIcon
                aria-label={`${scopeName} 장애 이력`}
                className="status-page-timeline"
                items={visible.map((item) => {
                  const service = SERVICES.find((entry) => entry.id === item.service)!;
                  return {
                    id: item.id,
                    done: item.resolved,
                    box: false,
                    icon: (
                      <span className={cx('status-page-marker', !item.resolved && STATE_TEXT[item.state])}>
                        <Icon
                          name={item.resolved ? 'circle-check' : item.state === 'maintenance' ? 'clock' : 'triangle-alert'}
                          size="1em"
                        />
                      </span>
                    ),
                    start: (
                      <time className="status-page-incident-time" dateTime={isoDate(item.daysAgo)}>
                        {item.daysAgo === 0 ? '오늘' : dayLabel(item.daysAgo)} {item.start}
                      </time>
                    ),
                    end: (
                      <div className="status-page-incident">
                        <strong>{item.title}</strong>
                        <div className="status-page-incident-meta">
                          <Badge size="sm" variant="soft" color={STATE_COLOR[item.state]}>
                            {service.name} · {DAY_LABEL[item.state]}
                          </Badge>
                          <Badge size="sm" variant="outline" color={item.resolved ? 'success' : undefined}>
                            {item.resolved ? '해결됨' : item.state === 'maintenance' ? '진행 중' : '조치 중'}
                          </Badge>
                          <span className="module-small">
                            {item.resolved ? duration(item.minutes) : `${duration(item.minutes)} 경과 · ${item.note}`}
                          </span>
                        </div>
                        <p className="status-page-incident-summary">{item.summary}</p>
                      </div>
                    ),
                  };
                })}
              />
            ) : (
              <div className="module-stack status-page-placeholder">
                <Icon name="circle-check" size={24} />
                <p className="module-muted">최근 90일 동안 {scopeName}에 보고된 장애가 없습니다.</p>
              </div>
            )}
            {scoped.length > 3 && (
              <Button
                size="xs"
                variant="ghost"
                className="status-page-more"
                aria-expanded={showAll}
                rightIcon={<Icon name={showAll ? 'chevron-up' : 'chevron-down'} size={14} />}
                onClick={() => setShowAll((value) => !value)}
              >
                {showAll ? '최근 3건만 보기' : `이전 장애 ${scoped.length - 3}건 더 보기`}
              </Button>
            )}
          </div>
        </AutoHeight>
      </section>
    </div>
  );
}
