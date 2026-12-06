import React, { forwardRef, useRef } from 'react';
import { Icon } from './Icon';
import { useCountUp } from './motion';
import { cx } from './utils';

export type StatsDirection = 'horizontal' | 'vertical';

const DIRECTION: Record<StatsDirection, string> = {
  horizontal: 'nw-stat--horizontal',
  vertical: 'nw-stat--vertical',
};

export type StatFigurePosition = 'end' | 'top';

const FIGURE_POSITION: Record<StatFigurePosition, string | undefined> = {
  end: undefined,
  top: 'nw-stat--figure-top',
};

export type StatSize = 'sm' | 'md';

const SIZE: Record<StatSize, string | undefined> = {
  sm: 'nw-stat--sm',
  md: undefined,
};

export type StatFigureTile = 'soft' | 'solid';

const FIGURE_TILE: Record<StatFigureTile, string> = {
  soft: 'nw-stat__figure--soft',
  solid: 'nw-stat__figure--solid',
};

export type StatDeltaFormat = 'percent' | 'point' | 'number';

/** 이전 값과 비교한 변화. 부호·추세 아이콘·좋고 나쁨 색과 읽을 문장을 Stat이 만든다 */
export interface StatDelta {
  /** 변화량. 양수면 오름, 음수면 내림. 반올림해 0이면 "변동 없음" */
  value: number;
  /**
   * 단위. percent = 12.4%, point = 0.3%p(비율끼리의 차이), number = 단위 없는 수
   * @default 'percent'
   */
  format?: StatDeltaFormat;
  /** 소수 자릿수. 기본은 percent·point 1, number 0 */
  digits?: number;
  /**
   * 좋은 방향. 오르면 좋은 지표(매출) = up, 내리면 좋은 지표(이탈률·응답 시간) = down
   * @default 'up'
   */
  goodWhen?: 'up' | 'down';
  /**
   * 읽을 문장의 비교 대상
   * @default '이전 대비'
   */
  label?: string;
}

type DeltaTone = 'good' | 'bad' | 'flat';

const DELTA_TONE: Record<DeltaTone, string> = {
  good: 'nw-stat__delta--good',
  bad: 'nw-stat__delta--bad',
  flat: 'nw-stat__delta--flat',
};

const DELTA_UNIT: Record<StatDeltaFormat, { text: string; spoken: string }> = {
  percent: { text: '%', spoken: '퍼센트' },
  point: { text: '%p', spoken: '퍼센트포인트' },
  number: { text: '', spoken: '' },
};

/** 변화를 글자로: 보이는 글자(부호 포함), 읽을 문장, 방향, 색 */
export function describeStatDelta({ value, format = 'percent', digits, goodWhen = 'up', label = '이전 대비' }: StatDelta) {
  const places = digits ?? (format === 'number' ? 0 : 1);
  const size = Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places });
  const flat = Number(Math.abs(value).toFixed(places)) === 0;
  const direction = flat ? 'flat' : value > 0 ? 'up' : 'down';
  const tone: DeltaTone = flat ? 'flat' : direction === goodWhen ? 'good' : 'bad';
  const unit = DELTA_UNIT[format];
  const sign = direction === 'up' ? '+' : direction === 'down' ? '−' : '';
  return {
    direction,
    tone,
    text: `${sign}${size}${unit.text}`,
    spoken: flat
      ? `${label} 변동 없음`
      : `${label} ${size}${unit.spoken} ${direction === 'up' ? '증가' : '감소'}, ${tone === 'good' ? '개선' : '악화'}`,
  };
}

function StatDeltaBadge({ delta }: { delta: StatDelta }) {
  const { direction, tone, text, spoken } = describeStatDelta(delta);
  return (
    <span className={cx('nw-stat__delta', DELTA_TONE[tone])}>
      <Icon name={direction === 'up' ? 'trending-up' : direction === 'down' ? 'trending-down' : 'minus'} size="1em" />
      <span aria-hidden="true">{text}</span>
      <span className="nw-sr-only">{spoken}</span>
    </span>
  );
}

export interface StatItem {
  /** 고유 식별자 */
  id: string;

  /** 지표 이름 */
  title: React.ReactNode;

  /** 지표 값 */
  value: React.ReactNode;

  /** 값 아래 보조 설명 */
  description?: React.ReactNode;

