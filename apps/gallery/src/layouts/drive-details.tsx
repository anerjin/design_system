/** 파일 드라이브 — 오른쪽 상세: 고른 것의 미리보기 · 정보 · 공유 중인 사람 · 활동. 좁으면 서랍이나 아래 시트 안에 들어간다 */
import { useState } from 'react';
import { Avatar, Badge, Button, DescriptionList, EmptyState, Icon, IconTile, List, Tabs } from '@neowave/core';
import { FILE_ICON, FILE_KIND_LABEL, fileDate } from '../shared/files';
import { fileSize } from '../shared/format';
import { relativeTime } from '../shared/time';
import { personLabel, personOf } from './drive-data';
import { locationOf, rightsOf, type DriveActions } from './drive-files';
import { GROUP_LABEL, ROLE_LABEL, SCOPE_LABEL, groupOf, membersOf, totalSize, type DriveEntry, type DriveState } from './drive-model';
import { DriveThumb } from './drive-preview';

export interface DriveDetailsProps {
  /** 고른 것. 없으면 지금 들어와 있는 폴더 */
  entries: readonly DriveEntry[];
  state: DriveState;
  byId: ReadonlyMap<string, DriveEntry>;
  opened: Readonly<Record<string, number>>;
  trash: boolean;
  actions: DriveActions;
  /** 들어 있는 폴더로 간다 */
  onLocate: (entry: DriveEntry) => void;
}

export function DriveDetails({ entries, state, byId, opened, trash, actions, onLocate }: DriveDetailsProps) {
  const [tab, setTab] = useState('info');

  if (!entries.length)
    return (
      <EmptyState
        fill
        size="sm"
        icon={<Icon name="info" size={24} />}
        title="고른 항목이 없어요"
        description="파일이나 폴더를 고르면 정보와 활동이 여기에 보여요."
      />
    );

  if (entries.length > 1) {
    const ids = entries.map((entry) => entry.id);
    const groups = new Map<string, number>();
    for (const entry of entries) groups.set(GROUP_LABEL[groupOf(entry.kind)], (groups.get(GROUP_LABEL[groupOf(entry.kind)]) ?? 0) + 1);
    const { own } = rightsOf(byId, entries);
    return (
      <div className="drive-details">
        <h3 className="drive-details-name">{entries.length}개 선택</h3>
        <DescriptionList
          size="sm"
          layout="row"
          divided
          items={[
            ...[...groups].map(([label, count]) => ({ key: label, label, value: `${count}개` })),
            { key: 'size', label: '모두 더한 크기', value: fileSize(totalSize(state, ids)), emphasis: true },
          ]}
        />
        {!trash && (
          <div className="drive-details-actions">
            <Button size="sm" variant="surface" disabled={!own} leftIcon={<Icon name="move" size={14} />} onClick={() => actions.move(ids)}>
              옮기기
            </Button>
            <Button size="sm" variant="surface" leftIcon={<Icon name="copy" size={14} />} onClick={() => actions.copy(ids)}>
              사본 만들기
            </Button>
          </div>
        )}
      </div>
    );
  }

  const entry = entries[0];
  const folder = entry.kind === 'folder';
  const members = membersOf(byId, entry);
  const { edit } = rightsOf(byId, entries);
  const log = state.log.filter((item) => item.entry === entry.id);

  const info = (
    <div className="drive-details-info">
      <DescriptionList
        size="sm"
        layout="side"
        items={[
          { label: '종류', value: FILE_KIND_LABEL[entry.kind] },
          { label: '크기', value: fileSize(folder ? totalSize(state, [entry.id]) : entry.size) },
          {
            label: '위치',
            value: trash ? (
              locationOf(byId, entry)
            ) : (
              <Button variant="link" inline onClick={() => onLocate(entry)}>
                {locationOf(byId, entry)}
              </Button>
            ),
          },
          { label: '소유자', value: personLabel(entry.owner) },
          { label: '수정', value: fileDate(entry.modified) },
          ...(opened[entry.id] ? [{ label: '연 날', value: fileDate(opened[entry.id]) }] : []),
          { label: '만든 날', value: fileDate(entry.created) },
        ]}
      />
      <section className="drive-details-people" aria-label="공유">
        <div className="drive-details-head">
          <h4>들어올 수 있는 사람</h4>
          {entry.link.scope !== 'restricted' && (
            <Badge size="sm" variant="soft" color="info">
              {SCOPE_LABEL[entry.link.scope]}
            </Badge>
          )}
        </div>
        <List
          variant="plain"
          size="sm"
          items={members.map((member) => ({
            id: member.person,
            leading: <Avatar size="xs" name={personOf(member.person).name} />,
            content: personLabel(member.person),
            description: member.from ? `‘${member.from.name}’ 폴더에서` : undefined,
            trailing: <span className="drive-muted">{ROLE_LABEL[member.access]}</span>,
          }))}
        />
        {!trash && (
          <Button size="sm" variant="surface" block disabled={!edit} leftIcon={<Icon name="user-plus" size={14} />} onClick={() => actions.share(entry)}>
            공유 관리
          </Button>
        )}
        {!trash && !edit && <p className="drive-muted">보기 권한이라 공유를 바꿀 수 없어요.</p>}
      </section>
    </div>
  );

  return (
    <div className="drive-details">
      {folder ? (
        <span className="drive-details-folder">
          <IconTile name="folder" size="xl" category={2} />
        </span>
      ) : trash ? (
        <span className="drive-details-art">
          <DriveThumb entry={entry} />
        </span>
      ) : (
        <button type="button" className="drive-details-art" aria-label={`${entry.name} 크게 보기`} onClick={() => actions.open(entry)}>
          <DriveThumb entry={entry} />
        </button>
      )}
      <div className="drive-details-title">
        <Icon name={FILE_ICON[entry.kind]} size={16} />
        <h3 className="drive-details-name">{entry.name}</h3>
        {!trash && (
          <Button
            size="sm"
            shape="circle"
            variant="ghost"
            color="warning"
            pressed={entry.starred}
            aria-label="별표"
            onClick={() => actions.star([entry.id], !entry.starred)}
          >
            <Icon name="star" size={16} />
          </Button>
        )}
      </div>
      <Tabs
        size="sm"
        variant="border"
        justified
        listLabel="상세 정보"
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'info', label: '정보', content: info },
          {
            key: 'log',
            label: '활동',
            content: (
              <List
                variant="plain"
                size="sm"
                aria-label="활동"
                items={log.map((item) => ({
                  id: item.id,
                  leading: <Avatar size="xs" name={personOf(item.who).name} />,
                  content: personLabel(item.who),
                  wrapped: (
                    <p className="drive-log">
                      {item.text}
                      <time dateTime={new Date(item.at).toISOString()}>{relativeTime(item.at)}</time>
                    </p>
                  ),
                }))}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
