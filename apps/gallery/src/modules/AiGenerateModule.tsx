import './ai-generate.css';
import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import {
  AutoHeight,
  Badge,
  Button,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Join,
  Progress,
  Radio,
  RadioGroup,
  Skeleton,
  SlidingNumber,
  Status as StatusDot,
  Tooltip,
  type Color,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { clock } from '../shared/time';

/* ---- Data ------------------------------------------------------------ */

type Style = 'photo' | 'illust' | 'render' | 'watercolor' | 'pixel';
const STYLES: { value: Style; label: string }[] = [
  { value: 'photo', label: '사진' },
  { value: 'illust', label: '일러스트' },
  { value: 'render', label: '3D' },
  { value: 'watercolor', label: '수채화' },
  { value: 'pixel', label: '픽셀 아트' },
];
const styleLabel = (style: Style) => STYLES.find((item) => item.value === style)!.label;
const COUNTS = [1, 2, 4];
const MAX_PENDING = 5;

type Status = 'queued' | 'running' | 'done' | 'failed';
const STATUS: Record<Status, { label: string; color?: Color; variant: 'soft' | 'outline' }> = {
  queued: { label: '대기', variant: 'outline' },
  running: { label: '생성 중', color: 'info', variant: 'soft' },
  done: { label: '완료', color: 'success', variant: 'soft' },
  failed: { label: '실패', color: 'error', variant: 'soft' },
};

type Job = {
  id: string;
  prompt: string;
  style: Style;
  count: number;
  seed: number;
  status: Status;
  progress: number;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  /** Progress at which this run breaks off (server busy) */
  failAt?: number;
  error?: string;
  leaving?: boolean;
};

const SEED_JOBS = (): Job[] => {
  const now = Date.now();
  return [
    { id: 'j5', prompt: '파도를 닮은 추상 패턴 포스터, 굵은 선', style: 'illust', count: 4, seed: 5521, status: 'queued', progress: 0, createdAt: now - 20_000 },
    { id: 'j4', prompt: '야간 편의점 앞에서 졸고 있는 고양이', style: 'pixel', count: 1, seed: 4410, status: 'queued', progress: 0, createdAt: now - 45_000 },
    { id: 'j3', prompt: '비 갠 오후 제주 돌담길, 번지는 하늘', style: 'watercolor', count: 2, seed: 3307, status: 'running', progress: 18, createdAt: now - 70_000, startedAt: now - 3_000 },
    {
      id: 'j2',
      prompt: '유리로 만든 체스 말, 스튜디오 조명',
      style: 'render',
      count: 2,
      seed: 2213,
      status: 'failed',
      progress: 46,
      createdAt: now - 6 * 60_000,
      error: '서버가 혼잡해 46%에서 생성이 멈췄습니다.',
    },
    {
      id: 'j1',
      prompt: '새벽 안개가 깔린 설악산 능선, 흑백 필름 사진',
      style: 'photo',
      count: 4,
      seed: 1207,
      status: 'done',
      progress: 100,
      createdAt: now - 12 * 60_000,
      startedAt: now - 12 * 60_000,
      finishedAt: now - 12 * 60_000 + 9_400,
    },
  ];
};

/* ---- Generated "images": grayscale CSS art from a seed ---------------- */

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pct = (value: number) => `${value.toFixed(1)}%`;

function ridge(rand: () => number, base: number, rough: number) {
  const points = ['0% 100%'];
  const steps = 6;
  for (let step = 0; step <= steps; step += 1)
    points.push(`${pct((step / steps) * 100)} ${pct(base - rand() * rough)}`);
  points.push('100% 100%');
  return `polygon(${points.join(', ')})`;
}

function Art({ style, seed, index }: { style: Style; seed: number; index: number }) {
  const rand = random(seed * 31 + index * 977);
  const vars: Record<string, string> = {};
  let shapes: ReactNode = null;
  if (style === 'photo') {
    vars['--sun-x'] = pct(20 + rand() * 60);
    vars['--sun-y'] = pct(18 + rand() * 22);
    vars['--sun-r'] = `${(9 + rand() * 9).toFixed(1)}%`;
    shapes = (
      <>
        <span className="ai-generate-ridge" data-depth="3" style={{ clipPath: ridge(rand, 58, 22) }} />
        <span className="ai-generate-fog" />
        <span className="ai-generate-ridge" data-depth="2" style={{ clipPath: ridge(rand, 72, 20) }} />
        <span className="ai-generate-ridge" data-depth="1" style={{ clipPath: ridge(rand, 88, 16) }} />
      </>
    );
  } else if (style === 'illust') {
    const radius = () => `${Math.round(30 + rand() * 40)}%`;
    vars['--blob-r'] = `${radius()} ${radius()} ${radius()} ${radius()} / ${radius()} ${radius()} ${radius()} ${radius()}`;
    vars['--blob-x'] = pct(10 + rand() * 30);
    vars['--blob-y'] = pct(12 + rand() * 30);
    vars['--blob-turn'] = `${Math.round(rand() * 360)}deg`;
    vars['--dot-x'] = pct(55 + rand() * 25);
    vars['--dot-y'] = pct(50 + rand() * 25);
    vars['--stripe'] = `${Math.round(rand() * 180)}deg`;
    shapes = (
      <>
        <span className="ai-generate-blob" />
        <span className="ai-generate-dot" />
        <span className="ai-generate-wave" />
      </>
    );
  } else if (style === 'render') {
    vars['--ball-x'] = pct(28 + rand() * 30);
    vars['--ball-size'] = pct(34 + rand() * 18);
    vars['--light'] = pct(25 + rand() * 25);
    vars['--ring-turn'] = `${Math.round(-30 + rand() * 60)}deg`;
    shapes = (
      <>
        <span className="ai-generate-floor" />
        <span className="ai-generate-shadow" />
        <span className="ai-generate-ball" />
        <span className="ai-generate-ring" />
      </>
    );
  } else if (style === 'watercolor') {
    shapes = Array.from({ length: 5 }, (_, blob) => (
      <span
        key={blob}
        className="ai-generate-wash"
        data-tone={(blob % 3) + 1}
        style={{
          left: pct(-10 + rand() * 70),
          top: pct(-10 + rand() * 70),
          width: pct(40 + rand() * 40),
          height: pct(35 + rand() * 35),
          borderRadius: `${Math.round(35 + rand() * 30)}% ${Math.round(35 + rand() * 30)}%`,
        }}
      />
    ));
  } else {
    // 8×8 sprite, mirrored left ↔ right
    const half = Array.from({ length: 8 }, () => Array.from({ length: 4 }, () => Math.floor(rand() * 4)));
    shapes = (
      <span className="ai-generate-pixels">
        {half.flatMap((row, y) =>
          [...row, ...[...row].reverse()].map((tone, x) => <span key={`${y}-${x}`} data-tone={tone} />),
        )}
      </span>
    );
  }
  return (
    <span
      className="ai-generate-art"
      data-style={style}
      data-nw-palette="neutral"
      data-nw-mode="light"
      style={vars as CSSProperties}
      aria-hidden="true"
    >
      {shapes}
    </span>
  );
}

/* ---- Module ---------------------------------------------------------- */

type Pick = { job: string; tile: number };
const pickKey = (pick: Pick) => `${pick.job}:${pick.tile}`;

export function AiGenerateModule() {
  const uid = useId();
  const promptRef = useRef<HTMLInputElement>(null);
  const created = useRef(5);
  const previous = useRef<Record<string, Status>>({});

  const [jobs, setJobs] = useState(SEED_JOBS);
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<Style>('photo');
  const [count, setCount] = useState(2);
  const [error, setError] = useState('');
  const [picks, setPicks] = useState<Pick[]>([]);
  const [announcement, announce] = useAnnouncer();

  const active = jobs.some((job) => !job.leaving && (job.status === 'queued' || job.status === 'running'));

  // The queue: one job renders at a time, oldest first
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setJobs((list) => {
        let next = list;
        if (!list.some((job) => job.status === 'running' && !job.leaving)) {
          const waiting = list.filter((job) => job.status === 'queued' && !job.leaving);
          const first = waiting[waiting.length - 1];
          if (!first) return list;
          next = list.map((job) => (job.id === first.id ? { ...job, status: 'running', startedAt: Date.now() } : job));
        }
        return next.map((job) => {
          if (job.status !== 'running' || job.leaving) return job;
          const step = (2.2 + Math.random() * 3.2) / Math.sqrt(job.count);
          const progress = Math.min(100, job.progress + step);
          if (job.failAt && progress >= job.failAt)
            return {
              ...job,
              status: 'failed',
              progress: Math.round(job.failAt),
              error: `서버가 혼잡해 ${Math.round(job.failAt)}%에서 생성이 멈췄습니다.`,
            };
          if (progress >= 100) return { ...job, status: 'done', progress: 100, finishedAt: Date.now() };
          return { ...job, progress };
        });
      });
    }, 260);
    return () => window.clearInterval(timer);
  }, [active]);

  // Announce finished and failed jobs once
  useEffect(() => {
    const before = previous.current;
    const messages: string[] = [];
    jobs.forEach((job) => {
      const was = before[job.id];
      if (was && was !== job.status) {
        const name = `‘${job.prompt.length > 16 ? `${job.prompt.slice(0, 16)}…` : job.prompt}’`;
        if (job.status === 'done') messages.push(`${name} 이미지 ${job.count}장을 만들었습니다.`);
        if (job.status === 'failed') messages.push(`${name} 생성에 실패했습니다. 다시 시도할 수 있습니다.`);
      }
    });
    previous.current = Object.fromEntries(jobs.map((job) => [job.id, job.status]));
    if (messages.length) announce(messages.join(' '));
  }, [jobs]);

  const pending = jobs.filter((job) => !job.leaving && (job.status === 'queued' || job.status === 'running')).length;
  const tally = (wanted: Status) => jobs.filter((job) => !job.leaving && job.status === wanted).length;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = prompt.trim();
    if (!text) {
      setError('만들고 싶은 이미지를 설명해 주세요.');
      promptRef.current?.focus();
      return;
    }
    if (text.length < 4) {
      setError('설명이 너무 짧습니다. 장면과 분위기를 조금 더 적어 주세요.');
      promptRef.current?.focus();
      return;
    }
    if (pending >= MAX_PENDING) {
      setError(`대기열이 가득 찼습니다. 진행 중인 작업이 ${MAX_PENDING}개를 넘을 수 없어요.`);
      return;
    }
    created.current += 1;
    const job: Job = {
      id: `j${created.current}`,
      prompt: text,
      style,
      count,
      seed: Math.floor(1000 + Math.random() * 8999),
      status: 'queued',
      progress: 0,
      createdAt: Date.now(),
      // Every third new request hits a busy server partway through
      failAt: created.current % 3 === 2 ? 52 + Math.random() * 20 : undefined,
    };
    setJobs((list) => [job, ...list]);
    setPrompt('');
    setError('');
    announce(`대기열에 추가했습니다. 앞에 ${pending}개 작업이 있습니다.`);
  };

  const remove = (job: Job, message: string) => {
    setJobs((list) => list.map((item) => (item.id === job.id ? { ...item, leaving: true } : item)));
    setPicks((list) => list.filter((pick) => pick.job !== job.id));
    announce(message);
    window.setTimeout(() => setJobs((list) => list.filter((item) => item.id !== job.id)), 180);
  };

  const retry = (job: Job) => {
    setJobs((list) =>
      list.map((item) =>
        item.id === job.id
          ? { ...item, status: 'queued', progress: 0, failAt: undefined, error: undefined, startedAt: undefined }
          : item,
      ),
    );
    announce('다시 대기열에 넣었습니다.');
  };

  const togglePick = (pick: Pick) => {
    const key = pickKey(pick);
    setPicks((list) => {
      if (list.some((item) => pickKey(item) === key)) return list.filter((item) => pickKey(item) !== key);
      // A third pick replaces the oldest
      return [...list, pick].slice(-2);
    });
  };

  const pickedJobs = picks.map((pick) => ({ pick, job: jobs.find((job) => job.id === pick.job)! })).filter((item) => item.job);

  return (
    <div className="ai-generate">
      <form className="ai-generate-form" onSubmit={submit} noValidate>
        <label htmlFor={`${uid}-prompt`} className="ai-generate-label">
          프롬프트
        </label>
        <div className="ai-generate-prompt-row">
          <Input
            ref={promptRef}
            id={`${uid}-prompt`}
            className="ai-generate-prompt"
            placeholder="예: 새벽 안개가 깔린 설악산 능선, 흑백 필름 사진"
            maxLength={200}
            value={prompt}
            color={error ? 'error' : undefined}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? `${uid}-error` : undefined}
            leftIcon={<Icon name="sparkles" size={16} />}
            onChange={(event) => {
              setPrompt(event.target.value);
              setError('');
            }}
          />
          <Button type="submit" color="primary" className="ai-generate-submit" leftIcon={<Icon name="image-plus" size={16} />}>
            생성
          </Button>
        </div>
        {error && (
          <FieldsetHint
            key={error}
            id={`${uid}-error`}
            color="error"
            icon={<Icon name="triangle-alert" size="1.15em" />}
            role="alert"
          >
            {error}
          </FieldsetHint>
        )}
        <div className="ai-generate-options">
          <RadioGroup
            name={`${uid}-style`}
            value={style}
            onChange={(event) => setStyle(event.target.value as typeof style)}
            aria-label="스타일"
          >
            {STYLES.map((item) => (
              <Radio
                key={item.value}
                variant="chip"
                value={item.value}
                label={
                  <>
                    <span className="ai-generate-swatch" aria-hidden="true">
                      <Art style={item.value} seed={7} index={0} />
                    </span>
                    {item.label}
                  </>
                }
              />
            ))}
          </RadioGroup>
          <Join segmented role="group" aria-label="생성할 장수" className="ai-generate-count">
            {COUNTS.map((value) => (
              <Button
                key={value}
                size="sm"
                aria-pressed={count === value}
                onClick={() => setCount(value)}
              >
                {value}장
              </Button>
            ))}
          </Join>
        </div>
      </form>

      <div className="ai-generate-summary" aria-label="작업 현황">
        {(['running', 'queued', 'done', 'failed'] as const).map((key) => (
          <span key={key} className="ai-generate-tally" data-status={key}>
            <StatusDot color={STATUS[key].color} pulse={key === 'running' && tally(key) > 0} aria-hidden="true" />
            {STATUS[key].label}
            <strong>
              <SlidingNumber value={tally(key)} />
            </strong>
          </span>
        ))}
      </div>

      {/* Compare: two picked results side by side */}
      <AutoHeight className="ai-generate-compare-shell">
        {pickedJobs.length > 0 && (
          <section className="ai-generate-compare" aria-label="결과 비교">
            <div className="ai-generate-compare-head">
              <strong>
                {pickedJobs.length === 2 ? '나란히 비교' : '비교할 이미지를 하나 더 고르세요'}
              </strong>
              <span className="module-small">{pickedJobs.length} / 2 선택</span>
              <Button size="xs" variant="ghost" leftIcon={<Icon name="x" size={12} />} onClick={() => setPicks([])}>
                선택 해제
              </Button>
            </div>
            <div className="ai-generate-compare-grid" data-count={pickedJobs.length}>
              {pickedJobs.map(({ pick, job }, index) => (
                <figure key={pickKey(pick)} className="ai-generate-compare-item">
                  <span className="ai-generate-compare-frame">
                    <Art style={job.style} seed={job.seed} index={pick.tile} />
                    <span className="ai-generate-letter" aria-hidden="true">
                      {index === 0 ? 'A' : 'B'}
                    </span>
                  </span>
                  <figcaption>
                    <strong>{index === 0 ? 'A' : 'B'} · {styleLabel(job.style)}</strong>
                    <span>{job.prompt}</span>
                    <span className="module-small">
                      시드 {job.seed}-{pick.tile + 1} · {job.count}장 중 {pick.tile + 1}번째
                    </span>
                  </figcaption>
                </figure>
              ))}
              {pickedJobs.length === 1 && (
                <div className="ai-generate-compare-slot" aria-hidden="true">
                  <Icon name="image" size={20} />
                  <span>B</span>
                </div>
              )}
            </div>
          </section>
        )}
      </AutoHeight>

      {jobs.length === 0 ? (
        <EmptyState
          variant="dashed"
          icon={<Icon name="image-plus" size={22} />}
          title="아직 만든 이미지가 없습니다"
          description="프롬프트를 적고 스타일을 고른 뒤 생성을 눌러 보세요."
          actions={
            <Button
              size="sm"
              variant="surface"
              onClick={() => {
                setPrompt('바람에 흔들리는 억새밭, 해 질 녘');
                promptRef.current?.focus();
              }}
            >
              예시 프롬프트 넣기
            </Button>
          }
        />
      ) : (
        <ul className="ai-generate-queue" aria-label="생성 대기열" tabIndex={0}>
          {jobs.map((job) => {
            const meta = STATUS[job.status];
            const ahead =
              job.status === 'queued'
                ? jobs.filter((other) => !other.leaving && other.createdAt < job.createdAt && (other.status === 'queued' || other.status === 'running')).length
                : 0;
            const elapsed = job.startedAt ? (Date.now() - job.startedAt) / 1000 : 0;
            const eta =
              job.status === 'running' && job.progress > 4
                ? Math.max(1, Math.round((elapsed / job.progress) * (100 - job.progress)))
                : null;
            return (
              <li key={job.id} className="ai-generate-job" data-status={job.status} data-leaving={job.leaving || undefined}>
                <div className="ai-generate-job-info">
                  <div className="ai-generate-job-head">
                    <Badge key={job.status} size="sm" variant={meta.variant} color={meta.color} className="ai-generate-status">
                      {job.status === 'running' && <span className="ai-generate-live" aria-hidden="true" />}
                      {meta.label}
                    </Badge>
                    <span className="module-small">{clock(job.createdAt)}</span>
                  </div>
                  <p className="ai-generate-job-prompt">{job.prompt}</p>
                  <p className="module-small ai-generate-job-meta">
                    {styleLabel(job.style)} · {job.count}장 · 시드 {job.seed}
                  </p>
                  {job.status !== 'done' && (
                    <Progress
                      size="sm"
                      value={Math.round(job.progress)}
                      color={job.status === 'failed' ? 'error' : undefined}
                      aria-label={`${job.prompt} 진행률`}
                    />
                  )}
                  <p className="module-small ai-generate-job-state" data-status={job.status}>
                    {job.status === 'queued' &&
                      (ahead > 0 ? `앞에 ${ahead}개 작업이 있습니다` : '곧 시작합니다')}
                    {job.status === 'running' &&
                      `${Math.round(job.progress)}% · ${eta ? `약 ${eta}초 남음` : '남은 시간 계산 중'}`}
                    {job.status === 'done' &&
                      `${(((job.finishedAt ?? 0) - (job.startedAt ?? 0)) / 1000).toFixed(1)}초 만에 완료 · 비교할 이미지를 고르세요`}
                    {job.status === 'failed' && (
                      <>
                        <Icon name="circle-x" size={12} />
                        {job.error}
                      </>
                    )}
                  </p>
                  <div className="ai-generate-job-actions">
                    {job.status === 'failed' && (
                      <Button
                        size="xs"
                        variant="outline"
                        className="ai-generate-retry"
                        leftIcon={<Icon name="refresh-cw" size={12} />}
                        onClick={() => retry(job)}
                      >
                        다시 시도
                      </Button>
                    )}
                    {job.status === 'queued' && (
                      <Button
                        size="xs"
                        variant="ghost"
                        leftIcon={<Icon name="x" size={12} />}
                        onClick={() => remove(job, '대기 중인 작업을 취소했습니다.')}
                      >
                        취소
                      </Button>
                    )}
                    {job.status === 'running' && (
                      <Button
                        size="xs"
                        variant="ghost"
                        leftIcon={<Icon name="x" size={12} />}
                        onClick={() => remove(job, '생성을 중지했습니다.')}
                      >
                        중지
                      </Button>
                    )}
                    {(job.status === 'done' || job.status === 'failed') && (
                      <Tooltip content="목록에서 삭제">
                        <Button
                          size="xs"
                          shape="circle"
                          variant="ghost"
                          aria-label={`${job.prompt} 삭제`}
                          onClick={() => remove(job, '작업을 목록에서 삭제했습니다.')}
                        >
                          <Icon name="trash-2" size={12} />
                        </Button>
                      </Tooltip>
                    )}
                  </div>
                </div>

                <div className="ai-generate-tiles" data-count={job.count}>
                  {Array.from({ length: job.count }, (_, tile) => {
                    const style = { '--i': tile } as CSSProperties;
                    if (job.status === 'done') {
                      const picked = picks.findIndex((pick) => pick.job === job.id && pick.tile === tile);
                      return (
                        <button
                          key={tile}
                          type="button"
                          className="ai-generate-tile"
                          style={style}
                          aria-pressed={picked >= 0}
                          aria-label={`${job.prompt} ${tile + 1}번째 이미지, 비교에 ${picked >= 0 ? '선택됨' : '추가'}`}
                          onClick={() => togglePick({ job: job.id, tile })}
                        >
                          <Art style={job.style} seed={job.seed} index={tile} />
                          <span className="ai-generate-check" aria-hidden="true">
                            {picked >= 0 ? (picked === 0 ? 'A' : 'B') : <Icon name="plus" size={12} />}
                          </span>
                        </button>
                      );
                    }
                    if (job.status === 'running')
                      return (
                        <Skeleton key={tile} className="ai-generate-tile ai-generate-tile-wait" style={style}>
                          <Icon name="image" size={18} />
                        </Skeleton>
                      );
                    return (
                      <span key={tile} className="ai-generate-tile ai-generate-tile-idle" style={style} data-status={job.status}>
                        <Icon name={job.status === 'failed' ? 'triangle-alert' : 'clock'} size={16} />
                      </span>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <LiveRegion message={announcement} />
    </div>
  );
}
