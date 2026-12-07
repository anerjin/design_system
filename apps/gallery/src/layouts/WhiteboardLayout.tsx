import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  Avatar,
  AvatarGroup,
  Button,
  Dropdown,
  EmptyState,
  Icon,
  Input,
  Modal,
  ShortcutList,
  Tooltip,
  TooltipShortcut,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { downloadFile } from '../shared/download';
import { newId } from '../shared/ids';
import { isTypingTarget } from '../shared/keyboard';
import { useElementSize, useElementWidth } from '../shared/size';
import { WhiteboardCanvas, itemDomId } from './whiteboard-canvas';
import { WhiteboardLayers, WhiteboardSelectionBar, WhiteboardToolbar, WhiteboardZoom } from './whiteboard-panels';
import {
  GRID,
  KIND,
  TOOLS,
  addItems,
  addLink,
  bounds,
  bringToFront,
  commit,
  duplicate,
  fitView,
  moveItems,
  patchItems,
  redo,
  removeItems,
  revealView,
  sampleBoard,
  snap,
  toWorld,
  zoomAt,
  type Board,
  type BoardItem,
  type History,
  type ShapeKind,
  type Tone,
  type Tool,
  type View,
  undo,
} from './whiteboard-model';
import './whiteboard.css';

/**
 * NW-L-WHITEBOARD — 도구 · 작업 공간. 무한 캔버스 화이트보드.
 * 포스트잇 · 글상자 · 사각형 · 원 · 마름모를 놓고, 끌어 옮기고(격자 8px), 크기를 바꾸고, 화살표로 잇고, 두 번 눌러 글을 쓴다.
 * 범위 선택 · Shift 추가 선택 · 색(회색 톤) · 복제 · 맨 앞으로 · 지우기, 되돌리기/다시 하기(100단계).
 * 화면 이동(손 도구 · 스페이스 + 끌기 · 휠) · 확대/축소(Ctrl + 휠 · + − 0 · 모두 보기).
 * 키보드만으로: Tab으로 개체, 화살표로 옮기기, Enter로 글, Delete로 지우기, 도구 버튼을 Enter로 누르면 가운데에 놓기.
 * 개체 목록(옆 칸)이 같은 보드를 글 목록으로 보여 준다. 함께 보는 사람 커서는 장식. 데이터는 메모리에만.
 */

const PEOPLE = ['김서준', '강지유', '이도윤'];

const SHORTCUTS = [
  {
    title: '도구',
    items: [
      ...TOOLS.map((item) => ({ label: item.label, keys: [[item.key]] })),
      { label: '누르고 끌면 화면 이동', keys: [['Space']] },
    ],
  },
  {
    title: '고른 것',
    items: [
      { label: '옮기기(Shift: 5칸)', keys: [['←'], ['→'], ['↑'], ['↓']] },
      { label: '글 고치기', keys: [['Enter'], ['F2']] },
      { label: '지우기', keys: [['Delete'], ['Backspace']] },
      { label: '복제', keys: [['Ctrl', 'D']] },
      { label: '모두 고르기', keys: [['Ctrl', 'A']] },
      { label: '고르기 풀기 · 선택 도구로', keys: [['Esc']] },
    ],
  },
  {
    title: '보기 · 기록',
    items: [
      { label: '확대 · 축소', keys: [['+'], ['−']] },
      { label: '100%로', keys: [['0']] },
      { label: '모두 보기', keys: [['Shift', '1']] },
      { label: '되돌리기', keys: [['Ctrl', 'Z']] },
      { label: '다시 하기', keys: [['Ctrl', 'Shift', 'Z'], ['Ctrl', 'Y']] },
      { label: '단축키', keys: [['?']] },
    ],
  },
];

