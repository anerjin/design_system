import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Dock, EmptyState, Icon, cx, type DockItem } from '@neowave/core';
import './mobile-app.css';

/**
 * 모바일 화면 공용 틀. 화면 하나 = 문서 하나(휴대폰 틀 안의 iframe, 또는 휴대폰 브라우저 그대로).
 * 본문은 문서가 스크롤한다 — 안쪽 스크롤 상자를 만들지 않는다. 위 머리(appBar)는 sticky,
 * 아래 탭바(tabBar → core Dock)는 fixed이고, 틀이 본문 아래에 탭바만큼 여백을 둔다.
 */
export interface MobileAppProps {
  /** 위에 붙는 머리 — core AppBar */
  appBar?: ReactNode;
  /** 아래 탭바 항목(core Dock). 없으면 탭바 없음 */
  tabBar?: DockItem[];
  /** 탭바 이름 */
  tabBarLabel?: string;
  /** 오른쪽 아래 떠 있는 버튼(core Fab). 탭바가 있으면 그 위에 뜬다 */
  fab?: ReactNode;
  /** 본문 아래에 붙는 막대(구매 버튼, 입력창 …). 탭바 대신 쓰는 화면 하단 고정 영역 */
  bottomBar?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function MobileApp({ appBar, tabBar, tabBarLabel = '주요 메뉴', fab, bottomBar, className, children }: MobileAppProps) {
  return (
    <div
      className={cx('mb-app', tabBar && 'mb-app--tabbed', bottomBar && 'mb-app--bottom-bar', className)}
    >
      {appBar}
      <main className="mb-app-body">{children}</main>
      {fab && <div className="mb-app-fab">{fab}</div>}
      {bottomBar && <div className="mb-app-bottom-bar">{bottomBar}</div>}
      {tabBar && (
        <nav aria-label={tabBarLabel}>
          <Dock items={tabBar} />
        </nav>
      )}
    </div>
  );
}

export type StackDirection = 'push' | 'pop' | 'none';

/**
 * 화면 안 이동(목록 → 상세 → 뒤로). push한 페이지는 오른쪽에서 들어오고, pop은 앞 페이지로 즉시 돌아간다.
 * 페이지마다 스크롤 위치를 기억했다가 돌아오면 되살린다. Escape는 한 단계 뒤로(열린 dialog·입력 중 제외).
 *
 * ```tsx
 * const stack = useMobileStack<Page>({ kind: 'list' });
 * <MobilePage stack={stack}>{stack.top.kind === 'list' ? <List onOpen={(id) => stack.push({ kind: 'detail', id })} /> : …}</MobilePage>
 * ```
 */
export function useMobileStack<T>(root: T) {
  const [pages, setPages] = useState<T[]>([root]);
  const [direction, setDirection] = useState<StackDirection>('none');
  const scrolls = useRef<number[]>([]);
  const restore = useRef<number | null>(null);

  const push = useCallback((page: T) => {
    scrolls.current.push(window.scrollY);
    restore.current = 0;
    setDirection('push');
    setPages((current) => [...current, page]);
  }, []);
  const pop = useCallback(() => {
    setPages((current) => {
      if (current.length < 2) return current;
      restore.current = scrolls.current.pop() ?? 0;
      return current.slice(0, -1);
    });
    setDirection('pop');
  }, []);
  /** 맨 앞으로(탭 전환 등). 새 뿌리를 주면 그것으로 바꾼다 */
  const reset = useCallback((page?: T) => {
    scrolls.current = [];
    restore.current = 0;
    setDirection('none');
    setPages((current) => [page ?? current[0]]);
  }, []);
  /** 맨 위 페이지를 바꾼다(같은 단계에서 다른 상세로) */
  const replace = useCallback((page: T) => {
    setDirection('none');
    setPages((current) => [...current.slice(0, -1), page]);
  }, []);

  useLayoutEffect(() => {
    if (restore.current === null) return;
    window.scrollTo({ top: restore.current });
    restore.current = null;
  }, [pages]);

  const depth = pages.length;
  useEffect(() => {
    if (depth < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('dialog[open], input, textarea, select, [contenteditable="true"]')) return;
      pop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [depth, pop]);

  return { top: pages[pages.length - 1], pages, depth, direction, push, pop, reset, replace };
}

export type MobileStack<T> = ReturnType<typeof useMobileStack<T>>;

/** 스택의 맨 위 페이지를 감싸 들어오는 움직임을 준다. 단계가 바뀔 때마다 새로 그린다. */
export function MobilePage<T>({ stack, className, children }: { stack: MobileStack<T>; className?: string; children: ReactNode }) {
  return (
    <div key={stack.depth} className={cx('mb-page', className)} data-direction={stack.direction}>
      {children}
    </div>
  );
}

/** 아직 만들지 않은 화면 */
export function MobilePlaceholder({ title }: { title: string }) {
  return (
    <MobileApp>
      <div className="mb-placeholder">
        <EmptyState
          icon={<Icon name="smartphone" size={28} />}
          title={title}
          description="이 화면은 만드는 중입니다."
        />
      </div>
    </MobileApp>
  );
}
