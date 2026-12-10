import { useEffect, useState, type ComponentType } from 'react';
import { Badge, Button, Icon, Input, Link } from '@neowave/core';
import { moduleCatalog, moduleCategories, type ModuleDefinition } from '../modules/catalog';
import { ModuleFrame } from '../modules/ModuleFrame';
import { AnalyticsModule } from '../modules/AnalyticsModule';
import { ProjectsModule } from '../modules/ProjectsModule';
import { TeamModule } from '../modules/TeamModule';
import { OrdersModule } from '../modules/OrdersModule';
import { OnboardingModule } from '../modules/OnboardingModule';
import { ProfileModule } from '../modules/ProfileModule';
import { NotificationsModule } from '../modules/NotificationsModule';
import { StorageModule } from '../modules/StorageModule';
import { KanbanModule } from '../modules/KanbanModule';
import { BookingModule } from '../modules/BookingModule';
import { BillingModule } from '../modules/BillingModule';
import { InboxModule } from '../modules/InboxModule';
import { ActivityModule } from '../modules/ActivityModule';
import { CartModule } from '../modules/CartModule';
import { CommandPaletteModule } from '../modules/CommandPaletteModule';
import { TwoFactorModule } from '../modules/TwoFactorModule';
import { AppearanceModule } from '../modules/AppearanceModule';
import { ApiKeysModule } from '../modules/ApiKeysModule';
import { CheckoutModule } from '../modules/CheckoutModule';
import { FeedbackModule } from '../modules/FeedbackModule';
import { ContactFormModule } from '../modules/ContactFormModule';
import { JobApplyModule } from '../modules/JobApplyModule';
import { SurveyModule } from '../modules/SurveyModule';
import { ShortcutsEditorModule } from '../modules/ShortcutsEditorModule';
import { KpiOverviewModule } from '../modules/KpiOverviewModule';
import { TrafficSourcesModule } from '../modules/TrafficSourcesModule';
import { StatusPageModule } from '../modules/StatusPageModule';
import { MaintenanceModule } from '../modules/MaintenanceModule';
import { RoadmapModule } from '../modules/RoadmapModule';
import { BlogModule } from '../modules/BlogModule';
import { FaqModule } from '../modules/FaqModule';
import { QuizModule } from '../modules/QuizModule';
import { DeviceCheckModule } from '../modules/DeviceCheckModule';
import { CalendarModule } from '../modules/CalendarModule';
import { FileManagerModule } from '../modules/FileManagerModule';
import { ChatModule } from '../modules/ChatModule';
import { CommentsModule } from '../modules/CommentsModule';
import { NotificationCenterModule } from '../modules/NotificationCenterModule';
import { ProductModule } from '../modules/ProductModule';
import { PricingModule } from '../modules/PricingModule';
import { InvoiceModule } from '../modules/InvoiceModule';
import { OrderTrackingModule } from '../modules/OrderTrackingModule';
import { ReviewWriteModule } from '../modules/ReviewWriteModule';
import { SubscriptionModule } from '../modules/SubscriptionModule';
import { SeatPickerModule } from '../modules/SeatPickerModule';
import { MenuOptionsModule } from '../modules/MenuOptionsModule';
import { WishlistModule } from '../modules/WishlistModule';
import { LandingHeroModule } from '../modules/LandingHeroModule';
import { SignInModule } from '../modules/SignInModule';
import { SocialSignInModule } from '../modules/SocialSignInModule';
import { SignUpModule } from '../modules/SignUpModule';
import { PasswordResetModule } from '../modules/PasswordResetModule';
import { SessionsModule } from '../modules/SessionsModule';
import { DangerZoneModule } from '../modules/DangerZoneModule';
import { PasswordChangeModule } from '../modules/PasswordChangeModule';
import { UsersAdminModule } from '../modules/UsersAdminModule';
import { RolesMatrixModule } from '../modules/RolesMatrixModule';
import { AuditLogModule } from '../modules/AuditLogModule';
import { FeatureFlagsModule } from '../modules/FeatureFlagsModule';
import { UsageQuotaModule } from '../modules/UsageQuotaModule';
import { AiChatModule } from '../modules/AiChatModule';
import { PromptLibraryModule } from '../modules/PromptLibraryModule';
import { AiSummaryModule } from '../modules/AiSummaryModule';
import { AiGenerateModule } from '../modules/AiGenerateModule';
import { FeaturesModule } from '../modules/FeaturesModule';
import { TestimonialsModule } from '../modules/TestimonialsModule';
import { NewsletterModule } from '../modules/NewsletterModule';
import { StatsBandModule } from '../modules/StatsBandModule';
import { CtaBannerModule } from '../modules/CtaBannerModule';
import { PollModule } from '../modules/PollModule';
import { SocialPostModule } from '../modules/SocialPostModule';
import { ProfileCardModule } from '../modules/ProfileCardModule';
import { MusicPlayerModule } from '../modules/MusicPlayerModule';
import { PhotoGalleryModule } from '../modules/PhotoGalleryModule';
import { TransactionsModule } from '../modules/TransactionsModule';
import { BudgetModule } from '../modules/BudgetModule';
import { LoanCalculatorModule } from '../modules/LoanCalculatorModule';
import { TodoModule } from '../modules/TodoModule';
import { TimeTrackerModule } from '../modules/TimeTrackerModule';
import { PomodoroModule } from '../modules/PomodoroModule';
import { AvailabilityModule } from '../modules/AvailabilityModule';
import { HeatmapModule } from '../modules/HeatmapModule';
import '../../../../packages/neowave/src/styles/examples.css';
import '../modules/modules.css';

