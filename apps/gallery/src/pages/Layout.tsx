import { lazy, Suspense } from 'react';
import { Loading, Tabs } from '@neowave/core';
import { PageIdentity } from '../components/PageIdentity';
import { ThreeColumnLayout } from '../layouts/ThreeColumnLayout';
import { LoginType1 } from '../layouts/LoginType1';
import { LoginType2 } from '../layouts/LoginType2';
import { LoginType3 } from '../layouts/LoginType3';
import { LoginType4 } from '../layouts/LoginType4';
import { SignUpLayout } from '../layouts/SignUpLayout';
import { PasswordResetLayout } from '../layouts/PasswordResetLayout';
import { OnboardingLayout } from '../layouts/OnboardingLayout';
import { MaintenanceLayout } from '../layouts/MaintenanceLayout';
import { DashboardType01 } from '../layouts/DashboardType01';
import { DashboardType02 } from '../layouts/DashboardType02';
import { DashboardType03 } from '../layouts/DashboardType03';
import { MailLayout } from '../layouts/MailLayout';
import { SettingsLayout } from '../layouts/SettingsLayout';
import { StorefrontLayout } from '../layouts/StorefrontLayout';
import { ErrorPagesLayout } from '../layouts/ErrorPagesLayout';
import { KanbanBoardLayout } from '../layouts/KanbanBoardLayout';
import { AdminUsersLayout } from '../layouts/AdminUsersLayout';
import { AdminOrdersLayout } from '../layouts/AdminOrdersLayout';
import { AdminLogsLayout } from '../layouts/AdminLogsLayout';
import { HelpdeskLayout } from '../layouts/HelpdeskLayout';
import { SupportInboxLayout } from '../layouts/SupportInboxLayout';
import { SupportWorkspaceLayout } from '../layouts/SupportWorkspaceLayout';
import { HelpCenterLayout } from '../layouts/HelpCenterLayout';
import { CrmLayout } from '../layouts/CrmLayout';
import { FinanceLayout } from '../layouts/FinanceLayout';
import { InvoicesLayout } from '../layouts/InvoicesLayout';
import { WhiteboardLayout } from '../layouts/WhiteboardLayout';
import { MeetingLayout } from '../layouts/MeetingLayout';
import { NotesLayout } from '../layouts/NotesLayout';
import { CalendarLayout } from '../layouts/CalendarLayout';
import { ArticleLayout } from '../layouts/ArticleLayout';
import { BoardListLayout } from '../layouts/BoardListLayout';
import { BoardViewLayout } from '../layouts/BoardViewLayout';
import { BoardWriteLayout } from '../layouts/BoardWriteLayout';
import { LandingLayout } from '../layouts/LandingLayout';
import { LandingAppLayout } from '../layouts/LandingAppLayout';
import { LandingAcademyLayout } from '../layouts/LandingAcademyLayout';
import { LandingAgencyLayout } from '../layouts/LandingAgencyLayout';
import { LandingEventLayout } from '../layouts/LandingEventLayout';
import { EventSeatsLayout } from '../layouts/EventSeatsLayout';
import { VideoEditorLayout } from '../layouts/VideoEditorLayout';
import { DocsEditorLayout } from '../layouts/DocsEditorLayout';
import { TeamChatLayout } from '../layouts/TeamChatLayout';
import { CourseLayout } from '../layouts/CourseLayout';
import { CourseCatalogLayout } from '../layouts/CourseCatalogLayout';
import { CourseDetailLayout } from '../layouts/CourseDetailLayout';
import { MyLearningLayout } from '../layouts/MyLearningLayout';
import { MarketHomeLayout } from '../layouts/MarketHomeLayout';
import { MarketServiceLayout } from '../layouts/MarketServiceLayout';
import { MarketOrderLayout } from '../layouts/MarketOrderLayout';
import { StaySearchLayout } from '../layouts/StaySearchLayout';
import { StayDetailLayout } from '../layouts/StayDetailLayout';
import { FoodOrderLayout } from '../layouts/FoodOrderLayout';
import { JobsLayout } from '../layouts/JobsLayout';
import { CommunityMainLayout } from '../layouts/CommunityMainLayout';
import { CommunitySubLayout } from '../layouts/CommunitySubLayout';
import { CommunityBoardLayout } from '../layouts/CommunityBoardLayout';
import { CodeStartLayout } from '../layouts/CodeStartLayout';
import { SpreadsheetLayout } from '../layouts/SpreadsheetLayout';
import { FormBuilderLayout } from '../layouts/FormBuilderLayout';
import { PresentationLayout } from '../layouts/PresentationLayout';
import { ImageEditorLayout } from '../layouts/ImageEditorLayout';
import { SvgStudioLayout } from '../layouts/SvgStudioLayout';
import { DriveLayout } from '../layouts/DriveLayout';
import { WorkflowLayout } from '../layouts/WorkflowLayout';
import { ApiClientLayout } from '../layouts/ApiClientLayout';
import { findLayout, layoutTabs, layoutsInTab } from '../layouts/catalog';
import { layoutHref } from '../router';
import '../layouts/layouts.css';
import '../layouts/login-layouts.css';

