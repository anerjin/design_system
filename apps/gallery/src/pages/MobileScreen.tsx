import { Component, Suspense, useEffect, type ReactNode } from 'react';
import { EmptyState, Loading, applyAppearance, observeTheme, readAppearance } from '@neowave/core';
import { findMobile } from '../mobile/catalog';
import { mobileScreens } from '../mobile/screens';
import '../mobile/mobile-app.css';

class ScreenBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="mb-placeholder">
        <EmptyState color="error" title="화면을 표시할 수 없습니다" description="다시 불러와 주세요." />
      </div>
    ) : (
      this.props.children
    );
  }
}

/**
 * 틀 없는 모바일 화면 `#/mobile-screen/NW-MB-…` — 갤러리 휴대폰 틀의 iframe 안, 또는 휴대폰 브라우저 전체 화면.
 * iframe 안이면 갤러리(부모)의 스타일 · 모드 · 브랜드를 따라가고 저장소는 건드리지 않는다.
 */
export function MobileScreen() {
  const pageId = /^#\/mobile-screen\/([\w-]+)/.exec(window.location.hash)?.[1];
  const entry = findMobile(pageId);
  const Screen = mobileScreens[entry.id];
  useEffect(() => {
    document.body.classList.add('mb-screen-body');
    document.title = `${entry.title} — NEOWAVE 모바일`;
    const shell = window.parent !== window ? window.parent.document.documentElement : null;
    if (!shell) return;
    const sync = () => applyAppearance(readAppearance(shell), { storageKey: null });
    sync();
    return observeTheme(shell, sync);
  }, [entry]);
  return (
    <ScreenBoundary>
      <Suspense
        fallback={
          <div className="mb-placeholder">
            <Loading label="화면을 불러오는 중…" />
          </div>
        }
      >
        <Screen />
      </Suspense>
    </ScreenBoundary>
  );
}
