/* 위젯이 함께 쓰는 부품 — 타일 안 머리줄, 둥근 눈금판, 화면에 보일 때만 도는 타이머.
 * 모양(.widget-*)은 widgets.css. 위젯마다 다시 짜지 않는다. */
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon, type IconName } from '@neowave/core';

/* ---- 보일 때만 움직이기 --------------------------------------------------------------- */

/** 타일이 화면에 보이고 탭이 앞에 있을 때 true. WidgetFrame이 채운다(바깥에서 쓰면 늘 true) */
export const WidgetActiveContext = createContext(true);

/** 지금 이 위젯이 보이는지 — 계속 도는 타이머 · requestAnimationFrame을 멈출 때 */
export function useWidgetActive() {
  return useContext(WidgetActiveContext);
}

/**
 * 위젯이 보이는 동안만 `ms`마다 `callback`을 부른다. `ms`가 null이면 멈춘다(일시정지 · 정지 상태).
 * 콜백은 매번 최신 것을 부른다 — 상태를 닫아 둔 콜백이어도 된다.
 */
export function useWidgetInterval(callback: () => void, ms: number | null) {
  const active = useWidgetActive();
  const saved = useRef(callback);
  saved.current = callback;
  useEffect(() => {
    if (ms === null || !active) return undefined;
    const timer = window.setInterval(() => saved.current(), ms);
    return () => window.clearInterval(timer);
  }, [ms, active]);
}

/** 위젯이 보이는 동안 `ms`마다 바뀌는 지금 시각(ms). 시계 · 카운트다운 */
export function useWidgetNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  const active = useWidgetActive();
  useEffect(() => {
    if (active) setNow(Date.now()); // 다시 보이면 바로 맞춘다
  }, [active]);
  useWidgetInterval(() => setNow(Date.now()), ms);
  return now;
}

/**
 * 위젯이 보이는 동안 매 프레임 `step(지난 프레임부터 흐른 ms)`을 부른다. 바늘 감쇠 · 흐르는 심전도처럼
 * CSS로 못 하는 연속 움직임에만 쓴다. reduced motion이어도 부른다 — 움직임을 줄이는 것은 위젯이 정한다
 */
export function useWidgetFrame(step: (elapsed: number) => void, running = true) {
  const active = useWidgetActive();
  const saved = useRef(step);
  saved.current = step;
  useEffect(() => {
    if (!running || !active) return undefined;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      saved.current(Math.min(now - last, 100));
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, active]);
}

/* ---- 머리줄 -------------------------------------------------------------------------- */

export interface WidgetHeadProps {
  /** 작은 머리글(대문자처럼 넓게 띄운 회색 글자) */
  label: ReactNode;
  icon?: IconName;
  /** 오른쪽 끝(배지 · 아이콘 버튼 · 상태 점) */
  action?: ReactNode;
  className?: string;
}

/** 타일 위 한 줄 — 아이콘 + 머리글, 오른쪽에 동작. 거의 모든 위젯의 첫 줄 */
export function WidgetHead({ label, icon, action, className }: WidgetHeadProps) {
  return (
    <div className={className ? `widget-head ${className}` : 'widget-head'}>
      <span className="widget-label">
        {icon && <Icon name={icon} size={14} />}
        {label}
      </span>
      {action}
    </div>
  );
}

/* ---- 둥근 눈금판 ------------------------------------------------------------------------ */

export interface WidgetDialProps {
  /** 눈금 수(시계 60, 나침반 72 …) */
  ticks: number;
  /** 몇 번째마다 큰 눈금인지(시계 5, 나침반 18) */
  major?: number;
  /** 눈금 모양 — 점 | 짧은 선 */
  shape?: 'dot' | 'line';
  /** 눈금 하나를 강조(지금 초 · 해의 방위) — primary */
  mark?: number;
  /** 안쪽에 방위 글자 N · E · S · W(N은 primary) — 나침반 · 태양 위치. 판 가장자리에서 떨어진 거리는 CSS `--widget-dial-cardinal-inset`(기본 15%) */
  cardinals?: boolean;
  /** 판 위에 올릴 것(바늘 · 해) — 판과 같은 정사각형 칸 */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * 정사각형 칸에 눈금을 둥글게 늘어놓은 판(시계 · 나침반 · 태양 위치). 크기는 부모가 정한다(width).
 * 바늘은 children에서 `widget-dial-hand`로 — `--angle`(deg)을 주면 가운데를 축으로 돈다.
 */
const CARDINALS = [
  ['n', 'N'],
  ['e', 'E'],
  ['s', 'S'],
  ['w', 'W'],
] as const;

export function WidgetDial({ ticks, major, shape = 'dot', mark, cardinals, children, className, style }: WidgetDialProps) {
  return (
    <div className={className ? `widget-dial ${className}` : 'widget-dial'} style={{ '--ticks': ticks, ...style } as CSSProperties}>
      <div className="widget-dial-ticks" data-shape={shape} aria-hidden="true">
        {Array.from({ length: ticks }, (_, index) => (
          <i
            key={index}
            style={{ '--i': index } as CSSProperties}
            data-major={major && index % major === 0 ? '' : undefined}
            data-mark={mark === index ? '' : undefined}
          />
        ))}
      </div>
      {cardinals &&
        CARDINALS.map(([dir, text]) => (
          <span key={dir} className="widget-dial-cardinal" data-dir={dir} aria-hidden="true">
            {text}
          </span>
        ))}
      {children}
    </div>
  );
}
