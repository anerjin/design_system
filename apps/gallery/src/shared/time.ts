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

/** "오전 9:41" */
export function clock(at: number): string {
  return new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}

/** "11월 28일" */
export function shortDate(at: number): string {
  return new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
}

/** "2026년 12월 4일" */
export function longDate(at: number): string {
  return new Date(at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

/** "오늘", "어제", or "11월 28일 목요일" — for day dividers. */
export function dayLabel(at: number, now: number = Date.now()): string {
  const day = new Date(at);
  const today = new Date(now);
  if (day.toDateString() === today.toDateString()) return '오늘';
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === yesterday.toDateString()) return '어제';
  return day.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
}

/** "4:05" or "1:02:03" for media positions and durations given in seconds. */
export function duration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** A length of time in words: "6.5초", "12분", "1시간 30분", "2시간". */
export function durationText(seconds: number): string {
  const total = Math.max(0, seconds);
  if (total < 60) return `${Math.round(total * 10) / 10}초`;
  const minutes = Math.round(total / 60);
  if (minutes < 60) return `${minutes}분`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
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
