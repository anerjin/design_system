/**
 * API 테스트 — 입력 부품: 메서드 배지, {{변수}} 후보가 뜨는 입력칸, 파라미터 · 헤더 · 폼의 표, 환경 변수의 표.
 * 두 표의 마지막 줄은 늘 비어 있고, 적기 시작하면 줄이 되면서 그 아래에 빈 줄이 또 생긴다.
 */
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  Icon,
  Input,
  Suggestions,
  Tooltip,
  suggestionId,
  suggestionsKeyDown,
  type InputProps,
  type SuggestionItem,
} from '@neowave/core';
import { newId } from '../shared/ids';
import { METHOD_CATEGORY } from './api-client-data';
import { insertVariable, variableAt, type Field, type Method, type Variable, type Variables } from './api-client-model';

export function MethodBadge({ method }: { method: Method }) {
  return (
    <Badge className="api-client-method" variant="soft" category={METHOD_CATEGORY[method]}>
      {method === 'DELETE' ? <abbr title="DELETE">DEL</abbr> : method}
    </Badge>
  );
}

/* ---- 변수 후보가 뜨는 입력칸 ---------------------------------------------------------- */

export interface VariableInputProps extends Omit<InputProps, 'value' | 'onChange' | 'role'> {
  value: string;
  onValue: (value: string) => void;
  variables: Variables;
  /** 변수를 적고 있지 않을 때 보일 후보(헤더 이름) */
  options?: readonly string[];
}

export function VariableInput({ value, onValue, variables, options = [], onKeyDown, onBlur, ...props }: VariableInputProps) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  /** 후보를 보일 커서 자리. null이면 닫힘 */
  const [caret, setCaret] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const moveTo = useRef<number | null>(null);

  // 고른 변수 바로 뒤로 커서를 옮긴다(값이 바뀐 다음이라야 한다)
  useLayoutEffect(() => {
    if (moveTo.current === null) return;
    input.current?.setSelectionRange(moveTo.current, moveTo.current);
    moveTo.current = null;
  });

  const writing = caret === null ? null : variableAt(value, caret);
  const word = value.trim().toLowerCase();
  const items: SuggestionItem[] =
    caret === null
      ? []
      : writing
        ? [...variables.values()]
            .filter((variable) => variable.name.toLowerCase().includes(writing.word.toLowerCase()))
            .map((variable) => ({ key: variable.name, label: variable.name, description: variable.secret ? '가린 값' : variable.value || '빈 값' }))
        : word
          ? options.filter((option) => option.toLowerCase().includes(word) && option.toLowerCase() !== word).map((option) => ({ key: option, label: option }))
          : [];
  const open = items.length > 0;

  const choose = (item: SuggestionItem) => {
    if (writing && caret !== null) {
      const next = insertVariable(value, caret, item.key);
      moveTo.current = next.caret;
      onValue(next.text);
    } else {
      moveTo.current = item.key.length;
      onValue(item.key);
    }
    setCaret(null);
  };

  return (
    <div className="api-client-suggest">
      <Input
        ref={input}
        block
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        {...props}
        value={value}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && items[index] ? suggestionId(listId, items[index].key) : undefined}
        onChange={(event) => {
          setCaret(event.target.selectionStart ?? event.target.value.length);
          setIndex(0);
          onValue(event.target.value);
        }}
        onKeyDown={(event) => {
          if (open && suggestionsKeyDown(event, { items, activeIndex: index, onActiveIndexChange: setIndex, onSelect: choose, onClose: () => setCaret(null) })) return;
          // 커서를 옮기면 적던 자리가 아니다
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') setCaret(null);
          onKeyDown?.(event);
        }}
        onBlur={(event) => {
          setCaret(null);
          onBlur?.(event);
        }}
      />
      {open && (
        <Suggestions
          id={listId}
          className="api-client-suggest-list"
          label={writing ? '환경 변수' : '이름 후보'}
          items={items}
          activeIndex={index}
          onActiveIndexChange={setIndex}
          onSelect={choose}
        />
      )}
    </div>
  );
}

/* ---- 줄을 더하고 지우는 표 ------------------------------------------------------------ */

interface RowsProps<T extends { id: string }> {
  label: string;
  heads: readonly [string, string];
  rows: readonly T[];
  blank: Omit<T, 'id'>;
  onChange: (rows: T[]) => void;
  nameOf: (row: T) => string;
  /** 앞 칸(켜기 · 가리기) */
  lead: (row: T, patch: (change: Partial<T>) => void, isBlank: boolean) => ReactNode;
  children: (row: T, patch: (change: Partial<T>) => void, label: string) => ReactNode;
}

