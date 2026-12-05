import './crm.css';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Button, CountingNumber, Drawer, Icon, Input, Join, Modal, ShortcutList, Tooltip, TooltipShortcut } from '@neowave/core';
import type { ThreadComment } from '../modules/commentsData';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { boardKeyTarget, placeInColumn, useBoardDrag, type BoardHit } from '../shared/board-drag';
import { useFlip } from '../shared/flip';
import { compactNumber } from '../shared/format';
import { newId } from '../shared/ids';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { useNow } from '../shared/time';
import { notify } from '../shared/toast';
import { CrmBoard, DealCard } from './crm-board';
import {
  ACTIVITY,
  DAY,
  ME,
  REPS,
  STAGE,
  STAGES,
  STAGE_TO,
  dealMatches,
  demoDeals,
  pipelineSummary,
  type Activity,
  type ActivityKind,
  type CrmFilter,
  type Deal,
  type NextAction,
  type StageId,
} from './crm-data';
import { CrmDetail } from './crm-detail';
import { LostDialog, NewDealDialog, type NewDealValues } from './crm-dialogs';

/** 이 폭 이상이면 거래 상세가 보드 옆에 붙는다. 아래면 Drawer */
const SIDE = 1200;
const REP_MAP = new Map(REPS.map((rep) => [rep.id, rep]));
const STAGE_IDS = STAGES.map((stage) => stage.id);
const stageOf = (deal: Deal) => deal.stage;
const withStage = (deal: Deal, stage: string) => ({ ...deal, stage: stage as StageId });

/**
 * 고객 관리 — 거래 파이프라인(단계 열마다 개수 · 합계, 끌기 · 키보드로 옮기기, FLIP 스프링) + 거래 상세
 * (연락처 · 다음 할 일 · 활동 · 메모). 무산으로 옮기면 이유를 묻고, 취소하면 제자리로 돌아간다.
 */
