/** 파일 드라이브 — 옮길 폴더 고르기 · 저장 공간 · 완전 삭제 확인 · 단축키 */
import { useState } from 'react';
import { Alert, Button, EmptyState, Icon, Legend, List, Modal, ShortcutList, Tree } from '@neowave/core';
import { FILE_ICON, pathTo } from '../shared/files';
import { fileSize } from '../shared/format';
import { josa } from '../shared/josa';
import { QUOTA } from './drive-data';
import { locationOf } from './drive-files';
import { GROUP_LABEL, MY_DRIVE, SHARED_DRIVE, ME, isTrashed, moveProblem, placeName, usageOf, type DriveEntry, type DriveGroup, type DriveState } from './drive-model';
import { folderTree } from './drive-sidebar';

/* ---- 옮기기 ------------------------------------------------------------------- */

export interface DriveMoveDialogProps {
  /** null이면 닫힘 */
  ids: readonly string[] | null;
  state: DriveState;
  byId: ReadonlyMap<string, DriveEntry>;
  onClose: () => void;
  onMove: (ids: readonly string[], target: string) => void;
}

export function DriveMoveDialog({ ids, state, byId, onClose, onMove }: DriveMoveDialogProps) {
  const [last, setLast] = useState<readonly string[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  if (ids && ids !== last) {
    setLast(ids);
    setTarget(null);
    // 지금 있는 폴더까지 펼쳐 둔다
    setExpanded([MY_DRIVE, SHARED_DRIVE, ...pathTo(byId, ids[0] ?? '').slice(0, -1).map((entry) => entry.id)]);
  }
  const title = last.length === 1 ? `‘${byId.get(last[0])?.name ?? ''}’ 옮기기` : `${last.length}개 옮기기`;
  return (
    <Modal
      open={ids !== null}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="primary" disabled={target === null} onClick={() => target && onMove(last, target)}>
            {target ? `${josa(`‘${placeName(state.entries, target)}’`, '으로/로')} 옮기기` : '옮기기'}
          </Button>
        </>
      }
    >
      <div className="drive-move">
        <Tree
          aria-label="옮길 폴더"
          items={folderTree(state.entries, (id) => id !== SHARED_DRIVE && moveProblem(state, last, id) !== '')}
          expanded={expanded}
          onExpandedChange={setExpanded}
          selected={target}
          onSelect={(id) => setTarget(moveProblem(state, last, id) ? null : id)}
          onActivate={(id) => !moveProblem(state, last, id) && onMove(last, id)}
        />
        <p className="drive-muted">흐린 폴더는 지금 있는 곳이거나 넣을 권한이 없는 곳이에요.</p>
      </div>
    </Modal>
  );
}

/* ---- 저장 공간 ------------------------------------------------------------------ */

/** 종류의 분류색 — 정렬이 바뀌어도 같은 번호 */
const GROUP_CATEGORY: Record<DriveGroup, number> = { video: 1, folder: 2, image: 3, design: 4, document: 5, sheet: 5, archive: 6 };
const BIG = 5;

export interface DriveStorageDialogProps {
  open: boolean;
  /** 올리려다 자리가 모자란 파일들 */
  over: readonly { name: string; size: number }[];
  state: DriveState;
  byId: ReadonlyMap<string, DriveEntry>;
  onClose: () => void;
  onTrash: (ids: readonly string[]) => void;
  onEmptyTrash: () => void;
  /** 공간이 생긴 뒤 못 올린 파일을 다시 올린다 */
  onRetry: () => void;
}

