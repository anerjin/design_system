import { useId } from 'react';
import { Button, Checkbox, Icon, NumberInput, Table, Tabs, type TableColumn } from '@neowave/core';
import { won } from '../shared/format';
import { PACKAGE_KEYS, PACKAGE_LABEL, type MarketService, type PackageKey, type ServiceFeature } from './market-data';

/*
 * 서비스 상세의 구매 쪽 — 주문 값 계산, 패키지 비교표, 구매 패널.
 *   넓을 때 구매 패널은 옆 칸(sticky), 좁을 때는 아래 막대 + 서랍(Drawer) 안. 두 곳이 같은 주문 값을 본다.
 */

export interface MarketOrder {
  pkg: PackageKey;
  /** 고른 옵션 id */
  options: string[];
  qty: number;
}

export const MAX_QTY = 10;

/** 패키지 × 수량 + 옵션(한 번씩) */
export function orderTotal(service: MarketService, order: MarketOrder): number {
  const options = service.options.filter((option) => order.options.includes(option.id));
  return service.packages[order.pkg].price * order.qty + options.reduce((sum, option) => sum + option.price, 0);
}

/** 작업일 — 옵션이 줄이거나 늘린다(하루보다 짧아지지 않는다) */
export function orderDays(service: MarketService, order: MarketOrder): number {
  const options = service.options.filter((option) => order.options.includes(option.id));
  return Math.max(1, service.packages[order.pkg].days + options.reduce((sum, option) => sum + (option.days ?? 0), 0));
}

const DUE = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
export const dueDate = (days: number, from = new Date()) => DUE.format(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days));

export const revisionsText = (revisions: number | null) => (revisions === null ? '무제한' : revisions === 0 ? '없음' : `${revisions}회`);

/* ---- 패키지 비교표 ---------------------------------------------------------- */

type CompareRow = { id: string; label: string; values: [ServiceFeature['values'][number], ServiceFeature['values'][number], ServiceFeature['values'][number]] };

const SELECTED: Record<PackageKey, string> = {
  standard: 'market-buy-compare--standard',
  deluxe: 'market-buy-compare--deluxe',
  premium: 'market-buy-compare--premium',
};

function CompareValue({ value }: { value: boolean | string }) {
  if (value === true) return <Icon name="check" size={16} className="market-buy-yes" aria-label="포함" />;
  if (value === false) return <Icon name="minus" size={16} className="market-buy-no" aria-label="없음" />;
  return <>{value}</>;
}

export interface MarketCompareProps {
  service: MarketService;
  selected: PackageKey;
  onSelect: (pkg: PackageKey) => void;
}

/** 패키지 비교 — 열마다 ‘선택’ 버튼, 고른 열은 바탕이 깔린다 */
export function MarketCompare({ service, selected, onSelect }: MarketCompareProps) {
  const pick = <T,>(get: (key: PackageKey) => T) => PACKAGE_KEYS.map(get) as [T, T, T];
  const rows: CompareRow[] = [
    { id: 'summary', label: '설명', values: pick((key) => service.packages[key].summary) },
    { id: 'price', label: '가격', values: pick((key) => won(service.packages[key].price)) },
    { id: 'days', label: '작업일', values: pick((key) => `${service.packages[key].days}일`) },
    { id: 'revisions', label: '수정 횟수', values: pick((key) => revisionsText(service.packages[key].revisions)) },
    ...service.features.map((feature, index) => ({ id: `f${index}`, label: feature.label, values: feature.values })),
    // 마지막 줄은 열마다 ‘선택’ 버튼
    { id: 'pick', label: '', values: [true, true, true] },
  ];
  const columns: TableColumn<CompareRow>[] = [
    { key: 'label', label: <span className="nw-sr-only">항목</span>, width: '22%' },
    ...PACKAGE_KEYS.map(
      (key, index): TableColumn<CompareRow> => ({
        key,
        align: 'center',
        label: (
          <span className="market-buy-compare-head">
            <span className="market-buy-compare-key">{PACKAGE_LABEL[key]}</span>
            {service.packages[key].name}
          </span>
        ),
        render: (_value, row) =>
          row.id === 'pick' ? (
            <Button
              size="sm"
              variant={key === selected ? 'solid' : 'outline'}
              color={key === selected ? 'primary' : undefined}
              pressed={key === selected}
              aria-label={`${PACKAGE_LABEL[key]} ${service.packages[key].name} 선택`}
              onClick={() => onSelect(key)}
            >
              {key === selected ? '선택됨' : '선택'}
            </Button>
          ) : (
            <CompareValue value={row.values[index]} />
          ),
      }),
    ),
  ];
  return (
    <div className={['market-buy-compare', SELECTED[selected]].join(' ')}>
      <Table
        size="sm"
        bordered
        columns={columns}
        data={rows}
        rowKey={(row) => row.id}
        rowClassName={(row) => (row.id === 'pick' ? 'market-buy-compare-pick' : '')}
      />
    </div>
  );
}

