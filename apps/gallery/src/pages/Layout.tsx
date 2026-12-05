import { lazy, Suspense } from 'react';
import { Loading } from '@neowave/core';
import { PageIdentity } from '../components/PageIdentity';
import { ThreeColumnLayout } from '../layouts/ThreeColumnLayout';
import { LoginType1 } from '../layouts/LoginType1';
import { LoginType2 } from '../layouts/LoginType2';
import { LoginType3 } from '../layouts/LoginType3';
import { DashboardType01 } from '../layouts/DashboardType01';
import { DashboardType02 } from '../layouts/DashboardType02';
import { DashboardType03 } from '../layouts/DashboardType03';
import { MailLayout } from '../layouts/MailLayout';
import { SettingsLayout } from '../layouts/SettingsLayout';
import { StorefrontLayout } from '../layouts/StorefrontLayout';
import { ErrorPagesLayout } from '../layouts/ErrorPagesLayout';
import { KanbanBoardLayout } from '../layouts/KanbanBoardLayout';
import { ArticleLayout } from '../layouts/ArticleLayout';
import { LandingLayout } from '../layouts/LandingLayout';
import { VideoEditorLayout } from '../layouts/VideoEditorLayout';
import { DocsEditorLayout } from '../layouts/DocsEditorLayout';
import { TeamChatLayout } from '../layouts/TeamChatLayout';
import { CourseLayout } from '../layouts/CourseLayout';
import { CodeStartLayout } from '../layouts/CodeStartLayout';
import { findLayout } from '../layouts/catalog';
import '../layouts/layouts.css';
import '../layouts/login-layouts.css';

// CodeMirror is large: the code editor loads in its own chunk only when opened.
const CodeEditorLayout = lazy(() => import('../layouts/CodeEditorLayout').then((module) => ({ default: module.CodeEditorLayout })));

const examples = {
  'login-1': LoginType1,
  'login-2': LoginType2,
  'login-3': LoginType3,
  'three-column': ThreeColumnLayout,
  'dashboard-01': DashboardType01,
  'dashboard-02': DashboardType02,
  'dashboard-03': DashboardType03,
  'mail': MailLayout,
  'settings': SettingsLayout,
  'storefront': StorefrontLayout,
  'error-pages': ErrorPagesLayout,
  'kanban-board': KanbanBoardLayout,
  'article': ArticleLayout,
  'landing': LandingLayout,
  'video-editor': VideoEditorLayout,
  'docs-editor': DocsEditorLayout,
  'code-editor': CodeEditorLayout,
  'code-start': CodeStartLayout,
  'team-chat': TeamChatLayout,
  'course': CourseLayout,
};

export function Layout({ layoutId }: { layoutId?: string }) {
  const layout = findLayout(layoutId);
  const Example = examples[layout.id];
  return (
    <section className="layout-page layout-library" aria-label="레이아웃">
      <header className="layout-page-toolbar">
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
