/* 스프레드시트 격자 — 머리 행 · 행 번호 · 셀 · 열 폭 손잡이를 그린다. 상태 · 키는 SpreadsheetLayout이 쥔다. owner: 54 */
import { forwardRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { colName, display, inRange, isError, key, type Range, type Sheet, type Value } from './spreadsheet-model';

export const ROW_H = 28;
export const HEAD_H = 28;
export const ROWHEAD_W = 48;

export interface SpreadsheetGridProps {
  uid: string;
  sheet: Sheet;
  value: (r: number, c: number) => Value;
  active: { r: number; c: number };
  range: Range;
  freeze: boolean;
  /** 막 바뀐 칸(붙여넣기 · 정렬) — 한 번 물든다 */
  flash: Range | null;
  /** 끌어서 넣는 참조(수식 편집 중) */
  pointing: Range | null;
  onCellPointerDown: (event: ReactPointerEvent<HTMLElement>, r: number, c: number) => void;
  onCellDoubleClick: (r: number, c: number) => void;
  onHeaderPointerDown: (event: ReactPointerEvent<HTMLElement>, axis: 'row' | 'col', index: number) => void;
  onResizeStart: (event: ReactPointerEvent<HTMLElement>, c: number) => void;
  onAutofit: (c: number) => void;
  /** 셀 위에 뜨는 입력칸(키 받는 곳) */
  children?: ReactNode;
}

export const lefts = (widths: readonly number[]) => {
  const list = [0];
  for (const w of widths) list.push(list[list.length - 1] + w);
  return list;
};

export const SpreadsheetGrid = forwardRef<HTMLDivElement, SpreadsheetGridProps>(
  (
    { uid, sheet, value, active, range, freeze, flash, pointing, onCellPointerDown, onCellDoubleClick, onHeaderPointerDown, onResizeStart, onAutofit, children },
    ref,
  ) => {
    const columns = `${ROWHEAD_W}px ${sheet.widths.map((w) => `${w}px`).join(' ')}`;
    const width = ROWHEAD_W + sheet.widths.reduce((sum, w) => sum + w, 0);
    const colSelected = (c: number) => range.c1 <= c && c <= range.c2;
    const rowSelected = (r: number) => range.r1 <= r && r <= range.r2;
    const wholeCol = range.r1 === 0 && range.r2 === sheet.rows - 1;
    const wholeRow = range.c1 === 0 && range.c2 === sheet.cols - 1;

    return (
      <div
        ref={ref}
        className="spreadsheet-sheet"
        role="grid"
        aria-labelledby={`${uid}-title`}
        aria-rowcount={sheet.rows + 1}
        aria-colcount={sheet.cols + 1}
        aria-multiselectable="true"
        data-freeze={freeze || undefined}
        style={{ '--_cols': columns, width } as CSSProperties}
      >
        <div className="spreadsheet-row spreadsheet-head" role="row" aria-rowindex={1}>
          <span
            className="spreadsheet-corner"
            role="columnheader"
            aria-label="전체 선택"
            onPointerDown={(event) => onHeaderPointerDown(event, 'row', -1)}
          />
          {sheet.widths.map((_, c) => (
            <span
              key={c}
              className="spreadsheet-colhead"
              role="columnheader"
              aria-colindex={c + 2}
              data-selected={colSelected(c) || undefined}
              data-whole={(wholeCol && colSelected(c)) || undefined}
              onPointerDown={(event) => onHeaderPointerDown(event, 'col', c)}
            >
              {colName(c)}
              <span
                className="spreadsheet-resize"
                aria-hidden="true"
                title="끌어서 폭 바꾸기 · 두 번 눌러 내용에 맞추기"
                onPointerDown={(event) => {
                  event.stopPropagation();
                  onResizeStart(event, c);
                }}
                onDoubleClick={() => onAutofit(c)}
              />
            </span>
          ))}
        </div>
        {Array.from({ length: sheet.rows }, (_, r) => (
          <div key={r} className="spreadsheet-row" role="row" aria-rowindex={r + 2} data-frozen={(freeze && r === 0) || undefined}>
            <span
              className="spreadsheet-rowhead"
              role="rowheader"
              data-selected={rowSelected(r) || undefined}
              data-whole={(wholeRow && rowSelected(r)) || undefined}
              onPointerDown={(event) => onHeaderPointerDown(event, 'row', r)}
            >
              {r + 1}
            </span>
            {sheet.widths.map((_, c) => {
              const v = value(r, c);
              const raw = sheet.cells[key(r, c)];
              const selected = inRange(range, r, c);
              const isActive = active.r === r && active.c === c;
              return (
                <span
                  key={c}
                  id={`${uid}-${r}-${c}`}
                  className="spreadsheet-cell"
                  role="gridcell"
                  aria-colindex={c + 2}
                  aria-selected={selected}
                  data-cell={`${r},${c}`}
                  data-active={isActive || undefined}
                  data-in-range={(selected && !isActive) || undefined}
                  data-num={typeof v === 'number' || undefined}
                  data-error={isError(v) || undefined}
                  data-formula={raw?.startsWith('=') || undefined}
                  data-flash={(flash && inRange(flash, r, c)) || undefined}
                  data-pointing={(pointing && inRange(pointing, r, c)) || undefined}
                  onPointerDown={(event) => onCellPointerDown(event, r, c)}
                  onDoubleClick={() => onCellDoubleClick(r, c)}
                >
                  {display(v)}
                </span>
              );
            })}
          </div>
        ))}
        {children}
      </div>
    );
  },
);
SpreadsheetGrid.displayName = 'SpreadsheetGrid';
