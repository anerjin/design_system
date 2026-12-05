import { useEffect, useState } from 'react';

/**
 * Times and dates in gallery demos, worded the same on every screen (ko-KR).
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "방금 전", "5분 전", "3시간 전", "2일 전"; a week or more becomes a date ("11월 28일"). */
export function relativeTime(at: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - at);
  if (diff < MINUTE) return '방금 전';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}일 전`;
  return shortDate(at);
}

/** "오전 9:41", or "09:41" with `{ hour12: false }` (logs, tables). */
export function clock(at: number, { hour12 = true }: { hour12?: boolean } = {}): string {
  return hour12
    ? new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })
    : new Date(at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** "11월 28일" */
export function shortDate(at: number): string {
  return new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
}

/** "2026년 12월 4일" */
export function longDate(at: number): string {
  return new Date(at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

/** "2026년 12월 4일 14:05" — full date and 24-hour time (logs, tooltips). */
export function dateTime(at: number): string {
  return `${longDate(at)} ${clock(at, { hour12: false })}`;
}

/** "오늘", "어제", or "11월 28일 목요일" (`{ weekday: false }`: "11월 28일") — day dividers and list dates. */
export function dayLabel(at: number, now: number = Date.now(), { weekday = true }: { weekday?: boolean } = {}): string {
  const day = new Date(at);
  const today = new Date(now);
  if (day.toDateString() === today.toDateString()) return '오늘';
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === yesterday.toDateString()) return '어제';
  return weekday ? day.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }) : shortDate(at);
}

/** "4:05" or "1:02:03" for media positions and durations given in seconds. */
export function duration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/**
 * A length of time in words: "6.5초", "12분", "1시간 30분", "2시간".
 * `{ precise: true }` keeps every unit, for reading a position aloud: "3분 24초", "1시간 2분 3초".
 */
export function durationText(seconds: number, { precise = false }: { precise?: boolean } = {}): string {
  const total = Math.max(0, seconds);
  if (precise) {
    const whole = Math.floor(total);
    const parts = [[Math.floor(whole / 3600), '시간'], [Math.floor((whole % 3600) / 60), '분'], [whole % 60, '초']] as const;
    const text = parts.filter(([value]) => value > 0).map(([value, unit]) => `${value}${unit}`).join(' ');
    return text || '0초';
  }
  if (total < 60) return `${Math.round(total * 10) / 10}초`;
  const minutes = Math.round(total / 60);
  if (minutes < 60) return `${minutes}분`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}

/* ---- 하루 안의 시각(자정부터 분) — 일정 · 가능한 시간 칸 ---------------------------- */

const DAY_MINUTES = 24 * 60;

/** 자정부터 분 → "오전 9:30" · "오후 12:00", 24:00은 "자정" */
export function minuteLabel(minutes: number): string {
  if (minutes === DAY_MINUTES) return '자정';
  const m = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const hour = Math.floor(m / 60);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour < 12 ? '오전' : '오후'} ${h12}:${String(m % 60).padStart(2, '0')}`;
}

/** 시간 눈금 — 0 → "오전 12시", 13 → "오후 1시" */
export function hourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h < 12 ? '오전' : '오후'} ${h12}시`;
}

/** "오전 9:00 – 11:30", 오전/오후가 바뀌면 "오전 11:00 – 오후 1:00" */
export function minuteSpan(start: number, end: number): string {
  const a = minuteLabel(start);
  const b = minuteLabel(end);
  return a.slice(0, 2) === b.slice(0, 2) ? `${a} – ${b.slice(3)}` : `${a} – ${b}`;
}

/**
 * The current time, re-read every `intervalMs` so relative labels stay fresh. Cleans up on unmount.
 * `enabled = false` stops the timer (a clock only one view shows).
 */
export function useNow(intervalMs: number = MINUTE, enabled = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, enabled]);
  return now;
}

/* ---- Calendar days (local midnight) ------------------------------------------- */

/** That day's local midnight. */
export function startOfDay(at: Date | number): Date {
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  return day;
}

/** `n` calendar days later (earlier when negative). Counts dates, so a DST change does not move the hour. */
export function addDays(day: Date, n: number): Date {
  const next = new Date(day);
  next.setDate(next.getDate() + n);
  return next;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** "2026-12-19" — the LOCAL date, for hash params and ids (`toISOString()` gives the UTC date). */
export function toISO(day: Date): string {
  return `${day.getFullYear()}-${pad2(day.getMonth() + 1)}-${pad2(day.getDate())}`;
}

/** "2026-12-19" → that day's local midnight; null when missing, malformed or not a real date ("2026-02-30"). */
export function fromISO(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 ? date : null;
}

/** "12월 19일 (토)" — a date with its weekday (booking fields, tickets). */
export function dayText(at: Date | number): string {
  const day = new Date(at);
  return `${day.getMonth() + 1}월 ${day.getDate()}일 (${'일월화수목금토'[day.getDay()]})`;
}
