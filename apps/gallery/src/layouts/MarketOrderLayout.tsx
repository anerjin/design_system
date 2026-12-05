import './market-order.css';
import { useEffect, useId, useReducer, useRef, useState } from 'react';
import { Badge, Button, Card, Icon, Join, Steps, type Color } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { layoutPage, useHashParam } from '../shared/hash';
import { won } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import { longDate } from '../shared/time';
import { notify } from '../shared/toast';
import { MARKET_ORDER_ID, marketHref, sellerOf } from './market-data';
import { dueDate, orderTotal } from './market-service-buy';
import { MarketSite } from './market-shared';
import {
  ORDER_STEPS,
  demoOrder,
  freshOrder,
  orderFromParams,
  orderReducer,
  stepIndex,
  type OrderAction,
  type OrderIntent,
  type OrderParams,
  type OrderStage,
  type OrderView,
} from './market-order-data';
import { CancelDialog, ConfirmDialog, ExtendDialog, OrderBanners, OrderSide, OrderStagePanel, OrderThread, sellerReply } from './market-order-sections';

/**
 * 주문 진행 (NW-L-MARKET-ORDER) — 서비스 마켓에서 결제한 뒤의 흐름.
 *   결제 완료 → 요구사항 제출 → 작업 중 → 납품 확인 → 구매 확정(→ 후기). 수정 요청은 작업 중으로 되돌리고 남은 횟수를 줄인다.
 *   주소: &service=&package=&options=&qty= (서비스 상세의 결제가 넘긴다) → 막 결제한 주문. 서비스가 없으면 납품을 받은 데모 주문.
 *   &view=seller → 판매자로 본다(납품하기 · 마감 연장 요청 · 취소 요청 응답). 같은 주문을 두 쪽에서 본다.
 *   틀은 서비스 마켓의 머리줄(MarketSite → site-frame), 구역은 market-order-sections.tsx, 데이터·순수 함수는 market-order-data.ts.
 */

export function MarketOrderLayout() {
  const service = useHashParam('service');
  const pkg = useHashParam('package');
  const options = useHashParam('options');
  const qty = useHashParam('qty');
  // 다른 주문 주소로 오면 새로 그린다(보는 쪽 &view=만 바뀌면 같은 주문)
  return <MarketOrderPage key={[service, pkg, options, qty].join('|')} params={{ service, package: pkg, options, qty }} />;
}

const STATUS: Record<OrderView, Record<OrderStage, string>> = {
  buyer: {
    brief: '요구사항을 보내 주시면 작업이 시작돼요',
    working: '판매자가 작업하고 있어요',
    delivered: '납품을 확인하고 구매를 확정해 주세요',
    confirmed: '구매가 확정됐어요',
    cancelled: '취소된 주문이에요',
  },
  seller: {
    brief: '구매자의 요구사항을 기다리고 있어요',
    working: '작업해서 납품해 주세요',
    delivered: '구매자가 납품을 확인하고 있어요',
    confirmed: '구매가 확정됐어요 — 정산을 기다려요',
    cancelled: '취소된 주문이에요',
  },
};

const STAGE_LABEL: Record<OrderStage, string> = {
  brief: '요구사항 제출',
  working: '작업 중',
  delivered: '납품 확인',
  confirmed: '구매 확정',
  cancelled: '취소됨',
};

/** 지금 이 쪽이 할 일이 있으면 warning, 기다리는 중이면 info */
function stageColor(stage: OrderStage, view: OrderView): Color {
  if (stage === 'confirmed') return 'success';
  if (stage === 'cancelled') return 'error';
  const mine = view === 'buyer' ? stage === 'brief' || stage === 'delivered' : stage === 'working';
  return mine ? 'warning' : 'info';
}

