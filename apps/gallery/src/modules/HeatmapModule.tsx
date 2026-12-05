import './heatmap.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AutoHeight,
  Button,
  CalendarHeatmap,
  DescriptionList,
  EmptyState,
  Icon,
  Join,
  Select,
  Skeleton,
  Stat,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { useElementWidth } from '../shared/size';
import {
  ACTIVITY_KINDS,
  JOINED,
  KIND_LABEL,
  activityYear,
  keyOf,
  streaks,
  total,
  type ActivityDay,
  type ActivityKind,
} from './heatmapData';

export interface HeatmapModuleProps {
  /** 오늘 — 올해는 오늘까지만 그린다 (기본: 지금) */
  today?: Date;
  /** 고를 수 있는 해(최근 것부터). 기본: 올해부터 4년 */
  years?: number[];
  /** 한 해의 활동을 불러온다 (기본: 데모 데이터, 가입한 해는 처음 한 번 실패) */
  loadYear?: (year: number) => Promise<ActivityDay[]>;
  /** 날을 골랐을 때 */
  onSelectDay?: (date: string, day: ActivityDay | undefined) => void;
}

type Status = 'loading' | 'error' | 'ready';

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const longDay = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 ${WEEKDAYS[new Date(y, m - 1, d).getDay()]}`;
};

export function HeatmapModule({ today: todayProp, years: yearsProp, loadYear, onSelectDay }: HeatmapModuleProps) {
  const today = useMemo(() => todayProp ?? new Date(), [todayProp]);
  const thisYear = today.getFullYear();
  const years = yearsProp ?? [thisYear, thisYear - 1, thisYear - 2, thisYear - 3];

  // 데모 불러오기 — 가입한 해는 첫 시도에 실패해서 오류 상태를 볼 수 있다
  const failedOnce = useRef(new Set<number>());
  const load = useMemo(
    () =>
      loadYear ??
      ((year: number) =>
        new Promise<ActivityDay[]>((resolve, reject) => {
          window.setTimeout(() => {
            if (year === Number(JOINED.slice(0, 4)) && !failedOnce.current.has(year)) {
              failedOnce.current.add(year);
              reject(new Error('network'));
            } else resolve(activityYear(year, today));
          }, 550);
        })),
    [loadYear, today],
  );

  const [year, setYear] = useState(years[0]);
  const [kind, setKind] = useState<ActivityKind | 'all'>('all');
  const [days, setDays] = useState<ActivityDay[]>(() => activityYear(years[0], today));
  const [status, setStatus] = useState<Status>('ready');
  const [selected, setSelected] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const request = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  // 좁으면 지표를 두 줄(2 + 2)로 — 한 줄 넷은 값이 겹친다
  const compact = useElementWidth(rootRef) < 520;

  const fetchYear = (next: number) => {
    const id = (request.current += 1);
    setStatus('loading');
    setSelected(null);
    load(next).then(
      (list) => {
        if (id !== request.current) return;
        setDays(list);
        setStatus('ready');
        const sum = list.reduce((s, day) => s + total(day, 'all'), 0);
        announce(list.length ? `${next}년 활동 ${formatNumber(sum)}건을 불러왔어요.` : `${next}년에는 활동이 없어요.`);
      },
      () => {
        if (id !== request.current) return;
        setStatus('error');
        announce(`${next}년 활동을 불러오지 못했어요.`);
      },
    );
  };

  useEffect(() => () => void (request.current += 1), []);

  const changeYear = (next: number) => {
    setYear(next);
    fetchYear(next);
  };

  const byDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);
  const data = useMemo(() => days.map((day) => ({ date: day.date, value: total(day, kind) })), [days, kind]);
  const active = data.filter((day) => day.value > 0);
  const sum = active.reduce((s, day) => s + day.value, 0);
  const { longest, current } = streaks(
    active.map((day) => day.date),
    today,
  );
  const weekdaySums = Array.from({ length: 7 }, () => 0);
  for (const day of active) {
    const [y, m, d] = day.date.split('-').map(Number);
    weekdaySums[new Date(y, m - 1, d).getDay()] += day.value;
  }
  const busiest = weekdaySums.indexOf(Math.max(...weekdaySums));
  const kindLabel = ACTIVITY_KINDS.find((item) => item.key === kind)!.label;
  const end = year === thisYear ? keyOf(today) : `${year}-12-31`;

  const select = (date: string) => {
    setSelected(date);
    const day = byDate.get(date);
    onSelectDay?.(date, day);
    announce(`${longDay(date)}, ${kind === 'all' ? '활동' : kindLabel} ${day ? total(day, kind) : 0}건`);
  };

  const picked = selected ? byDate.get(selected) : undefined;
  const pickedTotal = picked ? total(picked, kind) : 0;

  return (
    <div ref={rootRef} className="heatmap">
      <div className="heatmap-head">
        <Join segmented aria-label="활동 종류">
          {ACTIVITY_KINDS.map((item) => (
            <Button key={item.key} size="sm" aria-pressed={kind === item.key} onClick={() => setKind(item.key)}>
              {item.label}
            </Button>
          ))}
        </Join>
        <Select
          size="sm"
          aria-label="연도"
          className="heatmap-year"
          value={String(year)}
          onChange={(event) => changeYear(Number(event.target.value))}
          options={years.map((y) => ({ value: String(y), label: `${y}년` }))}
        />
      </div>

      <AutoHeight>
        {status === 'loading' ? (
          <div className="heatmap-loading" aria-busy="true" aria-label={`${year}년 활동을 불러오는 중`}>
            <div className="heatmap-stats">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="heatmap-skeleton-stat" />
              ))}
            </div>
            <Skeleton className="heatmap-skeleton-grid" />
          </div>
        ) : status === 'error' ? (
          <Alert
            color="error"
            title={`${year}년 활동을 불러오지 못했어요`}
            description="잠시 뒤에 다시 시도해 주세요."
            actions={
              <Button size="sm" variant="surface" onClick={() => fetchYear(year)}>
                다시 시도
              </Button>
            }
          />
        ) : days.length === 0 ? (
          <EmptyState
            size="sm"
            variant="dashed"
            icon={<Icon name="calendar" size={28} />}
            title={`${year}년에는 활동이 없어요`}
            description={year < Number(JOINED.slice(0, 4)) ? '가입하기 전이에요.' : '활동이 쌓이면 여기에 칸이 채워져요.'}
            actions={
              <Button size="sm" variant="surface" onClick={() => changeYear(thisYear)}>
                올해 보기
              </Button>
            }
          />
        ) : (
          <div className="heatmap-body">
            {(() => {
              const stats = [
                { id: 'sum', title: `${kindLabel} 합계`, value: `${formatNumber(sum)}건` },
                { id: 'days', title: '활동한 날', value: `${active.length}일` },
                { id: 'longest', title: '가장 긴 연속', value: `${longest}일` },
                year === thisYear
                  ? { id: 'current', title: '현재 연속', value: `${current}일`, description: current ? '오늘도 이어 가 보세요' : '오늘 시작해 보세요' }
                  : { id: 'busiest', title: '가장 활발한 요일', value: sum ? WEEKDAYS[busiest] : '–' },
              ];
              return compact ? (
                <div className="heatmap-stats-rows">
                  <Stat bare size="sm" items={stats.slice(0, 2)} />
                  <Stat bare size="sm" items={stats.slice(2)} />
                </div>
              ) : (
                <Stat bare size="sm" items={stats} />
              );
            })()}
            <CalendarHeatmap
              data={data}
              start={`${year}-01-01`}
              end={end}
              label={`${year}년 ${kindLabel} 기록`}
              formatValue={(value) => (value > 0 ? `${kind === 'all' ? '활동' : kindLabel} ${formatNumber(value)}건` : '활동 없음')}
              selected={selected ?? undefined}
              onSelect={select}
              footer={`${year}년 · ${kindLabel} ${formatNumber(sum)}건`}
            />
            <div className="heatmap-day" aria-live="off">
              {selected ? (
                <div key={selected} className="heatmap-day-card">
                  <strong className="heatmap-day-title">{longDay(selected)}</strong>
                  {pickedTotal > 0 && picked ? (
                    <DescriptionList
                      size="sm"
                      layout="row"
                      items={[
                        ...(Object.keys(KIND_LABEL) as ActivityKind[])
                          .filter((key) => kind === 'all' || key === kind)
                          .map((key) => ({ key, label: KIND_LABEL[key], value: `${picked[key]}건` })),
                        ...(kind === 'all' ? [{ key: 'sum', label: '합계', value: `${pickedTotal}건`, emphasis: true }] : []),
                      ]}
                    />
                  ) : (
                    <p className="module-muted module-small">이날은 {kind === 'all' ? '' : `${kindLabel} `}활동이 없어요.</p>
                  )}
                </div>
              ) : (
                <p className="module-muted module-small">칸을 누르거나 Enter로 고르면 그날의 활동이 나와요.</p>
              )}
            </div>
          </div>
        )}
      </AutoHeight>
      <LiveRegion message={announcement} />
    </div>
  );
}
