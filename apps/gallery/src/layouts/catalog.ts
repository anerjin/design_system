export const layoutCatalog = [
  {
    id: 'login-1',
    pageId: 'NW-L-LOGIN-1',
    title: '로그인 타입 1',
    group: '인증',
    source: 'LoginType1.tsx',
  },
  {
    id: 'login-2',
    pageId: 'NW-L-LOGIN-2',
    title: '로그인 타입 2',
    group: '인증',
    source: 'LoginType2.tsx',
  },
  {
    id: 'login-3',
    pageId: 'NW-L-LOGIN-3',
    title: '로그인 타입 3',
    group: '인증',
    source: 'LoginType3.tsx',
  },
  {
    id: 'three-column',
    pageId: 'NW-L-THREE-COLUMN',
    title: '3단 레이아웃',
    group: '업무 앱',
    source: 'ThreeColumnLayout.tsx',
  },
  {
    id: 'dashboard-01',
    pageId: 'NW-L-DASHBOARD-01',
    title: '대시보드 타입 01',
    group: '대시보드',
    source: 'DashboardType01.tsx',
  },
  {
    id: 'dashboard-02',
    pageId: 'NW-L-DASHBOARD-02',
    title: '대시보드 타입 02',
    group: '대시보드',
    source: 'DashboardType02.tsx',
  },
  {
    id: 'dashboard-03',
    pageId: 'NW-L-DASHBOARD-03',
    title: '대시보드 타입 03',
    group: '대시보드',
    source: 'DashboardType03.tsx',
  },
  {
    id: 'mail',
    pageId: 'NW-L-MAIL',
    title: '메일',
    group: '업무 앱',
    source: 'MailLayout.tsx',
  },
  {
    id: 'settings',
    pageId: 'NW-L-SETTINGS',
    title: '설정',
    group: '업무 앱',
    source: 'SettingsLayout.tsx',
  },
  {
    id: 'storefront',
    pageId: 'NW-L-STOREFRONT',
    title: '쇼핑몰',
    group: '커머스',
    source: 'StorefrontLayout.tsx',
  },
  {
    id: 'error-pages',
    pageId: 'NW-L-ERROR-PAGES',
    title: '오류 페이지',
    group: '시스템',
    source: 'ErrorPagesLayout.tsx',
  },
  {
    id: 'kanban-board',
    pageId: 'NW-L-KANBAN-BOARD',
    title: '프로젝트 보드',
    group: '업무 앱',
    source: 'KanbanBoardLayout.tsx',
  },
  {
    id: 'article',
    pageId: 'NW-L-ARTICLE',
    title: '아티클',
    group: '콘텐츠',
    source: 'ArticleLayout.tsx',
  },
  {
    id: 'landing',
    pageId: 'NW-L-LANDING',
    title: '랜딩 페이지',
    group: '콘텐츠',
    source: 'LandingLayout.tsx',
  },
  {
    id: 'video-editor',
    pageId: 'NW-L-VIDEO-EDITOR',
    title: '비디오 에디터',
    group: '에디터',
    source: 'VideoEditorLayout.tsx',
  },
  {
    id: 'docs-editor',
    pageId: 'NW-L-DOCS-EDITOR',
    title: '문서 편집기',
    group: '에디터',
    source: 'DocsEditorLayout.tsx',
  },
  {
    id: 'code-editor',
    pageId: 'NW-L-CODE-EDITOR',
    title: '코드 편집기',
    group: '에디터',
    source: 'CodeEditorLayout.tsx',
  },
  {
    id: 'code-start',
    pageId: 'NW-L-CODE-START',
    title: '코드 편집 시작',
    group: '에디터',
    source: 'CodeStartLayout.tsx',
  },
  {
    id: 'team-chat',
    pageId: 'NW-L-TEAM-CHAT',
    title: '팀 메신저',
    group: '업무 앱',
    source: 'TeamChatLayout.tsx',
  },
  {
    id: 'course',
    pageId: 'NW-L-COURSE',
    title: '온라인 강의',
    group: '콘텐츠',
    source: 'CourseLayout.tsx',
  },
] as const;

/** 사이드바 묶음 순서. 레이아웃은 항상 한 묶음에 속한다. */
export const layoutGroups = ['인증', '대시보드', '업무 앱', '에디터', '콘텐츠', '커머스', '시스템'] as const;

export function findLayout(pageId?: string) {
  return layoutCatalog.find((layout) => layout.pageId === pageId) ?? layoutCatalog[0];
}
