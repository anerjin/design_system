import './file-manager.css';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  Alert,
  Breadcrumb,
  Button,
  Checkbox,
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  FileInput,
  Icon,
  Input,
  Join,
  Label,
  Modal,
  Progress,
  Select,
  Table,
  type IconName,
  type SortDirection,
  type TableColumn,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

type Kind = 'folder' | 'image' | 'pdf' | 'doc' | 'sheet' | 'archive' | 'design' | 'video' | 'text';
type Entry = { id: string; name: string; kind: Kind; parent: string; size: number; modified: number };
type SortKey = 'name' | 'size' | 'modified';
type Upload = {
  id: string;
  name: string;
  size: number;
  folder: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
};

const ROOT = 'root';
const ROOT_NAME = '내 드라이브';
const MAX_UPLOAD = 50 * 1024 * 1024;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const KB = 1024;
const MB = 1024 * KB;

const ICONS: Record<Kind, IconName> = {
  folder: 'folder',
  image: 'image',
  pdf: 'file',
  doc: 'file',
  sheet: 'table',
  archive: 'package',
  design: 'pen-tool',
  video: 'play',
  text: 'sticky-note',
};
const KIND_LABEL: Record<Kind, string> = {
  folder: '폴더',
  image: '이미지',
  pdf: 'PDF',
  doc: '문서',
  sheet: '스프레드시트',
  archive: '압축 파일',
  design: '디자인 파일',
  video: '동영상',
  text: '텍스트',
};
const kindOf = (name: string): Kind => {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'heic'].includes(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx', 'hwp', 'pages', 'key', 'ppt', 'pptx'].includes(ext)) return 'doc';
  if (['xls', 'xlsx', 'csv', 'numbers'].includes(ext)) return 'sheet';
  if (['zip', 'tar', 'gz', '7z', 'rar'].includes(ext)) return 'archive';
  if (['fig', 'sketch', 'psd', 'ai', 'xd'].includes(ext)) return 'design';
  if (['mp4', 'mov', 'avi', 'webm'].includes(ext)) return 'video';
  return 'text';
};

function seed(): Entry[] {
  const now = Date.now();
  const rows: [string, string, Kind, string, number, number][] = [
    ['design', '디자인', 'folder', ROOT, 0, 2 * 60 * MINUTE],
    ['docs', '문서', 'folder', ROOT, 0, 1 * DAY],
    ['photos', '사진', 'folder', ROOT, 0, 6 * DAY],
    ['archive', '보관함', 'folder', ROOT, 0, 40 * DAY],
    ['budget', '2027_예산안.xlsx', 'sheet', ROOT, 248 * KB, 35 * MINUTE],
    ['checklist', '출시_체크리스트.pdf', 'pdf', ROOT, 1.2 * MB, 3 * DAY],
    ['logo', '팀_로고.png', 'image', ROOT, 532 * KB, 12 * DAY],
    ['brand', '브랜드 가이드', 'folder', 'design', 0, 4 * DAY],
    ['landing', '랜딩_시안_v3.fig', 'design', 'design', 18.4 * MB, 2 * 60 * MINUTE],
    ['icons', '아이콘_세트.zip', 'archive', 'design', 6.1 * MB, 9 * DAY],
    ['onboarding', '온보딩_플로우.fig', 'design', 'design', 9.8 * MB, 1 * DAY + 3 * 60 * MINUTE],
    ['logo-h', '로고_가로형.svg', 'image', 'brand', 24 * KB, 4 * DAY],
    ['palette', '컬러_팔레트.pdf', 'pdf', 'brand', 890 * KB, 21 * DAY],
    ['type', '타이포그래피_가이드.pdf', 'pdf', 'brand', 2.3 * MB, 33 * DAY],
    ['plan', '2026_사업계획서.docx', 'doc', 'docs', 2.4 * MB, 1 * DAY],
    ['minutes', '12월_회의록.md', 'text', 'docs', 18 * KB, 5 * 60 * MINUTE],
    ['terms', '서비스_이용약관.docx', 'doc', 'docs', 164 * KB, 64 * DAY],
    ['contract', '파트너_계약서_스캔.pdf', 'pdf', 'docs', 4.7 * MB, 17 * DAY],
    ['workshop', '워크숍_단체사진.jpg', 'image', 'photos', 4.2 * MB, 6 * DAY],
    ['office', '사무실_전경.jpg', 'image', 'photos', 3.1 * MB, 6 * DAY],
    ['shoot', '제품_촬영_원본.mov', 'video', 'photos', 248 * MB, 8 * DAY],
  ];
  return rows.map(([id, name, kind, parent, size, ago]) => ({
    id,
    name,
    kind,
    parent,
    size: Math.round(size),
    modified: now - ago,
  }));
}

