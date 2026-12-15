import './wg-system-monitor.css';
import { useState, type CSSProperties } from 'react';
import { Badge, Button, Icon, Sparkline, Status } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface SystemMetric {
  key: string;
  label: string;
  unit: string;
  /** 평소 값 — 값은 이 둘레를 오르내린다 */
  base: number;
  /** 한 번에 흔들리는 폭 */
  jitter: number;
  /** 소수 자릿수 */
  digits?: number;
  /** 이 값이 되면 주의(warning). above = 넘으면, below = 밑돌면 */
  warn: { above?: number; below?: number };
  /** 진단에서 주의일 때 말할 문장 */
  advice: string;
}

export interface SystemMonitorWidgetProps {
  /** 네 칸(2 × 2) */
  metrics?: readonly SystemMetric[];
}

const METRICS: SystemMetric[] = [
  { key: 'temp', label: '칩 온도', unit: '°C', base: 42, jitter: 1.6, warn: { above: 80 }, advice: '칩 온도가 높습니다' },
  { key: 'memory', label: '메모리', unit: '%', base: 64, jitter: 3, warn: { above: 85 }, advice: '메모리가 부족합니다' },
  { key: 'npu', label: 'NPU', unit: 'TOPS', base: 1.2, jitter: 0.25, digits: 1, warn: { above: 4 }, advice: 'NPU 부하가 큽니다' },
  { key: 'signal', label: '무선 신호', unit: 'dBm', base: -74, jitter: 5, warn: { below: -80 }, advice: '무선 신호가 약합니다' },
];
const TICK_MS = 1500;
const DIAGNOSE_MS = 1200;
const HISTORY = 16;

const isWarn = (metric: SystemMetric, value: number) =>
  (metric.warn.above !== undefined && value >= metric.warn.above) || (metric.warn.below !== undefined && value <= metric.warn.below);

/** 음수는 진짜 빼기표(−)로 */
const show = (metric: SystemMetric, value: number) => {
  const text = formatNumber(Math.abs(value), { minimumFractionDigits: metric.digits ?? 0, maximumFractionDigits: metric.digits ?? 0 });
  return value < 0 ? `−${text}` : text;
};

/** 평소 값으로 끌려오며 흔들린다 */
const step = (metric: SystemMetric, value: number) => value + (metric.base - value) * 0.25 + (Math.random() - 0.5) * 2 * metric.jitter;

/**
 * 시스템 모니터 — 칩 온도 · 메모리 · NPU · 무선 신호를 1.5초마다 읽는 2 × 2 칸(상태 점 · 값 · 작은 추이 선).
 * '진단'을 누르면 잠시 돈 뒤 '정상'(success) 또는 '확인 필요'(warning) 배지를 붙이고 결과를 읽어 준다.
 */
export function SystemMonitorWidget({ metrics = METRICS }: SystemMonitorWidgetProps) {
  const [history, setHistory] = useState(() =>
    metrics.map((metric) => {
      let value = metric.base;
      return Array.from({ length: HISTORY }, () => (value = step(metric, value)));
    }),
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<'ok' | 'warn' | null>(null);
  const [announcement, announce] = useAnnouncer();
  const latest = history.map((values) => values[values.length - 1]);

  useWidgetInterval(() => {
    setHistory((list) => list.map((values, index) => [...values.slice(1), step(metrics[index], values[values.length - 1])]));
  }, TICK_MS);

  useWidgetInterval(
    () => {
      const warnings = metrics.filter((metric, index) => isWarn(metric, latest[index]));
      setRunning(false);
      setResult(warnings.length ? 'warn' : 'ok');
      announce(
        warnings.length
          ? `진단을 마쳤습니다. ${warnings.map((metric) => metric.advice).join(', ')}.`
          : '진단을 마쳤습니다. 모두 정상입니다.',
      );
    },
    running ? DIAGNOSE_MS : null,
  );

  const diagnose = () => {
    setResult(null);
    setRunning(true);
    announce('진단 중입니다.');
  };

  return (
    <div className="wg-system-monitor">
      <WidgetHead
        label="시스템"
        icon="cpu"
        action={
          <span className="wg-system-monitor-actions">
            {result && (
              <Badge size="sm" variant="soft" color={result === 'ok' ? 'success' : 'warning'} className="wg-system-monitor-result">
                {result === 'ok' ? '정상' : '확인 필요'}
              </Badge>
            )}
            <Button
              size="xs"
              variant="surface"
              loading={running}
              leftIcon={<Icon name="activity" size={12} />}
              onClick={diagnose}
            >
              진단
            </Button>
          </span>
        }
      />
      <ul className="wg-system-monitor-grid">
        {metrics.map((metric, index) => {
          const value = latest[index];
          const warn = isWarn(metric, value);
          return (
            <li key={metric.key} className="wg-system-monitor-cell" style={{ '--i': index } as CSSProperties}>
              <span className="wg-system-monitor-name">
                <span className="widget-label">{metric.label}</span>
                <Status size="sm" color={warn ? 'warning' : 'success'} label={`${metric.label} ${warn ? '주의' : '정상'}`} />
              </span>
              <span className="wg-system-monitor-value">
                <span className="widget-figure widget-figure--sm">{show(metric, value)}</span>
                <span className="widget-unit">{metric.unit}</span>
              </span>
              <Sparkline
                className="wg-system-monitor-trend"
                values={history[index]}
                color="neutral"
                min={metric.base - metric.jitter * 3}
                max={metric.base + metric.jitter * 3}
                marker={false}
                height="100%"
                aria-hidden="true"
              />
            </li>
          );
        })}
      </ul>
      <LiveRegion message={announcement} />
    </div>
  );
}
