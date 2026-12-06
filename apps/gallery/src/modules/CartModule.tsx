import './cart.css';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Alert, Badge, Button, DescriptionList, EmptyState, Icon, List, Modal, NumberInput, Progress, SlidingNumber } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { won } from '../shared/format';

/** 장바구니 한 줄 */
export interface CartModuleLine {
  /** 줄 키 — 같은 상품이라도 옵션이 다르면 다른 줄 */
  id: string;
  name: string;
  /** 옵션(크기·색). 이름 아래에 쓰고, 수량·빼기 버튼 이름에도 붙는다 */
  option?: string;
  /** 하나 값 */
  price: number;
  quantity: number;
  /** 왼쪽 그림. 없으면 상자 아이콘 */
  art?: ReactNode;
}

export interface CartModuleProps {
  /**
   * 담긴 상품. 주면 페이지가 상태를 쥐고 `onQuantityChange`·`onRemove`로 바꾼다.
   * 없으면 데모 상품으로 혼자 동작한다(상품 수 뱃지·초기화·주문 확인 Modal).
   */
  items?: CartModuleLine[];
  onQuantityChange?: (id: string, quantity: number) => void;
  onRemove?: (id: string) => void;
  /** 이 금액부터 배송비가 무료 @default 100000 */
  freeShipping?: number;
  /** @default 3000 */
  shippingFee?: number;
  /** 한 줄에 담을 수 있는 수량 @default 9 */
  maxQuantity?: number;
  /** 주면 '주문하기'가 이걸 부른다. 없으면 주문 내용 확인 Modal(데모) */
  onCheckout?: () => void;
  /** 빈 장바구니의 버튼. 없으면 '상품 다시 담기'(데모) */
  emptyAction?: ReactNode;
  /**
   * 최소 주문 금액. 상품 금액이 이보다 적으면 진행 상자가 이 금액까지 남은 돈을 보여 주고
   * 주문하기가 막힌다(아래에 "₩15,000부터 주문할 수 있어요"). 채우면 무료 배송 진행으로 돌아간다.
   * shippingFee가 0이고(포장 주문 등) 최소 금액도 채웠으면 진행 상자를 그리지 않는다.
   */
  minOrder?: number;
  /** 배송비 줄의 이름(배달팁 …). 주면 무료 배송 문장도 "<이름> 무료까지"로 바뀐다 @default '배송비' */
  shippingLabel?: string;
  /** @default '주문하기' */
  checkoutLabel?: ReactNode;
  /**
   * 상자 없이 — 모바일 화면의 flush 구역(카드 상자) 안에 그대로 놓을 때. 상품 줄은 List plain(줄 사이 선),
   * 진행 · 합계 · 주문하기는 여백 16px 안
   */
  plain?: boolean;
}

const DEMO: CartModuleLine[] = [
  { id: 'notebook', name: '그리드 노트', option: 'A5 · 차콜', price: 18000, quantity: 2 },
  { id: 'pouch', name: '데스크 파우치', option: '미디엄 · 샌드', price: 32000, quantity: 1 },
];

/**
 * 장바구니(NW-M-CART). 상품 줄(수량·빼기) → 무료 배송까지 남은 금액 → 합계 → 주문하기.
 * 쇼핑몰 레이아웃의 장바구니 서랍도 이 모듈이다 — 페이지가 줄을 쥐고 결제로 넘긴다.
 */
