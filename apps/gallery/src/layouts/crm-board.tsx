import type { KeyboardEvent, PointerEvent, RefObject } from 'react';
import { Avatar, Badge, Card, CountingNumber, EmptyState, Icon, cx } from '@neowave/core';
import { compactNumber } from '../shared/format';
import { STAGES, daysIn, dueState, stageTotal, type Deal, type Rep, type StageId } from './crm-data';

/* 고객 관리의 파이프라인 — 단계 열(개수 · 합계 · 성사 가능성)과 거래 카드. 상태는 CrmLayout이 갖는다. */

export interface CrmBoardProps {
  /** 거른 거래(보드 순서) */
  deals: Deal[];
  /** 거르기 전 전체 — 열 합계는 거른 것 기준, 이 값은 비교용 */
  reps: Map<string, Rep>;
  now: number;
  selectedId: string | null;
  focusId: string | null;
  liftedId: string | null;
  draggingId: string | null;
  overColumn: string | null;
  /** 방금 놓은 카드 — 잠깐 반짝인다 */
  movedId: string | null;
  scrollerRef: RefObject<HTMLDivElement>;
  onCardPointerDown: (event: PointerEvent<HTMLElement>, id: string) => void;
  onCardClick: (id: string) => void;
  onCardKeyDown: (event: KeyboardEvent<HTMLDivElement>, deal: Deal) => void;
  onCardFocus: (id: string) => void;
  idBase: string;
}

const DUE_LABEL = { overdue: '기한 지남', today: '오늘', later: '', none: '' } as const;

export function DealCard({ deal, reps, now, lifted, selected }: { deal: Deal; reps: Map<string, Rep>; now: number; lifted?: boolean; selected?: boolean }) {
  const owner = reps.get(deal.ownerId);
  const due = dueState(deal.next, now);
  return (
    <>
      <span className="crm-card-company">{deal.company}</span>
      <span className="crm-card-title">{deal.title}</span>
      <span className="crm-card-amount">
        {compactNumber(deal.amount)}
        <span className="crm-card-won">원</span>
      </span>
      <span className="crm-card-meta">
        {deal.next ? (
          <span className="crm-card-next" data-due={due}>
            <Icon name="calendar" size={12} />
            <span className="crm-card-next-text">{deal.next.text}</span>
            {DUE_LABEL[due] && (
              <Badge size="xs" variant="soft" color={due === 'overdue' ? 'error' : 'warning'}>
                {DUE_LABEL[due]}
              </Badge>
            )}
          </span>
        ) : deal.stage === 'lost' ? (
          <span className="crm-card-next">{deal.lostReason ? `이유: ${deal.lostReason}` : '무산'}</span>
        ) : deal.stage === 'won' ? (
          <span className="crm-card-next">계약 완료</span>
        ) : (
          <span className="crm-card-next" data-due="none">
            <Icon name="info" size={12} />
            다음 할 일 없음
          </span>
        )}
      </span>
      <span className="crm-card-foot">
        <span className="crm-card-days">{daysIn(deal, now)}일째</span>
        <span className="crm-card-contact">{deal.contact.name}</span>
        {owner && <Avatar size="2xs" initials={owner.initials} alt={`담당 ${owner.name}`} />}
      </span>
      {(lifted || selected) && <span className="nw-sr-only">{lifted ? '들어 올림' : '열림'}</span>}
    </>
  );
}

export function CrmBoard({
  deals,
  reps,
  now,
  selectedId,
  focusId,
  liftedId,
  draggingId,
  overColumn,
  movedId,
  scrollerRef,
  onCardPointerDown,
  onCardClick,
  onCardKeyDown,
  onCardFocus,
  idBase,
}: CrmBoardProps) {
  // 로빙 포커스: focusId가 목록에 없으면 첫 카드
  const tabId = deals.some((deal) => deal.id === focusId) ? focusId : (deals[0]?.id ?? null);

  return (
    <div ref={scrollerRef} className="crm-board" data-dragging={draggingId ? '' : undefined}>
      {STAGES.map((stage) => {
        const items = deals.filter((deal) => deal.stage === stage.id);
        const total = stageTotal(items, stage.id as StageId);
        const headingId = `${idBase}-stage-${stage.id}`;
        return (
          <section
            key={stage.id}
            className={cx('crm-column', stage.closed && 'crm-column--closed')}
            data-stage={stage.id}
            data-drop-column={stage.id}
            data-over={draggingId && overColumn === stage.id ? '' : undefined}
            aria-labelledby={headingId}
          >
            <header className="crm-column-head">
              <h3 id={headingId}>
                {stage.label}
                <span className="crm-column-count">{items.length}</span>
              </h3>
              <span className="crm-column-total">
                <CountingNumber value={total} format={{ notation: 'compact', maximumSignificantDigits: 4 }} locale="ko-KR" duration={500} />
                <span className="crm-card-won">원</span>
              </span>
              {!stage.closed && <span className="crm-column-chance">성사 가능성 {stage.chance}%</span>}
            </header>
            <ol className="crm-list" data-drop-list aria-labelledby={headingId}>
              {items.map((deal) => (
                <li
                  key={deal.id}
                  className="crm-item"
                  data-card-id={deal.id}
                  data-flip-id={deal.id}
                  data-placeholder={draggingId === deal.id ? '' : undefined}
                >
                  <Card
                    variant="tile"
                    selected={selectedId === deal.id}
                    role="button"
                    tabIndex={deal.id === tabId ? 0 : -1}
                    className="crm-card"
                    aria-roledescription="거래 카드"
                    aria-label={`${deal.company} · ${deal.title} · ${compactNumber(deal.amount)}원`}
                    aria-pressed={liftedId === deal.id ? true : undefined}
                    aria-current={selectedId === deal.id ? 'true' : undefined}
                    aria-keyshortcuts="Space Enter"
                    data-deal={deal.id}
                    data-lifted={liftedId === deal.id ? '' : undefined}
                    data-moved={movedId === deal.id ? '' : undefined}
                    data-fresh={deal.fresh ? '' : undefined}
                    onPointerDown={(event) => onCardPointerDown(event, deal.id)}
                    onClick={() => onCardClick(deal.id)}
                    onKeyDown={(event) => onCardKeyDown(event, deal)}
                    onFocus={() => onCardFocus(deal.id)}
                  >
                    <DealCard deal={deal} reps={reps} now={now} lifted={liftedId === deal.id} selected={selectedId === deal.id} />
                  </Card>
                </li>
              ))}
              {items.length === 0 && (
                <li className="crm-empty" aria-hidden="true">
                  <EmptyState size="sm" variant="dashed" titleAs="p" title={draggingId || liftedId ? '여기에 놓기' : '거래 없음'} />
                </li>
              )}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
