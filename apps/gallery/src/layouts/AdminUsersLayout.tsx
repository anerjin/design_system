import { useId, useState } from 'react';
import { Button, Card, Icon, Tabs } from '@neowave/core';
import { AuditLogModule } from '../modules/AuditLogModule';
import { RolesMatrixModule } from '../modules/RolesMatrixModule';
import { UsersAdminModule, roleLabel, statusLabel, type UsersAdminUser } from '../modules/UsersAdminModule';
import { downloadCsv } from '../shared/download';
import { dateTime } from '../shared/time';
import { notify } from '../shared/toast';
import { AdminConsole } from './AdminConsole';
import { MetricCards } from './MetricCards';
import './admin-users.css';

/**
 * NW-L-ADMIN-USERS — 관리 콘솔 · 사용자 관리.
 * 지표 카드(전체·활성·초대 대기·2단계 인증) + 탭: 멤버(UsersAdminModule details — 검색·역할 거르기·상태 탭·선택 일괄 작업·
 * 초대, 이름을 누르면 오른쪽 상세 시트) · 역할과 권한(RolesMatrixModule) · 활동 기록(AuditLogModule).
 * 지표와 CSV 내보내기는 멤버 모듈이 알려 주는 목록(onUsersChange)으로 그린다. 탭을 바꿔도 각 패널의 상태는 남는다.
 */

type TabKey = 'members' | 'roles' | 'audit';

export function AdminUsersLayout() {
  const uid = useId();
  const [tab, setTab] = useState<TabKey>('members');
  const [users, setUsers] = useState<readonly UsersAdminUser[]>([]);

  const active = users.filter((user) => user.status === 'active');
  const invited = users.filter((user) => user.status === 'invited').length;
  const secured = active.filter((user) => user.twoFactor).length;
  const securedRate = active.length ? Math.round((secured / active.length) * 100) : 0;

  const exportCsv = () => {
    downloadCsv('neowave-users.csv', [
      ['이름', '이메일', '역할', '상태', '팀', '2단계 인증', '마지막 접속'],
      ...users.map((user) => [
        user.name,
        user.email,
        roleLabel(user.role),
        statusLabel(user.status),
        user.team,
        user.twoFactor ? '사용' : '꺼짐',
        user.lastSeen === null ? '' : dateTime(user.lastSeen),
      ]),
    ]);
    notify.success(`사용자 ${users.length}명을 CSV로 내보냈습니다.`);
  };

  return (
    <AdminConsole
      section="users"
      title="사용자"
      titleId={`${uid}-title`}
      description="워크스페이스 멤버를 초대하고 역할과 권한, 활동 기록을 관리합니다."
      actions={
        <Button size="sm" variant="outline" leftIcon={<Icon name="download" size={15} />} disabled={!users.length} onClick={exportCsv}>
          CSV 내보내기
        </Button>
      }
    >
      <MetricCards
        label="사용자 지표"
        items={[
          { id: 'total', title: '전체 멤버', value: users.length, description: '초대 대기 포함', icon: 'users' },
          { id: 'active', title: '활성', value: active.length, description: '로그인할 수 있는 멤버', icon: 'circle-check' },
          { id: 'invited', title: '초대 대기', value: invited, description: '링크는 7일 동안 유효', icon: 'send' },
          {
            id: 'secured',
            title: '2단계 인증',
            value: `${securedRate}%`,
            description: `활성 멤버 ${active.length}명 중 ${secured}명`,
            icon: 'lock',
          },
        ]}
      />

      <Card className="admin-users-card">
        <Card.Body>
          <Tabs
            activeKey={tab}
            onChange={(key) => setTab(key as TabKey)}
            listLabel="사용자 관리"
            panelSpacing="md"
            items={[
              {
                key: 'members',
                label: '멤버',
                count: users.length,
                content: <UsersAdminModule details onUsersChange={setUsers} />,
              },
              { key: 'roles', label: '역할과 권한', content: <RolesMatrixModule /> },
              { key: 'audit', label: '활동 기록', content: <AuditLogModule /> },
            ]}
          />
        </Card.Body>
      </Card>
    </AdminConsole>
  );
}
