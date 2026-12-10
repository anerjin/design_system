/**
 * 파일 드라이브 — 가운데 목록(표 · 격자)과 우클릭 메뉴.
 * 칸마다 이름 버튼 하나가 포커스를 받고(한 탭 정지, 화살표로 오간다), 누르기 · 끌기 · 메뉴는 목록 전체에서 받는다(DriveLayout).
 * 표는 core Table, 격자는 폴더 칸과 파일 타일 두 구역이다.
 */
import { type CSSProperties } from 'react';
import {
  Avatar,
  AvatarLabel,
  Button,
  Checkbox,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  HighlightText,
  Icon,
  IconTile,
  Table,
  type IconName,
  type TableColumn,
} from '@neowave/core';
import { FILE_ICON, FILE_KIND_LABEL, compareFiles, fileDate, openMenuAt, pathTo, type FileSort, type FileSortKey } from '../shared/files';
import { fileSize } from '../shared/format';
import type { FileView } from '../modules/file-parts';
import { personLabel, personOf } from './drive-data';
import { DRIVE_NAME, ME, canEdit, membersOf, rootOf, type DriveEntry, type DrivePlace } from './drive-model';
import { DriveThumb } from './drive-preview';

export interface DriveActions {
  /** 폴더면 들어가고 파일이면 크게 본다 */
  open: (entry: DriveEntry) => void;
  share: (entry: DriveEntry) => void;
  rename: (entry: DriveEntry) => void;
  move: (ids: readonly string[]) => void;
  copy: (ids: readonly string[]) => void;
  star: (ids: readonly string[], starred: boolean) => void;
  download: (entries: readonly DriveEntry[]) => void;
  details: () => void;
  trash: (ids: readonly string[]) => void;
  restore: (ids: readonly string[]) => void;
  purge: (ids: readonly string[]) => void;
}

type Index = ReadonlyMap<string, DriveEntry>;

/** 고른 것 전부에 할 수 있는가 */
export const rightsOf = (byId: Index, entries: readonly DriveEntry[]) => ({
  edit: entries.every((entry) => canEdit(byId, entry)),
  own: entries.every((entry) => entry.owner === ME),
});

/** "내 드라이브 / 디자인" — 그 칸이 들어 있는 자리 */
export const locationOf = (byId: Index, entry: DriveEntry): string => {
  const root = DRIVE_NAME[rootOf(byId, entry.id)];
  const folders = pathTo(byId, entry.id).slice(0, -1).map((folder) => folder.name);
  return [root, ...folders].filter(Boolean).join(' / ') || '없어진 폴더';
};

/** 공유 중인가 — 나 말고 들어올 수 있는 사람이 있거나 링크가 열렸다 */
export const isShared = (byId: Index, entry: DriveEntry): boolean => entry.link.scope !== 'restricted' || membersOf(byId, entry).length > 1;

/* ---- 우클릭 메뉴 ---------------------------------------------------------------- */

interface MenuRow {
  icon: IconName;
  label: string;
  keys?: string;
  disabled?: boolean;
  destructive?: boolean;
  run: () => void;
}

/** 고른 것에 할 수 있는 일 — 목록과 상세가 같은 순서로 쓴다 */
export function DriveMenuItems({ entries, byId, trash, actions }: { entries: readonly DriveEntry[]; byId: Index; trash: boolean; actions: DriveActions }) {
  const ids = entries.map((entry) => entry.id);
  const one = entries.length === 1 ? entries[0] : null;
  const { edit, own } = rightsOf(byId, entries);
  const starred = entries.every((entry) => entry.starred);
  const groups: MenuRow[][] = trash
    ? [
        [{ icon: 'rotate-ccw', label: '되살리기', run: () => actions.restore(ids) }],
        [{ icon: 'trash-2', label: '완전 삭제', keys: 'Delete', destructive: true, run: () => actions.purge(ids) }],
      ]
    : [
        one
          ? [
              { icon: one.kind === 'folder' ? 'folder-open' : 'eye', label: one.kind === 'folder' ? '열기' : '크게 보기', keys: 'Enter', run: () => actions.open(one) },
              { icon: 'user-plus', label: '공유', disabled: !edit, run: () => actions.share(one) },
              { icon: 'info', label: '상세 정보', keys: 'I', run: actions.details },
            ]
          : [],
        [
          ...(one ? [{ icon: 'pencil' as const, label: '이름 바꾸기', keys: 'F2', disabled: !edit, run: () => actions.rename(one) }] : []),
          { icon: 'move', label: '옮기기', keys: 'M', disabled: !own, run: () => actions.move(ids) },
          { icon: 'copy', label: own ? '사본 만들기' : '내 드라이브에 사본', run: () => actions.copy(ids) },
          { icon: 'star', label: starred ? '별표 빼기' : '별표', keys: 'S', run: () => actions.star(ids, !starred) },
          { icon: 'download', label: '내려받기', disabled: entries.some((entry) => entry.kind === 'folder'), run: () => actions.download(entries) },
        ],
        [{ icon: 'trash-2', label: '휴지통에 넣기', keys: 'Delete', disabled: !own, destructive: true, run: () => actions.trash(ids) }],
      ];
  return (
    <ContextMenuGroup>
      <ContextMenuLabel>{one ? one.name : `${entries.length}개 선택`}</ContextMenuLabel>
      {groups
        .filter((group) => group.length > 0)
        .map((group, index) => [
          index > 0 && <ContextMenuSeparator key={`line-${index}`} />,
          ...group.map((row) => (
            <ContextMenuItem key={row.label} disabled={row.disabled} variant={row.destructive ? 'destructive' : 'default'} onClick={row.run}>
              <Icon name={row.icon} size={14} />
              {row.label}
              {row.keys && <ContextMenuShortcut>{row.keys}</ContextMenuShortcut>}
            </ContextMenuItem>
          )),
        ])}
    </ContextMenuGroup>
  );
}

