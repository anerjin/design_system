import './drive.css';
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react';
import {
  ActionBar,
  Alert,
  Attachment,
  Badge,
  BottomSheet,
  Breadcrumb,
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuTrigger,
  Drawer,
  EmptyState,
  FileInput,
  Icon,
  Input,
  Kbd,
  Select,
  Tooltip,
  type IconName,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { downloadCsv, downloadFile } from '../shared/download';
import { openMenuAt, pathTo, sortFiles, stemEnd, uniqueFileName, type FileSort } from '../shared/files';
import { useHistory } from '../shared/history';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { relativeTime } from '../shared/time';
import { notify } from '../shared/toast';
import { useUploads, type Upload } from '../shared/upload';
import { FileNameDialog, FileSortControl, FileUploads, FileViewToggle, type FileNameRequest, type FileView } from '../modules/file-parts';
import { MAX_UPLOAD, QUOTA, contentOf, personLabel, personOf, seedDrive, seedOpened } from './drive-data';
import { DriveDetails } from './drive-details';
import { DriveHelpDialog, DriveMoveDialog, DrivePurgeDialog, DriveStorageDialog } from './drive-dialogs';
import { boxOf, isControl, itemAt, useDriveDrag } from './drive-drag';
import { DriveFiles, DriveMenuItems, rightsOf, type DriveActions } from './drive-files';
import {
  DRIVE_NAME,
  GROUP_LABEL,
  MY_DRIVE,
  NO_FILTER,
  NO_PICK,
  SHARED_DRIVE,
  WHEN_LABEL,
  addUpload,
  canAddTo,
  canEdit,
  copyEntries,
  createFolder,
  fitUploads,
  indexOf,
  isFiltered,
  isTrashed,
  listing,
  moveEntries,
  moveProblem,
  pick,
  placeName,
  purgeEntries,
  renameEntry,
  restoreEntries,
  revertChange,
  rootOf,
  samePlace,
  setLink,
  setStar,
  shareWith,
  siblingNames,
  trashEntries,
  unshare,
  usageOf,
  type DriveContext,
  type DriveEntry,
  type DriveFilter,
  type DrivePick,
  type DrivePlace,
  type DriveState,
} from './drive-model';
import { DriveThumb } from './drive-preview';
import { DriveShareDialog } from './drive-share';
import { DriveNew, DriveSidebar, TRASH_DROP } from './drive-sidebar';
import { DriveViewer } from './drive-viewer';

/**
 * NW-L-DRIVE — 파일 드라이브. 폴더 나무 · 목록(격자/표) · 상세, 끌어 옮기기와 범위 고르기, 올리기, 크게 보기, 공유.
 * 상태 규칙은 drive-model.ts(테스트 있음), 예제 자료는 drive-data.ts. 바꾼 것은 모두 되돌릴 수 있다 — 완전 삭제만 빼고.
 */

const PLACE_LABEL = { recent: '최근', starred: '별표', trash: '휴지통' } as const;
const PLACE_ICON: Record<string, IconName> = { [MY_DRIVE]: 'hard-drive', [SHARED_DRIVE]: 'users', recent: 'clock', starred: 'star', trash: 'trash-2' };
const RECENT_COUNT = 5;
/** 글은 이 크기까지만 읽어 미리보기에 쓴다 */
const TEXT_LIMIT = 200 * 1024;

const options = <T extends string>(all: string, labels: Record<T, string>) => [
  { value: 'all', label: all },
  ...Object.entries<string>(labels).map(([value, label]) => ({ value, label })),
];

export function DriveLayout() {
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const width = useElementWidth(root, 1440);
  const mainWidth = useElementWidth(main, 900);
  const compact = width < 900;
  const tight = width < 1180;
  const narrow = width < 560;
  const [message, announce] = useAnnouncer();

  /* ---- 상태 ------------------------------------------------------------------ */

  const history = useHistory<DriveState>(() => seedDrive(Date.now()));
  const state = history.value;
  const latest = useRef(state);
  latest.current = state;
  const [opened, setOpened] = useState(() => seedOpened(Date.now()));
  const [wanted, setPlace] = useState<DrivePlace>({ kind: 'folder', id: MY_DRIVE });
  const [direction, setDirection] = useState(0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DriveFilter>(NO_FILTER);
  const [view, setView] = useState<FileView>('grid');
  const [sorts, setSorts] = useState<Record<DrivePlace['kind'], FileSort>>({
    folder: { key: 'name', direction: 'asc' },
    starred: { key: 'name', direction: 'asc' },
    recent: { key: 'modified', direction: 'desc' },
    trash: { key: 'modified', direction: 'desc' },
  });
  const [picking, setPicking] = useState<DrivePick>(NO_PICK);
  const [focused, setFocused] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([MY_DRIVE, SHARED_DRIVE]);
  const [fresh, setFresh] = useState<string[]>([]);

  const [drawer, setDrawer] = useState(false);
  /** 넓은 화면의 오른쪽 칸 · 좁은 화면의 서랍 — 폭이 바뀌어도 서랍이 갑자기 열리지 않게 따로 둔다 */
  const [aside, setAside] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const [naming, setNaming] = useState<(FileNameRequest & { id?: string; folder: string }) | null>(null);
  const [moving, setMoving] = useState<readonly string[] | null>(null);
  const [sharing, setSharing] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{ id: string; ids: readonly string[] } | null>(null);
  const [purging, setPurging] = useState<readonly DriveEntry[] | null>(null);
  const [storage, setStorage] = useState<{ open: boolean; over: readonly File[]; into?: string }>({ open: false, over: [] });
  const [help, setHelp] = useState(false);
  const [dropping, setDropping] = useState(false);

  /* ---- 보이는 것 --------------------------------------------------------------- */

  const byId = useMemo(() => indexOf(state.entries), [state.entries]);
  // 되돌리기로 들어와 있던 폴더가 사라지면 내 드라이브로
  const place: DrivePlace =
    wanted.kind !== 'folder' || wanted.id in DRIVE_NAME || (byId.has(wanted.id) && !isTrashed(byId, wanted.id)) ? wanted : { kind: 'folder', id: MY_DRIVE };
  const folder = place.kind === 'folder' ? place.id : null;
  const trash = place.kind === 'trash';
  const placeKey = folder ?? place.kind;
  const title = place.kind === 'folder' ? placeName(state.entries, place.id) : PLACE_LABEL[place.kind];
  const finding = query.trim() !== '' || isFiltered(filter);
  const located = place.kind !== 'folder' || finding;
  const sort = sorts[place.kind];
  const dateOf = (node: { id: string; modified: number }) =>
    (place.kind === 'recent' ? opened[node.id] : trash ? byId.get(node.id)?.trashed : null) ?? node.modified;
  const find = (at: DrivePlace) => listing(state, at, { query, filter, opened, now: Date.now() });
  const entries = sortFiles(find(place), state.entries, sort, dateOf);
  const order = entries.map((entry) => entry.id);
  const picked = picking.ids.filter((id) => order.includes(id));
  const pickedEntries = picked.map((id) => byId.get(id)!);
  const tabStop = focused && order.includes(focused) ? focused : (picked[0] ?? order[0]);
  const usage = useMemo(() => usageOf(state), [state]);
  const trashed = state.entries.filter((entry) => entry.trashed !== null);
  const recent =
    folder === MY_DRIVE && !finding ? listing(state, { kind: 'recent' }, { opened, now: Date.now() }).slice(0, RECENT_COUNT) : [];
  const owners = [...new Set(state.entries.map((entry) => entry.owner))];
  /** 새로 만들거나 올릴 폴더 — 최근 · 별표 · 휴지통에서는 내 드라이브 */
  const addTo = folder === null ? MY_DRIVE : canAddTo(byId, folder) ? folder : null;
  const trail = folder === null ? [] : pathTo(byId, folder);
  const detailed = picked.length ? pickedEntries : folder && byId.has(folder) ? [byId.get(folder)!] : [];

  /* ---- 포커스 ------------------------------------------------------------------ */

  const buttonOf = (id: string) => surface.current?.querySelector<HTMLElement>(`[data-drive-id="${CSS.escape(id)}"] [data-drive-open]`);
  /** 그리기가 끝난 뒤 그 칸으로. 없으면 첫 칸, 그것도 없으면 목록 */
  const focusSoon = (id?: string | null) =>
    requestAnimationFrame(() => {
      const next = (id && buttonOf(id)) || surface.current?.querySelector<HTMLElement>('[data-drive-open]') || surface.current;
      next?.focus({ preventScroll: next === surface.current });
    });
  /** 칸들이 사라진 뒤 포커스가 갈 이웃 */
  const focusPast = (ids: readonly string[]) => {
    const last = Math.max(...ids.map((id) => order.indexOf(id)));
    const next = order.slice(last + 1).find((id) => !ids.includes(id)) ?? [...order].reverse().find((id) => !ids.includes(id));
    returnFocus.current = (next && buttonOf(next)) || surface.current;
    focusSoon(next);
  };
  const flash = (ids: readonly string[]) => {
    setFresh([...ids]);
    window.setTimeout(() => setFresh((current) => (current.every((id) => ids.includes(id)) ? [] : current)), 1600);
  };

  /* ---- 바꾸기 ------------------------------------------------------------------ */

  const nameOf = (ids: readonly string[]) => (ids.length === 1 ? `‘${byId.get(ids[0])?.name ?? ''}’` : `항목 ${ids.length}개`);

  /** 바꾸고 알린다. 토스트의 되돌리기는 그 일만 되돌린다 — 사이에 다른 일이 있었어도 */
  const change = (label: string, run: (state: DriveState, context: DriveContext) => DriveState, done?: string): boolean => {
    let before = latest.current;
    let after = before;
    history.commit((current) => {
      before = current;
      after = run(current, { now: Date.now(), newId });
      return after;
    }, label);
    if (after === before) return false;
    latest.current = after;
    if (done) {
      notify.closeAll();
      notify.success(done, {
        autoClose: 6000,
        action: {
          label: '되돌리기',
          onClick: () => {
            if (latest.current === after) history.undo();
            else history.commit((current) => revertChange(current, before, after), `${label} 되돌리기`);
            announce(`${josa(label, '을/를')} 되돌렸어요.`);
          },
        },
      });
    }
    return true;
  };
  const step = (by: 'undo' | 'redo') => {
    const label = history[by]();
    notify.closeAll();
    if (label) notify.info(`${josa(label, '을/를')} ${by === 'undo' ? '되돌렸어요' : '다시 했어요'}.`);
    else announce(by === 'undo' ? '되돌릴 것이 없어요.' : '다시 할 것이 없어요.');
  };

  /* ---- 옮겨 다니기 --------------------------------------------------------------- */

  const go = (next: DrivePlace, { focus, keep = false }: { focus?: string | true; keep?: boolean } = {}) => {
    setDrawer(false);
    if (!keep) {
      setQuery('');
      setFilter(NO_FILTER);
    }
    if (!samePlace(next, place)) {
      const depth = (at: DrivePlace) => (at.kind === 'folder' ? pathTo(byId, at.id).length : 0);
      setDirection(next.kind === 'folder' && place.kind === 'folder' ? Math.sign(depth(next) - depth(place)) : 0);
      surface.current?.scrollTo(0, 0);
      announce(`${next.kind === 'folder' ? placeName(state.entries, next.id) : PLACE_LABEL[next.kind]}, 항목 ${listing(state, next, { opened, now: Date.now() }).length}개`);
    }
    setPlace(next);
    setPicking(typeof focus === 'string' ? { ids: [focus], anchor: focus } : NO_PICK);
    setFocused(typeof focus === 'string' ? focus : null);
    if (next.kind === 'folder') {
      const parents = [rootOf(byId, next.id), ...pathTo(byId, next.id).slice(0, -1).map((entry) => entry.id)];
      setExpanded((current) => [...new Set([...current, ...parents])]);
    }
    if (focus) focusSoon(focus === true ? null : focus);
  };
  const up = () => {
    if (folder === null || folder in DRIVE_NAME) return;
    go({ kind: 'folder', id: byId.get(folder)!.parent }, { focus: folder });
  };
  const locate = (entry: DriveEntry) => {
    setOverlay(false);
    go({ kind: 'folder', id: entry.parent }, { focus: entry.id });
    flash([entry.id]);
  };
  const clearFinding = () => {
    setQuery('');
    setFilter(NO_FILTER);
    search.current?.focus();
  };

  /* ---- 만들기 · 올리기 -------------------------------------------------------------- */

  const startCreate = (target = addTo) => {
    if (!target) return;
    setDrawer(false);
    const siblings = siblingNames(state, target);
    setNaming({ mode: 'create', folder: target, kind: 'folder', name: uniqueFileName('새 폴더', siblings, 'folder'), siblings });
  };
  const submitName = (name: string) => {
    if (!naming) return;
    const { id, folder: target } = naming;
    setNaming(null);
    if (id) {
      change('이름 바꾸기', (current, context) => renameEntry(current, context, id, name), `이름을 ${josa(`‘${name}’`, '으로/로')} 바꿨어요.`);
      flash([id]);
      focusSoon(id);
      return;
    }
    const made = newId('folder');
    change('폴더 만들기', (current, context) => createFolder(current, context, made, name, target), `‘${name}’ 폴더를 만들었어요.`);
    go({ kind: 'folder', id: target }, { focus: made });
    flash([made]);
  };

  const jobs = useRef(new Map<string, { folder: string; text?: string }>());
  const urls = useRef(new Set<string>());
  const uploads = useUploads({ max: Infinity, maxBytes: MAX_UPLOAD, bytesPerSecond: 12 * 1024 * 1024, preview: true, onAnnounce: announce, onDone: (file) => finishUpload(file) });
  const finishUpload = (file: Upload) => {
    const job = jobs.current.get(file.id);
    jobs.current.delete(file.id);
    if (file.url) urls.current.add(file.url);
    const id = newId('file');
    change(`‘${file.name}’ 올리기`, (current, context) =>
      addUpload(current, context, { id, name: file.name, size: file.size, parent: job?.folder ?? MY_DRIVE, url: file.url, text: job?.text }),
    );
    flash([id]);
  };
  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const target = useRef<string | null>(null);
  const chooseFiles = (into = addTo) => {
    if (!into) return;
    target.current = into;
    fileInput.current?.click();
  };
  const startUpload = (files: readonly File[], into: string | null) => {
    if (!files.length) return;
    if (!into) {
      notify.warning('이 폴더에는 올릴 권한이 없어요.');
      return;
    }
    uploads.clearFinished();
    const waiting = uploads.files.reduce((sum, file) => (file.error || file.progress >= 100 ? sum : sum + file.size), 0);
    // 하나가 너무 큰 파일은 올리기 목록에 까닭이 남는다. 자리가 모자란 파일은 저장 공간을 보여 준다
    const { fit, over } = fitUploads(
      files.filter((file) => file.size <= MAX_UPLOAD),
      Math.max(0, QUOTA - usage.used - waiting),
    );
    const list = [...fit, ...files.filter((file) => file.size > MAX_UPLOAD)];
    uploads.add(list).forEach((upload, index) => {
      const job: { folder: string; text?: string } = { folder: into };
      jobs.current.set(upload.id, job);
      const file = list[index];
      if (/\.(txt|md|csv|json|log)$/i.test(file.name) && file.size <= TEXT_LIMIT) void file.text().then((text) => (job.text = text));
    });
    setStorage({ open: over.length > 0, over, into });
  };
  const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');
  const onDropFiles = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    setDropping(false);
    const items = [...event.dataTransfer.items];
    const files = [...event.dataTransfer.files];
    const folders = items.map((item) => item.webkitGetAsEntry?.()?.isDirectory ?? false);
    if (folders.includes(true)) notify.warning('폴더째로는 올릴 수 없어요. 안에 든 파일을 골라 주세요.');
    startUpload(files.filter((_, index) => !folders[index]), addTo);
  };

  /* ---- 한 일 ------------------------------------------------------------------- */

  const open = (entry: DriveEntry) => {
    if (entry.kind === 'folder') {
      if (trash || isTrashed(byId, entry.id)) notify.info('휴지통의 폴더는 되살린 뒤에 열 수 있어요.');
      else go({ kind: 'folder', id: entry.id }, { focus: true });
      return;
    }
    // 넘겨 볼 목록은 열 때 정한다 — 보는 동안 정렬이 바뀌어도 차례가 그대로다
    const files = entries.filter((item) => item.kind !== 'folder').map((item) => item.id);
    setOverlay(false);
    look(entry.id, files.includes(entry.id) ? files : [entry.id]);
  };
  const look = (id: string, ids: readonly string[]) => {
    setViewing({ id, ids });
    if (!trash) setOpened((current) => ({ ...current, [id]: Date.now() }));
  };
  const closeViewer = () => {
    const id = viewing?.id;
    setViewing(null);
    if (!id) return;
    if (order.includes(id)) setPicking({ ids: [id], anchor: id });
    setFocused(id);
    focusSoon(id);
  };
  const moveTo = (ids: readonly string[], to: string) => {
    setMoving(null);
    const problem = moveProblem(latest.current, ids, to);
    if (problem) {
      notify.warning(problem);
      return;
    }
    const gone = folder !== null && !finding && folder !== to;
    if (gone) focusPast(ids);
    change('옮기기', (current, context) => moveEntries(current, context, ids, to), `${josa(nameOf(ids), '을/를')} ${josa(`‘${placeName(state.entries, to)}’`, '으로/로')} 옮겼어요.`);
    setPicking(NO_PICK);
  };
  const toTrash = (ids: readonly string[]) => {
    if (!rightsOf(byId, ids.map((id) => byId.get(id)!)).own) {
      notify.warning('내가 소유한 항목만 휴지통에 넣을 수 있어요.');
      return;
    }
    focusPast(ids);
    change('휴지통에 넣기', (current, context) => trashEntries(current, context, ids), `${josa(nameOf(ids), '을/를')} 휴지통에 넣었어요.`);
    setPicking(NO_PICK);
  };
  const plain = (entry: DriveEntry): (() => void) | null => {
    const content = contentOf(entry);
    const stem = entry.name.slice(0, stemEnd(entry.name));
    if (entry.url) return () => void fetch(entry.url!).then(async (response) => downloadFile(entry.name, await response.blob()));
    if (content?.type === 'text') return () => downloadFile(entry.name, content.text);
    if (content?.type === 'sheet') return () => downloadCsv(stem, content.rows);
    if (content?.type === 'doc') {
      const lines = content.blocks.flatMap((block) => (typeof block === 'string' ? [block, ''] : 'heading' in block ? [block.heading] : [...block.list.map((item) => `- ${item}`), '']));
      return () => downloadFile(`${stem}.txt`, [content.title, '', ...lines].join('\n'));
    }
    return null;
  };

  const actions: DriveActions = {
    open,
    share: (entry) => setSharing(entry.id),
    rename: (entry) => {
      const siblings = siblingNames(state, entry.parent, [entry.id]);
      setNaming({ mode: 'rename', id: entry.id, folder: entry.parent, kind: entry.kind, name: entry.name, siblings });
    },
    move: setMoving,
    copy: (ids) => {
      const list = ids.map((id) => byId.get(id)!);
      // 내 것은 그 자리에, 남의 것은 내 드라이브에
      const into = rightsOf(byId, list).own && folder && canAddTo(byId, folder) && !finding ? folder : MY_DRIVE;
      const size = usage.used + list.reduce((sum, entry) => sum + entry.size, 0);
      if (size > QUOTA) {
        notify.warning('저장 공간이 모자라 사본을 만들 수 없어요.', { action: { label: '저장 공간 보기', onClick: () => setStorage({ open: true, over: [] }) } });
        return;
      }
      let created: string[] = [];
      change(
        '사본 만들기',
        (current, context) => {
          const result = copyEntries(current, context, ids, into);
          created = result.created;
          return result.state;
        },
        `${nameOf(ids)} 사본을 ${into === folder ? '' : '내 드라이브에 '}만들었어요.`,
      );
      flash(created);
      if (into === folder) setPicking({ ids: created, anchor: created[0] ?? null });
    },
    star: (ids, starred) => {
      change(starred ? '별표' : '별표 빼기', (current) => setStar(current, ids, starred));
      announce(starred ? `${nameOf(ids)}에 별표를 달았어요.` : `${nameOf(ids)}에서 별표를 뺐어요.`);
    },
    download: (list) => {
      const saves = list.map(plain);
      const ready = saves.filter((save) => save !== null);
      ready.forEach((save) => save());
      if (ready.length) notify.success(`파일 ${ready.length}개를 내려받았어요.`);
      if (ready.length < saves.length) notify.info('예제 그림 · 영상 · 디자인은 원본 파일이 없어 내려받을 수 없어요.');
    },
    details: () => (tight ? setOverlay(true) : setAside(true)),
    trash: toTrash,
    restore: (ids) => {
      focusPast(ids);
      change('되살리기', (current, context) => restoreEntries(current, context, ids), `${josa(nameOf(ids), '을/를')} 되살렸어요.`);
    },
    purge: (ids) => setPurging(ids.map((id) => byId.get(id)!)),
  };
  const purge = (ids: readonly string[]) => {
    setPurging(null);
    if (trash) focusPast(ids);
    const next = purgeEntries(latest.current, ids);
    const kept = new Set(next.entries.map((entry) => entry.url));
    for (const { url } of latest.current.entries)
      if (url && !kept.has(url)) {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
      }
    // 지운 것이 Ctrl+Z로 돌아오지 않게 기록을 새로 시작한다
    notify.closeAll();
    history.reset(next);
    notify.success(`${josa(nameOf(ids), '을/를')} 완전히 지웠어요.`);
  };

  /* ---- 고르기 ------------------------------------------------------------------- */

  const choose = (id: string, how: { range?: boolean; toggle?: boolean } = {}) => {
    const anchor = picking.anchor ?? focused ?? id;
    const next = pick(order, { ids: picked, anchor }, id, how);
    setPicking(next);
    setFocused(id);
    if (next.ids.length !== 1) announce(`${next.ids.length}개 선택`);
  };
  const rangeBase = useRef<readonly string[]>([]);
  const drag = useDriveDrag({
    rootRef: root,
    scrollerRef: surface,
    idsFor: (id) => {
      if (trash) return [];
      if (picked.includes(id)) return picked;
      setPicking({ ids: [id], anchor: id });
      return [id];
    },
    problem: (ids, to) =>
      to !== TRASH_DROP ? moveProblem(latest.current, ids, to) : rightsOf(byId, ids.map((id) => byId.get(id)!)).own ? '' : '내가 소유한 항목만 휴지통에 넣을 수 있어요.',
    onDrop: (ids, to) => (to === TRASH_DROP ? toTrash(ids) : moveTo(ids, to)),
    onLinger: (to) => setExpanded((current) => (current.includes(to) ? current : [...current, to])),
    onRange: (ids, phase, additive) => {
      if (phase === 'start') rangeBase.current = additive ? picked : [];
      else if (phase === 'move') {
        const next = [...new Set([...rangeBase.current, ...ids])];
        setPicking({ ids: next, anchor: next[0] ?? null });
      } else announce(`${picked.length}개 선택`);
    },
  });

  const pointer = useRef('mouse');
  const onSurfaceClick = (event: ReactMouseEvent<HTMLElement>) => {
    const origin = event.target as Element;
    if (drag.consumeClick() || isControl(origin)) return;
    const item = itemAt(origin);
    const id = item?.dataset.driveId;
    const toggle = event.ctrlKey || event.metaKey;
    if (!id) {
      if (!toggle && !event.shiftKey) setPicking(NO_PICK);
      return;
    }
    // 낭독기의 누르기와 손가락은 바로 연다. 고르는 중인 손가락은 더하고 뺀다
    const touch = pointer.current === 'touch';
    if (event.detail === 0 || (touch && !picked.length)) open(byId.get(id)!);
    else choose(id, { range: event.shiftKey, toggle: toggle || touch });
    if (!touch) buttonOf(id)?.focus({ preventScroll: true });
  };
  const onSurfaceDoubleClick = (event: ReactMouseEvent<HTMLElement>) => {
    if (pointer.current === 'touch' || isControl(event.target as Element) || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const id = itemAt(event.target as Element)?.dataset.driveId;
    if (id) open(byId.get(id)!);
  };

  /** 화살표가 가리키는 칸 — 격자는 줄 수가 폭마다 달라 놓인 자리로 찾는다 */
  const neighbor = (id: string, key: string): string | undefined => {
    const index = order.indexOf(id);
    if (key === 'Home') return order[0];
    if (key === 'End') return order[order.length - 1];
    if (view === 'list') return key === 'ArrowDown' ? order[index + 1] : key === 'ArrowUp' ? order[index - 1] : undefined;
    if (key === 'ArrowRight') return order[index + 1];
    if (key === 'ArrowLeft') return order[index - 1];
    const down = key === 'ArrowDown';
    const boxes = [...(surface.current?.querySelectorAll<HTMLElement>('[data-drive-id]') ?? [])].map((element) => ({
      id: element.dataset.driveId!,
      box: boxOf(element).getBoundingClientRect(),
    }));
    const from = boxes.find((item) => item.id === id)?.box;
    if (!from) return undefined;
    const rows = boxes.filter(({ box }) => (down ? box.top >= from.bottom - 1 : box.bottom <= from.top + 1));
    const edge = down ? Math.min(...rows.map(({ box }) => box.top)) : Math.max(...rows.map(({ box }) => box.top));
    const middle = from.left + from.width / 2;
    const away = (box: DOMRect) => Math.abs(box.left + box.width / 2 - middle);
    return rows.filter(({ box }) => Math.abs(box.top - edge) < 2).sort((a, b) => away(a.box) - away(b.box))[0]?.id;
  };
  const onSurfaceKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    const origin = event.target as HTMLElement;
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      openMenuAt(origin);
      return;
    }
    const id = origin.matches('[data-drive-open]') ? origin.closest<HTMLElement>('[data-drive-id]')?.dataset.driveId : undefined;
    const arrow = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key);
    const mod = event.ctrlKey || event.metaKey;
    if (!id) {
      if (arrow && origin === surface.current && order.length && !event.altKey) {
        event.preventDefault();
        choose(tabStop);
        focusSoon(tabStop);
      }
      return;
    }
    if (arrow && !event.altKey) {
      event.preventDefault();
      const next = neighbor(id, event.key);
      if (!next) return;
      if (mod && !event.shiftKey) setFocused(next);
      else choose(next, { range: event.shiftKey });
      buttonOf(next)?.focus();
    } else if (event.key === 'Enter' && !event.altKey) {
      event.preventDefault();
      open(byId.get(id)!);
    } else if (event.key === ' ') {
      event.preventDefault();
      const entry = byId.get(id)!;
      if (mod || event.shiftKey) choose(id, { toggle: mod, range: event.shiftKey });
      else if (entry.kind === 'folder') choose(id, { toggle: true });
      else open(entry);
    }
  };

  /* ---- 단축키 ------------------------------------------------------------------- */

  const onKey = (event: KeyboardEvent) => {
    const origin = event.target instanceof HTMLElement ? event.target : document.body;
    const mod = event.ctrlKey || event.metaKey;
    if (event.defaultPrevented || event.isComposing || drawer || (tight && !narrow && overlay) || drag.dragging) return;
    if (document.querySelector('dialog[open]') || isTypingTarget(origin) || origin.closest('[role="menu"], [role="listbox"]')) return;
    const run = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (mod) {
      if (event.altKey) return;
      if (event.code === 'KeyZ') run(() => step(event.shiftKey ? 'redo' : 'undo'));
      else if (event.code === 'KeyY') run(() => step('redo'));
      else if (event.code === 'KeyA' && !event.shiftKey)
        run(() => {
          setPicking({ ids: order, anchor: order[0] ?? null });
          announce(`${order.length}개 모두 선택`);
        });
      return;
    }
    if (event.key === '/') return run(() => search.current?.focus());
    if (event.key === '?') return run(() => setHelp(true));
    // 나무에서는 글자가 폴더 찾기다
    if (origin.closest('[role="tree"]')) return;
    if (event.altKey) {
      if (event.key === 'ArrowUp') run(up);
      return;
    }
    if (event.key === 'Backspace') return run(up);
    if (event.key === 'Escape') {
      if (picked.length) run(() => (setPicking(NO_PICK), announce('선택을 풀었어요.')));
      else if (finding) run(clearFinding);
      return;
    }
    if (event.shiftKey) return;
    if (event.code === 'KeyN') return run(() => startCreate());
    if (event.code === 'KeyU') return run(() => chooseFiles());
    if (event.code === 'KeyI') return run(toggleDetails);
    if (event.code === 'KeyV')
      return run(() => {
        const at = origin.closest<HTMLElement>('[data-drive-id]')?.dataset.driveId;
        setView(view === 'grid' ? 'list' : 'grid');
        announce(view === 'grid' ? '목록으로 봐요.' : '격자로 봐요.');
        if (at) focusSoon(at);
      });

    const at = origin.closest<HTMLElement>('[data-drive-id]')?.dataset.driveId;
    const ids = picked.length ? picked : at ? [at] : [];
    if (!ids.length) return;
    const list = ids.map((id) => byId.get(id)!);
    if (event.key === 'Delete') return run(() => (trash ? setPurging(list) : toTrash(ids)));
    if (trash) return;
    if (event.key === 'F2' && list.length === 1) run(() => (canEdit(byId, list[0]) ? actions.rename(list[0]) : notify.warning('편집 권한이 있어야 이름을 바꿀 수 있어요.')));
    else if (event.code === 'KeyS') run(() => actions.star(ids, !list.every((entry) => entry.starred)));
    else if (event.code === 'KeyM') run(() => (rightsOf(byId, list).own ? setMoving(ids) : notify.warning('내가 소유한 항목만 옮길 수 있어요.')));
  };
  const toggleDetails = () => (tight ? setOverlay((current) => !current) : setAside((current) => !current));
  const keys = useRef(onKey);
  keys.current = onKey;
  useEffect(() => {
    const listen = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  /* ---- 그리기 ------------------------------------------------------------------- */

  const folderMenu = (id: string) => (
    <ContextMenuGroup>
      <ContextMenuLabel>{placeName(state.entries, id)}</ContextMenuLabel>
      <ContextMenuItem disabled={!canAddTo(byId, id)} onClick={() => startCreate(id)}>
        <Icon name="folder" size={14} />새 폴더
      </ContextMenuItem>
      <ContextMenuItem disabled={!canAddTo(byId, id)} onClick={() => chooseFiles(id)}>
        <Icon name="upload" size={14} />
        파일 올리기
      </ContextMenuItem>
    </ContextMenuGroup>
  );
  const treeMenu = (id: string) => {
    const entry = byId.get(id);
    return (
      <ContextMenuContent>
        {entry ? <DriveMenuItems entries={[entry]} byId={byId} trash={false} actions={{ ...actions, details: () => locate(entry) }} /> : folderMenu(id)}
      </ContextMenuContent>
    );
  };
  const sidebar = (
    <DriveSidebar
      entries={state.entries}
      place={place}
      onPlace={(next) => go(next)}
      expanded={expanded}
      onExpanded={setExpanded}
      contextMenu={treeMenu}
      trashCount={trashed.length}
      used={usage.used}
      canAdd={addTo !== null}
      onCreateFolder={() => startCreate()}
      onUpload={() => chooseFiles()}
      onStorage={() => {
        setDrawer(false);
        setStorage({ open: true, over: [] });
      }}
      onHelp={() => {
        setDrawer(false);
        setHelp(true);
      }}
    />
  );
  const details = <DriveDetails entries={detailed} state={state} byId={byId} opened={opened} trash={trash} actions={actions} onLocate={locate} />;

  const crumb = (id: string, label: string, icon?: IconName) => ({
    id,
    icon: icon && <Icon name={icon} size={14} />,
    label: <span data-drive-drop={id}>{label}</span>,
    href: '#/layout?layout=NW-L-DRIVE',
    onClick: (event: ReactMouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      go({ kind: 'folder', id });
    },
  });
  const base = folder === null ? null : rootOf(byId, folder);
  const crumbs =
    base === null
      ? [{ id: place.kind, label: title, icon: <Icon name={PLACE_ICON[place.kind]} size={14} /> }]
      : [crumb(base, DRIVE_NAME[base], PLACE_ICON[base]), ...trail.map((entry) => crumb(entry.id, entry.name))];

  const { edit, own } = rightsOf(byId, pickedEntries);
  const one = pickedEntries.length === 1 ? pickedEntries[0] : null;
  const tool = (icon: IconName, label: string, run: () => void, extra: { disabled?: boolean; pressed?: boolean } = {}) => (
    <Tooltip key={label} content={label} placement="bottom">
      <Button size="sm" variant="ghost" shape="square" aria-label={label} onClick={run} {...extra}>
        <Icon name={icon} size={16} />
      </Button>
    </Tooltip>
  );
  const starred = pickedEntries.every((entry) => entry.starred);
  const bulk = trash ? (
    <>
      <Button size="sm" variant="ghost" leftIcon={<Icon name="rotate-ccw" size={14} />} onClick={() => actions.restore(picked)}>
        되살리기
      </Button>
      <Button size="sm" variant="ghost" color="error" leftIcon={<Icon name="trash-2" size={14} />} onClick={() => actions.purge(picked)}>
        완전 삭제
      </Button>
    </>
  ) : (
    <>
      {one && tool('user-plus', '공유', () => actions.share(one), { disabled: !edit })}
      {tool('star', starred ? '별표 빼기' : '별표', () => actions.star(picked, !starred))}
      {tool('move', '옮기기', () => setMoving(picked), { disabled: !own })}
      {tool('download', '내려받기', () => actions.download(pickedEntries), { disabled: pickedEntries.some((entry) => entry.kind === 'folder') })}
      {tool('trash-2', '휴지통에 넣기', () => toTrash(picked), { disabled: !own })}
    </>
  );

  /** 여기에는 없지만 다른 뿌리에 있는 것 */
  const elsewhere = entries.length || !finding || trash ? [] : [MY_DRIVE, SHARED_DRIVE].map((id) => ({ id, count: find({ kind: 'folder', id }).length })).filter((item) => item.count > 0);
  const empty = finding ? (
    <EmptyState
      icon={<Icon name="search-x" size={24} />}
      title="찾은 항목이 없어요"
      description={elsewhere.length ? `‘${title}’에는 없지만 다른 곳에 있어요.` : '낱말을 줄이거나 거르기를 풀어 보세요.'}
      actions={
        <>
          {elsewhere.map(({ id, count }) => (
            <Button key={id} size="sm" variant="surface" leftIcon={<Icon name={PLACE_ICON[id]} size={14} />} onClick={() => go({ kind: 'folder', id }, { keep: true })}>
              {DRIVE_NAME[id]}에서 {count}개 보기
            </Button>
          ))}
          <Button size="sm" variant={elsewhere.length ? 'ghost' : 'surface'} onClick={clearFinding}>
            찾기 지우기
          </Button>
        </>
      }
    />
  ) : place.kind === 'recent' ? (
    <EmptyState icon={<Icon name="clock" size={24} />} title="최근에 연 파일이 없어요" description="파일을 열면 여기에 차례로 모여요." />
  ) : place.kind === 'starred' ? (
    <EmptyState icon={<Icon name="star" size={24} />} title="별표한 항목이 없어요" description="자주 찾는 파일과 폴더에 별표를 달아 두세요." />
  ) : trash ? (
    <EmptyState icon={<Icon name="trash-2" size={24} />} title="휴지통이 비어 있어요" />
  ) : addTo ? (
    <EmptyState
      variant="dashed"
      icon={<Icon name="folder-open" size={24} />}
      title="이 폴더는 비어 있어요"
      description="파일을 끌어다 놓거나 아래에서 골라 주세요."
      actions={
        <>
          <Button size="sm" variant="surface" leftIcon={<Icon name="upload" size={14} />} onClick={() => chooseFiles()}>
            파일 올리기
          </Button>
          <Button size="sm" variant="ghost" onClick={() => startCreate()}>
            새 폴더
          </Button>
        </>
      }
    />
  ) : (
    <EmptyState icon={<Icon name="folder-open" size={24} />} title="이 폴더는 비어 있어요" description="보기 권한이라 여기에 올릴 수는 없어요." />
  );

  const shell = (
    <div className="drive-shell">
      {!compact && <aside className="drive-side">{sidebar}</aside>}
      <section ref={main} className="drive-main" aria-label={title}>
        <div className="drive-top">
          {compact && (
            <Button variant="ghost" shape="square" aria-label="드라이브 메뉴" aria-expanded={drawer} onClick={() => setDrawer(true)}>
              <Icon name="menu" size={18} />
            </Button>
          )}
          <Input
            ref={search}
            type="search"
            block
            clearable
            onClear={() => setQuery('')}
            className="drive-search"
            leftIcon={<Icon name="search" size={16} />}
            rightIcon={compact || query ? undefined : <Kbd size="xs">/</Kbd>}
            placeholder={`‘${title}’에서 찾기`}
            aria-label={`${title}에서 찾기`}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPicking(NO_PICK);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229) return;
              if (event.key === 'Escape') {
                event.preventDefault();
                if (query) setQuery('');
                else focusSoon(tabStop);
              } else if ((event.key === 'ArrowDown' || event.key === 'Enter') && order.length) {
                event.preventDefault();
                choose(order[0]);
                focusSoon(order[0]);
              }
            }}
          />
          {compact && <DriveNew iconOnly canAdd={addTo !== null} onCreateFolder={() => startCreate()} onUpload={() => chooseFiles()} />}
        </div>

        <div className="drive-head">
          <Breadcrumb className="drive-path" aria-label="폴더 경로" overflow="truncate" maxItems={narrow ? 2 : 4} items={crumbs} />
          {folder !== null && !(folder in DRIVE_NAME) && !addTo && (
            <Badge size="sm" variant="soft">
              보기 권한
            </Badge>
          )}
          <div className="drive-head-tools">
            {view === 'grid' && !narrow && <FileSortControl sort={sort} onChange={(next) => setSorts((current) => ({ ...current, [place.kind]: next }))} />}
            <FileViewToggle view={view} onChange={setView} />
            <Tooltip content="상세 정보" placement="bottom">
              <Button size="sm" variant="ghost" shape="square" aria-label="상세 정보" active={tight ? overlay : aside} aria-pressed={tight ? overlay : aside} onClick={toggleDetails}>
                <Icon name="panel-right" size={16} />
              </Button>
            </Tooltip>
          </div>
        </div>

        {/* 고르면 거르기 자리에 선택 막대가 들어선다 — 높이가 같아 목록이 밀리지 않는다 */}
        <div className="drive-tools">
          {picked.length === 0 && (
            <div className="drive-filters" role="group" aria-label="거르기">
              <Select
                size="sm"
                fit
                shape="pill"
                aria-label="종류"
                value={filter.group}
                options={options('모든 종류', GROUP_LABEL)}
                onChange={(event) => setFilter({ ...filter, group: event.target.value as DriveFilter['group'] })}
              />
              <Select
                size="sm"
                fit
                shape="pill"
                aria-label="소유자"
                value={filter.person}
                options={[{ value: 'all', label: '모든 사람' }, ...owners.map((id) => ({ value: id, label: personLabel(id) }))]}
                onChange={(event) => setFilter({ ...filter, person: event.target.value })}
              />
              <Select
                size="sm"
                fit
                shape="pill"
                aria-label="수정한 날짜"
                value={filter.when}
                options={options('모든 날짜', WHEN_LABEL)}
                onChange={(event) => setFilter({ ...filter, when: event.target.value as DriveFilter['when'] })}
              />
              {finding && (
                <span className="drive-found" role="status">
                  {entries.length}개 찾음
                </span>
              )}
              {isFiltered(filter) && (
                <Button size="sm" variant="ghost" onClick={() => setFilter(NO_FILTER)}>
                  거르기 풀기
                </Button>
              )}
            </div>
          )}
          <ActionBar position="embedded" open={picked.length > 0} count={picked.length} label="개 선택" actions={bulk} onClear={() => (setPicking(NO_PICK), focusSoon(tabStop))} />
        </div>

        <ContextMenu>
          <ContextMenuTrigger
            ref={surface}
            tabIndex={-1}
            className="drive-surface"
            role="region"
            aria-label={`${title} 목록`}
            data-dragging={drag.dragging ? '' : undefined}
            onPointerDownCapture={(event) => {
              pointer.current = event.pointerType;
            }}
            onPointerDown={drag.onPointerDown}
            onClick={onSurfaceClick}
            onDoubleClick={onSurfaceDoubleClick}
            onKeyDown={onSurfaceKeyDown}
            onFocus={(event) => {
              const id = (event.target as Element).closest<HTMLElement>('[data-drive-id]')?.dataset.driveId;
              if (id) setFocused(id);
            }}
            onContextMenu={(event) => {
              const id = itemAt(event.target as Element)?.dataset.driveId;
              if (!id) setPicking(NO_PICK);
              else if (!picked.includes(id)) setPicking({ ids: [id], anchor: id });
              returnFocus.current = (id && buttonOf(id)) || surface.current;
            }}
          >
            <div key={`${placeKey}-${view}`} className="drive-page" data-direction={direction}>
              {trash && trashed.length > 0 && (
                <Alert
                  variant="soft"
                  className="drive-note"
                  description="휴지통에 있는 항목도 비우기 전까지 저장 공간을 차지해요."
                  actions={
                    <Button size="sm" variant="surface" onClick={() => setPurging(trashed)}>
                      휴지통 비우기
                    </Button>
                  }
                />
              )}
              {recent.length > 0 && (
                <section className="drive-recent" aria-label="최근 연 파일">
                  <h3 className="drive-group">최근 연 파일</h3>
                  <ul className="drive-recent-list">
                    {recent.map((entry) => (
                      <li key={entry.id}>
                        <Attachment
                          size="lg"
                          name={entry.name}
                          meta={`${relativeTime(opened[entry.id])} 열어 봄`}
                          preview={<DriveThumb entry={entry} />}
                          onOpen={() => look(entry.id, recent.map((item) => item.id))}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {entries.length === 0 ? (
                <div className="drive-empty">{empty}</div>
              ) : (
                <DriveFiles
                  entries={entries}
                  all={state.entries}
                  byId={byId}
                  place={place}
                  view={view}
                  sort={sort}
                  onSort={(next) => setSorts((current) => ({ ...current, [place.kind]: next }))}
                  dateOf={dateOf}
                  located={located}
                  width={mainWidth}
                  query={query}
                  picked={picked}
                  onPicked={(ids) => {
                    setPicking({ ids, anchor: ids[ids.length - 1] ?? null });
                    announce(`${ids.length}개 선택`);
                  }}
                  tabStop={tabStop}
                  fresh={fresh}
                  moving={drag.dragging?.ids ?? []}
                  label={`${title} 파일 목록`}
                />
              )}
            </div>
            {drag.range && (
              <span className="drive-range" aria-hidden="true" style={{ left: drag.range.x, top: drag.range.y, width: drag.range.w, height: drag.range.h }} />
            )}
          </ContextMenuTrigger>
          <ContextMenuContent finalFocus={returnFocus}>
            {picked.length > 0 ? (
              <DriveMenuItems entries={pickedEntries} byId={byId} trash={trash} actions={actions} />
            ) : trash ? (
              <ContextMenuItem variant="destructive" disabled={!trashed.length} onClick={() => setPurging(trashed)}>
                <Icon name="trash-2" size={14} />
                휴지통 비우기
              </ContextMenuItem>
            ) : (
              folderMenu(folder ?? MY_DRIVE)
            )}
          </ContextMenuContent>
        </ContextMenu>

        <FileUploads
          className="drive-uploads"
          files={uploads.files}
          onCancel={(id) => {
            jobs.current.delete(id);
            uploads.remove(id);
          }}
          onClearFinished={uploads.clearFinished}
        />
        {dropping && (
          <div className="drive-drop" data-blocked={addTo ? undefined : ''} aria-hidden="true">
            <Icon name={addTo ? 'cloud-upload' : 'lock'} size={32} />
            <strong>{addTo ? `여기에 놓으면 ${josa(`‘${placeName(state.entries, addTo)}’`, '으로/로')} 올려요` : '이 폴더에는 올릴 권한이 없어요'}</strong>
          </div>
        )}
      </section>
      {!tight && aside && (
        <aside className="drive-aside" aria-label="상세 정보">
          <div className="drive-aside-head">
            <h2>상세 정보</h2>
            <Button size="sm" variant="ghost" shape="circle" aria-label="상세 정보 닫기" onClick={() => setAside(false)}>
              <Icon name="x" size={16} />
            </Button>
          </div>
          <div className="drive-aside-body">{details}</div>
        </aside>
      )}
    </div>
  );

  const sheet = tight && !narrow;
  return (
    <div
      ref={root}
      className="drive"
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = addTo ? 'copy' : 'none';
        setDropping(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={onDropFiles}
    >
      <Drawer
        fill
        className="drive-drawer"
        open={compact && drawer}
        onOpenChange={setDrawer}
        sidebar={compact ? sidebar : null}
        sidebarClassName="drive-drawer-side"
        sidebarProps={{ 'aria-label': '드라이브 메뉴' }}
      >
        <Drawer
          fill
          side="end"
          className="drive-drawer"
          title="상세 정보"
          open={sheet && overlay}
          onOpenChange={setOverlay}
          sidebar={sheet ? details : null}
        >
          {shell}
        </Drawer>
      </Drawer>
      <BottomSheet open={narrow && overlay} onClose={() => setOverlay(false)} title="상세 정보" height="full">
        {details}
      </BottomSheet>

      <FileInput
        ref={fileInput}
        hidden
        multiple
        aria-label="올릴 파일"
        onChange={(event) => {
          startUpload([...(event.target.files ?? [])], target.current);
          event.target.value = '';
        }}
      />
      {drag.dragging && (
        <div ref={drag.ghostRef} className="drive-ghost" data-blocked={drag.dragging.problem ? '' : undefined} aria-hidden="true">
          <Icon name={drag.dragging.problem ? 'x' : 'files'} size={16} />
          <span>
            {drag.dragging.problem ||
              (drag.dragging.target === null
                ? nameOf(drag.dragging.ids)
                : drag.dragging.target === TRASH_DROP
                  ? '휴지통에 넣기'
                  : `${josa(`‘${placeName(state.entries, drag.dragging.target)}’`, '으로/로')} 옮기기`)}
          </span>
        </div>
      )}

      <FileNameDialog request={naming} onClose={() => setNaming(null)} onSubmit={submitName} />
      <DriveMoveDialog ids={moving} state={state} byId={byId} onClose={() => setMoving(null)} onMove={moveTo} />
      <DriveViewer
        entry={viewing ? (byId.get(viewing.id) ?? null) : null}
        files={(viewing?.ids ?? []).flatMap((id) => byId.get(id) ?? [])}
        onEntry={(entry) => look(entry.id, viewing?.ids ?? [entry.id])}
        onClose={closeViewer}
        canShare={!!viewing && byId.has(viewing.id) && canEdit(byId, byId.get(viewing.id)!)}
        trash={trash}
        actions={actions}
      />
      <DriveShareDialog
        entry={sharing ? (byId.get(sharing) ?? null) : null}
        byId={byId}
        onClose={() => setSharing(null)}
        onShare={(person, role) => change('공유 바꾸기', (current, context) => shareWith(current, context, sharing!, person, role, personOf(person).name))}
        onUnshare={(person) => change('공유 바꾸기', (current, context) => unshare(current, context, sharing!, person, personOf(person).name))}
        onLink={(link) => change('링크 공개 바꾸기', (current, context) => setLink(current, context, sharing!, link))}
        announce={announce}
      />
      <DriveStorageDialog
        open={storage.open}
        over={storage.over}
        state={state}
        byId={byId}
        onClose={() => setStorage((current) => ({ ...current, open: false }))}
        onTrash={(ids) => {
          change('휴지통에 넣기', (current, context) => trashEntries(current, context, ids), `${josa(nameOf(ids), '을/를')} 휴지통에 넣었어요.`);
        }}
        onEmptyTrash={() => setPurging(trashed)}
        onRetry={() => startUpload(storage.over, storage.into ?? MY_DRIVE)}
      />
      <DrivePurgeDialog entries={purging} onClose={() => setPurging(null)} onPurge={purge} />
      <DriveHelpDialog open={help} onClose={() => setHelp(false)} />
      <LiveRegion message={message} />
    </div>
  );
}
