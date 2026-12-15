import './wg-world-clock.css';
import { useId, useState } from 'react';
import { Status } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { josa } from '../shared/josa';
import { WidgetHead, useWidgetNow } from './widget-parts';

export interface WorldCity {
  /** 화면에 보일 도시 이름 */
  name: string;
  /** IANA 시간대 — 'Europe/London' */
  timeZone: string;
}

export interface WorldClockWidgetProps {
  /** 기준 도시(오프셋을 이 도시에서 잰다, "현재 위치") */
  home?: WorldCity;
  /** 처음 보일 세 도시 */
  initialCities?: WorldCity[];
  /** 줄을 누를 때 돌아가며 고르는 도시 목록 */
  pool?: WorldCity[];
}

const SEOUL: WorldCity = { name: '서울', timeZone: 'Asia/Seoul' };
const POOL: WorldCity[] = [
  SEOUL,
  { name: '런던', timeZone: 'Europe/London' },
  { name: '뉴욕', timeZone: 'America/New_York' },
  { name: '파리', timeZone: 'Europe/Paris' },
  { name: '도쿄', timeZone: 'Asia/Tokyo' },
  { name: '시드니', timeZone: 'Australia/Sydney' },
  { name: '두바이', timeZone: 'Asia/Dubai' },
  { name: '로스앤젤레스', timeZone: 'America/Los_Angeles' },
  { name: '싱가포르', timeZone: 'Asia/Singapore' },
];

/** 시간대마다 하나 — 그 시간대의 연 · 월 · 일 · 시 · 분을 숫자로 */
const formatters = new Map<string, Intl.DateTimeFormat>();
function zoneParts(timeZone: string, at: number) {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    });
    formatters.set(timeZone, format);
  }
  const parts = format.formatToParts(at);
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour') % 24;
  const minute = get('minute');
  // 그 시간대의 벽시계를 UTC로 읽은 값 − 실제 UTC = UTC 기준 오프셋(분)
  const offset = Math.round((Date.UTC(year, month - 1, day, hour, minute) - Math.floor(at / 60_000) * 60_000) / 60_000);
  return { hour, minute, offset, dayIndex: Date.UTC(year, month - 1, day) / 86_400_000 };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "−9시간" · "+5시간 30분" */
function offsetText(minutes: number) {
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${minutes > 0 ? '+' : '−'}${h ? `${h}시간` : ''}${h && m ? ' ' : ''}${m ? `${m}분` : ''}`;
}

const DAY_SHIFT: Record<number, string> = { [-1]: '어제', 1: '내일' };

/** "오전 2:07" — 알림 · 화면 읽기용 */
const spoken = (hour: number, minute: number) => `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${pad(minute)}`;

/**
 * 세계 시계 — 세 도시의 지금 시각, 기준 도시와의 시차, 낮 · 밤 점(낮 primary · 밤 빈 고리).
 * 줄을 누르면 그 칸이 목록의 다음 도시로 바뀐다(다른 칸에 있는 도시는 건너뛴다).
 */
export function WorldClockWidget({ home = SEOUL, initialCities = POOL.slice(0, 3), pool = POOL }: WorldClockWidgetProps) {
  const [cities, setCities] = useState(initialCities);
  const [announcement, announce] = useAnnouncer();
  const hintId = useId();
  const now = useWidgetNow(1000);
  const base = zoneParts(home.timeZone, now);

  const cycle = (slot: number) => {
    const current = cities[slot];
    const start = pool.findIndex((city) => city.timeZone === current.timeZone && city.name === current.name);
    const taken = new Set(cities.map((city) => city.name));
    let next = current;
    for (let step = 1; step <= pool.length; step++) {
      const candidate = pool[(start + step) % pool.length];
      if (!taken.has(candidate.name)) {
        next = candidate;
        break;
      }
    }
    if (next === current) return;
    setCities(cities.map((city, index) => (index === slot ? next : city)));
    const time = zoneParts(next.timeZone, Date.now());
    announce(`${josa(current.name, '을/를')} ${josa(next.name, '으로/로')} 바꿨습니다. ${next.name} 지금 ${spoken(time.hour, time.minute)}.`);
  };

  return (
    <div className="wg-world-clock">
      <WidgetHead label="세계 시계" icon="globe" action={<span className="widget-muted wg-world-clock-hint">눌러서 도시 바꾸기</span>} />
      <span id={hintId} className="nw-sr-only">
        누르면 다음 도시로 바꿉니다.
      </span>
      <ul className="wg-world-clock-list">
        {cities.map((city, slot) => {
          const time = zoneParts(city.timeZone, now);
          const day = time.hour >= 6 && time.hour < 18;
          const isHome = city.timeZone === home.timeZone;
          const shift = DAY_SHIFT[time.dayIndex - base.dayIndex];
          return (
            <li key={slot} className="wg-world-clock-item">
              <button type="button" className="widget-press wg-world-clock-row" aria-describedby={hintId} onClick={() => cycle(slot)}>
                <Status
                  className="wg-world-clock-dot"
                  color={day ? 'primary' : undefined}
                  variant={day ? 'solid' : 'outline'}
                  aria-hidden="true"
                />
                {/* key: 도시가 바뀌면 이름 칸을 새로 그려 들어오는 모션을 다시 탄다 */}
                <span key={city.name} className="wg-world-clock-place">
                  <span className="wg-world-clock-city">{city.name}</span>
                  <span className="widget-muted wg-world-clock-offset">
                    {isHome ? (
                      '현재 위치'
                    ) : time.offset === base.offset ? (
                      `${josa(home.name, '과/와')} 같은 시각`
                    ) : (
                      <>
                        <span className="wg-world-clock-ref">{home.name} 기준 </span>
                        {offsetText(time.offset - base.offset)}
                      </>
                    )}
                    {shift && ` · ${shift}`}
                  </span>
                </span>
                <span className="widget-figure widget-figure--sm wg-world-clock-time" aria-hidden="true">
                  {pad(time.hour)}
                  <span className="wg-world-clock-colon">:</span>
                  {pad(time.minute)}
                </span>
                <span className="nw-sr-only">
                  {spoken(time.hour, time.minute)}, {day ? '낮' : '밤'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <LiveRegion message={announcement} />
    </div>
  );
}
