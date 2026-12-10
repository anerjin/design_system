/*
 * 파일 드라이브(NW-L-DRIVE) 모델 — 두 뿌리(내 드라이브 · 공유 문서함) 아래의 칸과 활동 기록, 그것을 바꾸는 순수 함수.
 * 바꾸는 함수는 새 상태를 돌려주고, 손대지 않은 칸은 같은 참조로 남긴다(revertChange가 그 차이를 본다).
 * 종류 · 정렬 · 이름 규칙은 shared/files.ts.
 */
import { fileKindOf, pathTo, uniqueFileName, withDescendants, type FileKind, type FileNode } from '../shared/files.ts';
import { josa } from '../shared/josa.ts';
import { addDays, startOfDay } from '../shared/time.ts';

/* ---- 모양 ------------------------------------------------------------------- */

export const MY_DRIVE = 'root';
export const SHARED_DRIVE = 'shared';
export const DRIVE_NAME: Record<string, string> = { [MY_DRIVE]: '내 드라이브', [SHARED_DRIVE]: '공유 문서함' };

export const ME = 'me';

export type DriveRole = 'viewer' | 'commenter' | 'editor';
export type DriveAccess = DriveRole | 'owner';
export const ROLE_LABEL: Record<DriveAccess, string> = { viewer: '보기', commenter: '댓글', editor: '편집', owner: '소유자' };

/** restricted: 초대한 사람만 · team: 회사 사람 누구나 · anyone: 링크가 있으면 누구나 */
export type LinkScope = 'restricted' | 'team' | 'anyone';
export interface DriveLink {
  scope: LinkScope;
  role: DriveRole;
}
export interface DriveShare {
  person: string;
  role: DriveRole;
}

export interface DriveEntry extends FileNode {
  owner: string;
  created: number;
  starred: boolean;
  /** 휴지통에 넣은 시각. 폴더를 넣으면 폴더에만 찍힌다 — 안에 든 것은 폴더를 따라 숨는다 */
  trashed: number | null;
  shares: readonly DriveShare[];
  link: DriveLink;
  /** 예제 내용의 열쇠(drive-data의 CONTENT) — 이름을 바꾸거나 사본을 만들어도 따라간다 */
  content?: string;
  /** 이 브라우저에서 올린 파일 — 그림 · 영상 주소, 글 내용 */
  url?: string;
  text?: string;
}

export interface DriveLog {
  id: string;
  entry: string;
  who: string;
  at: number;
  /** "이름을 ‘초안’에서 바꿨어요" */
  text: string;
}

export interface DriveState {
  entries: readonly DriveEntry[];
  log: readonly DriveLog[];
}

/** 바꾸는 함수가 받는 시각과 id 만들기 — 테스트에서 정해 준다 */
export interface DriveContext {
  now: number;
  newId: (prefix: string) => string;
}

export const NO_LINK: DriveLink = { scope: 'restricted', role: 'viewer' };

/* ---- 찾기 ------------------------------------------------------------------- */

export const indexOf = (entries: readonly DriveEntry[]): ReadonlyMap<string, DriveEntry> => new Map(entries.map((entry) => [entry.id, entry]));

/** 어느 뿌리 아래인가 */
export function rootOf(byId: ReadonlyMap<string, DriveEntry>, id: string): string {
  return pathTo(byId, id)[0]?.parent ?? id;
}

/** 자신이나 위 폴더가 휴지통에 있다 */
export const isTrashed = (byId: ReadonlyMap<string, DriveEntry>, id: string): boolean => pathTo(byId, id).some((entry) => entry.trashed !== null);

/** 고른 것 중 다른 고른 폴더 안에 든 것을 뺀다 — 폴더와 그 안의 파일을 함께 골라도 한 번만 옮긴다 */
export const topsOf = (byId: ReadonlyMap<string, DriveEntry>, ids: readonly string[]): string[] =>
  ids.filter((id) => !pathTo(byId, id).some((entry) => entry.id !== id && ids.includes(entry.id)));

const ACCESS_ORDER: DriveAccess[] = ['viewer', 'commenter', 'editor', 'owner'];