const formatSize = (bytes: number) =>
  bytes < KB
    ? `${bytes} B`
    : bytes < MB
      ? `${Math.max(1, Math.round(bytes / KB))} KB`
      : bytes < 1024 * MB
        ? `${(bytes / MB).toFixed(1)} MB`
        : `${(bytes / 1024 / MB).toFixed(1)} GB`;
const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  const now = new Date();
  const clock = date.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return `오늘 ${clock}`;
  if (date.toDateString() === yesterday.toDateString()) return `어제 ${clock}`;
  if (date.getFullYear() === now.getFullYear()) return `${date.getMonth() + 1}월 ${date.getDate()}일`;
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
};
const INVALID = /[\\/:*?"<>|]/;

/** Opens the surrounding context menu at an element — for the "more" button and Shift+F10 */
const openMenuAt = (element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  element.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: box.left + Math.min(box.width / 2, 24),
      clientY: box.bottom - 4,
    }),
  );
};

/* ---- Module ---------------------------------------------------------- */

export function FileManagerModule() {
  const formId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const timers = useRef(new Map<string, number>());

  const [entries, setEntries] = useState(seed);
  const [folder, setFolder] = useState(ROOT);
  const [direction, setDirection] = useState(0);
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: 'name',
    direction: 'asc',
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState<Entry | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [notice, setNotice] = useState<{ text: string; undo?: Entry[] } | null>(null);
  const [dialog, setDialog] = useState<{ mode: 'rename' | 'create'; entry?: Entry } | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [compact, setCompact] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setCompact(node.clientWidth < 520));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((timer) => window.clearInterval(timer));
  }, []);

  const byId = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const path = useMemo(() => {
    const trail: Entry[] = [];
    let cursor = byId.get(folder);
    while (cursor) {
      trail.unshift(cursor);
      cursor = byId.get(cursor.parent);
    }
    return trail;
  }, [byId, folder]);
  const childCount = (id: string) => entries.filter((entry) => entry.parent === id).length;
  const descendants = (id: string): string[] =>
    entries.filter((entry) => entry.parent === id).flatMap((entry) => [entry.id, ...descendants(entry.id)]);
  const folders = entries.filter((entry) => entry.kind === 'folder');
  const folderPath = (id: string) => {
    const names: string[] = [];
    let cursor = byId.get(id);
    while (cursor) {
      names.unshift(cursor.name);
      cursor = byId.get(cursor.parent);
    }
    return [ROOT_NAME, ...names].join(' / ');
  };

  // Folders stay on top in both directions; Table reverses the whole order for "desc"
  const compare = (key: SortKey, dir: SortDirection) => (a: Entry, b: Entry) => {
    const rank = (a.kind === 'folder' ? 0 : 1) - (b.kind === 'folder' ? 0 : 1);
    if (rank) return dir === 'desc' ? -rank : rank;
    if (key === 'size') {
      const sa = a.kind === 'folder' ? childCount(a.id) : a.size;
      const sb = b.kind === 'folder' ? childCount(b.id) : b.size;
      return sa - sb || a.name.localeCompare(b.name, 'ko');
    }
    if (key === 'modified') return a.modified - b.modified;
    return a.name.localeCompare(b.name, 'ko', { numeric: true });
  };
  const items = entries.filter((entry) => entry.parent === folder);
  const sortedItems = (() => {
    const list = [...items].sort(compare(sort.key, sort.direction));
    return sort.direction === 'desc' ? list.reverse() : list;
  })();

  const navigate = (id: string) => {
    const depth = (key: string) => {
      let count = 0;
      let cursor = byId.get(key);
      while (cursor) {
        count += 1;
        cursor = byId.get(cursor.parent);
      }
      return count;
    };
    setDirection(Math.sign(depth(id) - depth(folder)));
    setFolder(id);
    setSelected([]);
    setNotice(null);
  };
  const open = (entry: Entry) => {
    if (entry.kind === 'folder') navigate(entry.id);
    else setNotice({ text: `‘${entry.name}’ 미리보기는 예제에서 지원하지 않습니다.` });
  };
  const flash = (ids: string[]) => {
    setFresh(ids);
    window.setTimeout(() => setFresh((current) => current.filter((id) => !ids.includes(id))), 1600);
  };
  const remove = (ids: string[]) => {
    const all = new Set(ids.flatMap((id) => [id, ...descendants(id)]));
    const removed = entries.filter((entry) => all.has(entry.id));
    setEntries((current) => current.filter((entry) => !all.has(entry.id)));
    setSelected((current) => current.filter((id) => !all.has(id)));
    setNotice({
      text:
        ids.length === 1
          ? `‘${byId.get(ids[0])?.name}’을(를) 삭제했습니다.`
          : `항목 ${ids.length}개를 삭제했습니다.`,
      undo: removed,
    });
    requestAnimationFrame(() => surfaceRef.current?.focus({ preventScroll: true }));
  };
  const moveTo = (ids: string[], destination: string) => {
    const blocked = new Set(ids.flatMap((id) => [id, ...descendants(id)]));
    if (blocked.has(destination)) return;
    setEntries((current) =>
      current.map((entry) => (ids.includes(entry.id) ? { ...entry, parent: destination } : entry)),
    );
    setSelected([]);
    setNotice({
      text: `${ids.length === 1 ? `‘${byId.get(ids[0])?.name}’을(를)` : `항목 ${ids.length}개를`} ‘${
        destination === ROOT ? ROOT_NAME : byId.get(destination)?.name
      }’(으)로 옮겼습니다.`,
    });
  };
  const moveTargets = (ids: string[]) => {
    const blocked = new Set(ids.flatMap((id) => [id, ...descendants(id)]));
    return [
      { id: ROOT, label: ROOT_NAME },
      ...folders.map((entry) => ({ id: entry.id, label: folderPath(entry.id) })),
    ]
      .filter((option) => !blocked.has(option.id))
      .map((option) => ({ ...option, disabled: ids.every((id) => byId.get(id)?.parent === option.id) }));
  };

  const startDialog = (mode: 'rename' | 'create', entry?: Entry) => {
    let initial = entry?.name ?? '새 폴더';
    if (mode === 'create') {
      const taken = new Set(items.map((item) => item.name));
      for (let n = 2; taken.has(initial); n += 1) initial = `새 폴더 (${n})`;
    }
    setName(initial);
    setNameError('');
    setDialog({ mode, entry });
  };
  const submitName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dialog) return;
    const value = name.trim();
    const parent = dialog.entry?.parent ?? folder;
    if (!value) return setNameError('이름을 입력해 주세요.');
    if (INVALID.test(value)) return setNameError('\\ / : * ? " < > | 문자는 쓸 수 없습니다.');
    if (
      entries.some(
        (entry) => entry.parent === parent && entry.name === value && entry.id !== dialog.entry?.id,
      )
    )
      return setNameError('같은 이름의 항목이 이미 있습니다.');
    if (dialog.mode === 'rename' && dialog.entry) {
      const id = dialog.entry.id;
      setEntries((current) =>
        current.map((entry) => (entry.id === id ? { ...entry, name: value, modified: Date.now() } : entry)),
      );
      setNotice({ text: `이름을 ‘${value}’(으)로 바꿨습니다.` });
      flash([id]);
    } else {
      const id = crypto.randomUUID();
      setEntries((current) => [
        ...current,
        { id, name: value, kind: 'folder', parent: folder, size: 0, modified: Date.now() },
      ]);
      setNotice({ text: `‘${value}’ 폴더를 만들었습니다.` });
      flash([id]);
    }
    setDialog(null);
  };

  const startUpload = (files: File[]) => {
    const created = files.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      folder,
      progress: 0,
      status: 'uploading' as const,
    }));
    setUploads((current) => [...current.filter((item) => item.status === 'uploading'), ...created]);
    for (const upload of created) {
      // ~6 MB/s, at least 1.2s so small files still show progress
      const step = Math.min(34, Math.max(6, (200 / Math.max(1200, (upload.size / (6 * MB)) * 1000)) * 100));
      let progress = 0;
      const timer = window.setInterval(() => {
        progress = Math.min(100, progress + step * (0.6 + Math.random() * 0.8));
        let status: Upload['status'] = 'uploading';
        if (upload.size > MAX_UPLOAD && progress > 38) {
          progress = 38;
          status = 'error';
        } else if (progress >= 100) status = 'done';
        setUploads((current) =>
          current.map((item) => (item.id === upload.id ? { ...item, progress, status } : item)),
        );
        if (status === 'uploading') return;
        window.clearInterval(timer);
        timers.current.delete(upload.id);
        if (status === 'error') return;
        const id = crypto.randomUUID();
        setEntries((current) => {
          const taken = new Set(current.filter((e) => e.parent === upload.folder).map((e) => e.name));
          const dot = upload.name.lastIndexOf('.');
          let fileName = upload.name;
          for (let n = 2; taken.has(fileName); n += 1)
            fileName =
              dot > 0
                ? `${upload.name.slice(0, dot)} (${n})${upload.name.slice(dot)}`
                : `${upload.name} (${n})`;
          return [
            ...current,
            {
              id,
              name: fileName,
              kind: kindOf(fileName),
              parent: upload.folder,
              size: upload.size,
              modified: Date.now(),
            },
          ];
        });
        flash([id]);
      }, 200);
      timers.current.set(upload.id, timer);
    }
  };
  const cancelUpload = (id: string) => {
    window.clearInterval(timers.current.get(id));
    setUploads((current) => current.filter((item) => item.id !== id));
  };

  const columns: TableColumn<Entry>[] = [
    {
      key: 'name',
      label: '이름',
      sortable: true,
      sortFn: compare('name', sort.direction),
      render: (_, row) => (
        <span className="file-manager-name" data-file-id={row.id}>
          <span className="file-manager-icon" data-kind={row.kind} aria-hidden="true">
            <Icon name={ICONS[row.kind]} size={16} />
          </span>
          <span className="file-manager-name-text">
            <button
              type="button"
              className="file-manager-open"
              aria-label={`${row.name}, ${KIND_LABEL[row.kind]}${row.kind === 'folder' ? ' 열기' : ''}`}
              onClick={() => open(row)}
            >
              {row.name}
            </button>
            {compact && (
              <span className="module-small">
                {row.kind === 'folder' ? `항목 ${childCount(row.id)}개` : formatSize(row.size)} ·{' '}
                {formatDate(row.modified)}
              </span>
            )}
          </span>
        </span>
      ),
    },
    ...(compact
      ? []
      : [
          {
            key: 'size',
            label: '크기',
            sortable: true,
            align: 'right' as const,
            width: 96,
            sortFn: compare('size', sort.direction),
            render: (_: unknown, row: Entry) =>
              row.kind === 'folder' ? `${childCount(row.id)}개` : formatSize(row.size),
          },
          {
            key: 'modified',
            label: '수정한 날짜',
            sortable: true,
            width: 132,
            sortFn: compare('modified', sort.direction),
            render: (_: unknown, row: Entry) => formatDate(row.modified),
          },
        ]),
    {
      key: 'actions',
      label: <span className="nw-sr-only">메뉴</span>,
      width: 44,
      align: 'right',
      render: (_, row) => (
        <Button
          size="xs"
          shape="circle"
          variant="ghost"
          aria-label={`${row.name} 메뉴`}
          aria-haspopup="menu"
          onClick={(event) => openMenuAt(event.currentTarget)}
        >
          <Icon name="ellipsis-vertical" size={14} />
        </Button>
      ),
    },
  ];

  const finished = uploads.filter((item) => item.status !== 'uploading').length;
  const failed = uploads.filter((item) => item.status === 'error').length;
  const menuMoves = target ? moveTargets([target.id]) : [];
  const bulkMoves = moveTargets(selected);

  return (
    <div ref={rootRef} className="file-manager">
      <div className="file-manager-toolbar">
        <Breadcrumb
          className="file-manager-path"
          aria-label="폴더 경로"
          items={[
            {
              id: ROOT,
              label: ROOT_NAME,
              icon: <Icon name="hard-drive" size={14} />,
              href: '#/modules',
              onClick: (event) => {
                event.preventDefault();
                navigate(ROOT);
              },
            },
            ...path.map((entry) => ({
              id: entry.id,
              label: entry.name,
              href: '#/modules',
              onClick: (event: ReactMouseEvent<HTMLAnchorElement>) => {
                event.preventDefault();
                navigate(entry.id);
              },
            })),
          ]}
        />
        <div className="file-manager-actions">
          {view === 'grid' && (
            <Join aria-label="정렬">
              <Select
                size="sm"
                aria-label="정렬 기준"
                value={sort.key}
                onChange={(event) =>
                  setSort((current) => ({ ...current, key: event.target.value as SortKey }))
                }
                options={[
                  { value: 'name', label: '이름' },
                  { value: 'size', label: '크기' },
                  { value: 'modified', label: '수정한 날짜' },
                ]}
              />
              <Button
                size="sm"
                variant="outline"
                shape="square"
                aria-label={
                  sort.direction === 'asc'
                    ? '오름차순 — 내림차순으로 바꾸기'
                    : '내림차순 — 오름차순으로 바꾸기'
                }
                onClick={() =>
                  setSort((current) => ({
                    ...current,
                    direction: current.direction === 'asc' ? 'desc' : 'asc',
                  }))
                }
              >
                <Icon name={sort.direction === 'asc' ? 'chevron-up' : 'chevron-down'} size={14} />
              </Button>
            </Join>
          )}
          <Join aria-label="보기 방식">
            <Button
              size="sm"
              variant="outline"
              shape="square"
              aria-label="목록 보기"
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              <Icon name="list" size={16} />
            </Button>
            <Button
              size="sm"
              variant="outline"
              shape="square"
              aria-label="격자 보기"
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
            >
              <Icon name="layout-grid" size={16} />
            </Button>
          </Join>
          <Button
            size="sm"
            variant="surface"
            leftIcon={<Icon name="plus" size={14} />}
            onClick={() => startDialog('create')}
          >
            새 폴더
          </Button>
          <Button
            size="sm"
            color="primary"
            leftIcon={<Icon name="upload" size={14} />}
            onClick={() => fileInput.current?.click()}
          >
            업로드
          </Button>
          <FileInput
            ref={fileInput}
            hidden
            multiple
            aria-label="업로드할 파일"
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              startUpload(Array.from(event.target.files ?? []));
              event.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Bulk actions slide down when something is selected */}
      <div className="file-manager-bulk" data-open={selected.length > 0 || undefined}>
        <div className="file-manager-bulk-inner">
          <div className="file-manager-bulk-bar" role="toolbar" aria-label="선택한 항목 작업">
            <strong className="file-manager-bulk-count">{selected.length}개 선택됨</strong>
            <Select
              size="sm"
              aria-label="선택한 항목을 옮길 폴더"
              value=""
              placeholder="이동할 폴더…"
              onChange={(event) => moveTo(selected, event.target.value)}
              options={bulkMoves.map((option) => ({
                value: option.id,
                label: option.label,
                disabled: option.disabled,
              }))}
            />
            <Button
              size="sm"
              variant="ghost"
              color="error"
              leftIcon={<Icon name="trash-2" size={14} />}
              onClick={() => remove(selected)}
            >
              삭제
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
              선택 해제
            </Button>
          </div>
        </div>
      </div>

      {notice && (
        <div key={notice.text} className="file-manager-notice">
          <Icon name={notice.undo ? 'trash-2' : 'info'} size={14} />
          <span>{notice.text}</span>
          {notice.undo && (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                const restored = notice.undo ?? [];
                setEntries((current) => [...current, ...restored]);
                flash(restored.map((entry) => entry.id));
                setNotice({
                  text: `항목 ${restored.filter((e) => e.parent === folder).length || restored.length}개를 되돌렸습니다.`,
                });
              }}
            >
              되돌리기
            </Button>
          )}
          <Button
            size="xs"
            shape="circle"
            variant="ghost"
            aria-label="알림 닫기"
            onClick={() => setNotice(null)}
          >
            <Icon name="x" size={12} />
          </Button>
        </div>
      )}
      <p className="nw-sr-only" role="status">
        {notice?.text}
      </p>

      <ContextMenu>
        <ContextMenuTrigger
          ref={surfaceRef}
          tabIndex={-1}
          className="file-manager-surface"
          data-dragging={dragging || undefined}
          aria-label={`${path.length ? path[path.length - 1].name : ROOT_NAME} 폴더 내용. 항목에서 Shift+F10으로 메뉴를 엽니다.`}
          onContextMenu={(event) => {
            const origin = event.target as HTMLElement;
            const holder =
              origin.closest<HTMLElement>('[data-file-id]') ??
              origin.closest('tr')?.querySelector<HTMLElement>('[data-file-id]');
            const entry = holder ? byId.get(holder.dataset.fileId ?? '') : undefined;
            setTarget(entry ?? null);
            returnFocus.current =
              (origin.closest('button') as HTMLElement | null) ??
              holder?.querySelector<HTMLElement>('button') ??
              surfaceRef.current;
          }}
          onKeyDown={(event) => {
            if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
              event.preventDefault();
              openMenuAt(event.target as HTMLElement);
            }
          }}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes('Files')) return;
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            startUpload(Array.from(event.dataTransfer.files));
          }}
        >
          <div key={`${folder}-${view}`} className="file-manager-slide" data-direction={direction}>
            {items.length === 0 ? (
              <div className="file-manager-empty">
                <span className="file-manager-empty-icon" aria-hidden="true">
                  <Icon name="folder-open" size={28} />
                </span>
                <strong>이 폴더는 비어 있습니다</strong>
                <span className="module-small">파일을 여기로 끌어다 놓거나 업로드하세요.</span>
                <Button
                  size="sm"
                  variant="surface"
                  leftIcon={<Icon name="upload" size={14} />}
                  onClick={() => fileInput.current?.click()}
                >
                  파일 업로드
                </Button>
              </div>
            ) : view === 'list' ? (
              <Table<Entry>
                size="sm"
                hoverable
                selectable
                animateSort
                className="file-manager-table"
                aria-label="파일 목록"
                columns={columns}
                data={items}
                rowKey={(row) => row.id}
                selectedRowKeys={selected}
                onSelectionChange={setSelected}
                sortConfig={sort}
                onSortChange={(key, dir) => setSort({ key: key as SortKey, direction: dir })}
                rowClassName={(row) => (fresh.includes(row.id) ? 'file-manager-fresh' : '')}
              />
            ) : (
              <ul className="file-manager-grid" aria-label="파일 목록">
                {sortedItems.map((item, index) => {
                  const checked = selected.includes(item.id);
                  return (
                    <li
                      key={item.id}
                      className="file-manager-tile"
                      data-file-id={item.id}
                      data-selected={checked || undefined}
                      data-fresh={fresh.includes(item.id) || undefined}
                      style={{ '--i': index } as CSSProperties}
                    >
                      <button
                        type="button"
                        className="file-manager-tile-open"
                        aria-label={`${item.name}, ${KIND_LABEL[item.kind]}${item.kind === 'folder' ? ' 열기' : ''}`}
                        onClick={() => open(item)}
                      >
                        <span className="file-manager-thumb" data-kind={item.kind} aria-hidden="true">
                          <Icon name={ICONS[item.kind]} size={28} />
                        </span>
                        <span className="file-manager-tile-name">{item.name}</span>
                        <span className="module-small">
                          {item.kind === 'folder' ? `항목 ${childCount(item.id)}개` : formatSize(item.size)}
                        </span>
                      </button>
                      <Checkbox
                        size="sm"
                        className="file-manager-tile-check"
                        checked={checked}
                        aria-label={`${item.name} 선택`}
                        onChange={() =>
                          setSelected((current) =>
                            checked ? current.filter((id) => id !== item.id) : [...current, item.id],
                          )
                        }
                      />
                      <Button
                        size="xs"
                        shape="circle"
                        variant="ghost"
                        className="file-manager-tile-menu"
                        aria-label={`${item.name} 메뉴`}
                        aria-haspopup="menu"
                        onClick={(event) => openMenuAt(event.currentTarget)}
                      >
                        <Icon name="ellipsis-vertical" size={14} />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent finalFocus={returnFocus}>
          {target ? (
            <ContextMenuGroup>
              <ContextMenuLabel>{target.name}</ContextMenuLabel>
              <ContextMenuItem onClick={() => open(target)}>
                <Icon name={target.kind === 'folder' ? 'folder-open' : 'eye'} size={14} />
                열기
              </ContextMenuItem>
              <ContextMenuItem onClick={() => startDialog('rename', target)}>
                <Icon name="pencil" size={14} />
                이름 바꾸기
              </ContextMenuItem>
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <Icon name="move" size={14} />
                  이동
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  {menuMoves.map((option) => (
                    <ContextMenuItem
                      key={option.id}
                      disabled={option.disabled}
                      onClick={() => moveTo([target.id], option.id)}
                    >
                      <Icon name={option.id === ROOT ? 'hard-drive' : 'folder'} size={14} />
                      {option.label}
                    </ContextMenuItem>
                  ))}
                </ContextMenuSubContent>
              </ContextMenuSub>
              <ContextMenuSeparator />
              <ContextMenuItem variant="destructive" onClick={() => remove([target.id])}>
                <Icon name="trash-2" size={14} />
                삭제
              </ContextMenuItem>
            </ContextMenuGroup>
          ) : (
            <ContextMenuGroup>
              <ContextMenuLabel>{path.length ? path[path.length - 1].name : ROOT_NAME}</ContextMenuLabel>
              <ContextMenuItem onClick={() => startDialog('create')}>
                <Icon name="folder" size={14} />새 폴더
              </ContextMenuItem>
              <ContextMenuItem onClick={() => fileInput.current?.click()}>
                <Icon name="upload" size={14} />
                파일 업로드
              </ContextMenuItem>
            </ContextMenuGroup>
          )}
        </ContextMenuContent>
      </ContextMenu>

      {uploads.length > 0 && (
        <section className="file-manager-uploads" aria-label="업로드">
          <div className="file-manager-uploads-head">
            <strong>
              업로드 {uploads.length}개 중 {finished}개 완료{failed ? ` · 실패 ${failed}개` : ''}
            </strong>
            <Button
              size="xs"
              variant="ghost"
              disabled={finished === 0}
              onClick={() => setUploads((current) => current.filter((item) => item.status === 'uploading'))}
            >
              완료 항목 지우기
            </Button>
          </div>
          <ul className="file-manager-upload-list">
            {uploads.map((upload) => (
              <li key={upload.id} className="file-manager-upload" data-status={upload.status}>
                <span className="file-manager-icon" data-kind={kindOf(upload.name)} aria-hidden="true">
                  <Icon name={ICONS[kindOf(upload.name)]} size={14} />
                </span>
                <div className="file-manager-upload-body">
                  <div className="file-manager-upload-line">
                    <span className="file-manager-upload-name">{upload.name}</span>
                    <span className="module-small">
                      {upload.status === 'error'
                        ? '50MB를 넘는 파일은 올릴 수 없습니다'
                        : upload.status === 'done'
                          ? `${formatSize(upload.size)} · 완료`
                          : `${Math.round(upload.progress)}%`}
                    </span>
                  </div>
                  <Progress
                    size="xs"
                    value={Math.round(upload.progress)}
                    color={
                      upload.status === 'error' ? 'error' : upload.status === 'done' ? 'success' : 'primary'
                    }
                    aria-label={`${upload.name} 업로드 진행률`}
                  />
                </div>
                {upload.status === 'uploading' ? (
                  <Button
                    size="xs"
                    shape="circle"
                    variant="ghost"
                    aria-label={`${upload.name} 업로드 취소`}
                    onClick={() => cancelUpload(upload.id)}
                  >
                    <Icon name="x" size={12} />
                  </Button>
                ) : (
                  <Icon
                    name={upload.status === 'done' ? 'circle-check' : 'circle-x'}
                    size={16}
                    className="file-manager-upload-state"
                    aria-label={upload.status === 'done' ? '완료' : '실패'}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal
        open={dialog !== null}
        onClose={() => setDialog(null)}
        onOpen={() =>
          requestAnimationFrame(() => {
            const input = nameInput.current;
            if (!input) return;
            input.focus();
            const dot = dialog?.entry && dialog.entry.kind !== 'folder' ? input.value.lastIndexOf('.') : -1;
            input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
          })
        }
        title={dialog?.mode === 'create' ? '새 폴더' : '이름 바꾸기'}
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setDialog(null)}>
              취소
            </Button>
            <Button color="primary" type="submit" form={formId}>
              {dialog?.mode === 'create' ? '만들기' : '바꾸기'}
            </Button>
          </>
        }
      >
        <form id={formId} className="module-form" noValidate onSubmit={submitName}>
          <div className="module-field">
            <Label htmlFor={`${formId}-name`} required>
              이름
            </Label>
            <Input
              ref={nameInput}
              id={`${formId}-name`}
              value={name}
              maxLength={60}
              color={nameError ? 'error' : undefined}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? `${formId}-error` : undefined}
              onChange={(event) => {
                setName(event.target.value);
                setNameError('');
              }}
            />
          </div>
          {nameError && <Alert id={`${formId}-error`} color="error" description={nameError} />}
        </form>
      </Modal>
    </div>
  );
}
