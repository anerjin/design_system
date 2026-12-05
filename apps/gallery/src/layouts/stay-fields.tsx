import './stay-fields.css';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, Calendar, Icon, NumberInput, type CalendarRange, type IconName } from '@neowave/core';
import { addDays, dayText, startOfDay } from '../shared/time';
import { dayShort, nightsBetween } from './stay-data';

/*
 * 숙소 입력 조각 — 숙소 찾기의 검색 줄과 숙소 상세의 예약 칸이 같이 쓴다.
 *
 *   StayFieldButton  두 줄짜리 칸 버튼(작은 이름 + 지금 값). 아래 StayPanel을 펼친다(aria-expanded · controls)
 *   StayPanel        버튼 아래로 자리를 밀며 펼쳐지는 칸(겹쳐 뜨지 않는다 — 좁은 화면·카드 안에서도 같은 모양).
 *                    닫히면 inert, Esc로 닫고 포커스는 연 버튼으로(그건 부르는 쪽이 onClose에서)
 *   StayDatesPicker  core Calendar(range) + 고른 날 요약 · 날짜 지우기 · 완료
 *   StayGuestsPicker 성인 · 어린이 · 객실 NumberInput
 */

export interface StayGuests {
  adults: number;
  children: number;
  rooms: number;
}
export const DEFAULT_GUESTS: StayGuests = { adults: 2, children: 0, rooms: 1 };
export const guestsText = (g: StayGuests) =>
  `게스트 ${g.adults + g.children}명${g.children ? ` (어린이 ${g.children})` : ''}${g.rooms > 1 ? ` · 객실 ${g.rooms}` : ''}`;
export const datesText = (range: CalendarRange) =>
  range.start && range.end ? `${dayShort(range.start)} – ${dayShort(range.end)} · ${nightsBetween(range.start, range.end)}박` : range.start ? `${dayShort(range.start)} – 체크아웃?` : '날짜 추가';

/* ---- 칸 버튼 --------------------------------------------------------------- */

export interface StayFieldButtonProps {
  label: string;
  value: ReactNode;
  icon?: IconName;
  open: boolean;
  controls: string;
  invalid?: boolean;
  describedBy?: string;
  onClick: () => void;
  className?: string;
  buttonRef?: (node: HTMLButtonElement | null) => void;
}

export function StayFieldButton({ label, value, icon, open, controls, invalid, describedBy, onClick, className, buttonRef }: StayFieldButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={['stay-field', className].filter(Boolean).join(' ')}
      aria-expanded={open}
      aria-controls={controls}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      {icon && <Icon name={icon} size={16} className="stay-field-icon" />}
      <span className="stay-field-text">
        <span className="stay-field-label">{label}</span>
        <span className="stay-field-value">{value}</span>
      </span>
      <Icon name="chevron-down" size={14} className="stay-field-chevron" />
    </button>
  );
}

/* ---- 펼침 칸 --------------------------------------------------------------- */

export interface StayPanelProps {
  id: string;
  open: boolean;
  /** Esc — 닫고 연 버튼으로 포커스를 돌린다 */
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}

export function StayPanel({ id, open, onClose, label, children, className }: StayPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.toggleAttribute('inert', !open);
  }, [open]);
  return (
    <div
      ref={ref}
      id={id}
      role="group"
      aria-label={label}
      className={['stay-panel', className].filter(Boolean).join(' ')}
      data-open={open ? '' : undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="stay-panel-clip">
        <div className="stay-panel-inner">{children}</div>
      </div>
    </div>
  );
}

/* ---- 날짜 ---------------------------------------------------------------- */

export interface StayDatesPickerProps {
  range: CalendarRange;
  onChange: (range: CalendarRange) => void;
  /** @default 2 (좁으면 core Calendar가 한 달씩 쌓는다) */
  months?: 1 | 2;
  size?: 'sm' | 'md';
  /** 예약이 찬 밤 — 그 날에 체크인할 수 없지만 체크아웃은 된다 */
  isBooked?: (date: Date) => boolean;
  renderDay?: (date: Date) => ReactNode;
  /** 칠해 두기만 하는 기간(내 예약 등) */
  highlight?: CalendarRange;
  /** 완료 버튼 — 없으면 그리지 않는다 */
  onDone?: () => void;
  className?: string;
}

