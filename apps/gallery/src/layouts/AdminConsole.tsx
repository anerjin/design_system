import type { ReactNode, Ref } from 'react';
import { SectionHeading } from '@neowave/core';
import { WorkspaceSidebar, type WorkspaceSidebarItem, type WorkspaceSidebarUser } from './WorkspaceSidebar';
import './admin-console.css';

/**
 * 관리 콘솔 공용 틀 — 사용자 관리(NW-L-ADMIN-USERS)·주문 관리(NW-L-ADMIN-ORDERS)·청구(NW-L-INVOICES)·로그(NW-L-ADMIN-LOGS)가 함께 쓴다.
 * 워크스페이스 사이드바(같은 메뉴) + 스스로 스크롤하는 본문 + 앱 화면 머리(SectionHeading variant="page").
 * 화면은 본문(children)만 만든다. 좁으면(560px 이하) 사이드바가 하단 탭 바가 된다(WorkspaceSidebar).
 */

export type AdminSection = 'users' | 'orders' | 'billing' | 'logs';

const items: WorkspaceSidebarItem[] = [
  { key: 'users', label: '사용자', icon: 'users', href: '#/layout?layout=NW-L-ADMIN-USERS', count: 12 },
  { key: 'orders', label: '주문', icon: 'shopping-bag', href: '#/layout?layout=NW-L-ADMIN-ORDERS', badge: 4 },
  { key: 'billing', label: '청구', icon: 'receipt', href: '#/layout?layout=NW-L-INVOICES' },
  { key: 'logs', label: '로그', icon: 'scroll-text', href: '#/layout?layout=NW-L-ADMIN-LOGS' },
  { key: 'security', label: '보안', icon: 'lock' },
];

const user: WorkspaceSidebarUser = { name: '김서준', initials: '서준', caption: '관리자' };

export interface AdminConsoleProps {
  section: AdminSection;
  /** 화면 제목 — 본문(main)의 이름이고, 메뉴로 들어오면 포커스를 받는다 */
  title: string;
  titleId: string;
  description: ReactNode;
  /** 머리 오른쪽 버튼(내보내기 등) */
  actions?: ReactNode;
  /** 본문 스크롤러 */
  mainRef?: Ref<HTMLElement>;
  className?: string;
  children: ReactNode;
}

export function AdminConsole({ section, title, titleId, description, actions, mainRef, className, children }: AdminConsoleProps) {
  return (
    <div className={['admin-console', className].filter(Boolean).join(' ')}>
      <WorkspaceSidebar workspace="네오웨이브 관리 콘솔" items={items} activeKey={section} user={user}>
        <main ref={mainRef} className="admin-console-main" aria-labelledby={titleId}>
          <div className="admin-console-content">
            <SectionHeading
              variant="page"
              title={title}
              description={description}
              actions={actions}
              titleProps={{ id: titleId, tabIndex: -1 }}
            />
            {children}
          </div>
        </main>
      </WorkspaceSidebar>
    </div>
  );
}
