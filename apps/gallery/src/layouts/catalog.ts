/** 레이아웃 탭. 레이아웃 페이지 위 탭(core Tabs)과 사이드바가 이 순서를 따른다. */
export const layoutTabs = [
  { id: 'landing', label: '랜딩', description: '제품·서비스·행사를 알리는 웹사이트 첫 화면' },
  { id: 'system', label: '시스템', description: '대시보드·관리 화면 같은 업무 시스템' },
  { id: 'tool', label: '도구', description: '편집기·메신저처럼 무언가를 만들고 주고받는 앱' },
  { id: 'etc', label: '기타', description: '로그인·회원가입·오류처럼 웹사이트·시스템·도구 어디서나 쓰는 화면' },
] as const;

export type LayoutTab = (typeof layoutTabs)[number]['id'];

/**
 * 모든 레이아웃. 같은 탭의 항목은 붙여 두고, 탭 안의 묶음(group) 순서는 여기 처음 나온 순서다.
 * 탭이 없는 레이아웃은 없다. 목록의 첫 항목이 `#/layout`(ID 없음)의 기본 화면이다.
 */
export const layoutCatalog = [
  {
    id: 'landing',
    pageId: 'NW-L-LANDING',
    title: '랜딩 페이지',
    tab: 'landing',
    group: '제품',
    source: 'LandingLayout.tsx',
  },
  {
    id: 'storefront',
    pageId: 'NW-L-STOREFRONT',
    title: '쇼핑몰',
    tab: 'landing',
    group: '커머스',
    source: 'StorefrontLayout.tsx',
  },
  {
    id: 'landing-app',
    pageId: 'NW-L-LANDING-APP',
    title: '앱 소개',
    tab: 'landing',
    group: '제품',
    source: 'LandingAppLayout.tsx',
  },
  {
    id: 'landing-agency',
    pageId: 'NW-L-LANDING-AGENCY',
    title: '에이전시',
    tab: 'landing',
    group: '포트폴리오',
    source: 'LandingAgencyLayout.tsx',
  },
  {
    id: 'landing-event',
    pageId: 'NW-L-LANDING-EVENT',
    title: '행사·컨퍼런스',
    tab: 'landing',
    group: '행사',
    source: 'LandingEventLayout.tsx',
  },
  {
    id: 'course-catalog',
    pageId: 'NW-L-COURSE-CATALOG',
    title: '강의 목록',
    tab: 'landing',
    group: '온라인 강의',
    source: 'CourseCatalogLayout.tsx',
  },
  {
    id: 'course-detail',
    pageId: 'NW-L-COURSE-DETAIL',
    title: '강의 상세',
    tab: 'landing',
    group: '온라인 강의',
    source: 'CourseDetailLayout.tsx',
  },
  {
    id: 'market-home',
    pageId: 'NW-L-MARKET-HOME',
    title: '마켓 홈',
    tab: 'landing',
    group: '마켓플레이스',
    source: 'MarketHomeLayout.tsx',
  },
  {
    id: 'market-service',
    pageId: 'NW-L-MARKET-SERVICE',
    title: '서비스 상세',
    tab: 'landing',
    group: '마켓플레이스',
    source: 'MarketServiceLayout.tsx',
  },
  {
    id: 'dashboard-01',
    pageId: 'NW-L-DASHBOARD-01',
    title: '대시보드 타입 01',
    tab: 'system',
    group: '대시보드',
    source: 'DashboardType01.tsx',
  },
  {
    id: 'dashboard-02',
    pageId: 'NW-L-DASHBOARD-02',
    title: '대시보드 타입 02',
    tab: 'system',
    group: '대시보드',
    source: 'DashboardType02.tsx',
  },
  {
    id: 'dashboard-03',
    pageId: 'NW-L-DASHBOARD-03',
    title: '대시보드 타입 03',
    tab: 'system',
    group: '대시보드',
    source: 'DashboardType03.tsx',
  },
  {
    id: 'settings',
    pageId: 'NW-L-SETTINGS',
    title: '설정',
    tab: 'system',
    group: '관리',
    source: 'SettingsLayout.tsx',
  },
  {
    id: 'kanban-board',
    pageId: 'NW-L-KANBAN-BOARD',
    title: '프로젝트 보드',
    tab: 'system',
    group: '관리',
    source: 'KanbanBoardLayout.tsx',
  },
  {
    id: 'admin-users',
    pageId: 'NW-L-ADMIN-USERS',
    title: '사용자 관리',
    tab: 'system',
    group: '관리',
    source: 'AdminUsersLayout.tsx',
  },
  {
    id: 'admin-orders',
    pageId: 'NW-L-ADMIN-ORDERS',
    title: '주문 관리',
    tab: 'system',
    group: '관리',
    source: 'AdminOrdersLayout.tsx',
  },
  {
    id: 'admin-logs',
    pageId: 'NW-L-ADMIN-LOGS',
    title: '로그 탐색',
    tab: 'system',
    group: '관리',
    source: 'AdminLogsLayout.tsx',
  },
  {
    id: 'video-editor',
    pageId: 'NW-L-VIDEO-EDITOR',
    title: '비디오 에디터',
    tab: 'tool',
    group: '편집기',
    source: 'VideoEditorLayout.tsx',
  },
  {
    id: 'docs-editor',
    pageId: 'NW-L-DOCS-EDITOR',
    title: '문서 편집기',
    tab: 'tool',
    group: '편집기',
    source: 'DocsEditorLayout.tsx',
  },
  {
    id: 'code-editor',
    pageId: 'NW-L-CODE-EDITOR',
    title: '코드 편집기',
    tab: 'tool',
    group: '편집기',
    source: 'CodeEditorLayout.tsx',
  },
  {
    id: 'code-start',
    pageId: 'NW-L-CODE-START',
    title: '코드 편집 시작',
    tab: 'tool',
    group: '편집기',
    source: 'CodeStartLayout.tsx',
  },
  {
    id: 'three-column',
    pageId: 'NW-L-THREE-COLUMN',
    title: '3단 레이아웃',
    tab: 'tool',
    group: '작업 공간',
    source: 'ThreeColumnLayout.tsx',
  },
  {
    id: 'team-chat',
    pageId: 'NW-L-TEAM-CHAT',
    title: '팀 메신저',
    tab: 'tool',
    group: '커뮤니케이션',
    source: 'TeamChatLayout.tsx',
  },
  {
    id: 'mail',
    pageId: 'NW-L-MAIL',
    title: '메일',
    tab: 'tool',
    group: '커뮤니케이션',
    source: 'MailLayout.tsx',
  },
  {
    id: 'course',
    pageId: 'NW-L-COURSE',
    title: '온라인 강의',
    tab: 'tool',
    group: '학습',
    source: 'CourseLayout.tsx',
  },
  {
    id: 'login-1',
    pageId: 'NW-L-LOGIN-1',
    title: '로그인 타입 1',
    tab: 'etc',
    group: '인증',
    source: 'LoginType1.tsx',
  },
  {
    id: 'login-2',
    pageId: 'NW-L-LOGIN-2',
    title: '로그인 타입 2',
    tab: 'etc',
    group: '인증',
    source: 'LoginType2.tsx',
  },
  {
    id: 'login-3',
    pageId: 'NW-L-LOGIN-3',
    title: '로그인 타입 3',
    tab: 'etc',
    group: '인증',
    source: 'LoginType3.tsx',
  },
  {
    id: 'sign-up',
    pageId: 'NW-L-SIGN-UP',
    title: '회원가입',
    tab: 'etc',
    group: '인증',
    source: 'SignUpLayout.tsx',
  },
  {
    id: 'password-reset',
    pageId: 'NW-L-PASSWORD-RESET',
    title: '비밀번호 재설정',
    tab: 'etc',
    group: '인증',
    source: 'PasswordResetLayout.tsx',
  },
  {
    id: 'onboarding',
    pageId: 'NW-L-ONBOARDING',
    title: '온보딩',
    tab: 'etc',
    group: '인증',
    source: 'OnboardingLayout.tsx',
  },
  {
    id: 'error-pages',
    pageId: 'NW-L-ERROR-PAGES',
    title: '오류 페이지',
    tab: 'etc',
    group: '오류·상태',
    source: 'ErrorPagesLayout.tsx',
  },
  {
    id: 'maintenance',
    pageId: 'NW-L-MAINTENANCE',
    title: '점검 안내',
    tab: 'etc',
    group: '오류·상태',
    source: 'MaintenanceLayout.tsx',
  },
  {
    id: 'article',
    pageId: 'NW-L-ARTICLE',
    title: '아티클',
    tab: 'etc',
    group: '콘텐츠 페이지',
    source: 'ArticleLayout.tsx',
  },
  {
    id: 'board-list',
    pageId: 'NW-L-BOARD-LIST',
    title: '글 목록',
    tab: 'etc',
    group: '게시판',
    source: 'BoardListLayout.tsx',
  },
  {
    id: 'board-view',
    pageId: 'NW-L-BOARD-VIEW',
    title: '글 보기',
    tab: 'etc',
    group: '게시판',
    source: 'BoardViewLayout.tsx',
  },
  {
    id: 'board-write',
    pageId: 'NW-L-BOARD-WRITE',
    title: '글쓰기',
    tab: 'etc',
    group: '게시판',
    source: 'BoardWriteLayout.tsx',
  },
] as const satisfies readonly { id: string; pageId: string; title: string; tab: LayoutTab; group: string; source: string }[];

export type LayoutEntry = (typeof layoutCatalog)[number];

export function findLayout(pageId?: string): LayoutEntry {
  return layoutCatalog.find((layout) => layout.pageId === pageId) ?? layoutCatalog[0];
}

/** 한 탭의 레이아웃 */
export function layoutsInTab(tab: LayoutTab): LayoutEntry[] {
  return layoutCatalog.filter((layout) => layout.tab === tab);
}

/** 한 탭 안의 묶음, 카탈로그에 처음 나온 순서 */
export function layoutGroupsIn(tab: LayoutTab): string[] {
  return [...new Set(layoutsInTab(tab).map((layout) => layout.group))];
}