export function StayDatesPicker({ range, onChange, months = 2, size = 'md', isBooked, renderDay, highlight, onDone, className }: StayDatesPickerProps) {
  const today = startOfDay(Date.now());
  const nights = range.start && range.end ? nightsBetween(range.start, range.end) : 0;
  return (
    <div className={['stay-dates', className].filter(Boolean).join(' ')}>
      <Calendar
        mode="range"
        months={months}
        size={size}
        range={range}
        onRangeChange={onChange}
        defaultMonth={range.start ?? today}
        minDate={today}
        maxDate={addDays(today, 365)}
        isDateDisabled={isBooked}
        endOnDisabled
        renderDay={renderDay}
        highlight={highlight}
        rangeLabels={{ start: '체크인', end: '체크아웃' }}
      />
      <div className="stay-dates-foot">
        <p className="stay-dates-summary" aria-live="polite">
          {range.start && range.end ? (
            <>
              <strong key={nights}>{nights}박</strong> {dayText(range.start)} → {dayText(range.end)}
            </>
          ) : range.start ? (
            '체크아웃 날짜를 고르세요'
          ) : (
            '체크인 날짜를 고르세요'
          )}
        </p>
        <Button size="sm" variant="ghost" disabled={!range.start} onClick={() => onChange({ start: null, end: null })}>
          날짜 지우기
        </Button>
        {onDone && (
          <Button size="sm" color="primary" onClick={onDone}>
            완료
          </Button>
        )}
      </div>
    </div>
  );
}

/* ---- 인원 ---------------------------------------------------------------- */

export interface StayGuestsPickerProps {
  value: StayGuests;
  onChange: (value: StayGuests) => void;
  /** 이 숙소의 최대 인원 — 넘으면 + 를 막는다 */
  maxGuests?: number;
  /** 객실 수를 묻지 않는다(한 숙소 예약) */
  hideRooms?: boolean;
  onDone?: () => void;
}

export function StayGuestsPicker({ value, onChange, maxGuests = 16, hideRooms, onDone }: StayGuestsPickerProps) {
  const id = useId();
  const total = value.adults + value.children;
  const rows: { key: keyof StayGuests; label: string; hint: string; min: number; max: number }[] = [
    { key: 'adults', label: '성인', hint: '13세 이상', min: 1, max: Math.max(1, maxGuests - value.children) },
    { key: 'children', label: '어린이', hint: '2~12세', min: 0, max: Math.max(0, Math.min(8, maxGuests - value.adults)) },
    ...(hideRooms ? [] : [{ key: 'rooms' as const, label: '객실', hint: `성인 수까지`, min: 1, max: Math.min(5, value.adults) }]),
  ];
  return (
    <div className="stay-guests">
      {rows.map((row) => (
        <div key={row.key} className="stay-guests-row">
          <span id={`${id}-${row.key}`} className="stay-guests-label">
            <strong>{row.label}</strong>
            <span>{row.hint}</span>
          </span>
          <NumberInput
            className="stay-guests-input"
            size="sm"
            min={row.min}
            max={row.max}
            value={value[row.key]}
            aria-labelledby={`${id}-${row.key}`}
            decrementLabel={`${row.label} 줄이기`}
            incrementLabel={`${row.label} 늘리기`}
            onChange={(next) => {
              const updated = { ...value, [row.key]: next };
              updated.rooms = Math.min(updated.rooms, updated.adults);
              onChange(updated);
            }}
          />
        </div>
      ))}
      <div className="stay-guests-foot">
        <span className="stay-guests-total" aria-live="polite">
          {total >= maxGuests ? `이 숙소는 최대 ${maxGuests}명까지예요` : `모두 ${total}명`}
        </span>
        {onDone && (
          <Button size="sm" color="primary" onClick={onDone}>
            완료
          </Button>
        )}
      </div>
    </div>
  );
}
