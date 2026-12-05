/* 폼 빌더 — 고른 문항의 속성 패널(종류 · 질문 · 도움말 · 필수 · 종류별 설정 · 보일 조건). 상태는 FormBuilderLayout이 쥔다. owner: 54 */
import { useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { Button, FieldsetHint, Icon, Input, NumberInput, Select, Toggle } from '@neowave/core';
import { newId } from '../shared/ids';
import { moveWithin, useReorder } from '../shared/reorder';
import {
  OPS,
  TYPES,
  changeType,
  defaultRule,
  questionName,
  ruleSources,
  type DraftOption,
  type DraftQuestion,
  type Problem,
  type QuestionType,
  type Rule,
} from './form-builder-model';

const composing = (event: KeyboardEvent) => event.nativeEvent.isComposing || event.keyCode === 229;

/* ---- 선택지 · 항목 목록 — 손잡이로 순서, Enter로 다음 칸 추가, 빈 칸에서 Backspace로 지우기 ---- */
interface OptionListProps {
  uid: string;
  items: DraftOption[];
  noun: string;
  /** "기타(직접 입력)" 표시 · 추가 */
  allowOther?: boolean;
  invalid: boolean;
  onChange: (items: DraftOption[]) => void;
  announce: (message: string) => void;
}

function OptionList({ uid, items, noun, allowOther, invalid, onChange, announce }: OptionListProps) {
  const list = useRef<HTMLOListElement>(null);
  const ids = items.map((item) => item.id);
  const reorder = useReorder({
    ids,
    onMove: (id, to) => onChange(moveWithin(items, ids, id, to)),
    name: (id) => items.find((item) => item.id === id)?.label || noun,
    announce,
  });
  const focusAt = (index: number) =>
    requestAnimationFrame(() => list.current?.querySelectorAll<HTMLInputElement>('.form-builder-option input')[index]?.focus());
  const addAt = (index: number, other = false) => {
    const label = other ? '기타' : '';
    const item: DraftOption = { id: newId('o'), label, ...(other ? { other: true } : {}) };
    // 기타는 늘 맨 끝
    const regular = items.filter((entry) => !entry.other);
    const tail = items.filter((entry) => entry.other);
    const next = other ? [...items, item] : [...regular.slice(0, index), item, ...regular.slice(index), ...tail];
    onChange(next);
    focusAt(other ? next.length - 1 : index);
    announce(other ? '‘기타(직접 입력)’를 넣었어요.' : `${noun}을(를) 넣었어요.`);
  };
  const removeAt = (index: number) => {
    const gone = items[index];
    onChange(items.filter((_, i) => i !== index));
    focusAt(Math.max(0, index - 1));
    announce(`${noun} ‘${gone.label || '빈 칸'}’을(를) 지웠어요.`);
  };
  const regularCount = items.filter((item) => !item.other).length;

  return (
    <div className="form-builder-options">
      <ol ref={list} className="form-builder-option-list">
        {items.map((item, index) => {
          const row = reorder.rowProps(item.id);
          return (
            <li key={item.id} {...row} className="form-builder-option" data-other={item.other || undefined} style={row.style as CSSProperties}>
              <button type="button" className="form-builder-grip" aria-label={`${noun} ${index + 1} 순서 바꾸기 — 위아래 화살표`} {...reorder.handleProps(item.id)}>
                <Icon name="grip-vertical" size={14} />
              </button>
              <Input
                size="sm"
                color={invalid && !item.label.trim() ? 'error' : undefined}
                aria-label={`${noun} ${index + 1}${item.other ? ' (기타 — 고르면 직접 입력)' : ''}`}
                aria-describedby={invalid ? `${uid}-options-hint` : undefined}
                placeholder={`${noun} ${index + 1}`}
                value={item.label}
                maxLength={40}
                onChange={(event) => onChange(items.map((entry) => (entry.id === item.id ? { ...entry, label: event.target.value } : entry)))}
                onKeyDown={(event) => {
                  if (composing(event)) return;
                  if (event.key === 'Enter' && !item.other) {
                    event.preventDefault();
                    addAt(index + 1);
                  } else if (event.key === 'Backspace' && !item.label && items.length > 1) {
                    event.preventDefault();
                    removeAt(index);
                  }
                }}
              />
              {item.other && <span className="form-builder-option-tag">직접 입력</span>}
              <Button size="xs" variant="ghost" shape="square" aria-label={`${noun} ‘${item.label || index + 1}’ 지우기`} onClick={() => removeAt(index)}>
                <Icon name="x" size={14} />
              </Button>
            </li>
          );
        })}
      </ol>
      <div className="form-builder-option-add">
        <Button size="xs" variant="ghost" leftIcon={<Icon name="plus" size={14} />} disabled={items.length >= 12} onClick={() => addAt(regularCount)}>
          {noun} 추가
        </Button>
        {allowOther && !items.some((item) => item.other) && (
          <Button size="xs" variant="ghost" leftIcon={<Icon name="pencil" size={14} />} onClick={() => addAt(items.length, true)}>
            기타(직접 입력) 추가
          </Button>
        )}
      </div>
    </div>
  );
}

/* ---- 패널 ------------------------------------------------------------------------------- */
export interface FormBuilderPanelProps {
  uid: string;
  question: DraftQuestion;
  questions: DraftQuestion[];
  problems: Problem[];
  onChange: (next: DraftQuestion) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  announce: (message: string) => void;
}

export function FormBuilderPanel({ uid, question, questions, problems, onChange, onDuplicate, onDelete, announce }: FormBuilderPanelProps) {
  const index = questions.findIndex((item) => item.id === question.id);
  const id = (field: string) => `${uid}-${question.id}-${field}`;
  const problemOf = (field: Problem['field']) => problems.find((item) => item.field === field)?.message;
  const hint = (field: Problem['field']) => {
    const message = problemOf(field);
    return message ? (
      <FieldsetHint id={field === 'options' ? `${uid}-options-hint` : id(`${field}-hint`)} color="error" icon={<Icon name="triangle-alert" size={12} />}>
        {message}
      </FieldsetHint>
    ) : null;
  };
  const set = (patch: Partial<DraftQuestion>) => onChange({ ...question, ...patch });
  const sources = ruleSources(questions, question.id);
  const rule = question.rule;
  const source = rule ? questions.find((item) => item.id === rule.source) : undefined;
  const isText = question.type === 'short' || question.type === 'long';

  return (
    <div className="form-builder-panel-body" key={question.id}>
      <header className="form-builder-panel-head">
        <span className="form-builder-panel-index">Q{index + 1}</span>
        <h2 className="form-builder-panel-title" id={id('heading')}>
          문항 설정
        </h2>
        <Button size="xs" variant="ghost" shape="square" aria-label="이 문항 복제" onClick={onDuplicate}>
          <Icon name="copy" size={15} />
        </Button>
        <Button size="xs" variant="ghost" shape="square" color="error" aria-label="이 문항 지우기" onClick={onDelete}>
          <Icon name="trash-2" size={15} />
        </Button>
      </header>

      <div className="form-builder-field" data-field="type">
        <label htmlFor={id('type')}>종류</label>
        <Select
          id={id('type')}
          size="sm"
          value={question.type}
          options={TYPES.map((item) => ({ value: item.type, label: item.label }))}
          onChange={(event) => {
            const type = event.target.value as QuestionType;
            onChange(changeType(question, type, newId));
            announce(`종류를 ${TYPES.find((item) => item.type === type)!.label}(으)로 바꿨어요.`);
          }}
        />
      </div>

      <div className="form-builder-field" data-field="title">
        <label htmlFor={id('title')}>질문</label>
        <Input
          id={id('title')}
          size="sm"
          value={question.title}
          maxLength={80}
          placeholder="무엇을 물을까요?"
          color={problemOf('title') ? 'error' : undefined}
          aria-invalid={!!problemOf('title') || undefined}
          aria-describedby={problemOf('title') ? id('title-hint') : undefined}
          onChange={(event) => set({ title: event.target.value })}
        />
        {hint('title')}
      </div>

      <div className="form-builder-field">
        <label htmlFor={id('hint')}>도움말</label>
        <Input id={id('hint')} size="sm" value={question.hint} maxLength={80} placeholder="질문 아래 한 줄(선택)" onChange={(event) => set({ hint: event.target.value })} />
      </div>

      <Toggle size="sm" label="꼭 답해야 해요" checked={question.required} onChange={(event) => set({ required: event.target.checked })} />

      {(question.type === 'single' || question.type === 'multi') && (
        <fieldset className="form-builder-group" data-field="options">
          <legend>선택지</legend>
          <OptionList
            uid={uid}
            items={question.options}
            noun="선택지"
            allowOther
            invalid={!!problemOf('options')}
            onChange={(options) => set({ options })}
            announce={announce}
          />
          {hint('options')}
          {question.type === 'multi' && (
            <div className="form-builder-inline" data-field="max">
              <Toggle
                size="sm"
                label="고를 수 있는 개수 제한"
                checked={question.max !== null}
                onChange={(event) => set({ max: event.target.checked ? Math.min(2, question.options.length) : null })}
              />
              {question.max !== null && (
                <NumberInput size="sm" aria-label="최대 개수" min={1} max={Math.max(1, question.options.length)} value={question.max} onChange={(max) => set({ max })} />
              )}
              {hint('max')}
            </div>
          )}
        </fieldset>
      )}

      {question.type === 'matrix' && (
        <>
          <fieldset className="form-builder-group" data-field="rows">
            <legend>평가할 항목</legend>
            <OptionList uid={uid} items={question.rows} noun="항목" invalid={!!problemOf('rows')} onChange={(rows) => set({ rows })} announce={announce} />
            {hint('rows')}
          </fieldset>
          <fieldset className="form-builder-group" data-field="scale">
            <legend>단계(왼쪽부터)</legend>
            <div className="form-builder-steps">
              {question.scale.map((step, i) => (
                <span key={i} className="form-builder-step">
                  <Input
                    size="sm"
                    aria-label={`${i + 1}단계 이름`}
                    value={step}
                    maxLength={10}
                    onChange={(event) => set({ scale: question.scale.map((value, j) => (j === i ? event.target.value : value)) })}
                  />
                  <Button
                    size="xs"
                    variant="ghost"
                    shape="square"
                    aria-label={`${i + 1}단계 ‘${step}’ 지우기`}
                    disabled={question.scale.length <= 2}
                    onClick={() => set({ scale: question.scale.filter((_, j) => j !== i) })}
                  >
                    <Icon name="x" size={14} />
                  </Button>
                </span>
              ))}
            </div>
            <Button
              size="xs"
              variant="ghost"
              leftIcon={<Icon name="plus" size={14} />}
              disabled={question.scale.length >= 7}
              onClick={() => set({ scale: [...question.scale, `${question.scale.length + 1}단계`] })}
            >
              단계 추가
            </Button>
            {hint('scale')}
          </fieldset>
        </>
      )}

      {question.type === 'scale' && (
        <fieldset className="form-builder-group" data-field="range">
          <legend>점수</legend>
          <div className="form-builder-inline">
            <label className="form-builder-mini">
              시작
              <Select
                size="sm"
                className="form-builder-from"
                value={String(question.from)}
                options={[
                  { value: '0', label: '0' },
                  { value: '1', label: '1' },
                ]}
                onChange={(event) => set({ from: Number(event.target.value) })}
              />
            </label>
            <span className="form-builder-mini" aria-hidden="true">
              –
            </span>
            <span className="form-builder-mini">
              끝
              <NumberInput size="sm" aria-label="끝 점수" min={2} max={10} value={question.to} onChange={(to) => set({ to })} />
            </span>
          </div>
          {hint('range')}
          <div className="form-builder-pair">
            <div className="form-builder-field">
              <label htmlFor={id('low')}>낮은 쪽 이름</label>
              <Input id={id('low')} size="sm" value={question.low} maxLength={12} onChange={(event) => set({ low: event.target.value })} />
            </div>
            <div className="form-builder-field">
              <label htmlFor={id('high')}>높은 쪽 이름</label>
              <Input id={id('high')} size="sm" value={question.high} maxLength={12} onChange={(event) => set({ high: event.target.value })} />
            </div>
          </div>
        </fieldset>
      )}

      {(isText || question.type === 'email') && (
        <div className="form-builder-field">
          <label htmlFor={id('placeholder')}>입력 칸 안내 글</label>
          <Input
            id={id('placeholder')}
            size="sm"
            value={question.placeholder}
            maxLength={40}
            placeholder={question.type === 'email' ? 'name@example.com' : '예: 홍길동'}
            onChange={(event) => set({ placeholder: event.target.value })}
          />
        </div>
      )}
      {isText && (
        <fieldset className="form-builder-group" data-field="length">
          <legend>글자 수</legend>
          <Toggle
            size="sm"
            label="글자 수 제한"
            checked={question.minLength !== null || question.maxLength !== null}
            onChange={(event) =>
              set(event.target.checked ? { minLength: null, maxLength: question.type === 'long' ? 300 : 30 } : { minLength: null, maxLength: null })
            }
          />
          {(question.minLength !== null || question.maxLength !== null) && (
            <div className="form-builder-inline">
              <span className="form-builder-mini">
                최소
                <NumberInput size="sm" aria-label="최소 글자 수" min={0} max={1000} value={question.minLength ?? 0} onChange={(value) => set({ minLength: value || null })} />
              </span>
              <span className="form-builder-mini">
                최대
                <NumberInput size="sm" aria-label="최대 글자 수" min={1} max={2000} value={question.maxLength ?? 300} onChange={(value) => set({ maxLength: value })} />
              </span>
            </div>
          )}
          {hint('length')}
        </fieldset>
      )}

      <fieldset className="form-builder-group form-builder-rule" data-field="rule">
        <legend>
          <Icon name="git-branch" size={14} />
          보일 조건
        </legend>
        <Toggle
          size="sm"
          label="앞 문항의 답에 따라 보이기"
          checked={!!rule}
          disabled={!rule && !sources.length}
          onChange={(event) => {
            set({ rule: event.target.checked && sources.length ? defaultRule(sources[sources.length - 1]) : null });
            announce(event.target.checked ? '조건을 켰어요. 앞 문항과 답을 고르세요.' : '조건을 껐어요. 늘 보여요.');
          }}
        />
        {!rule && !sources.length && <p className="form-builder-muted">앞에 고르기나 점수 문항이 있어야 조건을 걸 수 있어요.</p>}
        {rule && (
          <div className="form-builder-rule-body">
            <Select
              size="sm"
              aria-label="조건에 쓸 앞 문항"
              value={source && sources.includes(source) ? rule.source : ''}
              placeholder={source ? undefined : '문항을 고르세요'}
              options={[
                ...(!source || !sources.includes(source) ? [{ value: '', label: source ? `${questionName(questions, rule.source)} (뒤에 있음)` : '지운 문항', disabled: true }] : []),
                ...sources.map((item) => ({ value: item.id, label: questionName(questions, item.id) })),
              ]}
              onChange={(event) => {
                const next = sources.find((item) => item.id === event.target.value);
                if (next) set({ rule: defaultRule(next) });
              }}
            />
            {source && source.type === 'scale' ? (
              <div className="form-builder-inline">
                <NumberInput size="sm" aria-label="기준 점수" min={source.from} max={source.to} value={Number(rule.value)} onChange={(value) => set({ rule: { ...rule, value: String(value) } })} />
                <Select
                  size="sm"
                  aria-label="이상 · 이하"
                  value={rule.op}
                  options={[
                    { value: 'lte', label: '점 이하면' },
                    { value: 'gte', label: '점 이상이면' },
                  ]}
                  onChange={(event) => set({ rule: { ...rule, op: event.target.value as Rule['op'] } })}
                />
              </div>
            ) : source ? (
              <div className="form-builder-inline">
                <Select
                  size="sm"
                  aria-label="선택지"
                  value={source.options.some((option) => option.id === rule.value) ? rule.value : ''}
                  placeholder="선택지를 고르세요"
                  options={source.options.map((option) => ({ value: option.id, label: option.label || '(빈 선택지)' }))}
                  onChange={(event) => set({ rule: { ...rule, value: event.target.value } })}
                />
                {source.type === 'single' ? (
                  <Select
                    size="sm"
                    aria-label="고르면 · 고르지 않으면"
                    value={rule.op}
                    options={[
                      { value: 'is', label: OPS.is },
                      { value: 'not', label: OPS.not },
                    ]}
                    onChange={(event) => set({ rule: { ...rule, op: event.target.value as Rule['op'] } })}
                  />
                ) : (
                  <span className="form-builder-muted">{OPS.includes}</span>
                )}
              </div>
            ) : null}
            <p className="form-builder-muted">조건이 맞을 때만 이 문항이 나와요. 아니면 건너뛰어요.</p>
          </div>
        )}
        {hint('rule')}
      </fieldset>
    </div>
  );
}
