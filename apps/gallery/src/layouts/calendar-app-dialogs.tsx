/**
 * 캘린더(NW-L-CALENDAR) — 빠른 만들기 · 일정 미리보기(팝오버), 일정 편집 · 반복 범위 고르기(Modal). owner: 54
 *
 * 팝오버는 base-ui Popover를 트리거 없이 연다(초안 칸 · 누른 일정에 붙는다). Esc · 바깥 누름으로 닫힌다.
 */
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { Button, Checkbox, DatePicker, Fieldset, FieldsetHint, Icon, Input, Label, Modal, Select, Textarea } from '@neowave/core';
import {
  SOURCES,
  dateKey,
  dayDiff,
  dayLabel,
  fromTimeValue,
  parseKey,
  repeatLabel,
  repeatOptions,
  spanLabel,
  timeLabel,
  type CalendarSourceId,
  type Occurrence,
  type Placement,
  type Repeat,
} from './calendar-app-model';
import type { Draft } from './calendar-app-views';

const EDITABLE = SOURCES.filter((source) => source.id !== 'holiday');
const toneOf = (id: CalendarSourceId) => SOURCES.find((source) => source.id === id)!.tone;

/* ---- 팝오버 틀 ---------------------------------------------------------------------- */

interface CalendarPopoverProps {
  open: boolean;
  anchor: () => Element | null;
  onClose: () => void;
  tone?: string;
  /** 연 뒤 포커스 — 없으면 팝업 */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** 닫은 뒤 포커스 — false면 부르는 쪽이 옮긴다 */
  finalFocus?: () => HTMLElement | false;
  children: ReactNode;
}

function CalendarPopover({ open, anchor, onClose, tone, initialFocus, finalFocus, children }: CalendarPopoverProps) {
  return (
    <Popover.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Popover.Portal>
        <Popover.Positioner
          className="calendar-app-pop-positioner"
          anchor={anchor}
          side="right"
          align="start"
          sideOffset={8}
          collisionPadding={12}
        >
          <Popover.Popup className="calendar-app-pop" data-tone={tone} initialFocus={initialFocus} finalFocus={finalFocus}>
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/* ---- 빠른 만들기 ------------------------------------------------------------------- */

export interface QuickCreateProps {
  draft: Draft | null;
  anchor: () => Element | null;
  onClose: () => void;
  onSave: (title: string, source: CalendarSourceId) => void;
  onMore: (title: string, source: CalendarSourceId) => void;
  finalFocus: () => HTMLElement | false;
}

export function QuickCreate({ draft, anchor, onClose, onSave, onMore, finalFocus }: QuickCreateProps) {
  const title = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [source, setSource] = useState<CalendarSourceId>('mine');
  const open = draft?.phase === 'edit';
  const reset = () => setValue('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave(value.trim(), source);
    reset();
  };
  const when = draft
    ? draft.allDay && draft.days > 1
      ? spanLabel(draft, draft.date)
      : `${dayLabel(draft.date)} · ${spanLabel(draft)}`
    : '';
  return (
    <CalendarPopover
      open={open}
      anchor={anchor}
      tone={toneOf(source)}
      initialFocus={title}
      finalFocus={finalFocus}
      onClose={() => {
        reset();
        onClose();
      }}
    >
      <form className="calendar-app-quick" onSubmit={submit}>
        <Popover.Title className="calendar-app-pop-kicker">새 일정</Popover.Title>
        <Input
          ref={title}
          size="sm"
          aria-label="제목"
          placeholder="제목 추가"
          maxLength={60}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <Popover.Description className="calendar-app-pop-meta">
          <Icon name="clock" size={14} />
          {when}
        </Popover.Description>
        <div className="calendar-app-pop-source">
          <span className="calendar-app-dot" data-tone={toneOf(source)} aria-hidden="true" />
          <Select
            size="sm"
            aria-label="캘린더"
            value={source}
            onChange={(event) => setSource(event.target.value as CalendarSourceId)}
            options={EDITABLE.map((item) => ({ value: item.id, label: item.name }))}
          />
        </div>
        <div className="calendar-app-pop-actions">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onMore(value.trim(), source);
              reset();
            }}
          >
            자세히
          </Button>
          <Button size="sm" type="submit" color="primary">
            저장
          </Button>
        </div>
      </form>
    </CalendarPopover>
  );
}

