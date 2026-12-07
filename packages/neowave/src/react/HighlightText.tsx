import React, { forwardRef, useMemo } from 'react';
import { cx } from './utils';

export type HighlightTextVariant = 'tint' | 'strong' | 'bold' | 'underline';

const VARIANT: Record<HighlightTextVariant, string> = {
  tint: '',
  strong: 'nw-highlight-text--strong',
  bold: 'nw-highlight-text--bold',
  underline: 'nw-highlight-text--underline',
};

export interface HighlightTextProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 강조할 원문 */
  text: string;

  /**
   * 찾는 말. 문자열이면 그 말 그대로(공백 포함), 배열이면 각 말을 따로 강조한다.
   * 대소문자를 가리지 않고 모두 찾으며, 정규식 문자는 글자 그대로 찾는다. 비어 있으면 원문만 그린다.
   */
  query?: string | readonly string[];

  /**
   * 강조할 글자 자리(0부터, 글자 단위). 퍼지 검색(빠른 열기 · 명령 팔레트)이 맞춘 글자를 그대로 칠할 때.
   * 주면 `query`보다 앞선다. 이어진 자리는 `<mark>` 하나로 묶는다
   */
  indices?: readonly number[];

  /**
   * 강조 모양 — tint 옅은 선택색 바탕, strong 바탕 + 굵게(파일 · 코드 검색),
   * bold 굵게만(자동 완성 — 입력한 말을 굵게), underline 밑줄만(팔레트처럼 행 선택 바탕 위)
   * @default 'tint'
   */
  variant?: HighlightTextVariant;

  /** 몇 번째 강조(0부터)가 지금 보는 곳인지 — 문서 안 찾기(3/12). 그 `<mark>`에 `aria-current="true"`와 진한 바탕 */
  activeIndex?: number;

  /** `<mark>`마다 더할 클래스 */
  markClassName?: string;
}

const escape = (term: string) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 원문을 [강조 아님, 강조, 강조 아님, …] 조각으로 나눈다. 강조할 말이 없으면 null */
export function splitHighlight(text: string, query: string | readonly string[] | undefined): string[] | null {
  const terms = (typeof query === 'string' ? [query] : query ?? [])
    .map((term) => term.trim())
    .filter(Boolean)
    // 긴 말을 먼저 — "디자인 시스템"과 "디자인"이 함께 있으면 긴 쪽이 이긴다
    .sort((a, b) => b.length - a.length);
  if (!terms.length || !text) return null;
  const parts = text.split(new RegExp(`(${terms.map(escape).join('|')})`, 'gi'));
  return parts.length > 1 ? parts : null;
}

/** 글자 자리로 [강조 아님, 강조, …] 조각을 만든다(splitHighlight와 같은 모양). 맞는 자리가 없으면 null */
export function splitIndices(text: string, indices: readonly number[] | undefined): string[] | null {
  if (!indices?.length || !text) return null;
  const marked = new Set(indices);
  const parts: string[] = [''];
  let inMark = false;
  Array.from(text).forEach((char, index) => {
    const hit = marked.has(index);
    if (hit !== inMark) {
      parts.push('');
      inMark = hit;
    }
    parts[parts.length - 1] += char;
  });
  return parts.length > 1 ? parts : null;
}

/**
 * NEOWAVE HighlightText — `nw-highlight-text`
 *
 * 검색어와 겹치는 부분을 `<mark>`로 감싼다. 목록·표·제목 안의 검색 결과 강조용이다.
 * (`Highlight`는 hover·선택을 따라가는 배경 효과로, 이것과 다르다.)
 * `<mark>`는 스크린리더에 원문 그대로 읽힌다. 퍼지 검색 결과는 `indices`로 글자 자리를 준다.
 *
 * @example
 * ```tsx
 * <HighlightText text={user.name} query={search} />
 * <HighlightText text={faq.answer} query={search.split(/\s+/)} />
 * <HighlightText text={file.path} indices={match.indices} variant="strong" />
 * ```
 */
export const HighlightText = forwardRef<HTMLSpanElement, HighlightTextProps>(
  ({ text, query, indices, variant = 'tint', activeIndex, markClassName, className, ...props }, ref) => {
    const parts = useMemo(() => (indices?.length ? splitIndices(text, indices) : splitHighlight(text, query)), [text, query, indices]);
    return (
      <span ref={ref} className={cx('nw-highlight-text', VARIANT[variant], className)} {...props}>
        {parts
          ? parts.map((part, index) => {
              if (index % 2 === 0) return part;
              const active = (index - 1) / 2 === activeIndex;
              return (
                <mark
                  key={index}
                  className={cx('nw-highlight-text__mark', active && 'nw-highlight-text__mark--active', markClassName)}
                  aria-current={active || undefined}
                >
                  {part}
                </mark>
              );
            })
          : text}
      </span>
    );
  },
);

HighlightText.displayName = 'HighlightText';

export default HighlightText;
