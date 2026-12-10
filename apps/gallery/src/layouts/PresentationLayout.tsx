import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Button, Drawer, Dropdown, EmptyState, Icon, Modal, ShortcutList, Textarea, Tooltip, TooltipShortcut, ZoomControl } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { fitView, zoomAt, type View } from '../shared/canvas';
import { downloadFile } from '../shared/download';
import { useHistory } from '../shared/history';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { isTypingTarget } from '../shared/keyboard';
import { useElementSize, useElementWidth } from '../shared/size';
import { durationText } from '../shared/time';
import { notify } from '../shared/toast';
import { EditorBar } from './editor-bar';
import { PRESENTATION_ZOOM, PresentationCanvas, elementDomId, textHeight } from './presentation-canvas';
import { sampleDeck } from './presentation-data';
import { PresentationInspector, type InspectorProps } from './presentation-inspector';
import { PresentationInsertBar, PresentationSlides, slideDomId } from './presentation-panels';
import { PresentationShow } from './presentation-show';
import {
  GRID,
  SLIDE,
  STARTER_ROWS,
  addElements,
  alignElements,
  buildTemplate,
  changedSlide,
  chartElement,
  describe,
  distributeElements,
  duplicateSlide,
  freeSpot,
  hasText,
  insertSlide,
  moveSlide,
  pasteElements,
  patchElements,
  patchSlide,
  removeElements,
  removeSlide,
  reorderElements,
  shapeElement,
  shapeInfo,
  showStart,
  shownSlides,
  slideTitle,
  talkSeconds,
  textElement,
  type Deck,
  type ShapeKind,
  type Slide,
  type SlideElement,
  type TemplateId,
  type TextElement,
} from './presentation-model';
import './presentation.css';

/**
 * NW-L-PRESENTATION — 도구 · 편집기. 슬라이드를 만들고 발표까지 하는 화면.
 * 왼쪽 슬라이드 목록(템플릿으로 추가 · 끌어 순서 · 복제 · 숨기기 · 지우기), 가운데 16:9 캔버스(글 · 도형 · 그림 · 차트를 놓고
 * 옮기기 · 크기 · 정렬 안내선 · 여러 개 고르기 · 복사/붙여넣기)와 발표자 메모, 오른쪽 속성(글자 · 색 · 자리 · 순서 · 배경 · 전환).
 * 발표: 청중 보기와 발표자 보기(다음 장 · 메모 · 지난 시간). 되돌리기 100단계, JSON · 메모 내보내기. 데이터는 메모리에만.
 * 1080px 이하에서 속성이 서랍으로, 760px 이하에서 슬라이드 목록이 아래 가로 줄로 간다.
 */

const SHORTCUTS = [
  {
    title: '슬라이드',
    items: [
      { label: '새 슬라이드(본문)', keys: [['N']] },
      { label: '앞 · 다음 슬라이드', keys: [['PageUp'], ['PageDown']] },
      { label: '목록에서 순서 바꾸기', keys: [['Ctrl', '↑'], ['Ctrl', '↓']] },
      { label: '발표 시작', keys: [['P']] },
    ],
  },
  {
    title: '개체',
    items: [
      { label: '글상자 · 사각형 · 원 넣기', keys: [['T'], ['R'], ['O']] },
      { label: '옮기기(Shift: 5칸)', keys: [['←'], ['→'], ['↑'], ['↓']] },
      { label: '글 고치기', keys: [['Enter'], ['F2']] },
      { label: '복사 · 잘라내기 · 붙여넣기', keys: [['Ctrl', 'C'], ['Ctrl', 'X'], ['Ctrl', 'V']] },
      { label: '복제', keys: [['Ctrl', 'D']] },
      { label: '모두 고르기', keys: [['Ctrl', 'A']] },
      { label: '지우기', keys: [['Delete'], ['Backspace']] },
      { label: '고르기 풀기', keys: [['Esc']] },
    ],
  },
  {
    title: '보기 · 기록',
    items: [
      { label: '확대 · 축소', keys: [['+'], ['−']] },
      { label: '100%로', keys: [['0']] },
      { label: '화면에 맞추기', keys: [['Shift', '1']] },
      { label: '누르고 끌면 화면 이동', keys: [['Space']] },
      { label: '되돌리기', keys: [['Ctrl', 'Z']] },
      { label: '다시 하기', keys: [['Ctrl', 'Shift', 'Z'], ['Ctrl', 'Y']] },
      { label: '단축키', keys: [['?']] },
    ],
  },
];