// CodeMirror is large: the code editor loads in its own chunk only when opened.
const CodeEditorLayout = lazy(() => import('../layouts/CodeEditorLayout').then((module) => ({ default: module.CodeEditorLayout })));

const examples = {
  'login-1': LoginType1,
  'login-2': LoginType2,
  'login-3': LoginType3,
  'login-4': LoginType4,
  'sign-up': SignUpLayout,
  'password-reset': PasswordResetLayout,
  onboarding: OnboardingLayout,
  'three-column': ThreeColumnLayout,
  'whiteboard': WhiteboardLayout,
  'meeting': MeetingLayout,
  notes: NotesLayout,
  'calendar-app': CalendarLayout,
  'dashboard-01': DashboardType01,
  'dashboard-02': DashboardType02,
  'dashboard-03': DashboardType03,
  'mail': MailLayout,
  'settings': SettingsLayout,
  'storefront': StorefrontLayout,
  'error-pages': ErrorPagesLayout,
  maintenance: MaintenanceLayout,
  'kanban-board': KanbanBoardLayout,
  'admin-users': AdminUsersLayout,
  'admin-orders': AdminOrdersLayout,
  'admin-logs': AdminLogsLayout,
  helpdesk: HelpdeskLayout,
  'support-inbox': SupportInboxLayout,
  'support-workspace': SupportWorkspaceLayout,
  'help-center': HelpCenterLayout,
  crm: CrmLayout,
  finance: FinanceLayout,
  'invoices': InvoicesLayout,
  'article': ArticleLayout,
  'board-list': BoardListLayout,
  'board-view': BoardViewLayout,
  'board-write': BoardWriteLayout,
  'landing': LandingLayout,
  'landing-app': LandingAppLayout,
  'landing-agency': LandingAgencyLayout,
  'landing-academy': LandingAcademyLayout,
  'landing-event': LandingEventLayout,
  'event-seats': EventSeatsLayout,
  'video-editor': VideoEditorLayout,
  'docs-editor': DocsEditorLayout,
  'code-editor': CodeEditorLayout,
  'code-start': CodeStartLayout,
  'spreadsheet': SpreadsheetLayout,
  'form-builder': FormBuilderLayout,
  presentation: PresentationLayout,
  'image-editor': ImageEditorLayout,
  'svg-studio': SvgStudioLayout,
  drive: DriveLayout,
  workflow: WorkflowLayout,
  'api-client': ApiClientLayout,
  'team-chat': TeamChatLayout,
  'course': CourseLayout,
  'course-catalog': CourseCatalogLayout,
  'course-detail': CourseDetailLayout,
  'my-learning': MyLearningLayout,
  'market-home': MarketHomeLayout,
  'market-service': MarketServiceLayout,
  'market-order': MarketOrderLayout,
  'stay-search': StaySearchLayout,
  'stay-detail': StayDetailLayout,
  'food-order': FoodOrderLayout,
  'jobs': JobsLayout,
  'community-main': CommunityMainLayout,
  'community-sub': CommunitySubLayout,
  'community-board': CommunityBoardLayout,
};

export function Layout({ layoutId }: { layoutId?: string }) {
  const layout = findLayout(layoutId);
  const Example = examples[layout.id];
  return (
    <section className="layout-page layout-library" aria-label="레이아웃">
      <header className="layout-page-toolbar">
        {/* 탭을 바꾸면 그 탭의 첫 레이아웃으로 간다 — 주소가 곧 탭이다 */}
        <Tabs
          className="layout-page-tabs"
          variant="box"
          size="sm"
          listLabel="레이아웃 분류"
          panels={false}
          controls={layout.pageId}
          activeKey={layout.tab}
          items={layoutTabs.map((tab) => ({
            key: tab.id,
            label: tab.label,
            title: tab.description,
            count: layoutsInTab(tab.id).length,
          }))}
          onChange={(key) => {
            const first = layoutsInTab(key as typeof layout.tab)[0];
            if (first) window.location.hash = `${layoutHref}?layout=${first.pageId}`;
          }}
        />
        <h1>{layout.title}</h1>
        <PageIdentity key={layout.pageId} pageId={layout.pageId} compact />
      </header>
      <article className="layout-example" id={layout.pageId} data-page-id={layout.pageId}>
        <Suspense
          fallback={
            <div style={{ display: 'grid', placeItems: 'center', minHeight: 480 }}>
              <Loading label="레이아웃을 불러오는 중…" />
            </div>
          }
        >
          <Example key={layout.id} />
        </Suspense>
      </article>
    </section>
  );
}