export interface DriveMember {
  person: string;
  access: DriveAccess;
  /** 위 폴더에서 물려받은 권한이면 그 폴더 — 여기서는 바꿀 수 없다 */
  from?: DriveEntry;
}

/** 들어올 수 있는 사람들 — 소유자, 직접 초대한 사람, 위 폴더에서 물려받은 사람. 겹치면 높은 권한 */
export function membersOf(byId: ReadonlyMap<string, DriveEntry>, entry: DriveEntry): DriveMember[] {
  const members = new Map<string, DriveMember>([[entry.owner, { person: entry.owner, access: 'owner' }]]);
  const add = (member: DriveMember) => {
    const current = members.get(member.person);
    if (!current || ACCESS_ORDER.indexOf(member.access) > ACCESS_ORDER.indexOf(current.access)) members.set(member.person, member);
  };
  for (const share of entry.shares) add({ person: share.person, access: share.role });
  for (const folder of pathTo(byId, entry.id).slice(0, -1).reverse()) {
    if (folder.owner !== entry.owner) add({ person: folder.owner, access: 'editor', from: folder });
    for (const share of folder.shares) add({ person: share.person, access: share.role, from: folder });
  }
  return [...members.values()];
}

export const accessOf = (byId: ReadonlyMap<string, DriveEntry>, entry: DriveEntry, person = ME): DriveAccess | null =>
  membersOf(byId, entry).find((member) => member.person === person)?.access ?? null;

export function canEdit(byId: ReadonlyMap<string, DriveEntry>, entry: DriveEntry): boolean {
  const access = accessOf(byId, entry);
  return access === 'owner' || access === 'editor';
}

/** 이 폴더에 새로 만들거나 올릴 수 있는가 */
export function canAddTo(byId: ReadonlyMap<string, DriveEntry>, folder: string): boolean {
  if (folder === MY_DRIVE) return true;
  const entry = byId.get(folder);
  return !!entry && !isTrashed(byId, folder) && canEdit(byId, entry);
}

/** 옮길 수 없는 이유. 옮길 수 있으면 '' */
export function moveProblem(state: DriveState, ids: readonly string[], target: string): string {
  const byId = indexOf(state.entries);
  if (target !== MY_DRIVE && target !== SHARED_DRIVE && byId.get(target)?.kind !== 'folder') return '폴더로만 옮길 수 있어요.';
  if (ids.some((id) => byId.get(id)?.owner !== ME)) return '내가 소유한 항목만 옮길 수 있어요.';
  if (withDescendants(state.entries, ids).has(target)) return '폴더를 자기 안으로 옮길 수 없어요.';
  if (!canAddTo(byId, target)) return `${target === SHARED_DRIVE ? '공유 문서함 바로 아래' : '이 폴더'}에는 넣을 권한이 없어요.`;
  if (ids.every((id) => byId.get(id)?.parent === target)) return '이미 이 폴더에 있어요.';
  return '';
}

/* ---- 목록 ------------------------------------------------------------------- */

export type DrivePlace = { kind: 'folder'; id: string } | { kind: 'recent' } | { kind: 'starred' } | { kind: 'trash' };

export const samePlace = (a: DrivePlace, b: DrivePlace): boolean =>
  a.kind === b.kind && (a.kind !== 'folder' || b.kind !== 'folder' || a.id === b.id);

export type DriveGroup = 'folder' | 'document' | 'sheet' | 'image' | 'video' | 'design' | 'archive';
export const GROUP_LABEL: Record<DriveGroup, string> = {
  folder: '폴더',
  document: '문서 · PDF',
  sheet: '스프레드시트',
  image: '이미지',
  video: '동영상',
  design: '디자인',
  archive: '압축 파일',
};
const GROUP_OF: Record<FileKind, DriveGroup> = {
  folder: 'folder',
  doc: 'document',
  pdf: 'document',
  text: 'document',
  sheet: 'sheet',
  image: 'image',
  video: 'video',
  design: 'design',
  archive: 'archive',
};
export const groupOf = (kind: FileKind): DriveGroup => GROUP_OF[kind];