  /** 이전 대비 변화 — 설명 줄 앞에 추세 아이콘·부호·색으로 그린다 */
  delta?: StatDelta;

  /** 아이콘. 기본은 오른쪽, Stat `figurePosition="top"`이면 제목 위 */
  figure?: React.ReactNode;

  /**
   * 아이콘을 둥근 네모 타일 가운데에 담는다. `soft`는 옅은 바탕, `solid`는 강조색 바탕(대표 지표 하나에).
   * 생략하면 타일 없이 아이콘만 놓인다.
   */
  figureTile?: StatFigureTile;

  /** 아래쪽 액션 영역 */
  actions?: React.ReactNode;

  /** 이 항목만 카운트업을 켜거나 끈다. 생략하면 Stat의 `countUp`을 따른다 */
  countUp?: boolean;

  /**
   * 칸 전체를 누르는 버튼으로 만든다(팔로워 목록 · 상세 보고서로 넘어가기).
   * `actions`와 함께 쓰지 않는다 — 버튼 안에 버튼을 둘 수 없어 actions는 그리지 않는다.
   */
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;

  /** 칸 전체를 링크로 만든다(onClick과 함께 주면 링크 + 클릭 핸들러) */
  href?: string;

  /** 누르는 칸의 접근성 이름. 주지 않으면 칸의 글자 전체(제목 · 값 · 설명) */
  label?: string;
}

export interface StatProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 지표 목록 */
  items: StatItem[];

  /**
   * 배치 방향
   * @default 'horizontal'
   */
  direction?: StatsDirection;

  /**
   * 그림자
   * @default true
   */
  shadow?: boolean;

  /**
   * 테두리·바탕·그림자 없이 지표만. 이미 카드 안에 넣을 때 쓴다(바깥 여백도 없앤다)
   * @default false
   */
  bare?: boolean;

  /**
   * 아이콘(`figure`) 자리. `end`는 오른쪽 세로 가운데, `top`은 제목 위(한 열, KPI 카드).
   * @default 'end'
   */
  figurePosition?: StatFigurePosition;

  /**
   * 값이 화면에 보이면 0부터 세어 올린다(값이 바뀌면 지금 값에서 새 값까지).
   * 숫자이거나 숫자 하나를 담은 문자열(`4,200` `₩128,400,000` `31.4K` `1.2%` `148건`)이고,
   * 다 센 모습이 원래 표기와 글자 하나까지 같을 때만 센다. 나머지 값은 그대로 보여 준다.
   * reduced motion에서는 바로 최종값.
   * @default false
   */
  countUp?: boolean;

  /**
   * 크기. `sm` = 작은 카드 하나에 지표 하나(KPI 카드 줄) — 상자 폭을 다 채우고, 값은 그 폭에 맞춰
   * 줄어들며(xl~3xl, ₩ 금액도 잘리지 않게) 설명은 줄을 바꾸고 아이콘은 위에 붙는다.
   * @default 'md'
   */
  size?: StatSize;
}

/** 셀 때 쓰는 로캘 — 아래 검사로 원래 표기(쉼표 묶음, 점 소수)와 같은지 확인한다 */
const COUNT_LOCALE = 'en-US';

/** 앞뒤 글자(숫자 아님) + 숫자 하나 */
const COUNTABLE = /^(\D*?)(-?\d[\d,]*(?:\.\d+)?)(\D*)$/;

interface Countable {
  /** 원래 표기 — 보조기기가 읽고, 다 세면 이것만 남는다 */
  text: string;
  prefix: string;
  suffix: string;
  value: number;
  format: Intl.NumberFormatOptions;
}

/** 표기를 바꾸지 않고 셀 수 있으면 나눠 준다. 아니면 null (그대로 보여 준다) */
function toCountable(node: React.ReactNode): Countable | null {
  if (typeof node !== 'number' && typeof node !== 'string') return null;
  const text = String(node);
  const match = COUNTABLE.exec(text);
  if (!match) return null;
  const [, prefix, digits, suffix] = match;
  const value = Number(digits.replace(/,/g, ''));
  // -0과 지수 표기(1e-7)는 카운트업 결과가 원래 글자와 달라진다
  if (!Number.isFinite(value) || Object.is(value, -0) || /e/i.test(String(value))) return null;
  const decimals = digits.split('.')[1]?.length ?? 0;
  const format: Intl.NumberFormatOptions = {
    useGrouping: digits.includes(','),
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  };
  // 되살린 글자가 원래와 다르면(007, 1,00,000, 정밀도 손실) 세지 않는다
  if (new Intl.NumberFormat(COUNT_LOCALE, format).format(value) !== digits) return null;
  return { text, prefix, suffix, value, format };
}