function Rows<T extends { id: string }>({ label, heads, rows, blank, onChange, nameOf, lead, children }: RowsProps<T>) {
  const list = useRef<HTMLUListElement>(null);
  const [blankId, setBlankId] = useState(() => newId('field'));
  const all = [...rows, { ...blank, id: blankId } as T];
  return (
    <div className="api-client-rows">
      <p className="api-client-rows-head" aria-hidden="true">
        <span />
        <span>{heads[0]}</span>
        <span>{heads[1]}</span>
      </p>
      <ul ref={list} className="api-client-rows-list" aria-label={label}>
        {all.map((row, index) => {
          const isBlank = row.id === blankId;
          const name = nameOf(row) || `${index + 1}번째 줄`;
          const patch = (change: Partial<T>) => {
            if (isBlank) {
              // 같은 id로 줄이 되므로 적던 칸의 포커스가 남는다
              onChange([...rows, { ...row, ...change }]);
              setBlankId(newId('field'));
            } else onChange(rows.map((item) => (item.id === row.id ? { ...item, ...change } : item)));
          };
          return (
            <li key={row.id} className="api-client-row" data-blank={isBlank || undefined}>
              <span className="api-client-row-lead">{lead(row, patch, isBlank)}</span>
              {children(row, patch, isBlank ? `${label} 새 줄` : `${label} ${name}`)}
              {!isBlank && (
                <Button
                  size="sm"
                  variant="ghost"
                  shape="square"
                  className="api-client-row-remove"
                  aria-label={`${name} 지우기`}
                  onClick={() => {
                    onChange(rows.filter((item) => item.id !== row.id));
                    // 지운 자리에 올라온 줄로
                    requestAnimationFrame(() => list.current?.children[index]?.querySelector<HTMLInputElement>('input[data-row-name]')?.focus());
                  }}
                >
                  <Icon name="x" size={14} />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export interface FieldRowsProps {
  label: string;
  fields: readonly Field[];
  onChange: (fields: Field[]) => void;
  variables: Variables;
  nameOptions?: readonly string[];
}

/** 파라미터 · 헤더 · 폼 — 켠 줄만 보낸다 */
export function FieldRows({ label, fields, onChange, variables, nameOptions }: FieldRowsProps) {
  return (
    <Rows<Field>
      label={label}
      heads={['이름', '값']}
      rows={fields}
      blank={{ key: '', value: '', on: true }}
      onChange={onChange}
      nameOf={(field) => field.key}
      lead={(field, patch, isBlank) =>
        !isBlank && <Checkbox size="sm" checked={field.on} aria-label={`${field.key || '이름 없는 줄'} 보내기`} onChange={(event) => patch({ on: event.target.checked })} />
      }
    >
      {(field, patch, name) => (
        <>
          <VariableInput
            size="sm"
            data-row-name=""
            data-off={!field.on || undefined}
            placeholder="이름"
            aria-label={`${name} 이름`}
            value={field.key}
            onValue={(key) => patch({ key })}
            variables={variables}
            options={nameOptions}
          />
          <VariableInput
            size="sm"
            data-off={!field.on || undefined}
            placeholder="값"
            aria-label={`${name} 값`}
            value={field.value}
            onValue={(value) => patch({ value })}
            variables={variables}
          />
        </>
      )}
    </Rows>
  );
}

export interface VariableRowsProps {
  variables: readonly Variable[];
  onChange: (variables: Variable[]) => void;
  /** 문제가 있는 줄 */
  invalid: string | null;
  errorId: string;
}

/** 환경 변수 — 자물쇠를 켠 값은 가린다 */
export function VariableRows({ variables, onChange, invalid, errorId }: VariableRowsProps) {
  return (
    <Rows<Variable>
      label="변수"
      heads={['이름', '값']}
      rows={variables}
      blank={{ name: '', value: '', secret: false }}
      onChange={onChange}
      nameOf={(variable) => variable.name}
      lead={(variable, patch, isBlank) =>
        !isBlank && (
          <Tooltip content={variable.secret ? '가린 값' : '값 가리기'}>
            <Button
              size="sm"
              variant="ghost"
              shape="square"
              active={variable.secret}
              aria-pressed={variable.secret}
              aria-label={`${variable.name || '이름 없는 변수'} 값 가리기`}
              onClick={() => patch({ secret: !variable.secret })}
            >
              <Icon name={variable.secret ? 'lock' : 'lock-open'} size={14} />
            </Button>
          </Tooltip>
        )
      }
    >
      {(variable, patch, name) => (
        <>
          <Input
            size="sm"
            block
            data-row-name=""
            data-variable={variable.id}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="이름"
            aria-label={`${name} 이름`}
            color={invalid === variable.id ? 'error' : undefined}
            aria-invalid={invalid === variable.id || undefined}
            aria-describedby={invalid === variable.id ? errorId : undefined}
            value={variable.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
          <Input
            size="sm"
            block
            // 가리기를 켜고 끌 때 칸이 바뀐다(보이기 단추가 생긴다)
            key={variable.secret ? 'secret' : 'plain'}
            type={variable.secret ? 'password' : 'text'}
            revealable={variable.secret}
            autoComplete="off"
            spellCheck={false}
            placeholder="값"
            aria-label={`${name} 값`}
            value={variable.value}
            onChange={(event) => patch({ value: event.target.value })}
          />
        </>
      )}
    </Rows>
  );
}