function MarketOrderPage({ params }: { params: OrderParams }) {
  const uid = useId();
  const view: OrderView = useHashParam('view') === 'seller' ? 'seller' : 'buyer';
  const [{ service, initial }] = useState(() => {
    const parsed = orderFromParams(params);
    if (parsed) return { service: parsed.service, initial: freshOrder(parsed.service, parsed.order) };
    const demo = demoOrder();
    return { service: demo.service, initial: demo.state };
  });
  const [state, dispatch] = useReducer(orderReducer, initial);
  const [message, announce] = useAnnouncer();
  const [dialog, setDialog] = useState<'confirm' | 'cancel' | 'extend' | null>(null);
  const [focus, setFocus] = useState<{ tick: number; target: string | null }>({ tick: 0, target: null });
  const timers = useRef<number[]>([]);
  const replies = useRef(0);
  const stepsRef = useRef<HTMLUListElement>(null);
  const current = stepIndex(state);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const seller = sellerOf(service);
  const total = won(orderTotal(service, state.order));
  const stageTitleId = `${uid}-stage`;
  const bannersId = `${uid}-banners`;

  // 좁으면 core Steps가 옆으로 스크롤된다 — 지금 단계를 가운데로(처음에는 바로, 그 뒤로는 미끄러지며)
  const stepsMoved = useRef(false);
  useEffect(() => {
    const list = stepsRef.current;
    const step = list?.querySelector<HTMLElement>('[aria-current="step"]') ?? list?.lastElementChild;
    if (!list || !(step instanceof HTMLElement) || list.scrollWidth <= list.clientWidth) return;
    const offset = step.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
    list.scrollTo({ left: offset - (list.clientWidth - step.offsetWidth) / 2, behavior: stepsMoved.current ? scrollBehavior() : 'auto' });
    stepsMoved.current = true;
  }, [current]);

  // 단계가 바뀌면 그 카드 제목으로(누른 버튼이 사라지므로), 요청을 보내면 알림 줄로 포커스
  useEffect(() => {
    if (focus.target) document.getElementById(focus.target)?.focus();
  }, [focus]);
  const focusOn = (target: string) => setFocus((current) => ({ tick: current.tick + 1, target }));

  /** 구매자로 볼 때 판매자가 잠시 뒤 답한다(데모) */
  const sellerSays = (text: string, ms = 1600) => {
    if (view !== 'buyer') return;
    timers.current.push(window.setTimeout(() => dispatch({ type: 'message', from: 'seller', text, at: Date.now() }), ms));
  };

  const act = (intent: OrderIntent) => {
    dispatch({ ...intent, at: Date.now() } as OrderAction);
    switch (intent.type) {
      case 'brief':
        notify.success('요구사항을 보냈어요. 작업이 시작돼요.');
        focusOn(stageTitleId);
        sellerSays(`요구사항 잘 받았어요. ${dueDate(intent.days)}까지 첫 결과물을 보내 드릴게요!`);
        break;
      case 'message':
        if (intent.from === 'buyer') sellerSays(sellerReply(replies.current++));
        break;
      case 'deliver':
        notify.success(`${state.deliveries.length + 1}차 납품을 보냈어요.`);
        focusOn(stageTitleId);
        break;
      case 'revise':
        notify.info('수정을 요청했어요.');
        focusOn(stageTitleId);
        sellerSays('수정 요청 확인했어요. 반영해서 다시 보내 드릴게요.');
        break;
      case 'confirm':
        if (!intent.auto) notify.success('구매를 확정했어요.');
        focusOn(stageTitleId);
        sellerSays('구매 확정 고마워요! 또 필요하시면 언제든 말씀 주세요.', 2000);
        break;
      case 'review':
        notify.success('후기를 남겼어요. 고마워요!');
        focusOn(stageTitleId);
        break;
      case 'extend':
        notify.info('마감 연장을 요청했어요.');
        focusOn(bannersId);
        break;
      case 'cancel':
        if (state.stage === 'brief') {
          notify.info('주문을 취소했어요.');
          focusOn(stageTitleId);
        } else {
          notify.info('취소를 요청했어요.');
          focusOn(bannersId);
        }
        break;
      case 'extend-answer':
      case 'extend-withdraw':
      case 'cancel-answer':
      case 'cancel-withdraw':
        focusOn(stageTitleId);
        break;
    }
  };

  /** 보는 쪽 — 주소에 남겨 판매자 화면을 바로 열 수 있게 */
  const setView = (next: OrderView) => {
    if (next === view) return;
    window.location.hash = layoutPage(MARKET_ORDER_ID, { ...params, view: next === 'seller' ? 'seller' : undefined });
  };

  return (
    <MarketSite current="order">
      <div className="market-order">
        <header className="market-order-head">
          <div className="market-order-head-text">
            <p className="market-order-number">
              주문 {state.number} · {longDate(state.paidAt)} 결제
            </p>
            <h1 className="market-order-title">주문 진행</h1>
            <p className="market-order-byline">
              <a href={marketHref.service(service.id)}>{service.title}</a>
              <span className="market-order-muted"> · {seller.name}</span>
            </p>
          </div>
          <Join segmented role="group" aria-label="보는 쪽" className="market-order-view">
            {(['buyer', 'seller'] as const).map((value) => (
              <Button key={value} size="sm" aria-pressed={view === value} onClick={() => setView(value)}>
                {value === 'buyer' ? '구매자로 보기' : '판매자로 보기'}
              </Button>
            ))}
          </Join>
        </header>

        <Card variant="border" className="market-order-progress">
          <Card.Body className="market-order-progress-body">
            <Steps
              ref={stepsRef}
              aria-label="주문 단계"
              className="market-order-steps"
              steps={ORDER_STEPS.map((step) => ({ label: step.label, content: <Icon name={step.icon} size={14} /> }))}
              currentStep={current}
              color={state.stage === 'cancelled' ? 'error' : undefined}
            />
            <p className="market-order-status">
              <Badge size="sm" variant="soft" color={stageColor(state.stage, view)}>
                {STAGE_LABEL[state.stage]}
              </Badge>
              <span>{state.stage === 'working' && state.revision ? (view === 'buyer' ? '요청한 수정을 반영하고 있어요' : '수정 요청을 반영해 다시 납품해 주세요') : STATUS[view][state.stage]}</span>
              {state.dueAt && state.stage === 'working' && <span className="market-order-muted">· 마감 {longDate(state.dueAt)}</span>}
            </p>
          </Card.Body>
        </Card>

        <OrderBanners id={bannersId} state={state} view={view} act={act} />

        <div className="market-order-grid">
          <div className="market-order-main">
            <div key={`${state.stage}-${view}-${state.deliveries.length}-${state.review ? 1 : 0}`} className="market-order-stage">
              <OrderStagePanel
                service={service}
                state={state}
                view={view}
                titleId={stageTitleId}
                act={act}
                onConfirm={() => setDialog('confirm')}
                onExtend={() => setDialog('extend')}
                announce={announce}
              />
            </div>
            <OrderThread service={service} state={state} view={view} onSend={(text) => act({ type: 'message', from: view, text })} />
          </div>
          <aside className="market-order-side" aria-label="주문 정보">
            <OrderSide service={service} state={state} view={view} onCancel={() => setDialog('cancel')} />
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={dialog === 'confirm'}
        total={total}
        sellerName={seller.name}
        onClose={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          act({ type: 'confirm' });
        }}
      />
      <CancelDialog
        open={dialog === 'cancel'}
        stage={state.stage}
        total={total}
        onClose={() => setDialog(null)}
        onSubmit={(reason, detail) => {
          setDialog(null);
          act({ type: 'cancel', reason, detail });
        }}
      />
      {state.dueAt && (
        <ExtendDialog
          open={dialog === 'extend'}
          dueAt={state.dueAt}
          onClose={() => setDialog(null)}
          onSubmit={(days, reason) => {
            setDialog(null);
            act({ type: 'extend', days, reason });
          }}
        />
      )}
      <LiveRegion message={message} />
    </MarketSite>
  );
}
