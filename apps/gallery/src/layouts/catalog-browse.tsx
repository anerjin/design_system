import './catalog-browse.css';
import { useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Badge, Button, Checkbox, Drawer, Icon, Range, Select } from '@neowave/core';

/*
 * 목록 둘러보기 틀 — 쇼핑몰·강의 목록·서비스 마켓이 같이 쓴다.
 *
 *   필터 옆 칸(넓을 때) | 도구줄(필터 버튼 · 개수 · 정렬) · 적용한 필터 칩 · 카드 격자 · 더 보기
 *   좁을 때(컨테이너 1023px 이하) 필터는 시작 쪽 Drawer로 들어간다.
 *
 * 상태(검색어·필터·정렬·보이는 개수)와 카드 모양은 화면이 갖는다. 틀은 배치·서랍 열림·포커스만 맡는다:
 * 칩을 빼면 같은 자리의 칩(없으면 결과 개수)으로, 모두 지우면 결과 개수로 포커스를 옮긴다.
 * 스크롤 상자는 화면 쪽이다 — 옆 칸이 그 상자 안에서 붙어 있다(sticky).
 */

export interface CatalogChip {
  key: string;
  label: string;
  clear: () => void;
}

export interface CatalogSort<S extends string = string> {
  value: S;
  options: { value: S; label: string }[];
  onChange: (value: S) => void;
}

export interface CatalogBrowseProps<T, S extends string = string> {
  /** 필터 내용. 옆 칸과 서랍에 두 번 그리므로 id는 where로 나눈다 */
  filters: (where: 'side' | 'drawer') => ReactNode;
  /** 적용한 필터(칩). 개수가 필터 버튼에도 붙는다 */
  chips: CatalogChip[];
  /** 필터를 모두 푼다(검색어는 화면이 정한다) */
  onClearFilters: () => void;
  /** 거른 결과 전체 개수 */
  total: number;
  /** 개수 문장 — `(n) => <>상품 <strong>{n}</strong>개</>` */
  countLabel: (total: number) => ReactNode;
  /** 서랍 아래 버튼 — `(n) => `${n}개 상품 보기`` */
  showLabel: (total: number) => string;
  sort?: CatalogSort<S>;
  /** 지금 보이는 항목 */
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** 한 번에 늘리는 개수 — 등장 시차를 이 단위로 다시 센다 */
  pageSize: number;
  onMore?: () => void;
  /** 결과가 없을 때. clearAll은 필터를 풀고 결과 개수로 포커스를 옮긴다 */
  empty: (clearAll: () => void) => ReactNode;
  /** 목록 구역 이름(예: '상품 목록') */
  label: string;
  /** 개수와 정렬 사이에 더 놓을 것(보기 전환 등) */
  toolbar?: ReactNode;
  /** 카드 최소 폭 @default '196px' */
  minItemWidth?: string;
  className?: string;
}