/* ---- 미리보기 ---------------------------------------------------------------------- */

export interface EventPeekProps {
  peek: { occ: Occurrence; element: HTMLElement } | null;
  onClose: () => void;
  onEdit: (occ: Occurrence) => void;
  onDelete: (occ: Occurrence) => void;
}

export function EventPeek({ peek, onClose, onEdit, onDelete }: EventPeekProps) {
  const last = useRef(peek);
  if (peek) last.current = peek;
  const shown = last.current;
  if (!shown) return null;
  const { occ, element } = shown;
  const { event } = occ;
  const source = SOURCES.find((item) => item.id === event.source)!;
  const readOnly = event.source === 'holiday';
  return (
    <CalendarPopover
      open={!!peek}
      anchor={() => (element.isConnected ? element : null)}
      tone={source.tone}
      onClose={onClose}
      finalFocus={() => (element.isConnected ? element : false)}
    >
      <div className="calendar-app-peek">
        <div className="calendar-app-peek-head">
          <span className="calendar-app-dot" data-tone={source.tone} aria-hidden="true" />
          <Popover.Title className="calendar-app-peek-title">{event.title || '(제목 없음)'}</Popover.Title>
          <Popover.Close render={<Button size="xs" shape="circle" variant="ghost" />} aria-label="닫기">
            <Icon name="x" size={14} />
          </Popover.Close>
        </div>
        <Popover.Description className="calendar-app-pop-meta">
          <Icon name="clock" size={14} />
          {event.allDay && event.days > 1 ? spanLabel(event, occ.origin) : `${dayLabel(occ.date)} · ${spanLabel(event)}`}
        </Popover.Description>
        {event.repeat !== 'none' && (
          <p className="calendar-app-pop-meta">
            <Icon name="repeat" size={14} />
            {repeatLabel(event)}
          </p>
        )}
        {event.place && (
          <p className="calendar-app-pop-meta">
            <Icon name="map-pin" size={14} />
            {event.place}
          </p>
        )}
        <p className="calendar-app-pop-meta">
          <Icon name="calendar" size={14} />
          {source.name}
        </p>
        {event.note && <p className="calendar-app-peek-note">{event.note}</p>}
        {readOnly ? (
          <p className="calendar-app-peek-note">공휴일 캘린더는 바꿀 수 없어요.</p>
        ) : (
          <div className="calendar-app-pop-actions">
            <Button size="sm" variant="ghost" color="error" leftIcon={<Icon name="trash-2" size={14} />} onClick={() => onDelete(occ)}>
              삭제
            </Button>
            <Button size="sm" variant="surface" leftIcon={<Icon name="pencil" size={14} />} onClick={() => onEdit(occ)}>
              수정
            </Button>
          </div>
        )}
      </div>
    </CalendarPopover>
  );
}

/* ---- 편집(Modal) ------------------------------------------------------------------- */

export interface EditorValues {
  title: string;
  source: CalendarSourceId;
  date: string;
  /** 하루 종일 일정의 마지막 날 */
  endDate: string;
  allDay: boolean;
  start: string;
  end: string;
  repeat: Repeat;
  until: string | null;
  place: string;
  note: string;
}

export type EditorState = { mode: 'new'; values: EditorValues } | { mode: 'edit'; values: EditorValues; occ: Occurrence };

type FieldError = { field: 'end' | 'endDate' | 'until'; text: string };

function validate(values: EditorValues): FieldError | null {
  if (values.allDay) {
    if (values.endDate < values.date) return { field: 'endDate', text: '끝나는 날이 시작하는 날보다 빠를 수 없어요.' };
  } else {
    const start = fromTimeValue(values.start);
    const end = fromTimeValue(values.end);
    if (start === null || end === null || end <= start) return { field: 'end', text: '끝 시각이 시작 시각보다 늦어야 해요.' };
  }
  if (values.repeat !== 'none' && values.until && values.until < values.date)
    return { field: 'until', text: '반복 끝은 시작하는 날 뒤여야 해요.' };
  return null;
}

