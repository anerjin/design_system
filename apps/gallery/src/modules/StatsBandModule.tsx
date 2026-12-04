import './stats-band.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Badge, CountingNumber, Divider, Highlight, Icon, SlidingNumber, type IconName } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { prefersReducedMotion } from '../shared/motion';

/* ---- Data ------------------------------------------------------------ */

type PeriodId = 'year' | 'quarter';
const periods: { id: PeriodId; label: string; long: string; compare: string }[] = [
  { id: 'year', label: '2026년', long: '2026년 1~9월 누적', compare: '전년 대비' },
  { id: 'quarter', label: '3분기', long: '2026년 3분기', compare: '전 분기 대비' },
];

interface Figure {
  value: number;
  trend: string;
  caption: string;
}
const stats: {
  id: string;
  icon: IconName;
  label: string;
  unit: string;
  digits: number;
  values: Record<PeriodId, Figure>;
}[] = [
  {
    id: 'users',
    icon: 'users',
    label: '활성 사용자',
    unit: '명',
    digits: 0,
    values: {
      year: { value: 284600, trend: '+38.2%', caption: '올해 한 번 이상 로그인한 사용자' },
      quarter: { value: 128450, trend: '+9.4%', caption: '7~9월 월평균 활성 사용자' },
    },
  },
  {
    id: 'requests',
    icon: 'zap',
    label: '처리된 요청',
    unit: '억 건',
    digits: 1,
    values: {
      year: { value: 42.7, trend: '+61.3%', caption: 'API·웹훅으로 처리한 요청 수' },
      quarter: { value: 15.2, trend: '+12.8%', caption: '3분기에 API·웹훅으로 처리한 요청 수' },
    },
  },
  {
    id: 'uptime',
    icon: 'circle-check',
    label: '가동률',
    unit: '%',
    digits: 2,
    values: {
      year: { value: 99.98, trend: '+0.03%p', caption: '서울·도쿄 리전 평균 · SLA 99.9%' },
      quarter: { value: 99.99, trend: '+0.01%p', caption: '3분기 서울·도쿄 리전 평균' },
    },
  },
  {
    id: 'csat',
    icon: 'smile',
    label: '고객 만족도',
    unit: '/ 5',
    digits: 1,
    values: {
      year: { value: 4.8, trend: '+0.2', caption: '지원 문의 후 설문 응답 3,912건 평균' },
      quarter: { value: 4.9, trend: '+0.1', caption: '3분기 설문 응답 1,204건 평균' },
    },
  },
];

const COUNT_MS = 1600;

/* ---- Module ---------------------------------------------------------- */

export function StatsBandModule() {
  const uid = useId();
  const [period, setPeriod] = useState<PeriodId>('year');
  const [announcement, announce] = useAnnouncer();
  const current = periods.find((item) => item.id === period)!;

  return (
    <section className="stats-band" aria-labelledby={`${uid}-title`}>
      <header className="stats-band-head">
        <div className="stats-band-intro">
          <p className="stats-band-eyebrow">
            <Icon name="chart-line" size={14} />
            숫자로 보는 성과
          </p>
          <h3 id={`${uid}-title`} className="stats-band-title">
            팀이 커질수록, 숫자가 증명해요
          </h3>
        </div>
        <Highlight mode="active" className="stats-band-periods" role="radiogroup" aria-label="집계 기간">
          {periods.map((item) => (
            <label key={item.id} className="stats-band-period" data-active={period === item.id || undefined}>
              <input
                type="radio"
                name={`${uid}-period`}
                value={item.id}
                className="stats-band-radio"
                checked={period === item.id}
                onChange={() => {
                  setPeriod(item.id);
                  announce(`${item.long} 수치로 바꿨습니다.`);
                }}
              />
              {item.label}
            </label>
          ))}
        </Highlight>
      </header>

      <Divider className="stats-band-divider" />

      <dl className="stats-band-grid">
        {stats.map((stat, index) => {
          const figure = stat.values[period];
          return (
            <StatCell
              key={stat.id}
              index={index}
              icon={stat.icon}
              label={stat.label}
              unit={stat.unit}
              digits={stat.digits}
              figure={figure}
              period={period}
              compare={current.compare}
            />
          );
        })}
      </dl>

      <Divider className="stats-band-divider" />
      <p className="stats-band-foot">
        <span>{current.long} 기준 · 2026년 10월 1일 집계</span>
        <span>증감은 {current.compare}이며 소수점 아래는 반올림했어요.</span>
      </p>
      <LiveRegion message={announcement} />
    </section>
  );
}

/* ---- One figure: waits → counts up once visible → rolls on later changes ---- */

function StatCell({
  index,
  icon,
  label,
  unit,
  digits,
  figure,
  period,
  compare,
}: {
  index: number;
  icon: IconName;
  label: string;
  unit: string;
  digits: number;
  figure: Figure;
  period: PeriodId;
  compare: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'idle' | 'count' | 'roll'>('idle');
  const format = { minimumFractionDigits: digits, maximumFractionDigits: digits };

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      node?.setAttribute('data-shown', '');
      setPhase('roll');
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        node.setAttribute('data-shown', '');
        setPhase('count');
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // After the count-up lands, hand over to SlidingNumber so period changes roll digit by digit.
  // A change mid-count keeps counting (CountingNumber continues from where it is), so restart the wait.
  useEffect(() => {
    if (phase !== 'count') return;
    const timer = window.setTimeout(() => setPhase('roll'), COUNT_MS + 120);
    return () => window.clearTimeout(timer);
  }, [phase, figure.value]);

  const final = new Intl.NumberFormat('ko-KR', format).format(figure.value);

  return (
    <div
      ref={ref}
      className="stats-band-cell"
      data-settled={phase === 'roll' || undefined}
      style={{ '--stats-band-i': index } as CSSProperties}
    >
      <dt className="stats-band-label">
        <span className="stats-band-icon" aria-hidden="true">
          <Icon name={icon} size={16} />
        </span>
        {label}
      </dt>
      <dd className="stats-band-figure">
        <span className="stats-band-value">
          {phase === 'roll' ? (
            <SlidingNumber value={figure.value} locale="ko-KR" format={format} />
          ) : phase === 'count' ? (
            <CountingNumber value={figure.value} locale="ko-KR" format={format} duration={COUNT_MS} />
          ) : (
            <>
              <span aria-hidden="true">{new Intl.NumberFormat('ko-KR', format).format(0)}</span>
              <span className="nw-sr-only">{final}</span>
            </>
          )}
        </span>
        <span className="stats-band-unit">{unit}</span>
      </dd>
      <dd className="stats-band-meta">
        <Badge
          key={`${period}-${figure.trend}`}
          size="sm"
          variant="soft"
          color="success"
          className="stats-band-trend"
        >
          <Icon name="trending-up" size={12} />
          {figure.trend}
          <span className="nw-sr-only"> {compare}</span>
        </Badge>
        <span key={period} className="stats-band-caption">
          {figure.caption}
        </span>
      </dd>
    </div>
  );
}