export function CatalogBrowse<T, S extends string = string>({
  filters,
  chips,
  onClearFilters,
  total,
  countLabel,
  showLabel,
  sort,
  items,
  getKey,
  renderItem,
  pageSize,
  onMore,
  empty,
  label,
  toolbar,
  minItemWidth,
  className,
}: CatalogBrowseProps<T, S>) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const countRef = useRef<HTMLParagraphElement>(null);
  const chipsRef = useRef<HTMLUListElement>(null);

  const focusCount = () => requestAnimationFrame(() => countRef.current?.focus());
  const clearAll = () => {
    onClearFilters();
    focusCount();
  };
  /** 누른 칩이 사라지므로 같은 자리의 칩, 없으면 결과 개수로 */
  const refocusChips = (index: number) =>
    requestAnimationFrame(() => {
      const left = chipsRef.current?.querySelectorAll<HTMLElement>('.nw-badge__close');
      if (left?.length) left[Math.min(index, left.length - 1)].focus();
      else countRef.current?.focus();
    });

  const drawer = (
    <div className="catalog-browse-drawer">
      <header className="catalog-browse-head">
        <h2 id={`${uid}-drawer`}>필터</h2>
        <Button size="sm" variant="ghost" shape="circle" aria-label="필터 닫기" onClick={() => setOpen(false)}>
          <Icon name="x" size={16} />
        </Button>
      </header>
      {filters('drawer')}
      <Button color="primary" className="module-fill" onClick={() => setOpen(false)}>
        {showLabel(total)}
      </Button>
    </div>
  );

  return (
    <Drawer
      className={['catalog-browse', className].filter(Boolean).join(' ')}
      open={open}
      onOpenChange={setOpen}
      sidebar={drawer}
      sidebarClassName="catalog-browse-drawer-panel"
      sidebarProps={{ 'aria-labelledby': `${uid}-drawer` }}
    >
      <div className="catalog-browse-body" style={minItemWidth ? ({ '--catalog-browse-min': minItemWidth } as CSSProperties) : undefined}>
        <aside className="catalog-browse-side" aria-label="필터">
          <div className="catalog-browse-head">
            <h2>필터</h2>
            {chips.length > 0 && (
              <Button size="xs" variant="ghost" onClick={clearAll}>
                초기화
              </Button>
            )}
          </div>
          {filters('side')}
        </aside>

        <section className="catalog-browse-main" aria-label={label}>
          <div className="catalog-browse-toolbar">
            <Button size="sm" variant="surface" className="catalog-browse-filter-button" leftIcon={<Icon name="sliders-horizontal" size={14} />} onClick={() => setOpen(true)}>
              필터{chips.length > 0 && ` ${chips.length}`}
            </Button>
            <p ref={countRef} tabIndex={-1} className="catalog-browse-count" aria-live="polite">
              {countLabel(total)}
            </p>
            {toolbar}
            {sort && (
              <Select size="sm" className="catalog-browse-sort" aria-label="정렬" value={sort.value} onChange={(event) => sort.onChange(event.target.value as S)} options={sort.options} />
            )}
          </div>

          {chips.length > 0 && (
            <ul ref={chipsRef} className="catalog-browse-chips" aria-label="적용한 필터">
              {chips.map((chip, index) => (
                <li key={chip.key}>
                  <Badge
                    variant="outline"
                    closable
                    closeLabel={`${chip.label} 필터 빼기`}
                    onClose={() => {
                      chip.clear();
                      refocusChips(index);
                    }}
                  >
                    {chip.label}
                  </Badge>
                </li>
              ))}
              <li>
                <Button variant="link" inline onClick={clearAll}>
                  모두 지우기
                </Button>
              </li>
            </ul>
          )}

          {items.length ? (
            <>
              <ul className="catalog-browse-grid">
                {items.map((item, index) => (
                  <li key={getKey(item)} className="catalog-browse-item" style={{ '--_i': index % pageSize } as CSSProperties}>
                    {renderItem(item)}
                  </li>
                ))}
              </ul>
              <div className="catalog-browse-more">
                <span>
                  {total}개 중 {items.length}개
                </span>
                {onMore && items.length < total && (
                  <Button variant="surface" onClick={onMore}>
                    더 보기
                  </Button>
                )}
              </div>
            </>
          ) : (
            empty(clearAll)
          )}
        </section>
      </div>
    </Drawer>
  );
}

/* ---- 필터 칸 조각 -------------------------------------------------------- */

/** 필터 칸 묶음 — 묶음 사이 간격만 준다 */
export function CatalogFilters({ children }: { children: ReactNode }) {
  return <div className="catalog-browse-filters">{children}</div>;
}

/** 제목(legend)이 있는 필터 한 묶음. Radio·Checkbox 등을 children으로 */
export function CatalogFilterGroup({ legend, children }: { legend: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="catalog-browse-group">
      <legend className="catalog-browse-group-title">{legend}</legend>
      {children}
    </fieldset>
  );
}

export interface CatalogCheckOption<V extends string> {
  value: V;
  label: ReactNode;
  /** 옆에 흐리게 붙는 개수 */
  count?: number;
}

/** 여러 개 고르는 체크 묶음 */
export function CatalogFilterChecks<V extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: ReactNode;
  options: readonly CatalogCheckOption<V>[];
  value: readonly V[];
  onChange: (value: V[]) => void;
}) {
  return (
    <CatalogFilterGroup legend={legend}>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          label={
            option.count === undefined ? (
              option.label
            ) : (
              <span className="catalog-browse-check">
                {option.label}
                <span className="catalog-browse-check-count">{option.count}</span>
              </span>
            )
          }
          checked={value.includes(option.value)}
          onChange={(event) => onChange(event.target.checked ? [...value, option.value] : value.filter((v) => v !== option.value))}
        />
      ))}
    </CatalogFilterGroup>
  );
}

/** 상한 하나를 고르는 범위(가격 등) — 제목 옆에 지금 값, 아래에 양 끝 */
export function CatalogFilterRange({
  id,
  label,
  valueText,
  ends,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: ReactNode;
  /** 제목 옆과 스크린 리더 값 */
  valueText: string;
  ends: [string, string];
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="catalog-browse-group">
      <label className="catalog-browse-group-title" htmlFor={id}>
        {label} <span className="catalog-browse-range-value">{valueText}</span>
      </label>
      <Range id={id} size="sm" min={min} max={max} step={step} value={value} aria-valuetext={valueText} onChange={(event) => onChange(Number(event.target.value))} />
      <div className="catalog-browse-range-ends" aria-hidden="true">
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </div>
    </div>
  );
}