export function DriveStorageDialog({ open, over, state, byId, onClose, onTrash, onEmptyTrash, onRetry }: DriveStorageDialogProps) {
  const usage = usageOf(state);
  const free = Math.max(0, QUOTA - usage.used);
  const parts = [
    ...usage.groups.map(({ group, size }) => ({ key: group as string, label: GROUP_LABEL[group], size, color: `var(--nw-cat-${GROUP_CATEGORY[group]})` })),
    { key: 'trash', label: '휴지통', size: usage.trash, color: 'var(--nw-ink-subtle)' },
  ].filter((part) => part.size > QUOTA / 500);
  const big = state.entries
    .filter((entry) => entry.owner === ME && entry.kind !== 'folder' && !isTrashed(byId, entry.id))
    .sort((a, b) => b.size - a.size)
    .slice(0, BIG);
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="저장 공간"
      footer={
        <Button variant="surface" onClick={onClose}>
          닫기
        </Button>
      }
    >
      <div className="drive-space">
        {over.length > 0 && (
          <Alert
            color="error"
            title="저장 공간이 모자라요"
            actions={
              <Button size="sm" variant="surface" disabled={over.every((file) => file.size > free)} onClick={onRetry}>
                다시 올리기
              </Button>
            }
            description={`${over.length === 1 ? `‘${over[0].name}’` : `파일 ${over.length}개`}(${fileSize(over.reduce((sum, file) => sum + file.size, 0))})를 올리지 못했어요. 남은 공간은 ${fileSize(free)}예요.`}
          />
        )}
        <div className="drive-space-head">
          <strong>{fileSize(usage.used)} 사용</strong>
          <span className="drive-muted">
            {fileSize(QUOTA)} 중 {fileSize(free)} 남음
          </span>
        </div>
        <div className="drive-space-bar" role="img" aria-label={parts.map((part) => `${part.label} ${fileSize(part.size)}`).join(', ')}>
          {parts.map((part) => (
            <span key={part.key} style={{ width: `${(part.size / QUOTA) * 100}%`, background: part.color }} />
          ))}
        </div>
        <Legend items={parts.map((part) => ({ key: part.key, label: part.label, color: part.color, value: fileSize(part.size) }))} />
        <div className="drive-space-trash">
          <Icon name="trash-2" size={16} />
          <span>{usage.trash ? `휴지통을 비우면 ${fileSize(usage.trash)}가 생겨요.` : '휴지통이 비어 있어요.'}</span>
          <Button size="sm" variant="soft" color="error" disabled={!usage.trash} onClick={onEmptyTrash}>
            휴지통 비우기
          </Button>
        </div>
        {big.length > 0 ? (
          <List
            variant="plain"
            size="sm"
            title="자리를 많이 차지하는 파일"
            items={big.map((entry) => ({
              id: entry.id,
              leading: <Icon name={FILE_ICON[entry.kind]} size={18} />,
              content: entry.name,
              description: locationOf(byId, entry),
              trailing: (
                <span className="drive-space-file">
                  {fileSize(entry.size)}
                  <Button size="xs" variant="ghost" shape="circle" aria-label={`${entry.name} 휴지통에 넣기`} onClick={() => onTrash([entry.id])}>
                    <Icon name="trash-2" size={14} />
                  </Button>
                </span>
              ),
            }))}
          />
        ) : (
          <EmptyState size="sm" icon={<Icon name="hard-drive" size={24} />} title="아직 올린 파일이 없어요" />
        )}
      </div>
    </Modal>
  );
}

/* ---- 완전 삭제 ------------------------------------------------------------------ */

export interface DrivePurgeDialogProps {
  /** null이면 닫힘 */
  entries: readonly DriveEntry[] | null;
  onClose: () => void;
  onPurge: (ids: readonly string[]) => void;
}

export function DrivePurgeDialog({ entries, onClose, onPurge }: DrivePurgeDialogProps) {
  const [last, setLast] = useState<readonly DriveEntry[]>([]);
  if (entries && entries !== last) setLast(entries);
  const one = last.length === 1 ? last[0] : null;
  return (
    <Modal
      open={entries !== null}
      onClose={onClose}
      size="sm"
      title="완전히 삭제할까요?"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="error" onClick={() => onPurge(last.map((entry) => entry.id))}>
            {one ? '완전 삭제' : `${last.length}개 완전 삭제`}
          </Button>
        </>
      }
    >
      <p className="drive-confirm">
        {one ? `${josa(`‘${one.name}’`, '은/는')} ` : `휴지통의 항목 ${last.length}개는 `}
        다시 되살릴 수 없어요.{last.some((entry) => entry.kind === 'folder') && ' 폴더 안에 든 것도 함께 지워져요.'}
      </p>
    </Modal>
  );
}

/* ---- 단축키 -------------------------------------------------------------------- */

export function DriveHelpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="md" title="단축키">
      <ShortcutList
        groups={[
          {
            title: '고르기',
            items: [
              { label: '옮겨 다니기', keys: ['↑', '↓', '←', '→'] },
              { label: '이어서 고르기', keys: [['Shift', '↓']] },
              { label: '하나씩 더하고 빼기', keys: [['Ctrl', 'Space']] },
              { label: '모두 고르기', keys: [['Ctrl', 'A']] },
              { label: '고른 것 풀기', keys: ['Esc'] },
            ],
          },
          {
            title: '열기',
            items: [
              { label: '폴더 열기 · 크게 보기', keys: ['Enter'] },
              { label: '크게 보기', keys: ['Space'] },
              { label: '위 폴더로', keys: ['Backspace'] },
              { label: '메뉴', keys: [['Shift', 'F10']] },
            ],
          },
          {
            title: '바꾸기',
            items: [
              { label: '이름 바꾸기', keys: ['F2'] },
              { label: '옮기기', keys: ['M'] },
              { label: '별표', keys: ['S'] },
              { label: '휴지통에 넣기', keys: ['Delete'] },
              { label: '되돌리기 · 다시 하기', keys: [['Ctrl', 'Z'], ['Ctrl', 'Y']], between: '·' },
            ],
          },
          {
            title: '화면',
            items: [
              { label: '찾기', keys: ['/'] },
              { label: '새 폴더', keys: ['N'] },
              { label: '파일 올리기', keys: ['U'] },
              { label: '목록 · 격자', keys: ['V'] },
              { label: '상세 정보', keys: ['I'] },
            ],
          },
        ]}
      />
    </Modal>
  );
}