export function WhiteboardLayout() {
  const uid = useId();
  const [history, setHistory] = useState<History>(() => ({ past: [], present: sampleBoard(), future: [] }));
  const board = history.present;
  const [selectedRaw, setSelected] = useState<string[]>([]);
  const [tool, setToolState] = useState<Tool>('select');
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [editing, setEditing] = useState<string | null>(null);
  const [spaceDown, setSpaceDown] = useState(false);
  const [title, setTitle] = useState('가입 흐름 기획');
  const [help, setHelp] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(rootRef);
  const narrow = width <= 720;
  const [layersOpen, setLayersOpen] = useState<boolean | null>(null);
  const showLayers = layersOpen ?? !narrow;
  const size = useElementSize(viewportRef, { width: 0, height: 0 });
  const fitted = useRef(false);

  /** 되돌리기로 사라진 개체는 고른 것에서 뺀다 */
  const selected = selectedRaw.filter((id) => board.items.some((item) => item.id === id));
  const selectedItems = board.items.filter((item) => selected.includes(item.id));

  useEffect(() => {
    if (fitted.current || size.width <= 0) return;
    fitted.current = true;
    setView(fitView(bounds(board.items), size.width, size.height));
  }, [size.width, size.height, board.items]);

  /* 창을 벗어나면 스페이스 끌기를 푼다 */
  useEffect(() => {
    const release = () => setSpaceDown(false);
    window.addEventListener('blur', release);
    return () => window.removeEventListener('blur', release);
  }, []);

  const onCommit = useCallback(
    (next: Board, message?: string) => {
      setHistory((current) => commit(current, next));
      if (message) announce(message);
    },
    [announce],
  );

  const setTool = (next: Tool) => {
    setToolState(next);
    if (next !== tool) announce(`${TOOLS.find((item) => item.tool === next)?.label} 도구`);
  };

  const focusItem = (id: string) =>
    requestAnimationFrame(() => document.getElementById(itemDomId(uid, id))?.focus({ preventScroll: true }));
  const focusCanvas = () => requestAnimationFrame(() => viewportRef.current?.focus({ preventScroll: true }));

  /* ---- 바꾸기 ------------------------------------------------------------ */
  const remove = (ids: string[]) => {
    if (!ids.length) return;
    onCommit(removeItems(board, ids), `${ids.length}개를 지웠어요. Ctrl+Z로 되돌릴 수 있어요.`);
    setSelected([]);
    setEditing(null);
    focusCanvas();
  };

  const copy = (ids: string[]) => {
    if (!ids.length) return;
    const result = duplicate(board, ids, newId);
    onCommit(result.board, `${ids.length}개를 복제했어요.`);
    setSelected(result.ids);
    focusItem(result.ids[0]);
  };

  const front = (ids: string[]) => onCommit(bringToFront(board, ids), '맨 앞으로 옮겼어요.');
  const recolor = (ids: string[], tone: Tone) => onCommit(patchItems(board, ids, () => ({ tone })), '색을 바꿨어요.');
  const linkPair = () => {
    if (selected.length !== 2) return;
    const next = addLink(board, { id: newId('link'), from: selected[0], to: selected[1] });
    onCommit(next, next === board ? '이미 이어져 있어요.' : '화살표로 이었어요.');
  };
  const nudge = (ids: string[], dx: number, dy: number) => {
    if (!ids.length) return;
    onCommit(moveItems(board, ids, dx, dy));
  };

  /** 화면 가운데에 놓기 — 키보드로 도형 도구를 누르거나 빈 보드에서 */
  const place = (shape: ShapeKind) => {
    const center = toWorld(view, size.width / 2, size.height / 2);
    const [w, h] = KIND[shape].size;
    const offset = (board.items.length % 5) * GRID * 2;
    const item: BoardItem = {
      id: newId('item'),
      kind: shape,
      x: snap(center.x - w / 2 + offset),
      y: snap(center.y - h / 2 + offset),
      w,
      h,
      text: '',
      tone: KIND[shape].tone,
    };
    onCommit(addItems(board, [item]), `화면 가운데에 ${KIND[shape].label}을 놓았어요.`);
    setSelected([item.id]);
    setToolState('select');
    setEditing(item.id);
  };

  const zoomBy = (factor: number) => {
    const next = zoomAt(view, view.zoom * factor, size.width / 2, size.height / 2);
    setView(next);
    announce(`${Math.round(next.zoom * 100)}%`);
  };
  const zoomReset = () => {
    setView(zoomAt(view, 1, size.width / 2, size.height / 2));
    announce('100%');
  };
  const fit = () => {
    const next = fitView(bounds(board.items), size.width, size.height);
    setView(next);
    announce(`모두 보기 — ${Math.round(next.zoom * 100)}%`);
  };

  const pick = (id: string) => {
    const item = board.items.find((entry) => entry.id === id);
    if (!item) return;
    setSelected([id]);
    // 좁을 때 목록은 캔버스를 덮으므로 닫고 개체를 보여 준다
    if (narrow) setLayersOpen(false);
    setView((current) => revealView(current, item, size.width, size.height));
    focusItem(id);
  };

  const doUndo = () => {
    if (!history.past.length) return;
    setHistory(undo);
    setEditing(null);
    announce('되돌렸어요.');
  };
  const doRedo = () => {
    if (!history.future.length) return;
    setHistory(redo);
    setEditing(null);
    announce('다시 했어요.');
  };

  /* ---- 키보드 ------------------------------------------------------------ */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (isTypingTarget(event.target)) return;
    const target = event.target as HTMLElement;
    const inCanvas = Boolean(viewportRef.current?.contains(target));
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (mod && key === 'z') {
      event.preventDefault();
      if (event.shiftKey) doRedo();
      else doUndo();
      return;
    }
    if (mod && key === 'y') {
      event.preventDefault();
      doRedo();
      return;
    }
    if (mod && key === 'd') {
      if (!selected.length) return;
      event.preventDefault();
      copy(selected);
      return;
    }
    if (mod && key === 'a' && inCanvas) {
      event.preventDefault();
      setSelected(board.items.map((item) => item.id));
      announce(`${board.items.length}개를 모두 골랐어요.`);
      return;
    }
    if (mod || event.altKey) return;

    if (event.key === ' ' && inCanvas) {
      event.preventDefault();
      setSpaceDown(true);
      return;
    }
    if (event.key === '?') {
      event.preventDefault();
      setHelp(true);
      return;
    }
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(1.25);
      return;
    }
    if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(1 / 1.25);
      return;
    }
    if (event.shiftKey && (event.code === 'Digit1' || event.key === '!')) {
      event.preventDefault();
      fit();
      return;
    }
    if (event.key === '0') {
      event.preventDefault();
      zoomReset();
      return;
    }
    const toolKey = TOOLS.find((item) => item.key.toLowerCase() === key);
    if (toolKey && !event.shiftKey) {
      event.preventDefault();
      setTool(toolKey.tool);
      return;
    }
    if (!inCanvas) return;

    /** 포커스가 고르지 않은 개체에 있으면 그 개체가 대상(포커스와 선택이 어긋나도 보이는 것을 움직인다) */
    const focused = target.dataset.item;
    const targets = focused && !selected.includes(focused) ? [focused] : selected;
    if (targets !== selected) setSelected(targets);
    const step = event.shiftKey ? GRID * 5 : GRID;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (arrows[event.key] && targets.length) {
      event.preventDefault();
      nudge(targets, ...arrows[event.key]);
      return;
    }
    if (event.key === 'Escape') {
      if (tool !== 'select') setTool('select');
      else if (selected.length) {
        setSelected([]);
        announce('고르기를 풀었어요.');
        focusCanvas();
      }
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove(targets);
      return;
    }
    if ((event.key === 'Enter' || event.key === 'F2') && target.dataset.item) {
      event.preventDefault();
      setEditing(target.dataset.item);
    }
  };

  const onKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === ' ') setSpaceDown(false);
  };

  /* ---- 선택 막대 자리 ----------------------------------------------------- */
  const box = bounds(selectedItems);
  const bar =
    box && !editing && size.width > 0
      ? (() => {
          const x = Math.min(size.width - 150, Math.max(150, (box.x + box.w / 2) * view.zoom + view.x));
          const top = box.y * view.zoom + view.y;
          const below = top < 64;
          return { x, y: below ? (box.y + box.h) * view.zoom + view.y + 12 : top - 12, below };
        })()
      : null;
  const barVisible = bar && bar.y > -40 && bar.y < size.height + 40;

  const hintId = `${uid}-hint`;
  const layersId = `${uid}-layers`;

  return (
    <div
      ref={rootRef}
      className="whiteboard"
      data-narrow={narrow ? '' : undefined}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
    >
      <header className="whiteboard-bar">
        <div className="whiteboard-name">
          <Icon name="sticky-note" size={18} />
          <Input
            size="sm"
            className="whiteboard-name-input"
            aria-label="보드 이름"
            value={title}
            maxLength={40}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="whiteboard-bar-group">
          <Tooltip placement="bottom" content={<TooltipShortcut label="되돌리기" keys={['Ctrl', 'Z']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="되돌리기" aria-keyshortcuts="Control+Z" disabled={!history.past.length} onClick={doUndo}>
              <Icon name="undo-2" size={16} />
            </Button>
          </Tooltip>
          <Tooltip placement="bottom" content={<TooltipShortcut label="다시 하기" keys={['Ctrl', 'Shift', 'Z']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="다시 하기" aria-keyshortcuts="Control+Shift+Z" disabled={!history.future.length} onClick={doRedo}>
              <Icon name="redo-2" size={16} />
            </Button>
          </Tooltip>
        </div>
        <div className="whiteboard-bar-end">
          <AvatarGroup size="xs" max={3} className="whiteboard-people" aria-label={`함께 보는 사람 ${PEOPLE.length}명`}>
            {PEOPLE.map((name) => (
              <Avatar key={name} initials={name.slice(1, 2)} />
            ))}
          </AvatarGroup>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Icon name="link" size={15} />}
            className="whiteboard-share"
            onClick={() => copyWithToast(window.location.href, { ok: '보드 링크를 복사했어요.' })}
          >
            <span className="whiteboard-share-label">링크 복사</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            shape="square"
            pressed={showLayers}
            aria-label="개체 목록"
            aria-controls={showLayers ? layersId : undefined}
            onClick={() => setLayersOpen(!showLayers)}
          >
            <Icon name="layers" size={16} />
          </Button>
          <Dropdown
            align="end"
            size="sm"
            items={[
              {
                key: 'export',
                label: 'JSON으로 내보내기',
                icon: <Icon name="download" size={15} />,
                onClick: () => downloadFile('whiteboard.json', JSON.stringify({ title, ...board }, null, 2), 'application/json'),
              },
              { key: 'sample', label: '예시 보드 다시 불러오기', icon: <Icon name="refresh-cw" size={15} />, onClick: () => onCommit(sampleBoard(), '예시 보드를 불러왔어요.') },
              { key: 'div', type: 'divider' },
              { key: 'clear', label: '보드 비우기', icon: <Icon name="trash-2" size={15} />, disabled: !board.items.length, onClick: () => setClearing(true) },
            ]}
            trigger={
              <Button as="div" role="button" tabIndex={0} size="sm" variant="ghost" shape="square" aria-label="보드 메뉴">
                <Icon name="ellipsis" size={16} />
              </Button>
            }
          />
          <Tooltip placement="bottom" content={<TooltipShortcut label="단축키" keys={['?']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="단축키 보기" aria-keyshortcuts="?" onClick={() => setHelp(true)}>
              <Icon name="circle-help" size={16} />
            </Button>
          </Tooltip>
        </div>
      </header>

      <div className="whiteboard-body">
        <div className="whiteboard-stage">
          <WhiteboardCanvas
            board={board}
            view={view}
            onView={setView}
            tool={tool}
            onTool={setTool}
            selected={selected}
            onSelect={setSelected}
            editing={editing}
            onEdit={setEditing}
            onCommit={onCommit}
            spaceDown={spaceDown}
            viewportRef={viewportRef}
            idPrefix={uid}
            hintId={hintId}
          >
            {bar && barVisible && (
              <div className="whiteboard-selection-anchor" data-below={bar.below ? '' : undefined}>
                <WhiteboardSelectionBar
                  items={selectedItems}
                  position={bar}
                  onTone={(tone) => recolor(selected, tone)}
                  onLink={linkPair}
                  onDuplicate={() => copy(selected)}
                  onFront={() => front(selected)}
                  onDelete={() => remove(selected)}
                />
              </div>
            )}
            {!board.items.length && (
              <div className="whiteboard-empty" data-ui>
                <EmptyState
                  variant="card"
                  size="sm"
                  icon={<Icon name="sticky-note" />}
                  title="빈 보드예요"
                  description="포스트잇(N)이나 도형을 놓아 생각을 펼쳐 보세요. 지운 것은 Ctrl+Z로 되돌릴 수 있어요."
                  actions={
                    <>
                      <Button size="sm" color="primary" leftIcon={<Icon name="sticky-note" size={15} />} onClick={() => place('sticky')}>
                        포스트잇 놓기
                      </Button>
                      <Button size="sm" variant="surface" onClick={() => onCommit(sampleBoard(), '예시 보드를 불러왔어요.')}>
                        예시 보드
                      </Button>
                    </>
                  }
                />
              </div>
            )}
          </WhiteboardCanvas>

          <WhiteboardToolbar tool={tool} onTool={setTool} onPlace={place} />
          <WhiteboardZoom zoom={view.zoom} onZoom={zoomBy} onReset={zoomReset} onFit={fit} />
          <p className="whiteboard-status" aria-hidden="true">
            개체 {board.items.length} · 연결 {board.links.length}
            {selected.length ? ` · 고른 것 ${selected.length}` : ''}
          </p>
        </div>

        {showLayers && (
          <aside id={layersId} className="whiteboard-side">
            <WhiteboardLayers items={board.items} selected={selected} onPick={pick} headingId={`${uid}-layers-title`} />
          </aside>
        )}
      </div>

      <p id={hintId} className="nw-sr-only">
        Tab으로 개체 사이를 옮겨 다니고, 화살표로 옮기고, Enter로 글을 고치고, Delete로 지웁니다. 물음표로 단축키 전체를 봅니다.
      </p>

      <Modal open={help} onClose={() => setHelp(false)} size="md" title="화이트보드 단축키">
        <ShortcutList size="sm" groups={SHORTCUTS} />
      </Modal>

      <Modal
        open={clearing}
        onClose={() => setClearing(false)}
        size="sm"
        title="보드를 비울까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setClearing(false)}>
              닫기
            </Button>
            <Button
              color="error"
              onClick={() => {
                onCommit({ items: [], links: [] }, `개체 ${board.items.length}개를 모두 지웠어요. Ctrl+Z로 되돌릴 수 있어요.`);
                setSelected([]);
                setClearing(false);
              }}
            >
              모두 지우기
            </Button>
          </>
        }
      >
        <p className="whiteboard-note">
          개체 {board.items.length}개와 연결선 {board.links.length}개가 모두 지워집니다. 바로 뒤라면 되돌리기(Ctrl+Z)로 살릴 수 있어요.
        </p>
      </Modal>

      <LiveRegion message={announcement} />
    </div>
  );
}