/* ---- 목록 ------------------------------------------------------------------- */

const DATE_LABEL: Record<DrivePlace['kind'], string> = { folder: '수정한 날짜', starred: '수정한 날짜', recent: '연 날짜', trash: '버린 날짜' };

export interface DriveFilesProps {
  /** 정렬한 순서 */
  entries: readonly DriveEntry[];
  all: readonly DriveEntry[];
  byId: Index;
  place: DrivePlace;
  view: FileView;
  sort: FileSort;
  onSort: (sort: FileSort) => void;
  dateOf: (entry: { id: string; modified: number }) => number;
  /** 들어 있는 자리를 함께 보인다 — 찾은 결과 · 최근 · 별표 · 휴지통 */
  located: boolean;
  width: number;
  query: string;
  picked: readonly string[];
  onPicked: (ids: string[]) => void;
  /** Tab으로 들어오는 칸 */
  tabStop: string | undefined;
  fresh: readonly string[];
  /** 끄는 중인 것 — 흐리게 */
  moving: readonly string[];
  label: string;
}

export function DriveFiles(props: DriveFilesProps) {
  const { entries, all, byId, place, view, sort, onSort, dateOf, located, width, query, picked, onPicked, tabStop, fresh, moving, label } = props;
  const count = (id: string) => all.filter((entry) => entry.parent === id && entry.trashed === null).length;
  const sizeText = (entry: DriveEntry) => (entry.kind === 'folder' ? `항목 ${count(entry.id)}개` : fileSize(entry.size));

  /** 칸의 이름 — 포커스를 받고 그 칸을 대표한다 */
  const name = (entry: DriveEntry, className: string) => (
    <button
      type="button"
      className={className}
      data-drive-open=""
      tabIndex={entry.id === tabStop ? 0 : -1}
      title={entry.name}
      aria-label={[
        entry.name,
        FILE_KIND_LABEL[entry.kind],
        picked.includes(entry.id) && '선택됨',
        entry.starred && '별표',
        isShared(byId, entry) && '공유 중',
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <HighlightText text={entry.name} query={query.trim().split(/\s+/).filter(Boolean)} />
    </button>
  );
  const marks = (entry: DriveEntry) => (
    <span className="drive-marks" aria-hidden="true">
      {entry.starred && <Icon name="star" size={13} className="drive-mark-star" />}
      {isShared(byId, entry) && <Icon name="users" size={13} />}
    </span>
  );
  const menuButton = (entry: DriveEntry, className?: string) => (
    <Button
      size="xs"
      shape="circle"
      variant="ghost"
      className={className}
      tabIndex={-1}
      aria-label={`${entry.name} 메뉴`}
      aria-haspopup="menu"
      onClick={(event) => openMenuAt(event.currentTarget)}
    >
      <Icon name="ellipsis-vertical" size={14} />
    </Button>
  );
  const state = (entry: DriveEntry) => ({
    'data-drive-id': entry.id,
    'data-folder': entry.kind === 'folder' && place.kind !== 'trash' ? '' : undefined,
  });

  if (view === 'list') {
    const wide = width >= 720;
    const compact = width < 520;
    const sorter = (key: FileSortKey) => compareFiles(all, { key, direction: sort.direction }, dateOf);
    const columns: TableColumn<DriveEntry>[] = [
      {
        key: 'name',
        label: '이름',
        sortable: true,
        sortFn: sorter('name'),
        render: (_, entry) => (
          <span className="drive-row" {...state(entry)}>
            <IconTile name={FILE_ICON[entry.kind]} size="sm" category={entry.kind === 'folder' ? 2 : undefined} />
            <span className="drive-row-text">
              <span className="drive-row-line">
                {name(entry, 'drive-row-name')}
                {marks(entry)}
              </span>
              {(compact || located) && (
                <span className="drive-row-sub">
                  {located ? locationOf(byId, entry) : `${sizeText(entry)} · ${fileDate(dateOf(entry))}`}
                </span>
              )}
            </span>
          </span>
        ),
      },
    ];
    if (wide)
      columns.push({
        key: 'owner',
        label: '소유자',
        width: 132,
        render: (_, entry) => <AvatarLabel avatar={<Avatar size="2xs" name={personOf(entry.owner).name} />} title={personLabel(entry.owner)} />,
      });
    if (!compact)
      columns.push(
        { key: 'modified', label: DATE_LABEL[place.kind], sortable: true, width: 148, sortFn: sorter('modified'), render: (_, entry) => fileDate(dateOf(entry)) },
        { key: 'size', label: '크기', sortable: true, align: 'right', width: 100, sortFn: sorter('size'), render: (_, entry) => sizeText(entry) },
      );
    columns.push({ key: 'menu', label: <span className="nw-sr-only">메뉴</span>, width: 44, align: 'right', render: (_, entry) => menuButton(entry) });
    return (
      <Table<DriveEntry>
        size="sm"
        hoverable
        selectable
        className="drive-table"
        aria-label={label}
        columns={columns}
        data={entries as DriveEntry[]}
        rowKey={(entry) => entry.id}
        selectedRowKeys={picked as string[]}
        onSelectionChange={onPicked}
        sortConfig={sort}
        onSortChange={(key, direction) => onSort({ key: key as FileSortKey, direction })}
        rowClassName={(entry) =>
          [fresh.includes(entry.id) && 'drive-row-fresh', moving.includes(entry.id) && 'drive-row-moving'].filter(Boolean).join(' ')
        }
      />
    );
  }

  const tile = (entry: DriveEntry, index: number) => {
    const checked = picked.includes(entry.id);
    const folder = entry.kind === 'folder';
    return (
      <li
        key={entry.id}
        className={folder ? 'drive-folder' : 'drive-tile'}
        {...state(entry)}
        data-selected={checked || undefined}
        data-fresh={fresh.includes(entry.id) || undefined}
        data-moving={moving.includes(entry.id) || undefined}
        style={{ '--i': Math.min(index, 12) } as CSSProperties}
      >
        {!folder && <DriveThumb entry={entry} className="drive-tile-art" />}
        <span className="drive-tile-foot">
          {folder ? <IconTile name="folder" size="sm" category={2} className="drive-folder-icon" /> : <Icon name={FILE_ICON[entry.kind]} size={16} className="drive-tile-icon" />}
          <span className="drive-tile-text">
            {name(entry, 'drive-tile-name')}
            <span className="drive-tile-sub">{located ? locationOf(byId, entry) : folder ? sizeText(entry) : fileDate(dateOf(entry))}</span>
          </span>
          {marks(entry)}
          {menuButton(entry)}
        </span>
        <Checkbox
          size="sm"
          className="drive-tile-check"
          tabIndex={-1}
          checked={checked}
          aria-label={`${entry.name} 선택`}
          onChange={() => onPicked(checked ? picked.filter((id) => id !== entry.id) : [...picked, entry.id])}
        />
      </li>
    );
  };
  const folders = entries.filter((entry) => entry.kind === 'folder');
  const files = entries.filter((entry) => entry.kind !== 'folder');
  return (
    <div className="drive-grid" data-picking={picked.length > 0 || undefined}>
      {folders.length > 0 && (
        <section aria-label="폴더">
          <h3 className="drive-group">폴더</h3>
          <ul className="drive-folders">{folders.map(tile)}</ul>
        </section>
      )}
      {files.length > 0 && (
        <section aria-label="파일">
          <h3 className="drive-group">파일</h3>
          <ul className="drive-tiles">{files.map((entry, index) => tile(entry, folders.length + index))}</ul>
        </section>
      )}
    </div>
  );
}