export interface EventEditorProps {
  state: EditorState | null;
  onClose: () => void;
  onSave: (values: EditorValues) => void;
  onDelete: (occ: Occurrence) => void;
}

export function EventEditor({ state, onClose, onSave, onDelete }: EventEditorProps) {
  const formId = useId();
  const [saving, setSaving] = useState(false);
  const last = useRef(state);
  if (state) last.current = state;
  const shown = last.current;
  return (
    <Modal
      open={!!state}
      onClose={onClose}
      size="md"
      title={shown?.mode === 'edit' ? '일정 수정' : '새 일정'}
      footer={
        <>
          {shown?.mode === 'edit' && (
            <Button
              variant="ghost"
              color="error"
              className="calendar-app-form-delete"
              leftIcon={<Icon name="trash-2" size={14} />}
              onClick={() => onDelete(shown.occ)}
            >
              삭제
            </Button>
          )}
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId} color="primary" loading={saving}>
            저장
          </Button>
        </>
      }
    >
      {shown && (
        <EditorForm
          key={shown.mode === 'edit' ? shown.occ.key : `new-${shown.values.date}-${shown.values.start}`}
          formId={formId}
          state={shown}
          onSaving={setSaving}
          onSave={onSave}
        />
      )}
    </Modal>
  );
}

interface EditorFormProps {
  formId: string;
  state: EditorState;
  onSaving: (saving: boolean) => void;
  onSave: (values: EditorValues) => void;
}

function EditorForm({ formId, state, onSaving, onSave }: EditorFormProps) {
  const id = useId();
  const [values, setValues] = useState(state.values);
  const [error, setError] = useState<FieldError | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const set = (patch: Partial<EditorValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setError(null);
  };
  const series = state.mode === 'edit' && state.occ.event.repeat !== 'none';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = validate(values);
    setError(problem);
    if (problem) {
      form.current?.querySelector<HTMLElement>(`#${CSS.escape(`${id}-${problem.field}`)}`)?.focus();
      return;
    }
    onSaving(true);
    window.setTimeout(() => {
      onSaving(false);
      onSave({ ...values, title: values.title.trim() });
    }, 350);
  };

  const invalid = (field: FieldError['field']) =>
    error?.field === field ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {};
  const hint = (field: FieldError['field']) =>
    error?.field === field && (
      <FieldsetHint key={error.text} id={`${id}-error`} color="error" role="alert">
        {error.text}
      </FieldsetHint>
    );
  const asDate = (key: string | null) => (key ? parseKey(key) : null);

  return (
    <form ref={form} id={formId} className="calendar-app-form" noValidate onSubmit={submit}>
      <Fieldset>
        <Label htmlFor={`${id}-title`}>제목</Label>
        <Input
          id={`${id}-title`}
          autoFocus
          value={values.title}
          maxLength={60}
          placeholder="(제목 없음)"
          onChange={(event) => set({ title: event.target.value })}
        />
      </Fieldset>
      <Checkbox size="sm" label="하루 종일" checked={values.allDay} onChange={(event) => set({ allDay: event.target.checked })} />
      <div className="calendar-app-form-row">
        <Fieldset>
          <Label htmlFor={`${id}-date`}>{values.allDay ? '시작하는 날' : '날짜'}</Label>
          <DatePicker
            id={`${id}-date`}
            size="md"
            value={asDate(values.date)}
            onChange={(date) => {
              if (!date) return;
              const key = dateKey(date);
              const span = dayDiff(values.date, values.endDate);
              set({ date: key, endDate: dateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + Math.max(0, span))) });
            }}
          />
        </Fieldset>
        {values.allDay ? (
          <Fieldset>
            <Label htmlFor={`${id}-endDate`}>끝나는 날</Label>
            <DatePicker
              id={`${id}-endDate`}
              size="md"
              value={asDate(values.endDate)}
              onChange={(date) => date && set({ endDate: dateKey(date) })}
              {...invalid('endDate')}
            />
            {hint('endDate')}
          </Fieldset>
        ) : (
          <div className="calendar-app-form-times">
            <Fieldset>
              <Label htmlFor={`${id}-start`}>시작</Label>
              <Input
                id={`${id}-start`}
                type="time"
                step={900}
                value={values.start}
                onChange={(event) => set({ start: event.target.value })}
              />
            </Fieldset>
            <Fieldset>
              <Label htmlFor={`${id}-end`}>끝</Label>
              <Input
                id={`${id}-end`}
                type="time"
                step={900}
                value={values.end}
                onChange={(event) => set({ end: event.target.value })}
                {...invalid('end')}
              />
            </Fieldset>
          </div>
        )}
      </div>
      {hint('end')}
      <div className="calendar-app-form-row">
        <Fieldset>
          <Label htmlFor={`${id}-repeat`}>반복</Label>
          <Select
            id={`${id}-repeat`}
            value={values.repeat}
            onChange={(event) => set({ repeat: event.target.value as Repeat })}
            options={repeatOptions(values.date)}
          />
        </Fieldset>
        {values.repeat !== 'none' && (
          <Fieldset>
            <Label htmlFor={`${id}-until`}>반복 끝</Label>
            <DatePicker
              id={`${id}-until`}
              size="md"
              clearable
              placeholder="끝 없음"
              value={asDate(values.until)}
              onChange={(date) => set({ until: date ? dateKey(date) : null })}
              {...invalid('until')}
            />
            {hint('until')}
          </Fieldset>
        )}
      </div>
      {series && <p className="calendar-app-form-note">반복 일정 전체에 적용돼요. 한 번만 바꾸려면 달력에서 그 일정을 끌어 옮기세요.</p>}
      <div className="calendar-app-form-row">
        <Fieldset>
          <Label htmlFor={`${id}-source`}>캘린더</Label>
          <Select
            id={`${id}-source`}
            value={values.source}
            onChange={(event) => set({ source: event.target.value as CalendarSourceId })}
            options={EDITABLE.map((item) => ({ value: item.id, label: item.name }))}
          />
        </Fieldset>
        <Fieldset>
          <Label htmlFor={`${id}-place`}>장소</Label>
          <Input
            id={`${id}-place`}
            value={values.place}
            maxLength={40}
            placeholder="예: 3층 회의실"
            onChange={(event) => set({ place: event.target.value })}
          />
        </Fieldset>
      </div>
      <Fieldset>
        <Label htmlFor={`${id}-note`}>메모</Label>
        <Textarea id={`${id}-note`} rows={3} value={values.note} maxLength={300} onChange={(event) => set({ note: event.target.value })} />
      </Fieldset>
    </form>
  );
}