/** 아래 넣기 막대가 슬라이드를 덮지 않게 비우는 높이 */
const BAR_SPACE = 64;
const fitSlide = (width: number, height: number): View =>
  fitView(SLIDE, width, height - BAR_SPACE, { padding: width < 600 ? 16 : 32, max: 1.5, range: PRESENTATION_ZOOM });

export function PresentationLayout() {
  const uid = useId();
  const history = useHistory<Deck>(sampleDeck);
  const deck = history.value;
  const [title, setTitle] = useState('2027 상반기 제품 계획');
  const [currentRaw, setCurrent] = useState(deck.slides[0].id);
  const [selectedRaw, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [spaceDown, setSpaceDown] = useState(false);
  const [notesOpen, setNotesOpen] = useState<boolean | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [show, setShow] = useState<{ start: number; presenter: boolean } | null>(null);
  const [announcement, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const showButton = useRef<HTMLButtonElement>(null);
  /** 잘라내기 · 복사한 개체(이 화면 안에서만) */
  const clipboard = useRef<SlideElement[]>([]);
  /** 사용자가 배율을 바꾸기 전까지는 창 크기를 따라 맞춘다 */
  const autoFit = useRef(true);

  const width = useElementWidth(rootRef);
  const compact = width <= 1080;
  const strip = width <= 760;
  const showNotes = notesOpen ?? !strip;
  const size = useElementSize(viewportRef, { width: 0, height: 0 });

  /** 되돌리기로 사라진 슬라이드 · 개체는 고른 것에서 빠진다 */
  const found = deck.slides.findIndex((item) => item.id === currentRaw);
  /** 보던 장이 사라지면 그 앞 장 — 새 장은 보던 장 바로 뒤에 들어가므로 되돌리면 보던 장으로 온다 */
  const lastIndex = useRef(0);
  useEffect(() => {
    if (found >= 0) lastIndex.current = found;
  }, [found]);
  const index = found >= 0 ? found : Math.min(deck.slides.length - 1, Math.max(0, lastIndex.current - 1));
  const slide = deck.slides[index];
  const current = slide.id;
  const selected = selectedRaw.filter((id) => slide.elements.some((element) => element.id === id));
  const selectedElements = slide.elements.filter((element) => selected.includes(element.id));

  useEffect(() => {
    if (autoFit.current && size.width > 0) setView(fitSlide(size.width, size.height));
  }, [size.width, size.height]);

  /* 고른 슬라이드가 목록에서 보이게 */
  useEffect(() => {
    document.getElementById(slideDomId(uid, current))?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [uid, current, index]);

  useEffect(() => {
    const release = () => setSpaceDown(false);
    window.addEventListener('blur', release);
    return () => window.removeEventListener('blur', release);
  }, []);

  const changeView = useCallback((next: View) => {
    autoFit.current = false;
    setView(next);
  }, []);

  const focusElement = (id: string) => requestAnimationFrame(() => document.getElementById(elementDomId(uid, id))?.focus({ preventScroll: true }));
  const focusCanvas = () => requestAnimationFrame(() => viewportRef.current?.focus({ preventScroll: true }));
  const focusSlide = (id: string) => requestAnimationFrame(() => document.getElementById(slideDomId(uid, id))?.focus());
  /** 장을 넘기거나 되돌려서 포커스가 있던 것이 사라져도 단축키가 이어지게 — 목록에 있었으면 지금 장, 아니면 캔버스 */
  const keepFocus = () => {
    const inList = listRef.current?.contains(document.activeElement);
    requestAnimationFrame(() => {
      if (inList) listRef.current?.querySelector<HTMLElement>('[aria-current]')?.focus();
      else if (document.activeElement === document.body) viewportRef.current?.focus({ preventScroll: true });
    });
  };

  /* ---- 슬라이드 ----------------------------------------------------------- */
  const pick = (id: string) => {
    if (id === current) return;
    setCurrent(id);
    setSelected([]);
    setEditing(null);
    const to = deck.slides.findIndex((item) => item.id === id);
    announce(`${to + 1} / ${deck.slides.length}${slideTitle(deck.slides[to]) ? ` — ${slideTitle(deck.slides[to])}` : ''}`);
  };
  const step = (by: number) => {
    const target = deck.slides[index + by];
    if (!target) return;
    pick(target.id);
    keepFocus();
  };
  const open = (id: string) => {
    setCurrent(id);
    setSelected([]);
    setEditing(null);
  };

  const addSlide = (template: TemplateId) => {
    const next = buildTemplate(template, newId);
    history.commit((value) => insertSlide(value, next, current), '새 슬라이드');
    open(next.id);
    announce(`${index + 2}번째에 슬라이드를 더했어요.`);
    focusSlide(next.id);
  };
  const copySlide = (id: string) => {
    const result = duplicateSlide(deck, id, newId);
    history.commit(result.deck, '슬라이드 복제');
    open(result.id);
    announce('슬라이드를 복제했어요.');
    focusSlide(result.id);
  };
  const deleteSlide = (id: string) => {
    const result = removeSlide(deck, id);
    if (result.deck === deck) {
      announce('마지막 한 장은 지울 수 없어요.');
      return;
    }
    history.commit(result.deck, '슬라이드 지우기');
    if (id === current) open(result.next);
    announce('슬라이드를 지웠어요. Ctrl+Z로 되돌릴 수 있어요.');
    focusSlide(id === current ? result.next : current);
  };
  const toggleHidden = (id: string) => {
    const hidden = !deck.slides.find((item) => item.id === id)?.hidden;
    history.commit((value) => patchSlide(value, id, () => ({ hidden })), hidden ? '슬라이드 숨기기' : '슬라이드 보이기');
    announce(hidden ? '발표할 때 건너뛰어요.' : '발표할 때 보여요.');
  };
  const reorderSlide = (id: string, to: number) => {
    history.commit((value) => moveSlide(value, id, to), '슬라이드 순서');
    keepFocus();
  };

  /* ---- 개체 ------------------------------------------------------------- */
  const commitSlide = useCallback(
    (next: Slide, label: string, message?: string, merge?: string) => {
      history.commit((value) => (value.slides.includes(next) ? value : { ...value, slides: value.slides.map((item) => (item.id === next.id ? next : item)) }), label, { merge });
      if (message) announce(message);
    },
    [announce, history.commit],
  );

  const place = (element: SlideElement, edit = false) => {
    const name = describe(element);
    commitSlide(addElements(slide, [element]), `${name} 넣기`, `${josa(name, '을/를')} 넣었어요.`);
    setSelected([element.id]);
    if (edit) setEditing(element.id);
    else focusElement(element.id);
  };
  const addText = () => place(textElement(newId('el'), freeSpot(slide, 480, 56), '', { size: 32 }), true);
  const addShape = (shape: ShapeKind) => {
    const [w, h] = shapeInfo(shape).size;
    place(shapeElement(newId('el'), freeSpot(slide, w, h), shape, shape === 'line' ? { color: 'ink' } : {}));
  };

  /** 속성 칸의 바꾸기. 글자가 커져 상자를 넘치면 상자도 늘린다 */
  const changeElements: InspectorProps['onElements'] = (change, label, merge) => {
    const next = patchElements(slide, selected, (element) => {
      const patch = change(element);
      return element.kind === 'text' && ('size' in patch || 'bold' in patch)
        ? { ...patch, h: Math.max(element.h, textHeight(uid, { ...element, ...patch } as TextElement)) }
        : patch;
    });
    commitSlide(next, label, undefined, merge);
  };

  const remove = (ids: string[]) => {
    if (!ids.length) return;
    commitSlide(removeElements(slide, ids), '지우기', `${ids.length}개를 지웠어요. Ctrl+Z로 되돌릴 수 있어요.`);
    setSelected([]);
    setEditing(null);
    // 서랍이 열려 있으면 캔버스는 inert라 서랍 안의 제목으로
    if (compact && panelOpen) requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>('.presentation-inspector-title')?.focus());
    else focusCanvas();
  };
  const paste = (elements: SlideElement[], label: string) => {
    if (!elements.length) return;
    const result = pasteElements(slide, elements, newId);
    commitSlide(result.slide, label, `${elements.length}개를 ${label === '복제' ? '복제했어요' : '붙여 넣었어요'}.`);
    setSelected(result.ids);
    focusElement(result.ids[0]);
  };

  /* ---- 보기 ------------------------------------------------------------- */
  const zoomTo = (zoom: number) => {
    const next = zoomAt(view, zoom, size.width / 2, (size.height - BAR_SPACE) / 2, PRESENTATION_ZOOM);
    changeView(next);
    announce(`${Math.round(next.zoom * 100)}%`);
  };
  const fit = () => {
    autoFit.current = true;
    const next = fitSlide(size.width, size.height);
    setView(next);
    announce(`화면에 맞춤 — ${Math.round(next.zoom * 100)}%`);
  };

  /** 되돌리기 전의 문서 — 다른 장에서 한 일이면 그 장을 연다(무엇이 바뀌었는지 보이게) */
  const beforeUndo = useRef<Deck | null>(null);
  useEffect(() => {
    const before = beforeUndo.current;
    beforeUndo.current = null;
    const target = before && changedSlide(before, deck, current);
    if (!target || target === current) return;
    setCurrent(target);
    setSelected([]);
    keepFocus();
    // 문서가 바뀔 때만 — 장을 넘기는 것은 되돌리기가 아니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck]);

  const doUndo = () => {
    const label = history.undo();
    if (!label) return;
    beforeUndo.current = deck;
    setEditing(null);
    keepFocus();
    announce(`되돌렸어요 — ${label}`);
  };
  const doRedo = () => {
    const label = history.redo();
    if (!label) return;
    beforeUndo.current = deck;
    setEditing(null);
    keepFocus();
    announce(`다시 했어요 — ${label}`);
  };

  const startShow = (from: 'first' | 'current', presenter = false) => {
    if (!shownSlides(deck).length) {
      notify.warning('발표할 때 보이는 슬라이드가 없어요. 숨기기를 하나 이상 풀어 주세요.');
      return;
    }
    setShow({ start: from === 'first' ? 0 : showStart(deck, current), presenter });
  };

  const exportNotes = () => {
    const text = deck.slides.map((item, i) => `${i + 1}. ${slideTitle(item) || '(제목 없음)'}${item.hidden ? ' [숨김]' : ''}\n${item.notes.trim() || '(메모 없음)'}`).join('\n\n');
    downloadFile('발표자-메모.txt', `${title}\n\n${text}\n`, 'text/plain');
  };

  /* ---- 키보드 ------------------------------------------------------------ */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || show || help) return;
    if (isTypingTarget(event.target)) return;
    const target = event.target as HTMLElement;
    const inCanvas = Boolean(viewportRef.current?.contains(target)) && !target.closest('[data-ui]');
    const mod = event.ctrlKey || event.metaKey;
    const { code } = event; // 글자 키는 자리로 — 한글 자판에서도 같은 키

    if (mod) {
      if (code === 'KeyZ') {
        event.preventDefault();
        if (event.shiftKey) doRedo();
        else doUndo();
      } else if (code === 'KeyY') {
        event.preventDefault();
        doRedo();
      } else if (code === 'KeyD' && selected.length) {
        event.preventDefault();
        paste(selectedElements, '복제');
      } else if (code === 'KeyA' && inCanvas) {
        event.preventDefault();
        setSelected(slide.elements.map((element) => element.id));
        announce(`${slide.elements.length}개를 모두 골랐어요.`);
      } else if ((code === 'KeyC' || code === 'KeyX') && inCanvas && selected.length) {
        event.preventDefault();
        clipboard.current = selectedElements;
        if (code === 'KeyX') remove(selected);
        else announce(`${selected.length}개를 복사했어요.`);
      } else if (code === 'KeyV' && clipboard.current.length) {
        // 목록에서 다른 장을 고른 뒤에도 붙는다
        event.preventDefault();
        paste(clipboard.current, '붙여넣기');
      }
      return;
    }
    if (event.altKey) return;

    if (event.key === ' ' && inCanvas) {
      event.preventDefault();
      setSpaceDown(true);
      return;
    }
    if (event.key === 'PageDown' || event.key === 'PageUp') {
      event.preventDefault();
      step(event.key === 'PageDown' ? 1 : -1);
      return;
    }
    if (event.shiftKey && (code === 'Digit1' || event.key === '!')) {
      event.preventDefault();
      fit();
      return;
    }
    const global: Record<string, () => void> = {
      '?': () => setHelp(true),
      '+': () => zoomTo(view.zoom * 1.25),
      '=': () => zoomTo(view.zoom * 1.25),
      '-': () => zoomTo(view.zoom / 1.25),
      '0': () => zoomTo(1),
      KeyT: addText,
      KeyR: () => addShape('rect'),
      KeyO: () => addShape('ellipse'),
      KeyN: () => addSlide('body'),
      KeyP: () => startShow('current'),
    };
    const action = global[event.key] ?? (event.shiftKey ? undefined : global[code]);
    if (action) {
      event.preventDefault();
      action();
      return;
    }
    if (!inCanvas) return;

    /** 포커스가 고르지 않은 개체에 있으면 그 개체가 대상 */
    const focused = target.dataset.element;
    const targets = focused && !selected.includes(focused) ? [focused] : selected;
    if (targets !== selected) setSelected(targets);
    const far = event.shiftKey ? GRID * 5 : GRID;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-far, 0], ArrowRight: [far, 0], ArrowUp: [0, -far], ArrowDown: [0, far] };
    const arrow = arrows[event.key];
    if (arrow) {
      event.preventDefault();
      if (targets.length) commitSlide(patchElements(slide, targets, (element) => ({ x: element.x + arrow[0], y: element.y + arrow[1] })), '옮기기', undefined, `nudge:${targets.join()}`);
      else step(event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Escape') {
      if (!selected.length) return;
      setSelected([]);
      announce('고르기를 풀었어요.');
      focusCanvas();
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove(targets);
    } else if ((event.key === 'Enter' || event.key === 'F2') && focused) {
      event.preventDefault();
      const element = slide.elements.find((item) => item.id === focused);
      if (element && hasText(element)) setEditing(focused);
      else if (compact) setPanelOpen(true);
    }
  };

  /* ---- 그리기 ------------------------------------------------------------- */
  const hintId = `${uid}-hint`;
  const notesId = `${uid}-notes`;
  const panelId = `${uid}-panel`;
  const talk = talkSeconds(slide.notes);
  const total = shownSlides(deck).reduce((sum, item) => sum + talkSeconds(item.notes), 0);

  const inspector = (
    <PresentationInspector
      deck={deck}
      slide={slide}
      selected={selectedElements}
      onDeckMode={(mode) => history.commit((value) => (value.mode === mode ? value : { ...value, mode }), '종이 색')}
      onSlide={(change, label) => commitSlide({ ...slide, ...change }, label)}
      onElements={changeElements}
      onSettle={history.seal}
      onAlign={(align) => commitSlide(alignElements(slide, selected, align), '맞추기')}
      onDistribute={(axis) => commitSlide(distributeElements(slide, selected, axis), '간격 같게')}
      onOrder={(order) => commitSlide(reorderElements(slide, selected, order), '순서 바꾸기')}
      onDuplicate={() => paste(selectedElements, '복제')}
      onDelete={() => remove(selected)}
    />
  );

  const slides = (
    <PresentationSlides
      deck={deck}
      current={current}
      strip={strip}
      idPrefix={uid}
      listRef={listRef}
      onPick={pick}
      onAdd={addSlide}
      onMove={reorderSlide}
      onDuplicate={copySlide}
      onToggleHidden={toggleHidden}
      onDelete={deleteSlide}
      onEnter={focusCanvas}
      onAnnounce={announce}
    />
  );

  return (
    <div ref={rootRef} className="presentation" onKeyDown={onKeyDown} onKeyUp={(event) => event.key === ' ' && setSpaceDown(false)}>
      <EditorBar
        icon="presentation"
        title={title}
        onTitleChange={setTitle}
        titleLabel="문서 이름"
        status={total > 0 ? `${shownSlides(deck).length}장 · 약 ${durationText(total)}` : `${shownSlides(deck).length}장`}
        history={history}
        onUndo={doUndo}
        onRedo={doRedo}
        actions={
          <>
            <Tooltip placement="bottom" content="발표자 메모">
              <Button size="sm" variant="ghost" shape="square" aria-label="발표자 메모" aria-expanded={showNotes} aria-controls={showNotes ? notesId : undefined} onClick={() => setNotesOpen(!showNotes)}>
                <Icon name="notebook-pen" size={16} />
              </Button>
            </Tooltip>
            {compact && (
              <Tooltip placement="bottom" content="속성">
                <Button size="sm" variant="ghost" shape="square" aria-label="속성" aria-expanded={panelOpen} onClick={() => setPanelOpen(true)}>
                  <Icon name="sliders-horizontal" size={16} />
                </Button>
              </Tooltip>
            )}
            <Dropdown
              align="end"
              size="sm"
              items={[
                { key: 'json', label: 'JSON으로 내보내기', icon: <Icon name="download" size={15} />, onClick: () => downloadFile('presentation.json', JSON.stringify({ title, ...deck }, null, 2), 'application/json') },
                { key: 'notes', label: '메모만 텍스트로 내보내기', icon: <Icon name="file-text" size={15} />, onClick: exportNotes },
                { key: 'div', type: 'divider' },
                {
                  key: 'sample',
                  label: '예시 문서 다시 불러오기',
                  icon: <Icon name="refresh-cw" size={15} />,
                  onClick: () => {
                    const sample = sampleDeck();
                    history.commit(sample, '예시 문서');
                    open(sample.slides[0].id);
                    announce('예시 문서를 불러왔어요. Ctrl+Z로 되돌릴 수 있어요.');
                  },
                },
                { key: 'help', label: '단축키', icon: <Icon name="circle-help" size={15} />, onClick: () => setHelp(true) },
              ]}
              trigger={
                <Button as="div" role="button" tabIndex={0} size="sm" variant="ghost" shape="square" aria-label="문서 메뉴">
                  <Icon name="ellipsis" size={16} />
                </Button>
              }
            />
            <Tooltip placement="bottom" content="메모와 다음 장을 보며 발표">
              <Button size="sm" variant="outline" leftIcon={<Icon name="monitor-up" size={15} />} onClick={() => startShow('current', true)}>
                <span className="editor-bar-label">발표자 보기</span>
              </Button>
            </Tooltip>
            <Tooltip placement="bottom" content={<TooltipShortcut label="이 장부터 발표" keys={['P']} />}>
              <Button ref={showButton} size="sm" color="primary" aria-keyshortcuts="P" leftIcon={<Icon name="play" size={14} />} onClick={() => startShow('current')}>
                <span className="editor-bar-label">발표</span>
              </Button>
            </Tooltip>
          </>
        }
      />

      <Drawer
        fill
        side="end"
        size="sm"
        className="presentation-drawer"
        open={compact && panelOpen}
        onOpenChange={setPanelOpen}
        title="속성"
        sidebar={compact ? inspector : null}
      >
        <div className="presentation-body">
          {!strip && slides}
          <div className="presentation-main">
            <div className="presentation-stage">
              <PresentationCanvas
                slide={slide}
                mode={deck.mode}
                view={view}
                onView={changeView}
                selected={selected}
                onSelect={setSelected}
                editing={editing}
                onEdit={setEditing}
                onCommit={commitSlide}
                onAnnounce={announce}
                spaceDown={spaceDown}
                viewportRef={viewportRef}
                idPrefix={uid}
                hintId={hintId}
                label={`${index + 1}번째 슬라이드`}
              >
                {!slide.elements.length && (
                  <div className="presentation-empty" data-ui="">
                    <EmptyState
                      variant="card"
                      size="sm"
                      icon={<Icon name="presentation" />}
                      title="빈 슬라이드예요"
                      description="글상자(T)나 도형 · 그림 · 차트를 넣어 보세요."
                      actions={
                        <Button size="sm" color="primary" leftIcon={<Icon name="type" size={15} />} onClick={addText}>
                          글상자 넣기
                        </Button>
                      }
                    />
                  </div>
                )}
              </PresentationCanvas>
              <PresentationInsertBar
                onText={addText}
                onShape={addShape}
                onImage={(art) => place({ id: newId('el'), kind: 'image', ...freeSpot(slide, 480, 320), art, rounded: true })}
                onChart={(chart) => place(chartElement(newId('el'), freeSpot(slide, 720, 400), chart, STARTER_ROWS, newId))}
              />
              <ZoomControl
                className="presentation-zoom"
                data-ui=""
                shortcuts
                zoom={view.zoom}
                min={PRESENTATION_ZOOM.min}
                max={PRESENTATION_ZOOM.max}
                onZoomChange={zoomTo}
                onFit={fit}
                fitLabel="화면에 맞추기"
              />
            </div>
            {strip && slides}
            {showNotes && (
              <section id={notesId} className="presentation-notes" aria-label="발표자 메모">
                <div className="presentation-notes-head">
                  <label htmlFor={`${notesId}-field`}>발표자 메모</label>
                  <span>{talk > 0 ? `읽는 데 약 ${durationText(talk)}` : '청중에게는 보이지 않아요'}</span>
                </div>
                <Textarea
                  id={`${notesId}-field`}
                  block
                  size="sm"
                  rows={3}
                  value={slide.notes}
                  placeholder="이 장에서 할 말을 적어 두세요."
                  onChange={(event) => commitSlide({ ...slide, notes: event.target.value }, '메모', undefined, `notes:${slide.id}`)}
                  onBlur={history.seal}
                />
              </section>
            )}
          </div>
          {!compact && (
            <aside id={panelId} className="presentation-side" aria-label="속성">
              {inspector}
            </aside>
          )}
        </div>
      </Drawer>

      <p id={hintId} className="nw-sr-only">
        Tab으로 개체 사이를 옮겨 다니고, 화살표로 옮기고, Enter로 글을 고치고, Delete로 지웁니다. 물음표로 단축키 전체를 봅니다.
      </p>

      <Modal open={help} onClose={() => setHelp(false)} size="md" title="프레젠테이션 단축키">
        <ShortcutList size="sm" groups={SHORTCUTS} />
      </Modal>

      {show && (
        <PresentationShow
          deck={deck}
          start={show.start}
          presenter={show.presenter}
          onClose={(id) => {
            setShow(null);
            if (id) open(id);
            requestAnimationFrame(() => showButton.current?.focus());
          }}
        />
      )}
      <LiveRegion message={announcement} />
    </div>
  );
}
