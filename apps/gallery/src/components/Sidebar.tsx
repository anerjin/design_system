import { CATEGORIES, type ComponentDoc } from '../registry';
import { catalogHref, detailHref, docsHref, modulesHref, layoutHref, mobileHref, scrollToSection, widgetsHref } from '../router';
import { Glyph } from './Glyph';
import { NavPill } from './NavPill';
import { defaultModuleCategory, moduleCatalog, moduleCategories } from '../modules/catalog';
import { findLayout, layoutGroupsIn, layoutsInTab } from '../layouts/catalog';
import { widgetCategories, widgetsIn } from '../widgets/catalog';
import { widgetCategorySectionId } from '../widgets/section';
import { findMobile, mobileGroupsIn, mobileInTab } from '../mobile/catalog';
export function Sidebar({
  entries,
  activeId,
  docs = false,
  page,
  onNavigate,
  moduleCategory = defaultModuleCategory,
  onModuleCategoryChange,
  activeLayoutId,
  activeMobileId,
  primaryLinks = false,
}: {
  entries: ComponentDoc[];
  activeId?: string;
  docs?: boolean;
  page?: 'home' | 'widgets' | 'layout' | 'mobile';
  onNavigate?: () => void;
  moduleCategory?: string;
  onModuleCategoryChange?: (category: string) => void;
  activeLayoutId?: string;
  activeMobileId?: string;
  /** The header's top nav repeats these links, so only the mobile menu (no top nav) shows them. */
  primaryLinks?: boolean;
}) {
  return (
    <nav
      className="docs-sidebar"
      aria-label={
        page === 'home'
          ? '모듈 탐색'
          : page === 'widgets'
            ? '위젯 탐색'
            : page === 'layout'
            ? '레이아웃 탐색'
            : page === 'mobile'
              ? '모바일 탐색'
              : '문서 탐색'
      }
    >
      {primaryLinks && (
        <div className="sidebar-group">
          <p className="sidebar-label">Getting started</p>
          <a href={docsHref} aria-current={docs ? 'page' : undefined} onClick={onNavigate}>
            <NavPill on={!!docs} />
            <Glyph name="book" />
            소개 및 설치
          </a>
          <a
            href={catalogHref}
            aria-current={!activeId && !docs && !page ? 'page' : undefined}
            onClick={onNavigate}
          >
            <NavPill on={!activeId && !docs && !page} />
            <Glyph name="grid" />
            컴포넌트<span className="sidebar-count">{entries.length}</span>
          </a>
          <a href={widgetsHref} aria-current={page === 'widgets' ? 'page' : undefined} onClick={onNavigate}>
            <NavPill on={page === 'widgets'} />
            <Glyph name="grid" />
            위젯
          </a>
          <a href={modulesHref} aria-current={page === 'home' ? 'page' : undefined} onClick={onNavigate}>
            <NavPill on={page === 'home'} />
            <Glyph name="grid" />
            모듈
          </a>
          <a href={layoutHref} aria-current={page === 'layout' ? 'page' : undefined} onClick={onNavigate}>
            <NavPill on={page === 'layout'} />
            <Glyph name="monitor" />
            레이아웃
          </a>
          <a href={mobileHref} aria-current={page === 'mobile' ? 'page' : undefined} onClick={onNavigate}>
            <NavPill on={page === 'mobile'} />
            <Glyph name="phone" />
            모바일
          </a>
        </div>
      )}
      {page === 'home' ? (
        <div className="sidebar-group" role="group" aria-label="모듈 분류">
          <p className="sidebar-label">카테고리</p>
          {moduleCategories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={moduleCategory === category}
              onClick={() => {
                onModuleCategoryChange?.(category);
                onNavigate?.();
                window.scrollTo({ top: 0 });
              }}
            >
              {category}
              <span className="sidebar-count">
                {moduleCatalog.filter((module) => module.category === category).length}
              </span>
            </button>
          ))}
        </div>
      ) : page === 'widgets' ? (
        // 한 페이지에 분류가 모두 있다 — 누르면 그 분류의 머리로 내려간다
        <div className="sidebar-group" role="group" aria-label="위젯 분류">
          <p className="sidebar-label">카테고리</p>
          {widgetCategories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                onNavigate?.();
                scrollToSection(widgetCategorySectionId(category));
              }}
            >
              {category}
              <span className="sidebar-count">{widgetsIn(category).length}</span>
            </button>
          ))}
        </div>
      ) : page === 'layout' ? (
        // Only the current layout's tab is listed, by group (the tabs above the layout switch tabs).
        // `#/layout` without an id shows the first layout, so findLayout(undefined) is current.
        layoutGroupsIn(findLayout(activeLayoutId).tab).map((group) => {
          const { pageId: current, tab } = findLayout(activeLayoutId);
          return (
            <div className="sidebar-group" key={group}>
              <p className="sidebar-label">{group}</p>
              {layoutsInTab(tab)
                .filter((layout) => layout.group === group)
                .map((layout) => (
                  <a
                    key={layout.id}
                    href={`${layoutHref}?layout=${layout.pageId}`}
                    aria-current={current === layout.pageId ? 'page' : undefined}
                    onClick={onNavigate}
                  >
                    <NavPill on={current === layout.pageId} />
                    {layout.title}
                  </a>
                ))}
            </div>
          );
        })
      ) : page === 'mobile' ? (
        // 현재 종류(탭)의 화면만, 묶음별로. `#/mobile`(ID 없음)은 첫 화면
        mobileGroupsIn(findMobile(activeMobileId).tab).map((group) => {
          const { pageId: current, tab } = findMobile(activeMobileId);
          return (
            <div className="sidebar-group" key={group}>
              <p className="sidebar-label">{group}</p>
              {mobileInTab(tab)
                .filter((screen) => screen.group === group)
                .map((screen) => (
                  <a
                    key={screen.id}
                    href={`${mobileHref}?screen=${screen.pageId}`}
                    aria-current={current === screen.pageId ? 'page' : undefined}
                    onClick={onNavigate}
                  >
                    <NavPill on={current === screen.pageId} />
                    {screen.title}
                  </a>
                ))}
            </div>
          );
        })
      ) : (
        CATEGORIES.map((category) => (
          <div className="sidebar-group" key={category}>
            <p className="sidebar-label">{category}</p>
            {entries
              .filter((entry) => entry.category === category)
              .map((entry) => (
                <a
                  key={entry.id}
                  href={detailHref(entry.id)}
                  aria-current={activeId === entry.id ? 'page' : undefined}
                  onClick={onNavigate}
                >
                  <NavPill on={activeId === entry.id} />
                  {entry.name}
                </a>
              ))}
          </div>
        ))
      )}
    </nav>
  );
}
