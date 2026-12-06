import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Button,
  Dock,
  EmptyState,
  Icon,
  cx,
  observeTheme,
  readAppearance,
  resolveMode,
  type DockItem,
  type IconName,
} from '@neowave/core';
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
  /** 아래 막대 위 가장자리에 폭 끝까지 붙는 얇은 것 — 미니 플레이어의 재생 막대 같은 진행 표시(Progress size="xs") */
  bottomBarEdge?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function MobileApp({ appBar, tabBar, tabBarLabel = '주요 메뉴', fab, bottomBar, bottomBarEdge, className, children }: MobileAppProps) {
  return (
    <div
      className={cx('mb-app', tabBar && 'mb-app--tabbed', bottomBar && 'mb-app--bottom-bar', className)}
    >
      {appBar}
      <main className="mb-app-body">{children}</main>
      {fab && <div className="mb-app-fab">{fab}</div>}
      {bottomBar && (
        <div className="mb-app-bottom-bar">
          {bottomBarEdge && <div className="mb-app-bottom-bar-edge">{bottomBarEdge}</div>}
          {bottomBar}
        </div>
      )}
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

/* ---- 본문 구성: 카드 묶음 ------------------------------------------------
 * 휴대폰 화면은 좁아서 내용을 상자로 묶어야 정리돼 보인다. 바탕은 --nw-canvas-grouped(카드보다 한 단계 어둡다),
 * 내용은 구역마다 카드 상자 하나. 화면 CSS로 여백 · 상자를 따로 짜지 말고 이 조각을 쓴다.
 *
 *   <MobileBody>
 *     <MobileSection emphasis>…대표 숫자(잔액 · 오늘 기록) 하나…</MobileSection>
 *     <MobileSection title="바로가기"><MobileTiles items={…} /></MobileSection>
 *     <MobileSection title="최근 거래" action={{ label: '전체 보기', onClick }} box="flush"><List variant="plain" items={…} /></MobileSection>
 *     <MobileSection title="추천" box="none"><Carousel … /></MobileSection>
 *   </MobileBody>
 */

/** 본문 — 좌우 16px, 구역 사이 24px. 화면마다 바깥 여백을 따로 정하지 않는다 */
export function MobileBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('mb-body', className)}>{children}</div>;
}

export interface MobileSectionAction {
  label: string;
  onClick?: () => void;
  href?: string;
  /** 글자 뒤 아이콘. 다른 화면으로 가지 않는 동작(모두 읽음 · 편집)은 false @default 'chevron-right' */
  icon?: IconName | false;
}

export interface MobileSectionProps {
  /** 상자 위 제목(h2) */
  title?: ReactNode;
  /** 제목 아래 한 줄 */
  description?: ReactNode;
  /** 제목 오른쪽 작은 링크 버튼(전체 보기 · 편집) */
  action?: MobileSectionAction;
  /**
   * card: 카드 상자 + 안쪽 여백(기본) · flush: 상자만, 여백 없이(목록 — List variant="plain", 표) ·
   * none: 상자 없이(가로 선반 · 카드 격자처럼 안쪽이 이미 카드인 것)
   * @default 'card'
   */
  box?: 'card' | 'flush' | 'none';
  /** 제목이 없을 때 구역 이름(낭독기). 제목도 이것도 없으면 구역이 아닌 묶음(div)으로 그린다 */
  'aria-label'?: string;
  /** 강조 상자 — 화면의 대표 숫자 하나에만. 페이지와 반대 모드(라이트에선 어두운 상자, 다크에선 밝은 상자) */
  emphasis?: boolean;
  className?: string;
  boxClassName?: string;
  children: ReactNode;
}

/** 지금 페이지와 반대 모드 — 강조 상자가 data-nw-mode로 쓴다. 테마가 바뀌면 따라간다 */
function useInverseMode(enabled: boolean): 'light' | 'dark' {
  const read = (): 'light' | 'dark' => (resolveMode(readAppearance().mode) === 'dark' ? 'light' : 'dark');
  const [mode, setMode] = useState(read);
  useEffect(() => {
    if (!enabled) return;
    setMode(read());
    return observeTheme(document.documentElement, () => setMode(read()));
  }, [enabled]);
  return mode;
}

/** 구역 하나 — 위에 제목(+ 오른쪽 작은 링크), 아래 카드 상자 */
export function MobileSection({
  title,
  description,
  action,
  box = 'card',
  emphasis = false,
  className,
  boxClassName,
  children,
  'aria-label': ariaLabel,
}: MobileSectionProps) {
  const id = useId();
  const inverse = useInverseMode(emphasis);
  const Tag = title || ariaLabel ? 'section' : 'div';
  const actionIcon = action?.icon === undefined ? 'chevron-right' : action.icon;
  return (
    <Tag className={cx('mb-section', className)} aria-labelledby={title ? `${id}-title` : undefined} aria-label={title ? undefined : ariaLabel}>
      {(title || action) && (
        <div className="mb-section-head">
          <div className="mb-section-heading">
            {title && (
              <h2 id={`${id}-title`} className="mb-section-title">
                {title}
              </h2>
            )}
            {description && <p className="mb-section-description">{description}</p>}
          </div>
          {action && (
            <Button
              variant="ghost"
              size="sm"
              className="mb-section-action"
              rightIcon={actionIcon ? <Icon name={actionIcon} size={14} /> : undefined}
              {...(action.href ? { as: 'a' as const, href: action.href } : {})}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )}
        </div>
      )}
      <div
        className={cx('mb-section-box', boxClassName)}
        data-box={box}
        data-emphasis={emphasis || undefined}
        data-nw-mode={emphasis ? inverse : undefined}
      >
        {children}
      </div>
    </Tag>
  );
}

export interface MobileTile {
  id: string;
  label: string;
  icon: IconName;
  onClick?: () => void;
  href?: string;
  /** 눌렀을 때 읽는 이름(기본 label) */
  ariaLabel?: string;
}

/** 아이콘 바로가기 묶음(송금 · 받기 · 내역, 분류 타일) — 둥근 아이콘 칸 + 아래 글자, 한 줄에 columns개 */
export function MobileTiles({ items, columns = 4, label, className }: { items: MobileTile[]; columns?: number; label?: string; className?: string }) {
  return (
    <ul className={cx('mb-tiles', className)} style={{ '--mb-tiles': columns } as CSSProperties} aria-label={label}>
      {items.map((item) => {
        const inner = (
          <>
            <span className="mb-tile-icon" aria-hidden="true">
              <Icon name={item.icon} size={22} />
            </span>
            <span className="mb-tile-label">{item.label}</span>
          </>
        );
        return (
          <li key={item.id}>
            {item.href ? (
              <a className="mb-tile" href={item.href} aria-label={item.ariaLabel} onClick={item.onClick}>
                {inner}
              </a>
            ) : (
              <button type="button" className="mb-tile" aria-label={item.ariaLabel} onClick={item.onClick}>
                {inner}
              </button>
            )}
          </li>
        );
      })}
    </ul>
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
