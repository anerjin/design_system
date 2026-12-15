import './file-manager.css';
import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  ActionBar,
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
  EmptyState,
  Icon,
  IconTile,
  Select,
  Table,
  type TableColumn,
} from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import {
  FILE_ICON,
  FILE_KIND_LABEL,
  childCount as countIn,
  compareFiles,
  fileDate,
  fileKindOf,
  openMenuAt,
  pathTo,
  sortFiles,
  uniqueFileName,
  withDescendants,
  type FileKind,
  type FileNode,
  type FileSort,
  type FileSortKey,
} from '../shared/files';
import { fileSize } from '../shared/format';
import { newId } from '../shared/ids';
import { useElementWidth } from '../shared/size';
import { useUploads, type Upload } from '../shared/upload';
import { FileNameDialog, FileSortControl, FileTile, FileUploads, FileViewToggle, type FileNameRequest, type FileView } from './file-parts';

/* ---- Data ------------------------------------------------------------ */

type Entry = FileNode;

const ROOT = 'root';
const ROOT_NAME = '내 드라이브';
const MAX_UPLOAD = 50 * 1024 * 1024;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const KB = 1024;
const MB = 1024 * KB;

function seed(): Entry[] {
  const now = Date.now();
  const rows: [string, string, FileKind, string, number, number][] = [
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

/* ---- Module ---------------------------------------------------------- */

export function FileManagerModule() {
  const rootRef = useRef<HTMLDivElement>(null);
  // 좁으면 크기·날짜 열을 빼고 이름 아래 한 줄로
  const compact = useElementWidth(rootRef) < 520;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const [entries, setEntries] = useState(seed);
  const [folder, setFolder] = useState(ROOT);
  const [direction, setDirection] = useState(0);
  const [view, setView] = useState<FileView>('list');
  const [sort, setSort] = useState<FileSort>({ key: 'name', direction: 'asc' });
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState<Entry | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ text: string; undo?: Entry[] } | null>(null);
  const [dialog, setDialog] = useState<(FileNameRequest & { id?: string }) | null>(null);
  const [dragging, setDragging] = useState(false);

  const byId = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const path = useMemo(() => pathTo(byId, folder), [byId, folder]);
  const childCount = (id: string) => countIn(entries, id);
  const folders = entries.filter((entry) => entry.kind === 'folder');
  const folderPath = (id: string) => [ROOT_NAME, ...pathTo(byId, id).map((entry) => entry.name)].join(' / ');

  const items = entries.filter((entry) => entry.parent === folder);
  const sortedItems = sortFiles(items, entries, sort);

  const navigate = (id: string) => {
    setDirection(Math.sign(pathTo(byId, id).length - path.length));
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
    const all = withDescendants(entries, ids);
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
    const blocked = withDescendants(entries, ids);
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
    const blocked = withDescendants(entries, ids);
    return [
      { id: ROOT, label: ROOT_NAME },
      ...folders.map((entry) => ({ id: entry.id, label: folderPath(entry.id) })),
    ]
      .filter((option) => !blocked.has(option.id))
      .map((option) => ({ ...option, disabled: ids.every((id) => byId.get(id)?.parent === option.id) }));
  };

  const startDialog = (mode: 'rename' | 'create', entry?: Entry) => {
    const siblings = entries.filter((item) => item.parent === (entry?.parent ?? folder) && item.id !== entry?.id).map((item) => item.name);
    setDialog({
      mode,
      id: entry?.id,
      kind: entry?.kind ?? 'folder',
      name: entry?.name ?? uniqueFileName('새 폴더', siblings, 'folder'),
      siblings,
    });
  };
  const submitName = (value: string) => {
    if (!dialog) return;
    if (dialog.id) {
      const id = dialog.id;
      setEntries((current) =>
        current.map((entry) => (entry.id === id ? { ...entry, name: value, modified: Date.now() } : entry)),
      );
      setNotice({ text: `이름을 ‘${value}’(으)로 바꿨습니다.` });
      flash([id]);
    } else {
      const id = newId('folder');
      setEntries((current) => [
        ...current,
        { id, name: value, kind: 'folder', parent: folder, size: 0, modified: Date.now() },
      ]);
      setNotice({ text: `‘${value}’ 폴더를 만들었습니다.` });
      flash([id]);
    }
    setDialog(null);
  };

  /* 가짜 올리기(shared useUploads) — 크기에 맞춰 ~6 MB/s(작아도 1.2초), 50MB 초과는 오류 줄.
   * 다 오른 파일은 올리기를 시작한 폴더에 들어간다(이름이 겹치면 "이름 (2)") */
  const uploadFolders = useRef(new Map<string, string>());
  const uploads = useUploads({ max: Infinity, maxBytes: MAX_UPLOAD, bytesPerSecond: 6 * MB, onDone: (upload) => finishUpload(upload) });
  const startUpload = (files: File[]) => {
    // 새로 올리면 끝난 줄은 치운다
    uploads.clearFinished();
    for (const upload of uploads.add(files)) uploadFolders.current.set(upload.id, folder);
  };
  const finishUpload = (upload: Upload) => {
    const parent = uploadFolders.current.get(upload.id) ?? folder;
    uploadFolders.current.delete(upload.id);
    const id = newId('file');
    setEntries((current) => {
      const fileName = uniqueFileName(upload.name, current.filter((e) => e.parent === parent).map((e) => e.name));
      return [...current, { id, name: fileName, kind: fileKindOf(fileName), parent, size: upload.size, modified: Date.now() }];
    });
    flash([id]);
  };
  const cancelUpload = (id: string) => {
    uploadFolders.current.delete(id);
    uploads.remove(id);
  };

  const columns: TableColumn<Entry>[] = [
    {
      key: 'name',
      label: '이름',
      sortable: true,
      sortFn: compareFiles(entries, { key: 'name', direction: sort.direction }),
      render: (_, row) => (
        <span className="file-manager-name" data-file-id={row.id}>
          <IconTile name={FILE_ICON[row.kind]} size="sm" category={row.kind === 'folder' ? 2 : undefined} />
          <span className="file-manager-name-text">
            <button
              type="button"
              className="file-manager-open"
              aria-label={`${row.name}, ${FILE_KIND_LABEL[row.kind]}${row.kind === 'folder' ? ' 열기' : ''}`}
              onClick={() => open(row)}
            >
              {row.name}
            </button>
            {compact && (
              <span className="module-small">
                {row.kind === 'folder' ? `항목 ${childCount(row.id)}개` : fileSize(row.size)} ·{' '}
                {fileDate(row.modified)}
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
            sortFn: compareFiles(entries, { key: 'size', direction: sort.direction }),
            render: (_: unknown, row: Entry) =>
              row.kind === 'folder' ? `${childCount(row.id)}개` : fileSize(row.size),
          },
          {
            key: 'modified',
            label: '수정한 날짜',
            sortable: true,
            width: 132,
            sortFn: compareFiles(entries, { key: 'modified', direction: sort.direction }),
            render: (_: unknown, row: Entry) => fileDate(row.modified),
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

  const menuMoves = target ? moveTargets([target.id]) : [];
  const bulkMoves = moveTargets(selected);

  return (
    <div ref={rootRef} className="file-manager">
      <div className="file-manager-toolbar">
        <Breadcrumb
          className="file-manager-path"
          aria-label="폴더 경로"
          overflow="wrap"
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
          {view === 'grid' && <FileSortControl sort={sort} onChange={setSort} />}
          <FileViewToggle view={view} onChange={setView} />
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

      {/* Bulk actions open in place when something is selected (Escape clears the selection) */}
      <ActionBar
        position="inline"
        open={selected.length > 0}
        count={selected.length}
        label="개 선택됨"
        onClear={() => setSelected([])}
        actions={
          <>
            <Select
              size="sm"
              className="file-manager-bulk-move"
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
          </>
        }
      />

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
      <LiveRegion message={notice?.text ?? ''} />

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
              <EmptyState
                variant="dashed"
                icon={<Icon name="folder-open" size={24} />}
                title="이 폴더는 비어 있습니다"
                description="파일을 여기로 끌어다 놓거나 업로드하세요."
                actions={
                  <Button
                    size="sm"
                    variant="surface"
                    leftIcon={<Icon name="upload" size={14} />}
                    onClick={() => fileInput.current?.click()}
                  >
                    파일 업로드
                  </Button>
                }
              />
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
                onSortChange={(key, dir) => setSort({ key: key as FileSortKey, direction: dir })}
                rowClassName={(row) => (fresh.includes(row.id) ? 'file-manager-fresh' : '')}
              />
            ) : (
              <ul className="file-manager-grid" aria-label="파일 목록">
                {sortedItems.map((item, index) => {
                  const checked = selected.includes(item.id);
                  return (
                    <FileTile
                      key={item.id}
                      index={index}
                      selected={checked}
                      fresh={fresh.includes(item.id)}
                      className="file-manager-tile"
                      data-file-id={item.id}
                    >
                      <button
                        type="button"
                        className="file-manager-tile-open"
                        data-card-focus=""
                        aria-label={`${item.name}, ${FILE_KIND_LABEL[item.kind]}${item.kind === 'folder' ? ' 열기' : ''}`}
                        onClick={() => open(item)}
                      >
                        <IconTile
                          name={FILE_ICON[item.kind]}
                          size="xl"
                          category={item.kind === 'folder' ? 2 : undefined}
                          className="file-manager-tile-icon"
                        />
                        <span className="file-manager-tile-name">{item.name}</span>
                        <span className="module-small">
                          {item.kind === 'folder' ? `항목 ${childCount(item.id)}개` : fileSize(item.size)}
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
                    </FileTile>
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

      <FileUploads files={uploads.files} onCancel={cancelUpload} onClearFinished={uploads.clearFinished} />

      <FileNameDialog request={dialog} onClose={() => setDialog(null)} onSubmit={submitName} />
    </div>
  );
}