export function CartModule({
  items,
  onQuantityChange,
  onRemove,
  freeShipping = 100000,
  shippingFee = 3000,
  maxQuantity = 9,
  onCheckout,
  emptyAction,
  minOrder,
  shippingLabel,
  checkoutLabel = '주문하기',
  plain = false,
}: CartModuleProps = {}) {
  const uid = useId();
  const demo = items === undefined;
  const [own, setOwn] = useState(DEMO);
  const [open, setOpen] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const lines = items ?? own;
  const emptyRef = useRef<HTMLDivElement>(null);
  /** 뺀 줄의 자리 — 다음 렌더에서 그 자리(없으면 위) 줄의 빼기 버튼으로, 다 비면 빈 상태의 버튼으로 포커스를 옮긴다 */
  const refocus = useRef<number | null>(null);

  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const shipping = subtotal > 0 && subtotal < freeShipping ? shippingFee : 0;
  const toFree = Math.max(0, freeShipping - subtotal);
  const toMin = minOrder === undefined ? 0 : Math.max(0, minOrder - subtotal);
  const freeName = shippingLabel ? `${shippingLabel} 무료` : '무료 배송';
  // 기본은 지금 문구 그대로: "무료 배송까지 …" · "무료 배송 조건을 채웠어요"
  const freeText = `${freeName}까지`;

  useEffect(() => {
    const index = refocus.current;
    if (index === null) return;
    refocus.current = null;
    const target = lines.length
      ? document.getElementById(`${uid}-remove-${Math.min(index, lines.length - 1)}`)
      : emptyRef.current?.querySelector<HTMLElement>('button, a');
    target?.focus();
  }, [lines, uid]);

  // NumberInput이 1~maxQuantity 범위로 맞춘 값을 준다
  const setQuantity = (id: string, quantity: number) => {
    if (onQuantityChange) onQuantityChange(id, quantity);
    if (demo) setOwn((current) => current.map((line) => (line.id === id ? { ...line, quantity } : line)));
    setOrdered(false);
  };
  const remove = (id: string, index: number) => {
    refocus.current = index;
    if (onRemove) onRemove(id);
    if (demo) setOwn((current) => current.filter((line) => line.id !== id));
    setOrdered(false);
  };
  const reset = () => {
    setOwn(DEMO);
    setOrdered(false);
  };

  return (
    <>
      {demo && (
        <div className="module-row">
          <Badge variant="outline">상품 {count}개</Badge>
          <Button size="xs" variant="ghost" onClick={reset}>
            초기화
          </Button>
        </div>
      )}
      {lines.length ? (
        <>
          <List
            variant={plain ? 'plain' : undefined}
            aria-label="장바구니 상품"
            items={lines.map((line, index) => {
              const label = line.option ? `${line.name} ${line.option}` : line.name;
              return {
                id: line.id,
                leading: (
                  <span className="cart-art" aria-hidden="true">
                    {line.art ?? <Icon name="package" size={24} />}
                  </span>
                ),
                content: (
                  <div className="module-member">
                    <strong>{line.name}</strong>
                    {line.option && <span className="module-small">{line.option}</span>}
                    <span className="cart-price">{won(line.price)}</span>
                  </div>
                ),
                trailing: (
                  <Button id={`${uid}-remove-${index}`} variant="ghost" shape="circle" size="xs" aria-label={`${label} 빼기`} onClick={() => remove(line.id, index)}>
                    <Icon name="trash-2" size={14} />
                  </Button>
                ),
                wrapped: (
                  <div className="module-row">
                    {/* 1 밑으로는 내려가지 않는다 — 빼기는 옆의 휴지통 버튼(필드가 키 입력 중에 사라지지 않게) */}
                    <NumberInput
                      size="sm"
                      min={1}
                      max={maxQuantity}
                      value={line.quantity}
                      onChange={(quantity) => setQuantity(line.id, quantity)}
                      aria-label={`${label} 수량`}
                      decrementLabel={`${label} 수량 줄이기`}
                      incrementLabel={`${label} 수량 늘리기`}
                    />
                    <strong>{won(line.price * line.quantity)}</strong>
                  </div>
                ),
              };
            })}
          />
          <CartFoot plain={plain}>
            {/* 최소 주문 금액을 못 채웠으면 그것부터, 채웠으면 무료 배송까지(배송비가 아예 없으면 상자 없음) */}
            {(toMin > 0 || shippingFee > 0) && (
            <div className="cart-free">
              {toMin > 0 ? (
                <p className="cart-free-text">
                  최소 주문 금액까지 <strong>{won(toMin)}</strong> 남았어요
                </p>
              ) : (
                <p className="cart-free-text">
                  {toFree > 0 ? (
                    <>
                      {freeText} <strong>{won(toFree)}</strong> 남았어요
                    </>
                  ) : (
                    <>
                      <Icon name="circle-check" size={14} /> {freeName} 조건을 채웠어요
                    </>
                  )}
                </p>
              )}
              <Progress
                key={toMin > 0 ? 'min' : 'free'}
                size="sm"
                color={toMin > 0 || toFree > 0 ? 'neutral' : 'success'}
                value={toMin > 0 ? subtotal : Math.min(subtotal, freeShipping)}
                max={toMin > 0 ? minOrder : freeShipping}
                aria-label={toMin > 0 ? '최소 주문 금액까지 담은 금액' : `${freeName}까지 담은 금액`}
              />
            </div>
            )}
            {/* 수량을 바꾸면 합계와 최소 주문 · 무료 배송까지 남은 금액을 읽어 준다 */}
            <LiveRegion
              message={`합계 ${won(subtotal + shipping)}. ${
                toMin > 0
                  ? `최소 주문 금액까지 ${won(toMin)} 남았습니다.`
                  : toFree > 0
                    ? `${freeText} ${won(toFree)} 남았습니다.`
                    : `${freeName}입니다.`
              }`}
            />
            <DescriptionList
              layout="row"
              items={[
                { key: 'subtotal', label: '상품 금액', value: won(subtotal) },
                { key: 'shipping', label: shippingLabel ?? '배송비', value: shipping ? won(shipping) : '무료' },
                {
                  key: 'total',
                  label: '합계',
                  emphasis: true,
                  value: <SlidingNumber value={subtotal + shipping} locale="ko-KR" format={{ style: 'currency', currency: 'KRW' }} />,
                },
              ]}
            />
            <Button
              color="primary"
              block
              disabled={(demo && ordered) || toMin > 0}
              aria-describedby={toMin > 0 ? `${uid}-min` : undefined}
              onClick={() => (onCheckout ? onCheckout() : setOpen(true))}
            >
              {checkoutLabel}
            </Button>
            {toMin > 0 && (
              <p id={`${uid}-min`} className="cart-min-hint">
                {won(minOrder ?? 0)}부터 주문할 수 있어요
              </p>
            )}
            {ordered && <Alert color="success" description="예제 주문을 완료했습니다." />}
          </CartFoot>
        </>
      ) : (
        <EmptyState
          ref={emptyRef}
          size="sm"
          icon={<Icon name="shopping-bag" size={20} />}
          description="장바구니가 비어 있습니다."
          actions={
            emptyAction ?? (
              <Button size="sm" variant="surface" onClick={reset}>
                상품 다시 담기
              </Button>
            )
          }
        />
      )}
      {demo && (
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="주문 내용 확인"
          footer={
            <>
              <Button variant="surface" onClick={() => setOpen(false)}>
                취소
              </Button>
              <Button
                color="primary"
                onClick={() => {
                  setOrdered(true);
                  setOpen(false);
                }}
              >
                확인
              </Button>
            </>
          }
        >
          <p>
            상품 {count}개 · 총 {won(subtotal + shipping)}
          </p>
          <p className="module-note">장바구니 예제입니다. 실제 결제나 배송은 진행되지 않습니다.</p>
        </Modal>
      )}
    </>
  );
}

/** 줄 아래(진행 · 합계 · 주문하기) — plain이면 여백 16px 상자, 아니면 그대로 모듈 칸에 */
function CartFoot({ plain, children }: { plain: boolean; children: ReactNode }) {
  return plain ? <div className="cart-plain-foot">{children}</div> : <>{children}</>;
}
