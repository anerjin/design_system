import type { WorkspaceSidebarItem, WorkspaceSidebarUser } from './WorkspaceSidebar';
import { INITIAL_TASKS, ME, PROJECT, memberById } from './kanban-board-data';

/** 프로젝트 보드(칸반)와 대시보드 03이 같이 쓰는 워크스페이스 사이드바 내용 */
const me = memberById(ME);

const items: WorkspaceSidebarItem[] = [
  {
    key: 'board',
    label: '보드',
    icon: 'columns-3',
    href: '#/layout?layout=NW-L-KANBAN-BOARD',
    count: INITIAL_TASKS.filter((task) => task.status !== 'done').length,
  },
  { key: 'analytics', label: '분석', icon: 'chart-bar', href: '#/layout?layout=NW-L-DASHBOARD-03' },
  { key: 'roadmap', label: '로드맵', icon: 'map' },
  { key: 'docs', label: '문서', icon: 'file', count: 12 },
  { key: 'inbox', label: '받은함', icon: 'mail', badge: 3 },
  { key: 'team', label: '팀', icon: 'users' },
];

const projects: WorkspaceSidebarItem[] = [
  { key: 'mobile', label: PROJECT.name, icon: 'smartphone', href: '#/layout?layout=NW-L-KANBAN-BOARD' },
  { key: 'design-system', label: '디자인 시스템 v3', icon: 'layers' },
  { key: 'billing', label: '결제 개선', icon: 'credit-card' },
];

const user: WorkspaceSidebarUser = {
  name: me?.name ?? '김도윤',
  initials: me?.initials ?? '도윤',
  color: me?.color,
  caption: me?.role,
};

export const WORKSPACE = {
  workspace: '네오웨이브 제품팀',
  items,
  projects,
  activeProjectKey: 'mobile',
  user,
};
