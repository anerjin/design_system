import { useEffect, useId, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  CheckboxGroup,
  Collapse,
  CopyButton,
  DescriptionList,
  EmptyState,
  HighlightText,
  Icon,
  Input,
  Join,
  Kbd,
  Modal,
  Select,
  ShortcutList,
  Skeleton,
  Status,
  Toggle,
  Tooltip,
  TooltipShortcut,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { downloadFile } from '../shared/download';
import { formatNumber } from '../shared/format';
import { isTypingTarget } from '../shared/keyboard';
import { clock, relativeTime, useNow } from '../shared/time';
import { notify } from '../shared/toast';
import { AdminConsole } from './AdminConsole';
import {
  LEVEL,
  LEVELS,
  RANGES,
  SERVICES,
  bucketize,
  createLogs,
  freshLogs,
  logTime,
  matches,
  rangeOf,
  serviceLabel,
  toJson,
  type Filters,
  type Level,
  type LogEntry,
  type Range,
  type Service,
} from './admin-logs-data';
import { LogHistogram } from './admin-logs-histogram';
import './admin-logs.css';

/**
 * NW-L-ADMIN-LOGS — 관리 콘솔 · 로그 탐색.
 * 검색(메시지·trace id·속성 key:value) · 서비스 · 기간(15분/1시간/24시간) · 레벨 알약(개수) → 시간대 막대(누르면 그 구간만)
 * → 로그 목록(줄을 펼치면 속성·JSON 복사·같은 trace만 보기). 실시간을 켜면 2.5초마다 새 로그가 맨 위에 들어온다
 * (위에 끼어도 읽던 자리는 그대로 — 스크롤 고정). 단축키 / 검색 · L 실시간 · ? 목록.
 */

const PAGE = 60;
const ALL_LEVELS: Level[] = [...LEVELS];

export function AdminLogsLayout() {
  const uid = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(Date.now);
  const [logs, setLogs] = useState(() => createLogs(now));
  const [range, setRange] = useState<Range>('1h');
  const [filters, setFilters] = useState<Filters>({ query: '', levels: ALL_LEVELS, service: 'all', window: null });
  const [limit, setLimit] = useState(PAGE);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [spoken, announce] = useAnnouncer();
  const tick = useRef(1);
  // "n초 전 갱신"이 흐르게
  const clockNow = useNow(5_000);

  const { span } = rangeOf(range);
  const since = now - span;
  const inRange = logs.filter((entry) => entry.at >= since);
  // 막대·레벨 개수는 레벨과 구간을 빼고 센다(무엇을 고를지 보이도록)
  const base = inRange.filter((entry) => matches(entry, { ...filters, levels: ALL_LEVELS, window: null }, since));
  const buckets = bucketize(base.filter((entry) => filters.levels.includes(entry.level)), range, now);
  const visible = inRange.filter((entry) => matches(entry, filters, since));
  const shown = visible.slice(0, limit);
  const filtered = filters.query.trim() !== '' || filters.service !== 'all' || filters.window !== null || filters.levels.length < LEVELS.length;

  const patch = (next: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...next }));
    setLimit(PAGE);
  };
  const reset = () => patch({ query: '', levels: ALL_LEVELS, service: 'all', window: null });

  /** 기간을 바꾸면 잠깐 불러오는 모습(서버 조회 흉내) */
  const changeRange = (next: Range) => {
    if (next === range) return;
    setRange(next);
    patch({ window: null });
    setLoading(true);
  };
  useEffect(() => {
    if (!loading) return undefined;
    const timer = window.setTimeout(() => setLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, [loading]);

  // 실시간: 새 로그를 맨 위에 넣고 기준 시각을 옮긴다
  useEffect(() => {
    if (!live) return undefined;
    const timer = window.setInterval(() => {
      const at = Date.now();
      tick.current += 1;
      setNow(at);
      setLogs((list) => [...freshLogs(at, tick.current), ...list]);
    }, 2_500);
    return () => window.clearInterval(timer);
  }, [live]);

  const toggleLive = (next: boolean) => {
    setLive(next);
    if (next) setNow(Date.now());
    announce(next ? '실시간으로 새 로그를 받습니다.' : '실시간을 멈췄습니다.');
  };
  const latest = useRef({ live, toggleLive });
  latest.current = { live, toggleLive };

  // 단축키: / 검색 · L 실시간 · ? 목록 (입력 중·수정키·대화상자가 떠 있으면 무시)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
      if (event.key === '/') {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === 'l' || event.key === 'L') {
        event.preventDefault();
        latest.current.toggleLive(!latest.current.live);
      } else if (event.key === '?') {
        event.preventDefault();
        setHelp(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const exportJson = () => {
    downloadFile('neowave-logs.ndjson', visible.map((entry) => JSON.stringify(JSON.parse(toJson(entry)))).join('\n'), 'application/x-ndjson');
    notify.success(`로그 ${formatNumber(visible.length)}건을 내보냈습니다.`);
  };

  const levelCount = (level: Level) => base.filter((entry) => entry.level === level).length;
  const windowLabel = filters.window
    ? `${clock(filters.window[0], { hour12: false })}–${clock(filters.window[1], { hour12: false })}`
    : '';

  const row = (entry: LogEntry) => (
    <li key={entry.id} className="admin-logs-row" data-level={entry.level}>
      <Collapse
        variant="ghost"
        open={open === entry.id}
        onOpenChange={(next) => setOpen(next ? entry.id : null)}
        title={
          <span className="admin-logs-line">
            <time className="admin-logs-time" dateTime={new Date(entry.at).toISOString()}>
              {logTime(entry.at)}
            </time>
            <Badge size="xs" variant="soft" color={LEVEL[entry.level].color} className="admin-logs-level">
              {LEVEL[entry.level].label}
            </Badge>
            <span className="admin-logs-service">{serviceLabel(entry.service)}</span>
            <span className="admin-logs-message">
              <HighlightText text={entry.message} query={filters.query} />
            </span>
          </span>
        }
      >
        <div className="admin-logs-detail">
          <DescriptionList
            items={[
              { key: 'time', label: '시각', value: `${new Date(entry.at).toLocaleString('ko-KR')} (${relativeTime(entry.at, clockNow)})` },
              { key: 'trace', label: 'trace id', value: <code className="admin-logs-code">{entry.traceId}</code> },
              ...Object.entries(entry.attrs).map(([key, value]) => ({
                key,
                label: key,
                value: <code className="admin-logs-code">{String(value)}</code>,
              })),
            ]}
          />
          <div className="admin-logs-detail-actions">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Icon name="link" size={14} />}
              onClick={() => {
                patch({ query: entry.traceId, levels: ALL_LEVELS, service: 'all', window: null });
                announce(`trace ${entry.traceId}의 로그만 봅니다.`);
              }}
            >
              같은 trace만 보기
            </Button>
            <CopyButton size="sm" variant="ghost" value={() => toJson(entry)} label="JSON 복사" copiedLabel="복사함" />
          </div>
        </div>
      </Collapse>
    </li>
  );

  return (
    <AdminConsole
      section="logs"
      title="로그"
      titleId={`${uid}-title`}
      description="서비스 로그를 검색하고 실시간으로 따라갑니다. 오류가 몰린 구간을 눌러 좁혀 보세요."
      actions={
        <>
          <Toggle size="sm" label="실시간" checked={live} onChange={(event) => toggleLive(event.target.checked)} aria-keyshortcuts="L" />
          <Button size="sm" variant="outline" leftIcon={<Icon name="download" size={15} />} disabled={!visible.length} onClick={exportJson}>
            내보내기
          </Button>
          <Tooltip content={<TooltipShortcut label="단축키" keys={['?']} />} placement="bottom">
            <Button size="sm" variant="ghost" shape="circle" aria-label="단축키 보기" aria-keyshortcuts="?" onClick={() => setHelp(true)}>
              <Icon name="circle-help" size={18} />
            </Button>
          </Tooltip>
        </>
      }
    >
      <Card className="admin-logs-card">
        <Card.Body className="admin-logs-body">
          <div className="admin-logs-toolbar">
            <Input
              ref={searchRef}
              type="search"
              size="sm"
              className="admin-logs-search"
              aria-label="로그 검색 — 메시지, trace id, 속성(status:500)"
              aria-keyshortcuts="/"
              placeholder="메시지·trace id·status:500 검색"
              leftIcon={<Icon name="search" size={16} />}
              rightIcon={<Kbd size="xs">/</Kbd>}
              clearable
              value={filters.query}
              onChange={(event) => patch({ query: event.target.value })}
            />
            <Select
              size="sm"
              aria-label="서비스"
              className="admin-logs-service-filter"
              value={filters.service}
              options={[{ value: 'all', label: '모든 서비스' }, ...SERVICES]}
              onChange={(event) => patch({ service: event.target.value as 'all' | Service })}
            />
            <Join segmented role="group" aria-label="기간">
              {RANGES.map((item) => (
                <Button key={item.value} size="sm" aria-pressed={range === item.value} onClick={() => changeRange(item.value)}>
                  {item.label}
                </Button>
              ))}
            </Join>
          </div>

          <CheckboxGroup label="레벨" inline className="admin-logs-levels">
            {LEVELS.map((level) => (
              <Checkbox
                key={level}
                variant="chip"
                checked={filters.levels.includes(level)}
                onChange={(event) =>
                  patch({
                    levels: event.target.checked
                      ? LEVELS.filter((item) => item === level || filters.levels.includes(item))
                      : filters.levels.filter((item) => item !== level),
                  })
                }
                label={
                  <>
                    <Icon name={LEVEL[level].icon} size={14} className="admin-logs-level-icon" data-level={level} />
                    {LEVEL[level].label}
                    <Badge size="sm" count={levelCount(level)} max={999} />
                  </>
                }
              />
            ))}
          </CheckboxGroup>

          <LogHistogram
            buckets={buckets}
            selected={filters.window?.[0] ?? null}
            onSelect={(start) => {
              const bucket = buckets.find((item) => item.start === start);
              patch({ window: bucket ? [bucket.start, bucket.end] : null });
            }}
          />

          <div className="admin-logs-summary">
            <p className="admin-logs-count" aria-live="polite" aria-atomic="true">
              로그 {formatNumber(visible.length)}건{filtered ? ` · 전체 ${formatNumber(inRange.length)}건 중` : ''}
            </p>
            {filters.window && (
              <Badge size="sm" variant="outline" closable closeLabel="구간 선택 풀기" onClose={() => patch({ window: null })}>
                {windowLabel}
              </Badge>
            )}
            {filtered && (
              <Button size="xs" variant="ghost" onClick={reset}>
                필터 초기화
              </Button>
            )}
            <span className="admin-logs-live">
              <Status size="sm" color={live ? 'success' : undefined} pulse={live} aria-hidden="true" />
              {live ? '실시간' : `${clock(now, { hour12: false })} 기준 · ${relativeTime(now, clockNow)}`}
            </span>
          </div>

          {loading ? (
            <div className="admin-logs-loading" aria-busy="true" aria-label="로그를 불러오는 중">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="admin-logs-skeleton" />
              ))}
            </div>
          ) : shown.length ? (
            <>
              <ol className="admin-logs-list" aria-label="로그">
                {shown.map(row)}
              </ol>
              {visible.length > shown.length && (
                <Button size="sm" variant="surface" className="admin-logs-more" onClick={() => setLimit((value) => value + PAGE)}>
                  {Math.min(PAGE, visible.length - shown.length)}건 더 보기
                </Button>
              )}
            </>
          ) : (
            <EmptyState
              variant="dashed"
              icon={<Icon name="scroll-text" />}
              title="조건에 맞는 로그가 없습니다"
              description={
                filters.query.trim()
                  ? `‘${filters.query.trim()}’ 검색어나 레벨, 서비스, 기간을 바꿔 보세요.`
                  : '레벨이나 서비스, 기간을 바꿔 보세요.'
              }
              actions={
                filtered ? (
                  <Button size="sm" variant="surface" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={reset}>
                    필터 초기화
                  </Button>
                ) : undefined
              }
            />
          )}
        </Card.Body>
      </Card>

      <Modal open={help} onClose={() => setHelp(false)} size="sm" title="단축키">
        <ShortcutList
          items={[
            { label: '검색으로 이동', keys: ['/'] },
            { label: '실시간 켜기·끄기', keys: ['L'] },
            { label: '줄 펼치기·접기', keys: ['Enter'] },
            { label: '이 목록', keys: ['?'] },
          ]}
        />
      </Modal>
      <LiveRegion message={spoken} />
    </AdminConsole>
  );
}
