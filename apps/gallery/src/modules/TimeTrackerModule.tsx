import './time-tracker.css';
import { useId, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  Fieldset,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Modal,
  Select,
  SlidingNumber,
  Status,
  legendSeriesColor,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { clock, durationText, useNow } from '../shared/time';

export interface TimeProject {
  id: string;
  name: string;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  note: string;
  /** 시작 시각(ms) */
  start: number;
  /** 끝 시각(ms) — 기록 중이면 null */
  end: number | null;
}

export interface TimeTrackerModuleProps {
  projects?: TimeProject[];
  /** 오늘 기록 (기본: 지금 직전까지의 데모). []이면 빈 상태부터 */
  initialEntries?: TimeEntry[];
  /** 하루 목표(시간) @default 8 */
  goalHours?: number;
  /** 기록이 바뀔 때 */
  onChange?: (entries: TimeEntry[]) => void;
}

const PROJECTS: TimeProject[] = [
  { id: 'design', name: '디자인 시스템' },
  { id: 'client', name: '고객사 리뉴얼' },
  { id: 'hiring', name: '채용' },
  { id: 'ops', name: '운영 · 회의' },
];

const MINUTE = 60_000;
const startOfDay = (at: number) => {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** 지금 직전부터 거꾸로 쌓은 오늘 기록 — 새벽이면 있는 만큼만 */
function demoEntries(now: number): TimeEntry[] {
  const plan: [string, string, number][] = [
    ['ops', '주간 회의', 35],
    ['design', '토큰 정리 · 다크 모드 대비 점검', 95],
    ['client', '메인 화면 시안 피드백 반영', 70],
    ['hiring', '포트폴리오 검토', 40],
    ['design', '버튼 상태 문서화', 55],
  ];
  const floor = startOfDay(now) + 8 * 60 * MINUTE;
  const entries: TimeEntry[] = [];
  let cursor = now - 20 * MINUTE;
  for (const [projectId, note, minutes] of plan.reverse()) {
    const start = cursor - minutes * MINUTE;
    if (start < floor) break;
    entries.push({ id: newId('time'), projectId, note, start, end: cursor });
    cursor = start - 15 * MINUTE;
  }
  return entries;
}

const two = (n: number) => ({ value: n, format: { minimumIntegerDigits: 2 } as Intl.NumberFormatOptions });
const timeValue = (at: number) => {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function TimeTrackerModule({ projects = PROJECTS, initialEntries, goalHours = 8, onChange }: TimeTrackerModuleProps) {
  const id = useId();
  const [entries, setEntriesState] = useState<TimeEntry[]>(() => initialEntries ?? demoEntries(Date.now()));
  const [note, setNote] = useState('');
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const [announcement, announce] = useAnnouncer();
  const running = entries.find((entry) => entry.end === null) ?? null;
  const now = useNow(1000, running !== null);
  const noteInput = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // 직접 추가
  const [manualOpen, setManualOpen] = useState(false);
  const [manual, setManual] = useState({ note: '', projectId: projects[0]?.id ?? '', start: '', end: '' });
  const [manualError, setManualError] = useState<{ field: 'start' | 'end' | null; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const setEntries = (next: (current: TimeEntry[]) => TimeEntry[]) =>
    setEntriesState((current) => {
      const value = next(current);
      onChange?.(value);
      return value;
    });

  const colorOf = (pid: string) => legendSeriesColor(Math.max(0, projects.findIndex((p) => p.id === pid)));
  const nameOf = (pid: string) => projects.find((p) => p.id === pid)?.name ?? '프로젝트 없음';
  const lengthOf = (entry: TimeEntry) => ((entry.end ?? now) - entry.start) / 1000;

  const sorted = useMemo(() => [...entries].sort((a, b) => b.start - a.start), [entries]);
  const total = entries.reduce((sum, entry) => sum + lengthOf(entry), 0);
  const perProject = projects
    .map((project) => ({ project, seconds: entries.filter((e) => e.projectId === project.id).reduce((s, e) => s + lengthOf(e), 0) }))
    .filter((row) => row.seconds > 0)
    .sort((a, b) => b.seconds - a.seconds);
  const goal = goalHours * 3600;

  const elapsed = running ? Math.max(0, Math.floor((now - running.start) / 1000)) : 0;

  const startStop = (event?: FormEvent) => {
    event?.preventDefault();
    if (running) {
      const end = Date.now();
      setEntries((current) => current.map((entry) => (entry.id === running.id ? { ...entry, end } : entry)));
      announce(`‘${running.note || nameOf(running.projectId)}’ ${durationText((end - running.start) / 1000)} 기록했어요.`);
      // 입력칸은 다시 그려진 뒤에야 켜진다
      requestAnimationFrame(() => noteInput.current?.focus());
      return;
    }
    const entry: TimeEntry = { id: newId('time'), projectId, note: note.trim(), start: Date.now(), end: null };
    setEntries((current) => [...current, entry]);
    setNote('');
    announce(`${nameOf(projectId)} 기록을 시작했어요.`);
  };

  const remove = (entry: TimeEntry) => {
    const index = sorted.findIndex((e) => e.id === entry.id);
    const next = sorted[index + 1] ?? sorted[index - 1];
    setEntries((current) => current.filter((e) => e.id !== entry.id));
    announce(`‘${entry.note || nameOf(entry.projectId)}’ 기록을 지웠어요.`);
    requestAnimationFrame(() => {
      const target = next ? listRef.current?.querySelector<HTMLElement>(`[data-entry="${next.id}"] .time-tracker-remove`) : null;
      (target ?? addButton.current)?.focus();
    });
  };

  const openManual = () => {
    const end = running ? running.start : Date.now();
    setManual({ note: '', projectId, start: timeValue(end - 30 * MINUTE), end: timeValue(end) });
    setManualError(null);
    setManualOpen(true);
  };

  const saveManual = (event: FormEvent) => {
    event.preventDefault();
    const day = startOfDay(Date.now());
    const at = (value: string) => {
      const match = /^(\d{1,2}):(\d{2})$/.exec(value);
      return match ? day + (Number(match[1]) * 60 + Number(match[2])) * MINUTE : NaN;
    };
    const start = at(manual.start);
    const end = at(manual.end);
    const fail = (field: 'start' | 'end', text: string) => {
      setManualError({ field, text });
      document.getElementById(`${id}-${field}`)?.focus();
    };
    if (Number.isNaN(start)) return fail('start', '시작 시각을 입력해 주세요.');
    if (Number.isNaN(end)) return fail('end', '끝 시각을 입력해 주세요.');
    if (end <= start) return fail('end', '끝 시각은 시작보다 늦어야 해요.');
    if (end > Date.now()) return fail('end', '아직 오지 않은 시각은 기록할 수 없어요.');
    const clash = entries.find((e) => start < (e.end ?? Date.now()) && e.start < end);
    if (clash) return fail('start', `다른 기록(${clock(clash.start)} – ${clash.end ? clock(clash.end) : '지금'})과 겹쳐요.`);
    setManualError(null);
    setSaving(true);
    window.setTimeout(() => {
      setEntries((current) => [...current, { id: newId('time'), projectId: manual.projectId, note: manual.note.trim(), start, end }]);
      setSaving(false);
      setManualOpen(false);
      announce(`${clock(start)}부터 ${durationText((end - start) / 1000)} 기록을 추가했어요.`);
    }, 420);
  };

  // 하루 띠 — 8시부터 20시(늦게까지 기록하면 늘어난다)
  const day = startOfDay(Date.now());
  const firstHour = Math.min(8, ...entries.map((e) => new Date(e.start).getHours()));
  const lastHour = Math.max(20, ...entries.map((e) => new Date(e.end ?? now).getHours() + 1));
  const span = (lastHour - firstHour) * 60 * MINUTE;
  const from = day + firstHour * 60 * MINUTE;

  const errorId = `${id}-manual-error`;

  return (
    <div className="time-tracker">
      <form className="time-tracker-timer" data-running={running ? '' : undefined} onSubmit={startStop}>
        <Input
          ref={noteInput}
          size="sm"
          className="time-tracker-note"
          aria-label="하는 일"
          placeholder={running ? running.note || '설명 없이 기록 중' : '무슨 일을 하고 있나요?'}
          value={running ? '' : note}
          disabled={!!running}
          maxLength={60}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="time-tracker-controls">
          <Select
            size="sm"
            aria-label="프로젝트"
            className="time-tracker-project"
            value={running ? running.projectId : projectId}
            disabled={!!running}
            onChange={(event) => setProjectId(event.target.value)}
            options={projects.map((p) => ({ value: p.id, label: p.name }))}
          />
          <span className="time-tracker-clock" role="timer" aria-label={running ? `진행 시간 ${durationText(elapsed)}` : '멈춤'}>
            <span aria-hidden="true">
              <SlidingNumber {...two(Math.floor(elapsed / 3600))} />
              <span className="time-tracker-colon">:</span>
              <SlidingNumber {...two(Math.floor((elapsed % 3600) / 60))} />
              <span className="time-tracker-colon">:</span>
              <SlidingNumber {...two(elapsed % 60)} />
            </span>
          </span>
          <Button
            type="submit"
            size="sm"
            color={running ? 'error' : 'primary'}
            className="time-tracker-toggle"
            leftIcon={<Icon name={running ? 'square' : 'play'} size={14} />}
          >
            {running ? '멈추기' : '시작'}
          </Button>
        </div>
      </form>

      <section className="time-tracker-section" aria-labelledby={`${id}-today`}>
        <div className="time-tracker-head">
          <h3 id={`${id}-today`} className="time-tracker-heading">
            오늘 {durationText(total)}
          </h3>
          <span className="module-muted module-small">
            목표 {goalHours}시간 · {Math.min(100, Math.round((total / goal) * 100))}%
          </span>
        </div>
        <div className="time-tracker-strip" aria-hidden="true">
          {entries.map((entry, i) => (
            <span
              key={entry.id}
              className="time-tracker-block"
              data-running={entry.end === null || undefined}
              style={
                {
                  '--_c': colorOf(entry.projectId),
                  '--_x': `${((entry.start - from) / span) * 100}%`,
                  '--_w': `${(((entry.end ?? now) - entry.start) / span) * 100}%`,
                  '--i': i,
                } as CSSProperties
              }
            />
          ))}
          <span className="time-tracker-hours">
            {Array.from({ length: lastHour - firstHour + 1 }, (_, h) => (
              <span key={h}>{(firstHour + h) % 3 === 0 ? firstHour + h : ''}</span>
            ))}
          </span>
        </div>
        {perProject.length > 0 && (
          <ul className="time-tracker-projects" aria-label="프로젝트별 오늘 시간">
            {perProject.map(({ project, seconds }) => (
              <li key={project.id} style={{ '--_c': colorOf(project.id), '--_p': `${(seconds / Math.max(total, 1)) * 100}%` } as CSSProperties}>
                <Status fill={colorOf(project.id)} aria-hidden="true" />
                <span className="time-tracker-project-name">{project.name}</span>
                <span className="time-tracker-bar" />
                <span className="time-tracker-project-time">{durationText(seconds)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="time-tracker-section" aria-labelledby={`${id}-log`}>
        <div className="time-tracker-head">
          <h3 id={`${id}-log`} className="time-tracker-heading">
            오늘 기록
          </h3>
          <Button ref={addButton} size="xs" variant="ghost" leftIcon={<Icon name="plus" size={12} />} onClick={openManual}>
            직접 추가
          </Button>
        </div>
        {sorted.length ? (
          <ul ref={listRef} className="time-tracker-log">
            {sorted.map((entry, i) => (
              <li key={entry.id} data-entry={entry.id} className="time-tracker-entry" style={{ '--_c': colorOf(entry.projectId), '--i': i } as CSSProperties}>
                <Status fill={colorOf(entry.projectId)} pulse={entry.end === null} aria-hidden="true" />
                <span className="time-tracker-entry-main">
                  <span className="time-tracker-entry-note">{entry.note || '설명 없음'}</span>
                  <span className="module-muted module-small">
                    {nameOf(entry.projectId)} · {clock(entry.start)} – {entry.end ? clock(entry.end) : '지금'}
                  </span>
                </span>
                {entry.end === null ? (
                  <Badge size="sm" variant="soft" color="success">
                    기록 중
                  </Badge>
                ) : (
                  <span className="time-tracker-entry-time">{durationText(lengthOf(entry))}</span>
                )}
                <Button
                  size="xs"
                  shape="square"
                  variant="ghost"
                  className="time-tracker-remove"
                  aria-label={`‘${entry.note || nameOf(entry.projectId)}’ ${clock(entry.start)} 기록 지우기`}
                  disabled={entry.end === null}
                  onClick={() => remove(entry)}
                >
                  <Icon name="trash-2" size={14} />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            size="sm"
            variant="dashed"
            icon={<Icon name="timer" size={24} />}
            title="오늘 기록이 없어요"
            description="위에서 시작을 누르거나 직접 추가해 보세요."
          />
        )}
      </section>

      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="시간 직접 추가"
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setManualOpen(false)}>
              취소
            </Button>
            <Button type="submit" form={`${id}-manual`} color="primary" loading={saving}>
              추가
            </Button>
          </>
        }
      >
        <form id={`${id}-manual`} className="module-form" noValidate onSubmit={saveManual}>
          <Fieldset>
            <Label htmlFor={`${id}-note`}>하는 일</Label>
            <Input id={`${id}-note`} value={manual.note} maxLength={60} placeholder="예: 시안 검토" onChange={(event) => setManual({ ...manual, note: event.target.value })} />
          </Fieldset>
          <Fieldset>
            <Label htmlFor={`${id}-project`}>프로젝트</Label>
            <Select
              id={`${id}-project`}
              value={manual.projectId}
              onChange={(event) => setManual({ ...manual, projectId: event.target.value })}
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Fieldset>
          <div className="time-tracker-range">
            {(['start', 'end'] as const).map((field) => (
              <Fieldset key={field}>
                <Label htmlFor={`${id}-${field}`} required>
                  {field === 'start' ? '시작' : '끝'}
                </Label>
                <Input
                  id={`${id}-${field}`}
                  type="time"
                  value={manual[field]}
                  aria-invalid={manualError?.field === field || undefined}
                  aria-describedby={manualError?.field === field ? errorId : undefined}
                  onChange={(event) => {
                    setManual({ ...manual, [field]: event.target.value });
                    setManualError(null);
                  }}
                />
              </Fieldset>
            ))}
          </div>
          {manualError && (
            <FieldsetHint key={manualError.text} id={errorId} color="error" role="alert">
              {manualError.text}
            </FieldsetHint>
          )}
        </form>
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