/**
 * 세는 동안에는 원래 표기(투명 — 폭을 잡고 보조기기가 읽는다) 위에 세는 숫자(aria-hidden)를 겹친다.
 * 다 세면 원래 표기만 남는다. 화면에 30% 보일 때 시작한다.
 */
function StatCount({ text, prefix, suffix, value, format }: Countable) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = prefix + useCountUp(value, { format, locale: COUNT_LOCALE, start: 'visible', ref }) + suffix;
  const counting = shown !== text;
  return (
    <span ref={ref} className={cx('nw-stat__count', counting && 'is-counting')}>
      <span className="nw-stat__count-final">{text}</span>
      {counting && (
        <span className="nw-stat__count-live" aria-hidden="true">
          {shown}
        </span>
      )}
    </span>
  );
}

/**
 * NEOWAVE Stat — `nw-stat`
 *
 * 지표 여러 개를 한 카드 안에 구분선으로 나눠 놓는다. `countUp`이면 숫자 값이 보일 때 세어 올라간다.
 * 항목에 `onClick`이나 `href`를 주면 칸 전체가 버튼 · 링크가 된다(팔로워 수 → 팔로워 목록).
 *
 * @example
 * ```tsx
 * <Stat
 *   countUp
 *   items={[
 *     { id: 'v', title: '방문자', value: '31K', description: '지난달 대비 +12%' },
 *     { id: 'o', title: '주문', value: '4,200', description: '오늘 +38' },
 *   ]}
 * />
 * <Stat bare items={[{ id: 'r', title: '매출', value: '₩128M', delta: { value: 12.4 }, description: '지난달 대비' }]} />
 * ```
 */
export const Stat = forwardRef<HTMLDivElement, StatProps>(({
  items,
  direction = 'horizontal',
  shadow = true,
  bare = false,
  countUp = false,
  figurePosition = 'end',
  size = 'md',
  className,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cx(
      'nw-stat',
      DIRECTION[direction],
      FIGURE_POSITION[figurePosition],
      SIZE[size],
      shadow && !bare && 'nw-stat--shadow',
      bare && 'nw-stat--bare',
      className,
    )}
    {...props}
  >
    {items.map((item) => {
      const count = (item.countUp ?? countUp) ? toCountable(item.value) : null;
      // 누르는 칸은 button · a — 안쪽은 span(버튼 안에는 구문 요소만)
      const pressable = item.onClick !== undefined || item.href !== undefined;
      const Part = pressable ? 'span' : 'div';
      const parts = (
        <>
          {item.figure && (
            <Part
              className={cx(
                'nw-stat__figure',
                item.figureTile && 'nw-stat__figure--tile',
                item.figureTile && FIGURE_TILE[item.figureTile],
              )}
            >
              {item.figure}
            </Part>
          )}
          <Part className="nw-stat__title">{item.title}</Part>
          <Part className="nw-stat__value">{count ? <StatCount {...count} /> : item.value}</Part>
          {(item.description || item.delta) && (
            <Part className="nw-stat__desc">
              {item.delta && <StatDeltaBadge delta={item.delta} />}
              {item.description}
            </Part>
          )}
        </>
      );
      if (item.href !== undefined) {
        return (
          <a key={item.id} href={item.href} className="nw-stat__item nw-stat__item--action" aria-label={item.label} onClick={item.onClick}>
            {parts}
          </a>
        );
      }
      if (item.onClick) {
        return (
          <button key={item.id} type="button" className="nw-stat__item nw-stat__item--action" aria-label={item.label} onClick={item.onClick}>
            {parts}
          </button>
        );
      }
      return (
        <div key={item.id} className="nw-stat__item">
          {parts}
          {item.actions && <div className="nw-stat__actions">{item.actions}</div>}
        </div>
      );
    })}
  </div>
));

Stat.displayName = 'Stat';

export default Stat;