export function CrmLayout() {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(root);
  const sideInline = width >= SIDE;
  const now = useNow();
  const [start] = useState(() => Date.now());
  const [deals, setDeals] = useState<Deal[]>(() => demoDeals(start));
  const dealsRef = useRef(deals);
  dealsRef.current = deals;
  const [filter, setFilter] = useState<CrmFilter>({ owner: 'all', query: '' });
  const [selectedId, setSelectedId] = useState<string | null>('d1');
  const [detailOpen, setDetailOpen] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [lifted, setLifted] = useState<{ id: string; origin: Deal[] } | null>(null);
  const [movedId, setMovedId] = useState<string | null>(null);
  const [lost, setLost] = useState<{ id: string; origin: Deal[] } | null>(null);
  const [creating, setCreating] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [help, setHelp] = useState(false);
  const [message, announce] = useAnnouncer();
  const flip = useFlip(root);
  const dragOrigin = useRef<Deal[]>([]);
  const pendingFocus = useRef<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const visible = useMemo(() => deals.filter((deal) => dealMatches(deal, filter)), [deals, filter]);
  const summary = useMemo(() => pipelineSummary(visible), [visible]);
  const deal = deals.find((item) => item.id === selectedId) ?? null;
  const inColumn = (stage: string, list: Deal[] = visible) => list.filter((item) => item.stage === stage);

  // 옮긴 뒤(열이 바뀌면 요소가 새로 그려진다) 같은 카드로 포커스를 돌려준다
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    root.current?.querySelector<HTMLElement>(`[data-deal="${CSS.escape(target)}"]`)?.focus({ preventScroll: false });
  });
  useEffect(() => {
    if (sideInline) setDetailOpen(false);
  }, [sideInline]);

  const position = (list: Deal[], dealId: string) => {
    const item = list.find((entry) => entry.id === dealId);
    if (!item) return '';
    const column = inColumn(item.stage, list.filter((entry) => dealMatches(entry, filter)));
    return `${STAGE[item.stage].label} 열 ${column.findIndex((entry) => entry.id === dealId) + 1}번째, 전체 ${column.length}개.`;
  };

  const patch = (dealId: string, update: (deal: Deal) => Deal) =>
    setDeals((current) => current.map((item) => (item.id === dealId ? update(item) : item)));
  const activity = (kind: ActivityKind, text: string): Activity => ({ id: newId('a'), kind, at: Date.now(), text, repId: ME, fresh: true });

  const flash = (dealId: string) => {
    setMovedId(dealId);
    later(() => setMovedId((current) => (current === dealId ? null : current)), 900);
  };

  /** 단계가 바뀐 뒤의 기록 · 알림(성사는 축하, 무산은 이유를 따로 묻는다) */
  const settleStage = (dealId: string, from: StageId, to: StageId) => {
    const item = dealsRef.current.find((entry) => entry.id === dealId);
    if (!item || from === to) return;
    patch(dealId, (entry) => ({
      ...entry,
      stageSince: Date.now(),
      closeDate: to === 'won' ? Date.now() : entry.closeDate,
      next: to === 'won' ? null : entry.next,
      activities: [...entry.activities, activity('stage', `${STAGE[from].label}에서 ${STAGE_TO[to]} 옮겼어요`)],
    }));
    if (to === 'won') notify.success(`${item.company} 거래가 성사됐어요. ${compactNumber(item.amount)}원`);
    announce(`${item.company} 거래를 ${STAGE_TO[to]} 옮겼어요.`);
  };

  /** 들어 올리기 · 끌기가 끝났다 — 처음과 비교해 단계가 바뀌었으면 마무리 */
  const finish = (dealId: string, origin: Deal[]) => {
    const before = origin.find((entry) => entry.id === dealId);
    const after = dealsRef.current.find((entry) => entry.id === dealId);
    pendingFocus.current = dealId;
    setFocusId(dealId);
    flash(dealId);
    if (!before || !after) return;
    if (before.stage === after.stage) {
      announce(`순서를 바꿨어요. ${position(dealsRef.current, dealId)}`);
      return;
    }
    if (after.stage === 'lost') {
      setLost({ id: dealId, origin });
      return;
    }
    settleStage(dealId, before.stage, after.stage);
  };

  const revert = (dealId: string, origin: Deal[], from?: DOMRect) => {
    flip(from ? { from: [dealId, from] } : undefined);
    dealsRef.current = origin;
    setDeals(origin);
    pendingFocus.current = dealId;
    setFocusId(dealId);
  };

  // ---- 포인터 끌기 ------------------------------------------------------------
  const drag = useBoardDrag({
    rootRef: root,
    scrollerRef: boardRef,
    disabled: Boolean(lifted),
    onStart: (dealId) => {
      dragOrigin.current = dealsRef.current;
      const item = dealsRef.current.find((entry) => entry.id === dealId);
      if (item) announce(`${item.company} 거래를 끌고 있어요. ${position(dealsRef.current, dealId)}`);
    },
    onMove: (dealId: string, hit: BoardHit) => {
      const next = placeInColumn(dealsRef.current, dealId, hit.column, hit.beforeId, stageOf, withStage);
      if (next === dealsRef.current) return;
      flip({ skip: dealId });
      dealsRef.current = next;
      setDeals(next);
    },
    onDrop: (dealId, from) => {
      flip({ from: [dealId, from] });
      finish(dealId, dragOrigin.current);
    },
    onCancel: (dealId, from) => {
      revert(dealId, dragOrigin.current, from);
      announce('옮기기를 취소했어요.');
    },
  });

  // ---- 키보드 ---------------------------------------------------------------
  const moveLifted = (item: Deal, key: string) => {
    const column = inColumn(item.stage).filter((entry) => entry.id !== item.id);
    const index = inColumn(item.stage).findIndex((entry) => entry.id === item.id);
    const target = boardKeyTarget(STAGE_IDS, (stage) => inColumn(stage).filter((entry) => entry.id !== item.id).length, { column: item.stage, index }, key, 'move');
    if (!target) {
      announce(`더 옮길 수 없어요. ${position(dealsRef.current, item.id)}`);
      return;
    }
    const others = target.column === item.stage ? column : inColumn(target.column);
    const beforeId = others[target.index]?.id ?? null;
    const next = placeInColumn(dealsRef.current, item.id, target.column, beforeId, stageOf, withStage);
    if (next === dealsRef.current) return;
    flip();
    dealsRef.current = next;
    setDeals(next);
    pendingFocus.current = item.id;
    announce(position(next, item.id));
  };

  const moveFocus = (item: Deal, key: string) => {
    const index = inColumn(item.stage).findIndex((entry) => entry.id === item.id);
    const target = boardKeyTarget(STAGE_IDS, (stage) => inColumn(stage).length, { column: item.stage, index }, key, 'focus');
    const nextId = target ? inColumn(target.column)[target.index]?.id : null;
    if (!nextId) return;
    setFocusId(nextId);
    root.current?.querySelector<HTMLElement>(`[data-deal="${CSS.escape(nextId)}"]`)?.focus();
  };

  const open = (dealId: string) => {
    setSelectedId(dealId);
    setFocusId(dealId);
    if (!sideInline) setDetailOpen(true);
    requestAnimationFrame(() => document.getElementById(`${id}-detail`)?.focus());
  };

  const onCardKeyDown = (event: KeyboardEvent<HTMLDivElement>, item: Deal) => {
    if (event.nativeEvent.isComposing) return;
    const key = event.key;
    const arrow = key.startsWith('Arrow') || key === 'Home' || key === 'End';
    if (lifted?.id === item.id) {
      if (arrow) {
        event.preventDefault();
        moveLifted(item, key);
      } else if (key === ' ' || key === 'Enter') {
        event.preventDefault();
        const { origin } = lifted;
        setLifted(null);
        finish(item.id, origin);
      } else if (key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        revert(item.id, lifted.origin);
        setLifted(null);
        announce(`옮기기를 취소했어요. ${position(lifted.origin, item.id)}`);
      }
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      setLifted({ id: item.id, origin: dealsRef.current });
      announce(`${item.company} 거래를 들었어요. ${position(dealsRef.current, item.id)} 화살표로 옮기고 Space나 Enter로 놓으세요. Esc는 취소.`);
    } else if (key === 'Enter') {
      event.preventDefault();
      open(item.id);
    } else if (arrow) {
      event.preventDefault();
      moveFocus(item, key);
    }
  };

  // ---- 상세에서 바꾸기 ----------------------------------------------------------
  const changeStage = (stage: StageId) => {
    if (!deal || deal.stage === stage) return;
    const origin = dealsRef.current;
    const next = placeInColumn(origin, deal.id, stage, null, stageOf, withStage);
    flip();
    dealsRef.current = next;
    setDeals(next);
    flash(deal.id);
    if (stage === 'lost') setLost({ id: deal.id, origin });
    else settleStage(deal.id, deal.stage, stage);
  };

  const confirmLost = (reason: string) => {
    if (!lost) return;
    const before = lost.origin.find((entry) => entry.id === lost.id);
    patch(lost.id, (entry) => ({
      ...entry,
      lostReason: reason,
      next: null,
      stageSince: Date.now(),
      activities: [...entry.activities, activity('stage', `${before ? STAGE[before.stage].label : ''}에서 무산으로 옮겼어요 — ${reason}`)],
    }));
    announce(`무산으로 옮겼어요. 이유: ${reason}.`);
    pendingFocus.current = lost.id;
    setLost(null);
  };

  const cancelLost = () => {
    if (!lost) return;
    revert(lost.id, lost.origin);
    announce('무산으로 옮기지 않고 제자리로 돌렸어요.');
    setLost(null);
  };

  const completeNext = () => {
    if (!deal?.next || completing) return;
    const dealId = deal.id;
    const text = deal.next.text;
    setCompleting(true);
    later(() => {
      setCompleting(false);
      patch(dealId, (entry) => ({ ...entry, next: null, activities: [...entry.activities, activity('task', `할 일 완료 — ${text}`)] }));
      announce('할 일을 마쳤어요. 다음 할 일을 정해 주세요.');
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.crm-next-form input')?.focus());
    }, 500);
  };

  const setNext = (next: NextAction) => {
    if (!deal) return;
    patch(deal.id, (entry) => ({ ...entry, next }));
    announce(`다음 할 일을 정했어요: ${next.text}.`);
  };

  const log = (kind: ActivityKind, text: string) => {
    if (!deal) return;
    patch(deal.id, (entry) => ({ ...entry, activities: [...entry.activities, activity(kind, text)] }));
    announce(`${ACTIVITY[kind].label} 기록을 남겼어요.`);
  };

  const create = (values: NewDealValues) => {
    const dealId = newId('d');
    const created: Deal = {
      id: dealId,
      company: values.company.trim(),
      title: values.title.trim(),
      amount: values.amount,
      stage: values.stage,
      ownerId: ME,
      contact: { name: values.contact.trim(), initials: values.contact.trim().slice(-2), role: '담당자', email: values.email.trim() || '—', phone: '—' },
      stageSince: Date.now(),
      closeDate: Date.now() + 30 * DAY,
      next: null,
      activities: [activity('stage', `${STAGE[values.stage].label} 단계로 만들었어요`)],
      notes: [],
      fresh: true,
    };
    flip();
    // 그 단계의 맨 앞에
    const first = dealsRef.current.find((entry) => entry.stage === values.stage);
    const next = placeInColumn([...dealsRef.current, created], dealId, values.stage, first?.id ?? null, stageOf, withStage);
    dealsRef.current = next;
    setDeals(next);
    setCreating(false);
    if (!dealMatches(created, filter)) setFilter({ owner: 'all', query: '' });
    setSelectedId(dealId);
    pendingFocus.current = dealId;
    setFocusId(dealId);
    announce(`${created.company} 거래를 ${STAGE[values.stage].label} 단계에 만들었어요.`);
  };

  // ---- 화면 단축키 --------------------------------------------------------------
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
    if (isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
    if (event.key === '?') {
      event.preventDefault();
      setHelp(true);
    } else if (event.key === '/') {
      event.preventDefault();
      searchRef.current?.focus();
    } else if (event.code === 'KeyC' && !lifted) {
      event.preventDefault();
      setCreating(true);
    }
  };

  const detail = deal ? (
    <CrmDetail
      deal={deal}
      reps={REPS}
      now={now}
      headingId={`${id}-detail`}
      onStage={changeStage}
      onOwner={(ownerId) => {
        patch(deal.id, (entry) => ({ ...entry, ownerId }));
        announce(`담당을 ${REP_MAP.get(ownerId)?.name}님으로 바꿨어요.`);
      }}
      onCompleteNext={completeNext}
      completing={completing}
      onSetNext={setNext}
      onLog={log}
      onNotes={(notes: ThreadComment[]) => patch(deal.id, (entry) => ({ ...entry, notes }))}
      onClose={
        sideInline
          ? () => {
              setSelectedId(null);
              pendingFocus.current = deal.id;
            }
          : () => setDetailOpen(false)
      }
    />
  ) : null;

  const dragged = drag.dragging ? deals.find((item) => item.id === drag.dragging!.id) : null;

  return (
    <div ref={root} className="crm" data-dragging={drag.dragging ? '' : undefined} onKeyDown={onKeyDown}>
      <header className="crm-top">
        <h1>
          <Icon name="briefcase" size={18} />
          고객 관리
        </h1>
        <dl className="crm-summary">
          <div>
            <dt>진행 중</dt>
            <dd>
              <CountingNumber value={summary.open} duration={400} />건
            </dd>
          </div>
          <div>
            <dt>파이프라인</dt>
            <dd>
              <CountingNumber value={summary.total} format={{ notation: 'compact', maximumSignificantDigits: 4 }} locale="ko-KR" duration={500} />원
            </dd>
          </div>
          <div>
            <dt>가중 예상</dt>
            <dd>
              <CountingNumber value={summary.weighted} format={{ notation: 'compact', maximumSignificantDigits: 4 }} locale="ko-KR" duration={500} />원
            </dd>
          </div>
          <div data-key="won">
            <dt>성사</dt>
            <dd>
              <CountingNumber value={summary.won} format={{ notation: 'compact', maximumSignificantDigits: 4 }} locale="ko-KR" duration={500} />원
            </dd>
          </div>
        </dl>
        <Tooltip content={<TooltipShortcut label="단축키" keys={['?']} />} placement="bottom">
          <Button size="sm" variant="ghost" shape="circle" aria-label="단축키 보기" aria-keyshortcuts="?" onClick={() => setHelp(true)}>
            <Icon name="circle-help" size={18} />
          </Button>
        </Tooltip>
      </header>

      <div className="crm-toolbar">
        <Join segmented role="group" aria-label="담당으로 거르기">
          <Button size="sm" aria-pressed={filter.owner === 'mine'} onClick={() => setFilter({ ...filter, owner: 'mine' })}>
            내 거래
          </Button>
          <Button size="sm" aria-pressed={filter.owner === 'all'} onClick={() => setFilter({ ...filter, owner: 'all' })}>
            전체
          </Button>
        </Join>
        <Input
          ref={searchRef}
          size="sm"
          type="search"
          className="crm-search"
          aria-label="거래 검색"
          placeholder="회사 · 거래 · 담당자"
          leftIcon={<Icon name="search" size={16} />}
          clearable
          clearLabel="검색어 지우기"
          onClear={() => setFilter({ ...filter, query: '' })}
          value={filter.query}
          onChange={(event) => setFilter({ ...filter, query: event.target.value })}
        />
        {filter.query.trim() && visible.length === 0 && (
          <span className="crm-noresult" role="status">
            ‘{filter.query.trim()}’에 맞는 거래가 없어요
          </span>
        )}
        <Button size="sm" color="primary" className="crm-new" leftIcon={<Icon name="plus" size={16} />} aria-keyshortcuts="C" onClick={() => setCreating(true)}>
          새 거래
        </Button>
      </div>

      <Drawer
        fill
        side="end"
        className="crm-drawer"
        open={!sideInline && detailOpen}
        onOpenChange={setDetailOpen}
        sidebar={!sideInline ? detail : null}
        size="lg"
        sidebarClassName="crm-drawer-panel"
        sidebarProps={{ 'aria-label': '거래 상세' }}
      >
        <div className="crm-body" data-detail={sideInline && deal ? '' : undefined}>
          <CrmBoard
            deals={visible}
            reps={REP_MAP}
            now={now}
            selectedId={selectedId}
            focusId={focusId}
            liftedId={lifted?.id ?? null}
            draggingId={drag.dragging?.id ?? null}
            overColumn={drag.overColumn}
            movedId={movedId}
            scrollerRef={boardRef}
            onCardPointerDown={drag.onPointerDown}
            onCardClick={(dealId) => {
              if (drag.consumeClick()) return;
              open(dealId);
            }}
            onCardKeyDown={onCardKeyDown}
            onCardFocus={setFocusId}
            idBase={id}
          />
          {sideInline && detail && <aside className="crm-side">{detail}</aside>}
        </div>
      </Drawer>

      {dragged &&
        drag.dragging &&
        createPortal(
          <div ref={drag.overlayRef} className="crm-overlay" style={{ width: drag.dragging.width }} aria-hidden="true">
            <div className="crm-card" data-lifted="">
              <DealCard deal={dragged} reps={REP_MAP} now={now} />
            </div>
          </div>,
          document.body,
        )}

      <NewDealDialog open={creating} onClose={() => setCreating(false)} onCreate={create} />
      <LostDialog open={Boolean(lost)} name={lost ? (deals.find((item) => item.id === lost.id)?.company ?? '') : ''} onConfirm={confirmLost} onCancel={cancelLost} />
      <Modal open={help} onClose={() => setHelp(false)} title="단축키" size="sm">
        <ShortcutList
          items={[
            { label: '카드 사이 옮겨 다니기', keys: ['←', '→', '↑', '↓'] },
            { label: '거래 들기 · 놓기', keys: ['Space'] },
            { label: '든 거래 옮기기', keys: ['←', '→', '↑', '↓'] },
            { label: '옮기기 취소', keys: ['Esc'] },
            { label: '거래 열기', keys: ['Enter'] },
            { label: '새 거래', keys: ['C'] },
            { label: '검색으로', keys: ['/'] },
            { label: '이 목록', keys: ['?'] },
          ]}
        />
      </Modal>
      <LiveRegion message={message} />
    </div>
  );
}
