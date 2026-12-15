import './wg-compass.css';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { prefersReducedMotion } from '../shared/motion';
import { WidgetDial, useWidgetFrame } from './widget-parts';

export interface CompassWidgetProps {
  /** 처음 가리키는 방향(도, 북쪽 0 · 시계 방향) */
  initialHeading?: number;
}

const NAMES = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
/** 스프링 — 단단함 · 감쇠(덜 감쇠돼 한 번 넘쳤다가 자리를 잡는다) */
const STIFFNESS = 26;
const DAMPING = 3.6;

const wrap = (deg: number) => ((Math.round(deg) % 360) + 360) % 360;
const nameOf = (deg: number) => NAMES[Math.round(wrap(deg) / 45) % 8];

/**
 * 나침반 — 72눈금 판 위 두 색 바늘(북쪽 primary · 남쪽 회색). 바늘은 감쇠 스프링으로 목표 방향을 쫓고,
 * 목표가 조금씩 흔들려 늘 살짝 떤다(useWidgetFrame). 타일을 누르면 새 방향을 골라 바늘이 휙 돌아 넘쳤다가 멈춘다.
 * 각도는 이어 쌓는다 — 359° → 1°에서 바늘이 한 바퀴 거꾸로 돌지 않는다. Reduced motion이면 바늘을 바로 옮긴다.
 */
export function CompassWidget({ initialHeading = 32 }: CompassWidgetProps) {
  const reduced = prefersReducedMotion();
  const [target, setTarget] = useState(initialHeading);
  const [heading, setHeading] = useState(wrap(initialHeading));
  const [announcement, announce] = useAnnouncer();
  const hand = useRef<HTMLDivElement>(null);
  // 처음 보일 때 바늘이 비스듬한 곳에서 돌아 들어온다
  const sim = useRef({ angle: initialHeading - 80, velocity: 0, target: initialHeading, time: 0 });

  useLayoutEffect(() => {
    if (!reduced) hand.current?.style.setProperty('--angle', String(sim.current.angle));
  }, [reduced]);

  useWidgetFrame((elapsed) => {
    const s = sim.current;
    const dt = elapsed / 1000;
    s.time += dt;
    // 자기장을 찾는 떨림 — 느린 사인 둘을 겹친 ±3° 남짓
    const jitter = 2.2 * Math.sin(s.time * 1.7) + 1.1 * Math.sin(s.time * 4.3 + 1);
    const accel = STIFFNESS * (s.target + jitter - s.angle) - DAMPING * s.velocity;
    s.velocity += accel * dt;
    s.angle += s.velocity * dt;
    hand.current?.style.setProperty('--angle', s.angle.toFixed(2));
    const shown = wrap(s.angle);
    setHeading((current) => (current === shown ? current : shown));
  }, !reduced);

  const spin = () => {
    const s = sim.current;
    const from = reduced ? target : s.angle;
    // 지금에서 60° 이상 떨어진 방향 — 가까운 쪽으로 돈다(각도를 이어 쌓는다)
    let delta = 0;
    while (Math.abs(delta) < 60) delta = Math.random() * 360 - 180;
    const next = from + delta;
    s.target = next;
    setTarget(next);
    if (reduced) setHeading(wrap(next));
    announce(`${wrap(next)}°, ${nameOf(next)} 쪽으로 돌렸습니다.`);
  };

  return (
    <div className="wg-compass">
      <span className="nw-sr-only">
        나침반 {wrap(target)}°, {nameOf(target)}
      </span>
      <button type="button" className="widget-press wg-compass-press" aria-label="나침반 돌리기" onClick={spin}>
        <WidgetDial ticks={72} major={18} shape="line" mark={Math.round(heading / 5) % 72} className="wg-compass-dial" cardinals>
          <div
            ref={hand}
            className="widget-dial-hand wg-compass-needle"
            style={reduced ? ({ '--angle': target } as CSSProperties) : undefined}
          />
          <span className="wg-compass-cap" />
        </WidgetDial>
        <span className="wg-compass-readout" aria-hidden="true">
          <span className="widget-figure widget-figure--sm">{heading}°</span>
          <span className="widget-label wg-compass-name">{nameOf(heading)}</span>
        </span>
      </button>
      <LiveRegion message={announcement} />
    </div>
  );
}
