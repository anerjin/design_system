/* 메모(NW-L-NOTES) — 데이터와 순수 함수. React 없이 쓸 수 있게(notes.test.mjs). */

export interface NoteFolder {
  id: string;
  name: string;
}

export interface Note {
  id: string;
  title: string;
  /** 마크다운 본문 — ## 제목, - 목록, - [ ] 체크리스트, > 인용, `코드`, **굵게**, [링크](주소) */
  body: string;
  folderId: string;
  tags: string[];
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  /** 휴지통에 넣은 시각 — 아니면 null */
  trashedAt: number | null;
}

/** 사이드바에서 고른 것 */
export type NotesView =
  { kind: 'all' } | { kind: 'pinned' } | { kind: 'folder'; id: string } | { kind: 'tag'; tag: string } | { kind: 'trash' };

export type NotesSort = 'updated' | 'created' | 'title';

export const NOTE_FOLDERS: NoteFolder[] = [
  { id: 'work', name: '업무' },
  { id: 'personal', name: '개인' },
  { id: 'ideas', name: '아이디어' },
];

export const SORTS: { value: NotesSort; label: string }[] = [
  { value: 'updated', label: '최근 수정' },
  { value: 'created', label: '만든 날' },
  { value: 'title', label: '제목' },
];

const HOUR = 3600_000;
const DAY = 24 * HOUR;

export function seedNotes(now: number): Note[] {
  const note = (
    id: string,
    title: string,
    body: string,
    folderId: string,
    tags: string[],
    ago: number,
    extra: Partial<Note> = {},
  ): Note => ({
    id,
    title,
    body,
    folderId,
    tags,
    pinned: false,
    createdAt: now - ago - 2 * DAY,
    updatedAt: now - ago,
    trashedAt: null,
    ...extra,
  });
  return [
    note(
      'n1',
      '이번 주 할 일',
      '## 월요일\n- [x] 디자인 리뷰 일정 잡기\n- [x] 토큰 이름 정리\n- [ ] 다크 모드 대비 점검\n\n## 금요일까지\n- [ ] 릴리스 노트 초안\n- [ ] 접근성 점검표 공유',
      'work',
      ['할일', '회의'],
      40 * 60_000,
      { pinned: true },
    ),
    note(
      'n2',
      '디자인 리뷰 메모',
      '버튼 **눌림 상태**가 테마마다 달라 보인다는 의견.\n\n> 브루탈리즘 테마에서 그림자가 너무 진하다\n\n- 그림자 토큰을 테마별로 나누기\n- 포커스 링 굵기 맞추기\n\n참고: [토큰 문서](#/docs)',
      'work',
      ['디자인', '회의'],
      5 * HOUR,
    ),
    note('n3', '주말 장보기', '- [ ] 우유\n- [ ] 달걀 한 판\n- [x] 커피 원두\n- [ ] 토마토', 'personal', ['장보기'], DAY, { pinned: true }),
    note(
      'n4',
      '사이드 프로젝트 아이디어',
      '## 하루 한 줄 일기 앱\n하루에 한 문장만 쓰게 한다. 1년 뒤 같은 날 쓴 문장을 보여 준다.\n\n## 동네 도서 교환\n- 책장 사진으로 등록\n- 근처 사람과 교환 약속',
      'ideas',
      ['아이디어'],
      3 * DAY,
    ),
    note(
      'n5',
      '읽을 거리',
      '- [색 대비 기준 정리](https://www.w3.org/WAI/)\n- 「작은 습관의 힘」 3장\n- 모션 디자인 강의 노트 다시 보기',
      'personal',
      ['읽을거리'],
      6 * DAY,
    ),
    note('n6', '회의실 와이파이', '이름: `meeting-5f`\n비밀번호는 총무팀에 물어보기', 'work', [], 12 * DAY),
    note('n7', '지난 분기 회고 (초안)', '잘한 것, 아쉬운 것, 다음에 해 볼 것.', 'work', ['회의'], 30 * DAY, { trashedAt: now - 2 * DAY }),
  ];
}

/** 이 메모가 지금 보기에 드는가 */
export function inView(note: Note, view: NotesView): boolean {
  if (view.kind === 'trash') return note.trashedAt !== null;
  if (note.trashedAt !== null) return false;
  if (view.kind === 'pinned') return note.pinned;
  if (view.kind === 'folder') return note.folderId === view.id;
  if (view.kind === 'tag') return note.tags.includes(view.tag);
  return true;
}

export const sameView = (a: NotesView, b: NotesView) => JSON.stringify(a) === JSON.stringify(b);

/** 목록용 한 줄 — 마크다운 기호를 걷어 낸 첫 글 */
export function snippet(body: string, max = 80): string {
  const text = body
    .split('\n')
    .map((line) =>
      line
        .replace(/^#{1,6} /, '')
        .replace(/^[-*] \[[ xX]\] /, '')
        .replace(/^([-*]|\d+\.|>) /, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .trim(),
    )
    .filter(Boolean)
    .join(' · ');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** 체크리스트 진행 [끝낸 수, 전체] — 없으면 null */
export function taskProgress(body: string): [number, number] | null {
  const tasks = body.split('\n').filter((line) => /^\s*[-*] \[[ xX]\] /.test(line));
  if (!tasks.length) return null;
  return [tasks.filter((line) => /\[[xX]\]/.test(line)).length, tasks.length];
}

/** 검색(제목 · 본문 · 태그, 띄어쓰기로 나눈 낱말 모두) → 정렬 → 고정 메모가 위 */
export function visibleNotes(notes: readonly Note[], view: NotesView, query: string, sort: NotesSort): Note[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (note: Note) => {
    const hay = `${note.title}\n${note.body}\n${note.tags.map((t) => `#${t}`).join(' ')}`.toLowerCase();
    return words.every((word) => hay.includes(word));
  };
  const order = (a: Note, b: Note) =>
    sort === 'title'
      ? (a.title || '제목 없음').localeCompare(b.title || '제목 없음', 'ko')
      : sort === 'created'
        ? b.createdAt - a.createdAt
        : b.updatedAt - a.updatedAt;
  const list = notes.filter((note) => inView(note, view) && matches(note)).sort(order);
  if (view.kind === 'trash') return list.sort((a, b) => (b.trashedAt ?? 0) - (a.trashedAt ?? 0));
  return [...list.filter((note) => note.pinned), ...list.filter((note) => !note.pinned)];
}

/** 태그 → 메모 수(휴지통 제외), 이름순 */
export function tagCounts(notes: readonly Note[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const note of notes) if (note.trashedAt === null) for (const tag of note.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort((a, b) => a[0].localeCompare(b[0], 'ko'));
}

/** 태그 글자 다듬기 — # · 공백 · 쉼표를 빼고 20자까지 */
export const cleanTag = (raw: string) =>
  raw
    .replace(/^#+/, '')
    .replace(/[\s,]+/g, '')
    .slice(0, 20);

/** 내려받기용 .md — 제목 · 태그 · 본문 */
export function toMarkdown(note: Note): string {
  const tags = note.tags.length ? `\n${note.tags.map((t) => `#${t}`).join(' ')}\n` : '';
  return `# ${note.title || '제목 없음'}\n${tags}\n${note.body}\n`;
}

/** 파일 이름에 못 쓰는 글자 빼기 */
export const fileNameOf = (note: Note) =>
  `${
    (note.title || '메모')
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .trim()
      .slice(0, 60) || '메모'
  }.md`;