export type DriveWhen = 'today' | 'week' | 'month' | 'year';
export const WHEN_LABEL: Record<DriveWhen, string> = { today: '오늘', week: '지난 7일', month: '지난 30일', year: '올해' };

export interface DriveFilter {
  group: DriveGroup | 'all';
  person: string;
  when: DriveWhen | 'all';
}
export const NO_FILTER: DriveFilter = { group: 'all', person: 'all', when: 'all' };
export const isFiltered = (filter: DriveFilter): boolean => filter.group !== 'all' || filter.person !== 'all' || filter.when !== 'all';

function since(when: DriveWhen, now: number): number {
  if (when === 'year') return new Date(new Date(now).getFullYear(), 0, 1).getTime();
  return addDays(startOfDay(now), when === 'today' ? 0 : when === 'week' ? -6 : -29).getTime();
}

/** 낱말을 모두 품은 이름 — 띄어쓰기와 밑줄은 같은 것으로 본다 */
export function matchesName(name: string, query: string): boolean {
  const haystack = name.toLocaleLowerCase().replace(/_/g, ' ');
  return query
    .toLocaleLowerCase()
    .replace(/_/g, ' ')
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export interface ListingOptions {
  query?: string;
  filter?: DriveFilter;
  /** 내가 마지막으로 연 시각(파일 id → 시각) — 최근 */
  opened?: Readonly<Record<string, number>>;
  now: number;
}

/**
 * 그 자리에 보일 칸(정렬 전).
 * 찾거나 거르는 중이면 폴더 안을 끝까지 내려가며 찾는다 — 맨 위에서 찾으면 드라이브 전체다.
 */
export function listing(state: DriveState, place: DrivePlace, { query = '', filter = NO_FILTER, opened = {}, now }: ListingOptions): DriveEntry[] {
  const byId = indexOf(state.entries);
  const words = query.trim();
  const finding = words !== '' || isFiltered(filter);
  let list: DriveEntry[];
  if (place.kind === 'trash') list = state.entries.filter((entry) => entry.trashed !== null);
  else {
    const live = state.entries.filter((entry) => !isTrashed(byId, entry.id));
    if (place.kind === 'recent')
      list = live.filter((entry) => entry.kind !== 'folder' && opened[entry.id] !== undefined).sort((a, b) => opened[b.id] - opened[a.id]);
    else if (place.kind === 'starred') list = live.filter((entry) => entry.starred);
    else if (finding) {
      const inside = withDescendants(live, [place.id]);
      list = live.filter((entry) => entry.id !== place.id && inside.has(entry.id));
    } else list = live.filter((entry) => entry.parent === place.id);
  }
  if (!finding) return list;
  const from = filter.when === 'all' ? 0 : since(filter.when, now);
  return list.filter(
    (entry) =>
      (!words || matchesName(entry.name, words)) &&
      (filter.group === 'all' || groupOf(entry.kind) === filter.group) &&
      (filter.person === 'all' || entry.owner === filter.person) &&
      entry.modified >= from,
  );
}

/* ---- 저장 공간 ---------------------------------------------------------------- */

export interface DriveUsage {
  used: number;
  /** 휴지통이 차지하는 양 — 비우면 돌아온다 */
  trash: number;
  groups: { group: DriveGroup; size: number }[];
}

/** 내가 소유한 파일이 차지하는 양. 휴지통에 있는 것도 비우기 전까지는 자리를 차지한다 */
export function usageOf(state: DriveState): DriveUsage {
  const byId = indexOf(state.entries);
  const sizes = new Map<DriveGroup, number>();
  let trash = 0;
  for (const entry of state.entries) {
    if (entry.owner !== ME || entry.kind === 'folder') continue;
    if (isTrashed(byId, entry.id)) trash += entry.size;
    else sizes.set(groupOf(entry.kind), (sizes.get(groupOf(entry.kind)) ?? 0) + entry.size);
  }
  const groups = [...sizes].map(([group, size]) => ({ group, size })).sort((a, b) => b.size - a.size);
  return { used: groups.reduce((sum, item) => sum + item.size, trash), trash, groups };
}

/** 빈 자리에 차례로 들어가는 파일과 못 들어가는 파일 */
export function fitUploads<T extends { size: number }>(files: readonly T[], free: number): { fit: T[]; over: T[] } {
  let room = free;
  const fit: T[] = [];
  const over: T[] = [];
  for (const file of files) {
    if (file.size <= room) {
      room -= file.size;
      fit.push(file);
    } else over.push(file);
  }
  return { fit, over };
}

/** 폴더면 안에 든 파일까지 모두 더한 크기 */
export function totalSize(state: DriveState, ids: readonly string[]): number {
  const all = withDescendants(state.entries, ids);
  return state.entries.reduce((sum, entry) => (all.has(entry.id) ? sum + entry.size : sum), 0);
}

/* ---- 바꾸기 ------------------------------------------------------------------- */

const patch = (entries: readonly DriveEntry[], ids: readonly string[], change: (entry: DriveEntry) => DriveEntry): DriveEntry[] =>
  entries.map((entry) => (ids.includes(entry.id) ? change(entry) : entry));

const write = (state: DriveState, context: DriveContext, ids: readonly string[], text: string): readonly DriveLog[] => [
  ...ids.map((entry) => ({ id: context.newId('log'), entry, who: ME, at: context.now, text })),
  ...state.log,
];

const namesIn = (entries: readonly DriveEntry[], folder: string, except: readonly string[] = []): string[] =>
  entries.filter((entry) => entry.parent === folder && entry.trashed === null && !except.includes(entry.id)).map((entry) => entry.name);

export const siblingNames = (state: DriveState, folder: string, except: readonly string[] = []): string[] => namesIn(state.entries, folder, except);

export const placeName = (entries: readonly DriveEntry[], id: string): string =>
  DRIVE_NAME[id] ?? entries.find((entry) => entry.id === id)?.name ?? '폴더';

/** 새 칸의 처음 값 — 내 것이고 아무에게도 공유하지 않았다 */
const fresh = (now: number) => ({
  modified: now,
  created: now,
  owner: ME,
  starred: false,
  trashed: null,
  shares: [],
  link: NO_LINK,
});

export function createFolder(state: DriveState, context: DriveContext, id: string, name: string, parent: string): DriveState {
  const entry: DriveEntry = { id, name, kind: 'folder', parent, size: 0, ...fresh(context.now) };
  return { entries: [...state.entries, entry], log: write(state, context, [id], '폴더를 만들었어요') };
}

export interface DriveUpload {
  id: string;
  name: string;
  size: number;
  parent: string;
  url?: string;
  text?: string;
}

export function addUpload(state: DriveState, context: DriveContext, upload: DriveUpload): DriveState {
  // 올리는 사이에 폴더가 사라졌으면 내 드라이브에 넣는다
  const parent = canAddTo(indexOf(state.entries), upload.parent) ? upload.parent : MY_DRIVE;
  const name = uniqueFileName(upload.name, namesIn(state.entries, parent));
  const entry: DriveEntry = { ...upload, name, parent, kind: fileKindOf(name), ...fresh(context.now) };
  return { entries: [...state.entries, entry], log: write(state, context, [upload.id], '파일을 올렸어요') };
}

export function renameEntry(state: DriveState, context: DriveContext, id: string, name: string): DriveState {
  const before = state.entries.find((entry) => entry.id === id);
  if (!before || before.name === name) return state;
  return {
    // 확장자를 바꾸면 종류도 바뀐다
    entries: patch(state.entries, [id], (entry) => ({
      ...entry,
      name,
      kind: entry.kind === 'folder' ? 'folder' : fileKindOf(name),
      modified: context.now,
    })),
    log: write(state, context, [id], `이름을 ‘${before.name}’에서 바꿨어요`),
  };
}

/** 옮긴다. 옮길 수 없으면(moveProblem) 그대로. 이름이 겹치면 (2)를 붙인다 */
export function moveEntries(state: DriveState, context: DriveContext, ids: readonly string[], target: string): DriveState {
  if (moveProblem(state, ids, target)) return state;
  const byId = indexOf(state.entries);
  const tops = topsOf(byId, ids).filter((id) => byId.get(id)?.parent !== target);
  const taken = new Set(namesIn(state.entries, target));
  return {
    entries: patch(state.entries, tops, (entry) => {
      const name = uniqueFileName(entry.name, taken, entry.kind);
      taken.add(name);
      return { ...entry, name, parent: target };
    }),
    log: write(state, context, tops, `${josa(`‘${placeName(state.entries, target)}’`, '으로/로')} 옮겼어요`),
  };
}

/** 사본. 폴더는 안에 든 것까지. 공유 설정은 따라가지 않는다 */
export function copyEntries(
  state: DriveState,
  context: DriveContext,
  ids: readonly string[],
  target: string,
): { state: DriveState; created: string[] } {
  const byId = indexOf(state.entries);
  const taken = new Set(namesIn(state.entries, target));
  const added: DriveEntry[] = [];
  const copy = (source: DriveEntry, parent: string, name: string): string => {
    const id = context.newId('copy');
    added.push({ ...source, ...fresh(context.now), id, parent, name });
    for (const child of state.entries) if (child.parent === source.id && child.trashed === null) copy(child, id, child.name);
    return id;
  };
  const created = topsOf(byId, ids).flatMap((id) => {
    const source = byId.get(id);
    if (!source) return [];
    const name = uniqueFileName(source.name, taken, source.kind);
    taken.add(name);
    return [copy(source, target, name)];
  });
  return { state: { entries: [...state.entries, ...added], log: write(state, context, created, '사본을 만들었어요') }, created };
}

export const setStar = (state: DriveState, ids: readonly string[], starred: boolean): DriveState => ({
  ...state,
  entries: patch(state.entries, ids, (entry) => (entry.starred === starred ? entry : { ...entry, starred })),
});

export function trashEntries(state: DriveState, context: DriveContext, ids: readonly string[]): DriveState {
  const tops = topsOf(indexOf(state.entries), ids);
  return {
    entries: patch(state.entries, tops, (entry) => ({ ...entry, trashed: context.now })),
    log: write(state, context, tops, '휴지통에 넣었어요'),
  };
}

/** 되살린다. 있던 폴더가 없어졌거나 휴지통에 있으면 내 드라이브로 */
export function restoreEntries(state: DriveState, context: DriveContext, ids: readonly string[]): DriveState {
  let entries = state.entries;
  for (const id of ids) {
    const byId = indexOf(entries);
    const entry = byId.get(id);
    if (!entry || entry.trashed === null) continue;
    const home = entry.parent in DRIVE_NAME || (byId.has(entry.parent) && !isTrashed(byId, entry.parent));
    const parent = home ? entry.parent : MY_DRIVE;
    const name = uniqueFileName(entry.name, namesIn(entries, parent, [id]), entry.kind);
    entries = patch(entries, [id], (item) => ({ ...item, parent, name, trashed: null }));
  }
  return { entries, log: write(state, context, ids, '휴지통에서 되살렸어요') };
}

/** 완전 삭제. 폴더 안에 있던 것도 함께 지우지만, 따로 먼저 버린 것은 휴지통에 남긴다 */
export function purgeEntries(state: DriveState, ids: readonly string[]): DriveState {
  const gone = new Set<string>();
  const drop = (id: string) => {
    if (gone.has(id)) return;
    gone.add(id);
    for (const child of state.entries) if (child.parent === id && child.trashed === null) drop(child.id);
  };
  ids.forEach(drop);
  return { entries: state.entries.filter((entry) => !gone.has(entry.id)), log: state.log.filter((item) => !gone.has(item.entry)) };
}

/* ---- 공유 ------------------------------------------------------------------- */

/** 초대하거나 권한을 바꾼다. name은 기록에 쓸 이름 */
export function shareWith(state: DriveState, context: DriveContext, id: string, person: string, role: DriveRole, name: string): DriveState {
  const entry = state.entries.find((item) => item.id === id);
  const current = entry?.shares.find((share) => share.person === person);
  if (!entry || entry.owner === person || current?.role === role) return state;
  const shares = current
    ? entry.shares.map((share) => (share.person === person ? { person, role } : share))
    : [...entry.shares, { person, role }];
  const text = current ? `${name} 님의 권한을 ‘${ROLE_LABEL[role]}’로 바꿨어요` : `${name} 님을 초대했어요 · ${ROLE_LABEL[role]}`;
  return { entries: patch(state.entries, [id], (item) => ({ ...item, shares })), log: write(state, context, [id], text) };
}

export function unshare(state: DriveState, context: DriveContext, id: string, person: string, name: string): DriveState {
  return {
    entries: patch(state.entries, [id], (entry) => ({ ...entry, shares: entry.shares.filter((share) => share.person !== person) })),
    log: write(state, context, [id], `${name} 님의 권한을 뺐어요`),
  };
}

export const SCOPE_LABEL: Record<LinkScope, string> = {
  restricted: '초대한 사람만',
  team: '우리 회사 누구나',
  anyone: '링크가 있는 누구나',
};

export function setLink(state: DriveState, context: DriveContext, id: string, link: DriveLink): DriveState {
  const text =
    link.scope === 'restricted'
      ? '링크 공개를 껐어요'
      : `링크 공개 범위를 ‘${SCOPE_LABEL[link.scope]} · ${ROLE_LABEL[link.role]}’로 바꿨어요`;
  return { entries: patch(state.entries, [id], (entry) => ({ ...entry, link })), log: write(state, context, [id], text) };
}

/* ---- 되돌리기 ------------------------------------------------------------------ */

/**
 * before → after로 바뀐 칸만 지금 상태에서 되돌린다. 그 뒤에 일어난 다른 일(다 올라간 파일 등)은 남는다 —
 * 토스트의 되돌리기가 늦게 눌려도 엉뚱한 일을 되돌리지 않게.
 */
export function revertChange(current: DriveState, before: DriveState, after: DriveState): DriveState {
  if (current === after) return before;
  const old = indexOf(before.entries);
  const made = indexOf(after.entries);
  const now = indexOf(current.entries);
  const entries = current.entries.flatMap((entry) => {
    const was = old.get(entry.id);
    if (!was) return made.has(entry.id) ? [] : [entry];
    return made.get(entry.id) === was ? [entry] : [was];
  });
  // 그 일로 지워진 칸과 그 칸의 기록
  const lost = before.entries.filter((entry) => !made.has(entry.id) && !now.has(entry.id));
  const lostLog = before.log.filter((item) => lost.some((entry) => entry.id === item.entry));
  const oldLog = new Set(before.log.map((item) => item.id));
  const written = new Set(after.log.filter((item) => !oldLog.has(item.id)).map((item) => item.id));
  return {
    entries: [...entries, ...lost],
    log: [...current.log.filter((item) => !written.has(item.id)), ...lostLog].sort((a, b) => b.at - a.at),
  };
}

/* ---- 고르기 ------------------------------------------------------------------- */

export interface DrivePick {
  ids: readonly string[];
  /** Shift로 이어 고를 때의 시작 칸 */
  anchor: string | null;
}

export const NO_PICK: DrivePick = { ids: [], anchor: null };

/** 클릭 · 화살표로 고르기 — 보이는 순서(order)에서 Shift는 시작 칸부터 잇고 Ctrl은 하나씩 더하고 뺀다 */
export function pick(order: readonly string[], current: DrivePick, id: string, { range = false, toggle = false } = {}): DrivePick {
  if (range && current.anchor && order.includes(current.anchor)) {
    const [from, to] = [order.indexOf(current.anchor), order.indexOf(id)].sort((a, b) => a - b);
    const span = order.slice(from, to + 1);
    return { ids: toggle ? [...new Set([...current.ids, ...span])] : span, anchor: current.anchor };
  }
  if (toggle) return { ids: current.ids.includes(id) ? current.ids.filter((item) => item !== id) : [...current.ids, id], anchor: id };
  return { ids: [id], anchor: id };
}