/* ---- 반복 범위 --------------------------------------------------------------------- */

export type RepeatChoiceState = { kind: 'move'; occ: Occurrence; to: Placement } | { kind: 'delete'; occ: Occurrence };

export interface RepeatChoiceProps {
  choice: RepeatChoiceState | null;
  onClose: () => void;
  onPick: (scope: 'one' | 'all') => void;
}

export function RepeatChoice({ choice, onClose, onPick }: RepeatChoiceProps) {
  const last = useRef(choice);
  if (choice) last.current = choice;
  const shown = last.current;
  const del = shown?.kind === 'delete';
  const title = shown?.occ.event.title || '(제목 없음)';
  return (
    <Modal
      open={!!choice}
      onClose={onClose}
      size="sm"
      title="반복 일정이에요"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button variant="surface" color={del ? 'error' : undefined} onClick={() => onPick('all')}>
            {del ? '모든 반복 일정 지우기' : '모든 반복 일정'}
          </Button>
          <Button color={del ? 'error' : 'primary'} onClick={() => onPick('one')} autoFocus>
            {del ? '이 일정만 지우기' : '이 일정만'}
          </Button>
        </>
      }
    >
      <p className="calendar-app-choice">
        {shown?.kind === 'move'
          ? `‘${title}’을(를) ${dayLabel(shown.to.date)}${shown.occ.event.allDay ? '' : ` ${timeLabel(shown.to.start)}`}(으)로 옮겨요. 어느 일정에 적용할까요?`
          : `‘${title}’의 어느 일정을 지울까요?`}
      </p>
    </Modal>
  );
}
