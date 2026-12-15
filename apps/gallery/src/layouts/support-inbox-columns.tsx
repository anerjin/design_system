import { useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  Card,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  usePanelRef,
  type ResizablePanelGroupProps,
} from '@neowave/core';

/* 상담 받은편지함의 칸 나누기 — 칸마다 카드 하나, 카드 사이의 간격이 폭을 바꾸는 손잡이(core ResizableHandle gap).
 * 한 줄에 다섯 칸을 늘어놓지 않고 "칸 | 나머지"를 겹쳐 쌓는다: 손잡이는 자기 칸의 폭만 바꾸고
 * 남거나 모자라는 폭은 언제나 안쪽 끝의 대화 칸이 받는다.
 *
 * 맞춘 폭은 칸이 px로 기억한다. 라이브러리는 보이는 칸의 조합마다 비율을 기억해서, 창을 좁혔다 넓히면
 * 좁을 때 줄어든 비율로 돌아온다 — 칸이 다시 나타나거나 펼쳐지거나 화면 구성이 바뀌면 여기서 되돌린다. */

/** 카드 사이 간격(px) = ResizableHandle gap의 폭(0.625rem) */
export const GAP = 10;

export interface InboxSplitProps {
  /** 칸 이름 — CSS가 `data-column`으로 고른다 */
  id: string;
  /** 손잡이 이름(화면 낭독기) — "대화 목록 폭 조절" */
  label: string;
  /** 칸의 내용. 없으면(서랍으로 갔으면) 나머지만 보인다 */
  column: ReactNode;
  /** 나머지의 어느 쪽에 놓나 @default 'start' */
  side?: 'start' | 'end';
  /** 처음 폭(px) — 손잡이를 두 번 누르면 이 폭으로 */
  size: number;
  min: number;
  max: number;
  /** 나머지 칸들의 최소 폭(px) */
  restMin: number;
  /** 접었을 때 남는 폭(px). 0이면 손잡이와 간격도 사라진다 @default 0 */
  collapsedSize?: number;
  /** 접힘. 주면 손잡이를 끝까지 끌어도 접힌다 */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * 한 칸 화면 — 칸과 나머지가 번갈아 보인다(CSS의 data-pane). 폭 제한과 손잡이가 없다.
   * 넓은 화면에서 맞춘 폭은 패널 id가 달라 그대로 남는다
   */
  stacked?: boolean;
  /** 화면 구성의 이름. 바뀌면 손잡이로 맞춘 폭(없으면 `size`)으로 되돌린다 */
  arrangement: string;
  children: ReactNode;
}

export function InboxSplit({
  id,
  label,
  column,
  side = 'start',
  size,
  min,
  max,
  restMin,
  collapsedSize = 0,
  collapsed,
  onCollapsedChange,
  stacked = false,
  arrangement,
  children,
}: InboxSplitProps) {
  const panelId = stacked ? `support-inbox-${id}-stacked` : `support-inbox-${id}`;
  const gone = Boolean(collapsed) && collapsedSize === 0;
  const start = side === 'start';

  const group = useRef<HTMLDivElement>(null);
  const panelRef = usePanelRef();
  const saved = useRef<number | null>(null);
  const remember: ResizablePanelGroupProps['onLayoutChanged'] = (layout, { isUserInteraction }) => {
    if (!isUserInteraction || stacked || !group.current) return;
    const width = ((layout[panelId] ?? 0) / 100) * (group.current.offsetWidth - GAP);
    if (width >= min - 1) saved.current = width; // 접힌 폭은 기억하지 않는다
  };

  const shown = column && !stacked ? arrangement : null;
  const last = useRef<string | null>(null);
  useLayoutEffect(() => {
    const changed = shown !== last.current;
    last.current = shown;
    if (shown === null || collapsed) return;
    const restore = () => panelRef.current?.resize(saved.current ?? size);
    // 구성이 바뀐 직후에는 그룹이 패널을 다시 등록하고 새 폭을 재는 중이다. 등록이 끝난 뒤(microtask) 만든
    // ResizeObserver는 라이브러리 것 다음에, 화면을 그리기 전에 불린다 — 그때 되돌려야 px가 맞는다
    if (changed)
      queueMicrotask(() => {
        if (!group.current) return;
        const measured = new ResizeObserver(() => {
          measured.disconnect();
          restore();
          // 겹친 칸은 안쪽이 먼저 불려 바깥 폭이 정해지기 전이다 — 다음 프레임에 한 번 더 맞춘다
          requestAnimationFrame(restore);
        });
        measured.observe(group.current);
      });
    else if (panelRef.current?.isCollapsed()) restore(); // 버튼으로 폈다. 끌어서 편 것은 이미 펴져 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps -- size는 되돌릴 때의 값만 쓴다
  }, [shown, collapsed]);

  const handle = !stacked && <ResizableHandle key="handle" variant="gap" data-handle={id} collapsed={gone} aria-label={label} onDoubleClick={() => (saved.current = null)} />;
  const panel = (
    <ResizablePanel
      key="column"
      panelRef={panelRef}
      id={panelId}
      data-column={id}
      data-gone={gone || undefined}
      // 카드 그림자와 칸 밖으로 열리는 메뉴가 보이게. 접히는 동안에는 안쪽 글이 나오지 않게 자른다
      style={{ overflow: gone ? 'hidden' : 'visible' }}
      defaultSize={stacked ? '50%' : size}
      minSize={stacked ? 0 : min}
      maxSize={stacked ? '100%' : max}
      collapsible={onCollapsedChange !== undefined}
      collapsedSize={collapsedSize}
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      // 한 칸 화면에서는 하나가 늘 감춰져 있다 — px를 지키면 감춘 칸이 전부를 가져간다
      groupResizeBehavior={stacked ? 'preserve-relative-size' : 'preserve-pixel-size'}
    >
      <Card className="support-inbox-card">{column}</Card>
    </ResizablePanel>
  );

  return (
    <ResizablePanelGroup elementRef={group} disabled={stacked} onLayoutChanged={remember} style={{ overflow: 'visible' }}>
      {start && column && panel}
      {start && column && handle}
      <ResizablePanel key="rest" id={`${panelId}-rest`} data-rest={id} style={{ overflow: 'visible' }} minSize={stacked ? 0 : restMin}>
        {children}
      </ResizablePanel>
      {!start && column && handle}
      {!start && column && panel}
    </ResizablePanelGroup>
  );
}
