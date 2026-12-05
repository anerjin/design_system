import React, { forwardRef, useMemo } from 'react';
import { cx } from './utils';

export interface HighlightTextProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 강조할 원문 */
  text: string;

  /**
   * 찾는 말. 문자열이면 그 말 그대로(공백 포함), 배열이면 각 말을 따로 강조한다.
   * 대소문자를 가리지 않고 모두 찾으며, 정규식 문자는 글자 그대로 찾는다. 비어 있으면 원문만 그린다.
   */
  query?: string | readonly string[];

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

/**
 * NEOWAVE HighlightText — `nw-highlight-text`
 *
 * 검색어와 겹치는 부분을 `<mark>`로 감싼다. 목록·표·제목 안의 검색 결과 강조용이다.
 * (`Highlight`는 hover·선택을 따라가는 배경 효과로, 이것과 다르다.)
 * `<mark>`는 스크린리더에 원문 그대로 읽힌다.
 *
 * @example
 * ```tsx
 * <HighlightText text={user.name} query={search} />
 * <HighlightText text={faq.answer} query={search.split(/\s+/)} />
 * ```
 */
export const HighlightText = forwardRef<HTMLSpanElement, HighlightTextProps>(
  ({ text, query, markClassName, className, ...props }, ref) => {
    const parts = useMemo(() => splitHighlight(text, query), [text, query]);
    return (
      <span ref={ref} className={cx('nw-highlight-text', className)} {...props}>
        {parts
          ? parts.map((part, index) =>
              index % 2 ? (
                <mark key={index} className={cx('nw-highlight-text__mark', markClassName)}>
                  {part}
                </mark>
              ) : (
                part
              ),
            )
          : text}
      </span>
    );
  },
);

HighlightText.displayName = 'HighlightText';

export default HighlightText;
