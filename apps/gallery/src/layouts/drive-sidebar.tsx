/** 파일 드라이브 — 왼쪽 칸: 새로 만들기, 폴더 나무(내 드라이브 · 공유 문서함), 최근 · 별표 · 휴지통, 저장 공간 */
import type { ReactNode } from 'react';
import { Button, Dropdown, Icon, Kbd, Menu, Progress, Tree, type IconName, type TreeNode } from '@neowave/core';
import { fileSize } from '../shared/format';
import { QUOTA } from './drive-data';
import { DRIVE_NAME, MY_DRIVE, SHARED_DRIVE, type DriveEntry, type DrivePlace } from './drive-model';

/** 놓는 곳 이름 — 휴지통 */
export const TRASH_DROP = 'trash';

/** 폴더만 담은 나무. 휴지통에 있는 폴더는 뺀다 */
export function folderTree(entries: readonly DriveEntry[], disabled: (id: string) => boolean = () => false): TreeNode[] {
  const inside = (parent: string): TreeNode[] =>
    entries
      .filter((entry) => entry.kind === 'folder' && entry.parent === parent && entry.trashed === null)
      .sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }))
      .map((entry) => {
        const children = inside(entry.id);
        return {
          id: entry.id,
          label: entry.name,
          icon: <Icon name="folder" size={16} />,
          children: children.length ? children : undefined,
          disabled: disabled(entry.id),
        };
      });
  const root = (id: string, icon: IconName): TreeNode => ({
    id,
    label: DRIVE_NAME[id],
    icon: <Icon name={icon} size={16} />,
    children: inside(id),
    disabled: disabled(id),
  });
  return [root(MY_DRIVE, 'hard-drive'), root(SHARED_DRIVE, 'users')];
}

export interface DriveNewProps {
  /** 지금 자리에 만들거나 올릴 수 있는가 */
  canAdd: boolean;
  onCreateFolder: () => void;
  onUpload: () => void;
  /** 더하기 아이콘만 — 왼쪽 칸이 서랍으로 들어간 폭의 위 막대 */
  iconOnly?: boolean;
}

/** 새로 만들기 — 새 폴더 · 파일 올리기 */
export function DriveNew({ canAdd, onCreateFolder, onUpload, iconOnly = false }: DriveNewProps) {
  return (
    <Dropdown
      className={iconOnly ? undefined : 'drive-new'}
      align={iconOnly ? 'end' : 'start'}
      trigger={
        iconOnly ? (
          <Button color="primary" shape="square" disabled={!canAdd} aria-label="새로 만들기">
            <Icon name="plus" size={18} />
          </Button>
        ) : (
          <Button color="primary" block disabled={!canAdd} leftIcon={<Icon name="plus" size={16} />}>
            새로 만들기
          </Button>
        )
      }
      items={[
        { key: 'folder', label: '새 폴더', icon: <Icon name="folder" size={16} />, onClick: onCreateFolder },
        { key: 'upload', label: '파일 올리기', icon: <Icon name="upload" size={16} />, onClick: onUpload },
      ]}
    />
  );
}

export interface DriveSidebarProps extends Omit<DriveNewProps, 'iconOnly'> {
  entries: readonly DriveEntry[];
  place: DrivePlace;
  onPlace: (place: DrivePlace) => void;
  expanded: readonly string[];
  onExpanded: (ids: string[]) => void;
  contextMenu: (folder: string) => ReactNode;
  trashCount: number;
  used: number;
  onStorage: () => void;
  onHelp: () => void;
}

export function DriveSidebar(props: DriveSidebarProps) {
  const { entries, place, onPlace, expanded, onExpanded, contextMenu, trashCount, used, canAdd, onCreateFolder, onUpload, onStorage, onHelp } = props;
  const percent = Math.min(100, (used / QUOTA) * 100);
  const tight = percent >= 85;
  const item = (kind: 'recent' | 'starred' | 'trash', label: string, icon: IconName, count?: number) => ({
    id: kind,
    icon: <Icon name={icon} size={16} />,
    label: kind === 'trash' ? <span data-drive-drop={TRASH_DROP}>{label}</span> : label,
    trailing: count ? <span className="drive-count">{count}</span> : undefined,
    active: place.kind === kind,
    onClick: () => onPlace({ kind }),
  });
  return (
    <div className="drive-sidebar">
      <DriveNew canAdd={canAdd} onCreateFolder={onCreateFolder} onUpload={onUpload} />
      <nav className="drive-nav" aria-label="드라이브">
        <Tree
          size="sm"
          aria-label="폴더"
          items={folderTree(entries)}
          expanded={expanded}
          onExpandedChange={(ids) => onExpanded(ids)}
          selected={place.kind === 'folder' ? place.id : null}
          onSelect={(id) => onPlace({ kind: 'folder', id })}
          contextMenu={(node) => contextMenu(node.id)}
        />
        <Menu
          variant="plain"
          size="sm"
          items={[item('recent', '최근', 'clock'), item('starred', '별표', 'star'), item('trash', '휴지통', 'trash-2', trashCount)]}
        />
      </nav>
      <div className="drive-storage">
        <Progress size="sm" value={percent} color={percent >= 100 ? 'error' : tight ? 'warning' : 'primary'} aria-label="저장 공간 사용량" />
        <p className="drive-storage-text">
          {fileSize(QUOTA)} 중 {fileSize(used)} 사용
        </p>
        <Button size="sm" variant="surface" block onClick={onStorage}>
          {tight ? '공간 비우기' : '저장 공간 보기'}
        </Button>
      </div>
      <Button size="xs" variant="ghost" className="drive-help" leftIcon={<Icon name="circle-help" size={13} />} onClick={onHelp}>
        단축키{' '}
        <Kbd size="xs" variant="outline">
          ?
        </Kbd>
      </Button>
    </div>
  );
}
