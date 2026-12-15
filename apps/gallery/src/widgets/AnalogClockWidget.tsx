import './wg-analog-clock.css';
import { useState, type CSSProperties } from 'react';
import { WidgetDial, useWidgetNow } from './widget-parts';

export interface AnalogClockWidgetProps {
  /** 처음 초침 — 흐름(sweep) | 째깍(tick) */
  initialMode?: 'sweep' | 'tick';
}

const TIME = new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' });

/**
 * 아날로그 시계 — 60점 눈금판(5분마다 큰 점) 위 시 · 분 · 초침. 타일을 누르면 초침이 흐름 ↔ 째깍으로 바뀐다.
 * 각도는 오늘 0시부터 쌓아(줄지 않게) 59초 → 0초에서 바늘이 거꾸로 돌지 않는다.
 */
export function AnalogClockWidget({ initialMode = 'sweep' }: AnalogClockWidgetProps) {
  const [mode, setMode] = useState(initialMode);
  const now = useWidgetNow(1000);
  const date = new Date(now);
  const seconds = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
  const tick = mode === 'tick';
  return (
    <div className="wg-analog-clock">
      <span className="nw-sr-only">
        지금 {TIME.format(date)}
      </span>
      <button
        type="button"
        className="widget-press wg-analog-clock-press"
        aria-pressed={tick}
        aria-label="째깍이는 초침"
        onClick={() => setMode(tick ? 'sweep' : 'tick')}
      >
        <WidgetDial ticks={60} major={5} mark={tick ? date.getSeconds() : undefined} className="wg-analog-clock-dial">
          <div className="widget-dial-hand wg-analog-clock-hour" style={{ '--angle': seconds / 120 } as CSSProperties} />
          <div className="widget-dial-hand wg-analog-clock-minute" style={{ '--angle': seconds / 10 } as CSSProperties} />
          {/* key: 모드를 바꿀 때 새로 그려, 흐름 → 째깍에서 바늘이 여러 바퀴 감기지 않게 */}
          <div
            key={mode}
            className={tick ? 'widget-dial-hand wg-analog-clock-second' : 'widget-dial-hand wg-analog-clock-second is-sweep'}
            style={
              {
                '--angle': seconds * 6,
                // 흐름: 60초 한 바퀴 애니메이션을 지금 초 위치에서 시작한다
                animationDelay: `-${now % 60000}ms`,
              } as CSSProperties
            }
          />
          <span className="wg-analog-clock-cap" />
        </WidgetDial>
        <span className="widget-label wg-analog-clock-mode" aria-hidden="true">
          {tick ? '째깍 · 눌러서 흐름' : '흐름 · 눌러서 째깍'}
        </span>
      </button>
    </div>
  );
}
