import { useState, type KeyboardEvent, type ReactNode, type RefObject, type SyntheticEvent } from 'react';
import { suggestionId, suggestionsKeyDown, type SuggestionItem, type SuggestionsProps } from '@neowave/core';

/*
 * 글 칸에서 "@"를 치면 사람 목록(core Suggestions)을 열고, 고르면 "@이름 "을 넣는다.
 * 본문에 그릴 때는 core MentionText(names)가 같은 이름을 다시 찾아 Mention으로 그린다.
 *
 *   const mentions = useMentions({ candidates, value, onChange: setValue, fieldRef, listId });
 *   {mentions.suggestions && <Suggestions {...mentions.suggestions} label="언급할 사람" placement="top" />}
 *   <Composer {...mentions.fieldProps} onChange={(e) => { setValue(e.target.value); mentions.detect(e.target.value, e.target.selectionStart); }}
 *     onKeyDown={(e) => mentions.onKeyDown(e)} />
 *
 * 한글 조합 중의 키는 건드리지 않는다(suggestionsKeyDown이 거른다). Enter로 고르면 preventDefault라 Composer가 보내지 않는다.
 */

export interface MentionCandidate {
  /** 고유 키 */
  key: string;
  /** 넣을 이름(공백 없이) */
  name: string;
  /** 이름 말고도 찾을 글(아이디·영문 이름) */
  keywords?: string;
  /** 이름 아래 한 줄(직함·팀) */
  description?: ReactNode;
  /** 앞쪽 아바타 */
  icon?: ReactNode;
}

interface MentionState {
  start: number;
  query: string;
  index: number;
}

/** 캐럿 바로 앞의 "@낱말" — 줄 처음이나 공백 뒤의 @만 */
export function findMention(value: string, caret: number): { start: number; query: string } | null {
  const match = /(^|\s)@([^\s@]{0,20})$/.exec(value.slice(0, caret));
  return match ? { start: caret - match[2].length - 1, query: match[2] } : null;
}

export interface UseMentionsOptions {
  candidates: readonly MentionCandidate[];
  /** 글 칸의 지금 값 */
  value: string;
  onChange: (value: string) => void;
  fieldRef: RefObject<HTMLTextAreaElement | HTMLInputElement>;
  /** Suggestions 목록 id(useId로) */
  listId: string;
  /** 보여 줄 후보 수 @default 6 */
  limit?: number;
}

export function useMentions({ candidates, value, onChange, fieldRef, listId, limit = 6 }: UseMentionsOptions) {
  const [state, setState] = useState<MentionState | null>(null);
  const query = state?.query.toLowerCase() ?? '';
  const matches = state ? candidates.filter((candidate) => `${candidate.name} ${candidate.keywords ?? ''}`.toLowerCase().includes(query)).slice(0, limit) : [];
  const items: SuggestionItem[] = matches.map(({ key, name, description, icon }) => ({ key, label: name, description, icon }));

  /**
   * 값·캐럿이 바뀐 뒤 부른다. open=false(캐럿 이동)는 열린 목록을 따라가거나 닫기만 한다 —
   * React의 onSelect가 Escape keydown과 같은 이벤트에서도 불려 막 닫은 목록을 다시 열 수 있다
   */
  const detect = (next: string, caret: number | null, open = true) => {
    const found = findMention(next, caret ?? next.length);
    if (!found) return setState(null);
    setState((current) =>
      current || open
        ? { ...found, index: current && current.start === found.start && current.query === found.query ? current.index : 0 }
        : null,
    );
  };

  const pick = (index: number) => {
    const candidate = matches[index];
    if (!candidate || !state) return;
    const field = fieldRef.current;
    const caret = field?.selectionStart ?? value.length;
    const next = `${value.slice(0, state.start)}@${candidate.name} ${value.slice(caret)}`;
    const position = state.start + candidate.name.length + 2;
    onChange(next);
    setState(null);
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(position, position);
    });
  };

  const setIndex = (index: number) => setState((current) => (current ? { ...current, index } : current));
  const close = () => setState(null);

  /** 목록이 열려 있으면 ↑↓·Enter·Tab·Escape를 쓴다. 썼으면 true */
  const onKeyDown = (event: KeyboardEvent) =>
    state
      ? suggestionsKeyDown(event, { items, activeIndex: state.index, onActiveIndexChange: setIndex, onSelect: (_, index) => pick(index), onClose: close })
      : false;

  const active = state ? items[state.index] : undefined;
  const suggestions: Pick<SuggestionsProps, 'id' | 'items' | 'activeIndex' | 'onActiveIndexChange' | 'onSelect' | 'heading'> | null = state
    ? {
        id: listId,
        items,
        activeIndex: state.index,
        onActiveIndexChange: setIndex,
        onSelect: (_, index) => pick(index),
        heading: state.query ? `‘${state.query}’ 찾기` : undefined,
      }
    : null;

  return {
    open: state !== null,
    detect,
    onKeyDown,
    close,
    /** 글 칸에 펼친다(onChange·onKeyDown은 쓰는 쪽이 detect·onKeyDown을 부른다) */
    fieldProps: {
      'aria-autocomplete': 'list' as const,
      'aria-controls': state ? listId : undefined,
      'aria-activedescendant': active ? suggestionId(listId, active.key) : undefined,
      onSelect: (event: SyntheticEvent<HTMLTextAreaElement | HTMLInputElement>) => {
        const target = event.currentTarget;
        if (state) detect(target.value, target.selectionStart, false);
      },
      onBlur: () => window.setTimeout(close, 120),
    },
    /** 열려 있을 때 core Suggestions에 펼친다(label·placement·empty는 쓰는 쪽이) */
    suggestions,
  };
}
