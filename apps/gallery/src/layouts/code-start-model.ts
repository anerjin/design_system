/**
 * 코드 편집 시작(NW-L-CODE-START) — 세션 모델. React 없이 돈다(`code-start-model.test.mjs`).
 *
 * 세션은 요청(turn)의 목록이다. 요청 하나는 STEPS를 차례로 끝내고, 대화형이면 계획 뒤에 멈춰 승인을 기다린다.
 * 실제 생성은 없다 — 화면이 일정 간격으로 `advanceSessions`를 불러 단계를 넘긴다.
 */

export type CodeMode = 'interactive' | 'auto';
export type CodeEffort = 'low' | 'medium' | 'high';
export type TurnStatus = 'running' | 'waiting' | 'done' | 'error' | 'stopped';
export type SessionFilter = 'all' | 'running' | 'done' | 'error';

export interface CodeAttachment {
  id: string;
  name: string;
  size: number;
}

export interface CodeTurn {
  id: string;
  prompt: string;
  attachments: CodeAttachment[];
  mode: CodeMode;
  model: string;
  effort: CodeEffort;
  /** 끝낸 단계 수 (0 … STEPS.length) */
  done: number;
  status: TurnStatus;
  /** 대화형에서 계획을 승인했는가 */
  approved: boolean;
  files: string[];
  error?: string;
}

export interface CodeSession {
  id: string;
  title: string;
  project: string;
  turns: CodeTurn[];
  updatedAt: number;
}

export const STEPS = ['요청 읽기', '계획 세우기', '파일 만들기', '미리 보기 준비'] as const;
/** 이만큼 끝나면(계획까지) 대화형은 멈추고 승인을 기다린다 */
export const PLAN_DONE = 2;
/** 이만큼 끝나면 만든 파일이 보인다 */
export const FILES_DONE = 3;

export const STATUS_LABEL: Record<TurnStatus, string> = {
  running: '진행 중',
  waiting: '확인 필요',
  done: '완료',
  error: '오류',
  stopped: '중지됨',
};

export function lastTurn(session: CodeSession): CodeTurn | undefined {
  return session.turns[session.turns.length - 1];
}

export function sessionStatus(session: CodeSession): TurnStatus {
  return lastTurn(session)?.status ?? 'done';
}

/** 아직 손이 가는 중인가 — 진행 중이거나 승인을 기다린다 */
export function isActive(status: TurnStatus): boolean {
  return status === 'running' || status === 'waiting';
}

/** 결과물 종류 — 미리 보기와 예시 코드가 이것으로 정해진다 */
export type PreviewKind = 'timer' | 'site' | 'zones' | 'list' | 'counter';

/** 요청 문장으로 결과물 종류를 고른다 (데모용 규칙) */
export function previewKind(prompt: string): PreviewKind {
  const text = prompt.toLowerCase();
  if (/타이머|뽀모도로|timer/.test(text)) return 'timer';
  if (/사이트|랜딩|웹사이트|포트폴리오|site/.test(text)) return 'site';
  if (/시간대|회의|time ?zone/.test(text)) return 'zones';
  if (/독서|책|book|할 일|목록|todo/.test(text)) return 'list';
  return 'counter';
}

const FILES: Record<PreviewKind, string[]> = {
  timer: ['src/Timer.tsx', 'src/useTimer.ts', 'src/timer.css', 'README.md'],
  site: ['index.html', 'src/sections/Hero.tsx', 'src/sections/Features.tsx', 'src/site.css', 'README.md'],
  zones: ['src/App.tsx', 'src/zones.ts', 'src/ZoneRow.tsx', 'src/app.css', 'README.md'],
  list: ['src/App.tsx', 'src/ItemList.tsx', 'src/AddItemForm.tsx', 'src/items.ts', 'README.md'],
  counter: ['src/App.tsx', 'src/App.css', 'src/main.tsx', 'README.md'],
};

/** 요청 문장에서 만들 파일 이름을 고른다 (데모용 규칙) */
export function filesFor(prompt: string): string[] {
  return FILES[previewKind(prompt)];
}

/** 세션의 결과물: 종류는 첫 요청, 파일은 모든 요청에서 만든 것(처음 나온 순서) */
export function sessionOutput(session: CodeSession): { kind: PreviewKind; files: string[]; ready: boolean } {
  const first = session.turns[0];
  return {
    kind: previewKind(first?.prompt ?? ''),
    files: [...new Set(session.turns.flatMap((turn) => turn.files))],
    ready: session.turns.some((turn) => turn.status === 'done'),
  };
}