const components: Record<string, ComponentType> = {
  analytics: AnalyticsModule,
  projects: ProjectsModule,
  team: TeamModule,
  orders: OrdersModule,
  onboarding: OnboardingModule,
  profile: ProfileModule,
  notifications: NotificationsModule,
  storage: StorageModule,
  kanban: KanbanModule,
  booking: BookingModule,
  billing: BillingModule,
  inbox: InboxModule,
  activity: ActivityModule,
  cart: CartModule,
  'command-palette': CommandPaletteModule,
  'two-factor': TwoFactorModule,
  'appearance': AppearanceModule,
  'api-keys': ApiKeysModule,
  'checkout': CheckoutModule,
  'feedback': FeedbackModule,
  'contact-form': ContactFormModule,
  'job-apply': JobApplyModule,
  'survey': SurveyModule,
  'shortcuts-editor': ShortcutsEditorModule,
  'kpi-overview': KpiOverviewModule,
  'traffic-sources': TrafficSourcesModule,
  'status-page': StatusPageModule,
  maintenance: MaintenanceModule,
  'heatmap': HeatmapModule,
  'roadmap': RoadmapModule,
  'blog': BlogModule,
  'faq': FaqModule,
  'quiz': QuizModule,
  'device-check': DeviceCheckModule,
  'calendar': CalendarModule,
  'file-manager': FileManagerModule,
  'todo': TodoModule,
  'time-tracker': TimeTrackerModule,
  'pomodoro': PomodoroModule,
  'availability': AvailabilityModule,
  'chat': ChatModule,
  'comments': CommentsModule,
  'notification-center': NotificationCenterModule,
  'product': ProductModule,
  'pricing': PricingModule,
  'invoice': InvoiceModule,
  'landing-hero': LandingHeroModule,
  'sign-in': SignInModule,
  'social-sign-in': SocialSignInModule,
  'order-tracking': OrderTrackingModule,
  'review-write': ReviewWriteModule,
  'subscription': SubscriptionModule,
  'sign-up': SignUpModule,
  'password-reset': PasswordResetModule,
  'sessions': SessionsModule,
  'seat-picker': SeatPickerModule,
  'menu-options': MenuOptionsModule,
  'wishlist': WishlistModule,
  'danger-zone': DangerZoneModule,
  'password-change': PasswordChangeModule,
  'users-admin': UsersAdminModule,
  'roles-matrix': RolesMatrixModule,
  'audit-log': AuditLogModule,
  'feature-flags': FeatureFlagsModule,
  'usage-quota': UsageQuotaModule,
  'ai-chat': AiChatModule,
  'prompt-library': PromptLibraryModule,
  'ai-summary': AiSummaryModule,
  'ai-generate': AiGenerateModule,
  'features': FeaturesModule,
  'testimonials': TestimonialsModule,
  'newsletter': NewsletterModule,
  'stats-band': StatsBandModule,
  'cta-banner': CtaBannerModule,
  'poll': PollModule,
  'social-post': SocialPostModule,
  'profile-card': ProfileCardModule,
  'music-player': MusicPlayerModule,
  'photo-gallery': PhotoGalleryModule,
  'transactions': TransactionsModule,
  'budget': BudgetModule,
  'loan-calculator': LoanCalculatorModule,
};
export function Modules({
  category,
  onCategoryChange,
}: {
  category: string;
  onCategoryChange: (category: string) => void;
}) {
  const [query, setQuery] = useState('');
  useEffect(() => {
    let frame = 0;
    const revealModule = () => {
      const requested = new URLSearchParams(window.location.hash.split('?')[1]).get('module');
      const entry = moduleCatalog.find((module) => module.id === requested || module.pageId === requested);
      if (!entry) return;
      // Only one category renders at a time, so jump to the module's own category first.
      onCategoryChange(entry.category);
      setQuery('');
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        requestAnimationFrame(() => document.getElementById(entry.pageId)?.scrollIntoView({ block: 'start' })),
      );
    };
    revealModule();
    window.addEventListener('hashchange', revealModule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', revealModule);
    };
  }, [onCategoryChange]);
  const term = query.trim().toLowerCase();
  const matches = (module: ModuleDefinition) =>
    `${module.title} ${module.description} ${module.pageId} ${module.components.join(' ')}`
      .toLowerCase()
      .includes(term);
  // The page shows one category at a time; the search filters inside it.
  const visible = moduleCatalog.filter((module) => module.category === category && matches(module));
  // When the search finds nothing here, point to categories that do have matches.
  const elsewhere = term
    ? moduleCategories
        .filter((name) => name !== category)
        .map((name) => ({
          name,
          count: moduleCatalog.filter((module) => module.category === name && matches(module)).length,
        }))
        .filter((entry) => entry.count > 0)
    : [];
  return (
    <div className="module-library neowave-example-boxes">
      <header className="module-page-heading">
        <span className="eyebrow">MODULE LIBRARY</span>
        <h1>모듈</h1>
        <p>
          NEOWAVE 컴포넌트로 구성한 {moduleCatalog.length}가지 모듈. 직접 사용해 보고, 필요한 구성을
          찾아보세요.
        </p>
      </header>
      <section aria-label="모듈 라이브러리">
        <div className="modules-toolbar">
          <h2 className="module-category-heading">{category}</h2>
          <div className="module-search">
            <Input
              size="sm"
              className="module-fill"
              leftIcon={<Icon name="search" size={16} />}
              aria-label="모듈 검색"
              placeholder="모듈, 컴포넌트, ID 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Badge variant="outline" className="module-count" aria-live="polite">
              {visible.length}개
            </Badge>
          </div>
        </div>
        {/* Only the current category is mounted — keeps the page light as the library grows. */}
        <div className="modules-grid" key={category}>
          {visible.map((module) => {
            const Component = components[module.id];
            return (
              <div key={module.id} className={module.wide ? 'module-slot module-slot-wide' : 'module-slot'}>
                <ModuleFrame module={module}>
                  <Component />
                </ModuleFrame>
              </div>
            );
          })}
        </div>
        {!visible.length && (
          <div className="module-empty">
            <Icon name="search" size={24} />
            <p>{term ? `'${query.trim()}'에 맞는 모듈이 ${category}에 없습니다.` : '이 분류에는 아직 모듈이 없습니다.'}</p>
            {elsewhere.length > 0 && (
              <div className="module-empty-elsewhere" role="group" aria-label="다른 분류의 검색 결과">
                {elsewhere.map((entry) => (
                  <Button key={entry.name} variant="outline" size="sm" onClick={() => onCategoryChange(entry.name)}>
                    {entry.name} {entry.count}개
                  </Button>
                ))}
              </div>
            )}
            {term && (
              <Button variant="surface" size="sm" onClick={() => setQuery('')}>
                검색어 지우기
              </Button>
            )}
          </div>
        )}
      </section>
      <footer className="modules-footer">
        <span>변경 사항은 현재 화면에서만 유지됩니다.</span>
        <Link href="#/components" hoverOnly arrow>
          전체 컴포넌트 보기
        </Link>
      </footer>
    </div>
  );
}