/* ---- 구매 패널 ------------------------------------------------------------ */

export interface MarketBuyPanelProps {
  service: MarketService;
  order: MarketOrder;
  onChange: (order: MarketOrder) => void;
  onBuy: () => void;
  onAsk: () => void;
  /** 옆 칸과 서랍에 하나씩 그리므로 id가 겹치지 않게 */
  where: 'side' | 'drawer';
}

export function MarketBuyPanel({ service, order, onChange, onBuy, onAsk, where }: MarketBuyPanelProps) {
  const uid = useId();
  const pkg = service.packages[order.pkg];
  const days = orderDays(service, order);
  const included = service.features.filter((feature) => feature.values[PACKAGE_KEYS.indexOf(order.pkg)] !== false);
  const panelId = `${uid}-${where}-package`;

  return (
    <div className="market-buy">
      <Tabs
        className="market-buy-tabs"
        variant="border"
        size="sm"
        justified
        listLabel="패키지"
        panels={false}
        controls={panelId}
        activeKey={order.pkg}
        items={PACKAGE_KEYS.map((key) => ({ key, label: PACKAGE_LABEL[key] }))}
        onChange={(key) => onChange({ ...order, pkg: key as PackageKey })}
      />
      <div id={panelId} className="market-buy-package" key={order.pkg}>
        <div className="market-buy-head">
          <strong className="market-buy-name">{pkg.name}</strong>
          <span className="market-buy-price">{won(pkg.price)}</span>
        </div>
        <p className="market-buy-summary">{pkg.summary}</p>
        <ul className="market-buy-meta">
          <li>
            <Icon name="clock" size={14} />
            작업일 {pkg.days}일
          </li>
          <li>
            <Icon name="refresh-cw" size={14} />
            수정 {revisionsText(pkg.revisions)}
          </li>
        </ul>
        {included.length > 0 && (
          <ul className="market-buy-includes" aria-label="포함된 것">
            {included.map((feature) => {
              const value = feature.values[PACKAGE_KEYS.indexOf(order.pkg)];
              return (
                <li key={feature.label}>
                  <Icon name="check" size={14} />
                  {feature.label}
                  {typeof value === 'string' && <span className="market-muted">{value}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {service.options.length > 0 && (
        <fieldset className="market-buy-options">
          <legend>추가 옵션</legend>
          {service.options.map((option) => (
            <Checkbox
              key={option.id}
              size="sm"
              checked={order.options.includes(option.id)}
              onChange={(event) =>
                onChange({
                  ...order,
                  options: event.target.checked ? [...order.options, option.id] : order.options.filter((id) => id !== option.id),
                })
              }
              label={
                <span className="market-buy-option">
                  <span>{option.label}</span>
                  <span className="market-buy-option-price">+{won(option.price)}</span>
                </span>
              }
              description={option.days ? (option.days < 0 ? `작업일 ${-option.days}일 단축` : `작업일 ${option.days}일 추가`) : undefined}
            />
          ))}
        </fieldset>
      )}

      <div className="market-buy-qty">
        <span id={`${uid}-${where}-qty`}>수량</span>
        <NumberInput
          size="sm"
          min={1}
          max={MAX_QTY}
          value={order.qty}
          onChange={(qty) => onChange({ ...order, qty })}
          aria-labelledby={`${uid}-${where}-qty`}
          decrementLabel="하나 줄이기"
          incrementLabel="하나 늘리기"
        />
      </div>

      <div className="market-buy-total">
        <span>총 금액</span>
        <strong>{won(orderTotal(service, order))}</strong>
      </div>
      <p className="market-buy-due">
        <Icon name="calendar" size={14} />
        {days}일 뒤 · {dueDate(days)}까지 받아요
      </p>

      <div className="market-buy-actions">
        <Button color="primary" block onClick={onBuy}>
          구매하기
        </Button>
        <Button variant="surface" block leftIcon={<Icon name="message-circle" size={16} />} aria-haspopup="dialog" onClick={onAsk}>
          판매자에게 문의
        </Button>
      </div>
      <p className="market-buy-safe">
        <Icon name="shield-check" size={14} />
        안전 결제 — 작업을 받았다고 확인해야 판매자에게 돈이 가요.
      </p>
    </div>
  );
}