/** 대화형이 승인을 받기 전에 보여 주는 계획 (데모용) */
export function planFor(turn: Pick<CodeTurn, 'prompt'>): string[] {
  const files = filesFor(turn.prompt).filter((file) => file !== 'README.md');
  return [
    `화면 틀과 컴포넌트 ${files.length}개 만들기`,
    '상태와 동작 연결(추가·삭제·저장)',
    '빈 상태·오류 상태와 기본 스타일 넣기',
  ];
}

const ADNOMINAL = /(는|은|ㄴ|한|인|된|던|할|짜리|있는|없는)$/;

/**
 * 요청 문장으로 세션 이름을 짓는다. "…독서 기록 앱을 만들어 주세요." → "독서 기록 앱".
 * 동사 앞부분의 마지막 세 낱말에서 꾸밈말(…하는, …있는)을 앞에서 떼어 낸다.
 */
export function titleFromPrompt(prompt: string): string {
  const clean = prompt.replace(/\s+/g, ' ').trim();
  if (!clean) return '새 세션';
  const head = clean.split(/(?:을|를)?\s*(?:만들어|만들고|만드는|만들기|구현해|작성해|추가해|넣어|바꿔|고쳐|짜 줘|짜줘|해 줘|해줘|해 주세요)/)[0] ?? clean;
  const words = head
    .replace(/[.,!?·"'“”‘’()[\]]/g, ' ')
    .split(' ')
    .filter(Boolean);
  let picked = words.slice(-3);
  while (picked.length > 1 && ADNOMINAL.test(picked[0])) picked = picked.slice(1);
  const title = picked.join(' ').replace(/(을|를)$/, '');
  if (!title) return '새 세션';
  return title.length > 24 ? `${title.slice(0, 23)}…` : title;
}

/** 한 단계 넘긴다. 진행 중이 아닌 요청은 그대로 돌려준다 */
export function advanceTurn(turn: CodeTurn): CodeTurn {
  if (turn.status !== 'running') return turn;
  const done = Math.min(turn.done + 1, STEPS.length);
  if (done === PLAN_DONE && turn.mode === 'interactive' && !turn.approved) {
    return { ...turn, done, status: 'waiting' };
  }
  const files = done >= FILES_DONE ? filesFor(turn.prompt) : turn.files;
  if (done >= STEPS.length) return { ...turn, done, files, status: 'done' };
  return { ...turn, done, files };
}

/** 진행 중인 모든 세션의 마지막 요청을 한 단계 넘긴다. 바뀐 세션만 새 객체 */
export function advanceSessions(sessions: CodeSession[], now: number): CodeSession[] {
  let changed = false;
  const next = sessions.map((session) => {
    const turn = lastTurn(session);
    if (!turn || turn.status !== 'running') return session;
    changed = true;
    return { ...session, updatedAt: now, turns: [...session.turns.slice(0, -1), advanceTurn(turn)] };
  });
  return changed ? next : sessions;
}

/** 마지막 요청만 바꾼다 (승인·중지·다시 시도) */
export function updateLastTurn(
  session: CodeSession,
  update: (turn: CodeTurn) => CodeTurn,
  now: number,
): CodeSession {
  const turn = lastTurn(session);
  if (!turn) return session;
  return { ...session, updatedAt: now, turns: [...session.turns.slice(0, -1), update(turn)] };
}

export function approveTurn(turn: CodeTurn): CodeTurn {
  return turn.status === 'waiting' ? { ...turn, approved: true, status: 'running' } : turn;
}

export function stopTurn(turn: CodeTurn): CodeTurn {
  return isActive(turn.status) ? { ...turn, status: 'stopped' } : turn;
}

/** 오류·중지에서 다시: 계획은 그대로 두고 파일 만들기부터 */
export function retryTurn(turn: CodeTurn): CodeTurn {
  if (turn.status !== 'error' && turn.status !== 'stopped') return turn;
  return { ...turn, status: 'running', error: undefined, approved: true, done: Math.min(turn.done, PLAN_DONE) };
}

export function matchesFilter(status: TurnStatus, filter: SessionFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'running') return isActive(status);
  if (filter === 'error') return status === 'error' || status === 'stopped';
  return status === 'done';
}

/** 이름·프로젝트로 찾고 상태로 거른다. 최근에 바뀐 것이 위 */
export function filterSessions(sessions: CodeSession[], query: string, filter: SessionFilter): CodeSession[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return sessions
    .filter((session) => matchesFilter(sessionStatus(session), filter))
    .filter((session) => terms.every((term) => `${session.title} ${session.project}`.toLowerCase().includes(term)))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/** 세션들이 쓰는 프로젝트 이름(처음 나온 순서) */
export function projectsOf(sessions: CodeSession[]): string[] {
  return [...new Set(sessions.map((session) => session.project))];
}
