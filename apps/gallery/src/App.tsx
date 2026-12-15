import { useEffect, useRef, useState } from 'react';
import { Icon, useAppearance } from '@neowave/core';
import { Sidebar } from './components/Sidebar';
import { BrandLogo, Glyph } from './components/Glyph';
import { SearchDialog } from './components/SearchDialog';
import { ThemePanel } from './components/ThemePanel';
import { Catalog } from './pages/Catalog';
import { Detail } from './pages/Detail';
import { Modules } from './pages/Modules';
import { Widgets } from './pages/Widgets';
import { Layout } from './pages/Layout';
import { Mobile } from './pages/Mobile';
import { Guide } from './pages/Guide';
import { catalogHref, docsHref, homeHref, modulesHref, layoutHref, mobileHref, widgetsHref, useRoute } from './router';
import { findEntry, registry } from './registry';
import { findLayout } from './layouts/catalog';
import { findMobile } from './mobile/catalog';
import { defaultModuleCategory } from './modules/catalog';
import { withViewTransition } from './viewTransition';
import { NavPill } from './components/NavPill';
import { accessGated, signOutOfGallery } from './components/AccessGate';

export function App() {
  const route = useRoute();
  const [searchOpen, setSearchOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [moduleCategory, setModuleCategory] = useState(defaultModuleCategory);
  // 모드·스타일 테마·브랜드는 <html>에 있다(첫 페인트는 index.html의 themeScript). 저장은 neowave-appearance
  const { resolvedMode, setAppearance } = useAppearance();
  const dark = resolvedMode === 'dark';
  const menu = useRef<HTMLDialogElement>(null);
  const entry = route.name === 'detail' ? findEntry(route.id) : undefined;
  const isHome = route.name === 'home';
  const isWidgets = route.name === 'widgets';
  const isLayout = route.name === 'layout';
  const layout = route.name === 'layout' ? findLayout(route.id) : undefined;
  const isMobile = route.name === 'mobile';
  const mobile = route.name === 'mobile' ? findMobile(route.id) : undefined;
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
  useEffect(() => {
    document.title =
      (entry?.name ??
        (isHome
          ? '모듈'
          : isWidgets
            ? '위젯'
            : layout
            ? layout.title
            : mobile
              ? `${mobile.title} · 모바일`
              : route.name === 'docs'
                ? '시작하기'
                : '컴포넌트')) + ' — NEOWAVE ui/ux';
    menu.current?.close();
  }, [route.name, entry, isHome, isWidgets, layout, mobile]);
  return (
    <>
      <a
        href="#main-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        본문으로 건너뛰기
      </a>
      <div className="shell-backdrop" aria-hidden="true" />
      <header className="site-header is-fluid">
        <div className="header-inner">
          <button
            className="icon-button mobile-menu"
            aria-label="메뉴 열기"
            onClick={() => menu.current?.showModal()}
          >
            <Glyph name="menu" size={20} />
          </button>
          <a href={homeHref} className="brand" aria-label="NEOWAVE ui/ux 홈">
            <BrandLogo />
          </a>
          <nav className="top-nav" aria-label="주요 메뉴">
            <a href={docsHref} aria-current={route.name === 'docs' ? 'page' : undefined}>
              <NavPill on={route.name === 'docs'} />
              문서
            </a>
            <a
              href={catalogHref}
              aria-current={route.name === 'catalog' || route.name === 'detail' ? 'page' : undefined}
            >
              <NavPill on={route.name === 'catalog' || route.name === 'detail'} />
              컴포넌트
            </a>
            <a href={widgetsHref} aria-current={isWidgets ? 'page' : undefined}>
              <NavPill on={isWidgets} />
              위젯
            </a>
            <a href={modulesHref} aria-current={isHome ? 'page' : undefined}>
              <NavPill on={isHome} />
              모듈
            </a>
            <a href={layoutHref} aria-current={isLayout ? 'page' : undefined}>
              <NavPill on={isLayout} />
              레이아웃
            </a>
            <a href={mobileHref} aria-current={isMobile ? 'page' : undefined}>
              <NavPill on={isMobile} />
              모바일
            </a>
          </nav>
          <div className="header-actions">
            <button className="search-trigger" aria-label="컴포넌트 검색" onClick={() => setSearchOpen(true)}>
              <Glyph name="search" />
              <span>컴포넌트 검색...</span>
              <kbd>Ctrl K</kbd>
            </button>
            <span className="header-divider" />
            <button
              className="icon-button theme-toggle"
              aria-label="테마"
              aria-haspopup="dialog"
              aria-expanded={themeOpen}
              onClick={() => setThemeOpen(true)}
            >
              <Glyph name="palette" size={19} />
            </button>
            <button
              className="icon-button theme-toggle"
              aria-label={dark ? '라이트 모드로 전환' : '다크 모드로 전환'}
              onClick={(event) => {
                // Circle wipe from the toggle (pointer position, or the button centre for keyboard).
                const rect = event.currentTarget.getBoundingClientRect();
                const x = event.clientX || rect.left + rect.width / 2;
                const y = event.clientY || rect.top + rect.height / 2;
                const root = document.documentElement;
                root.style.setProperty('--wipe-x', `${x}px`);
                root.style.setProperty('--wipe-y', `${y}px`);
                withViewTransition(() => setAppearance({ mode: dark ? 'light' : 'dark' }), 'vt-theme');
              }}
            >
              <Glyph name={dark ? 'moon' : 'sun'} size={19} />
            </button>
            {accessGated && (
              <button className="icon-button theme-toggle" aria-label="로그아웃" onClick={signOutOfGallery}>
                <Icon name="log-out" size={18} />
              </button>
            )}
            <a href={docsHref} className="ui-button primary header-start">
              시작하기
              <Glyph name="right" size={14} />
            </a>
          </div>
        </div>
      </header>
      <div className={'site-container docs-layout docs-fluid' + (isLayout || isMobile ? ' layout-workspace' : '')}>
        <aside className="desktop-sidebar">
          <Sidebar
            entries={registry}
            activeId={entry?.id}
            docs={route.name === 'docs'}
            page={isHome ? 'home' : isWidgets ? 'widgets' : isLayout ? 'layout' : isMobile ? 'mobile' : undefined}
            activeLayoutId={route.name === 'layout' && route.id ? layout?.pageId : undefined}
            activeMobileId={mobile?.pageId}
            moduleCategory={moduleCategory}
            onModuleCategoryChange={setModuleCategory}
          />
        </aside>
        <main id="main-content" tabIndex={-1} className={isLayout || isMobile || isHome || isWidgets ? 'module-main' : 'docs-main'}>
          {isHome ? (
            <Modules category={moduleCategory} onCategoryChange={setModuleCategory} />
          ) : isWidgets ? (
            <Widgets />
          ) : isLayout ? (
            <Layout layoutId={layout?.pageId} />
          ) : isMobile ? (
            <Mobile screenId={mobile?.pageId} />
          ) : route.name === 'docs' ? (
            <Guide />
          ) : route.name === 'catalog' ? (
            <Catalog />
          ) : entry ? (
            <Detail key={entry.id} entry={entry} />
          ) : (
            <div className="empty-state">
              <Glyph name="search" size={28} />
              <h1>컴포넌트를 찾을 수 없습니다</h1>
              <a className="ui-button" href={catalogHref}>
                전체 컴포넌트 보기
              </a>
            </div>
          )}
        </main>
      </div>
      <footer className="site-footer is-fluid">
        <div>
          <a href={homeHref} className="footer-brand">
            <BrandLogo />
          </a>
          <p>좋은 인터페이스를 만드는 작은 단위들.</p>
          <span>Built with NEOWAVE · React & TypeScript</span>
        </div>
      </footer>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ThemePanel open={themeOpen} onClose={() => setThemeOpen(false)} />
      <dialog
        ref={menu}
        className="mobile-dialog"
        aria-label="탐색 메뉴"
        onClick={(event) => {
          if (event.target === menu.current) menu.current?.close();
        }}
      >
        <div className="mobile-dialog-heading">
          <a href={homeHref} className="brand" onClick={() => menu.current?.close()}>
            <BrandLogo />
          </a>
          <button className="icon-button" aria-label="메뉴 닫기" onClick={() => menu.current?.close()}>
            <Glyph name="close" />
          </button>
        </div>
        <Sidebar
          entries={registry}
          activeId={entry?.id}
          docs={route.name === 'docs'}
          page={isHome ? 'home' : isWidgets ? 'widgets' : isLayout ? 'layout' : isMobile ? 'mobile' : undefined}
          activeLayoutId={route.name === 'layout' && route.id ? layout?.pageId : undefined}
          activeMobileId={mobile?.pageId}
          moduleCategory={moduleCategory}
          onModuleCategoryChange={setModuleCategory}
          onNavigate={() => menu.current?.close()}
          primaryLinks
        />
      </dialog>
    </>
  );
}
