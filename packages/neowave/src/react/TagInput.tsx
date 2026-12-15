import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Badge } from './Badge';
import { cx } from './utils';

/** field: 입력칸과 같은 상자 · plain: 상자 없이 글 줄에 놓는다(문서 제목 아래 태그 줄) */
export type TagInputVariant = 'field' | 'plain';
export type TagInputSize = 'sm' | 'md';

const VARIANT: Record<TagInputVariant, string> = {
  field: 'nw-tag-input--field',
  plain: 'nw-tag-input--plain',
};

const SIZE: Record<TagInputSize, string> = {
  sm: 'nw-tag-input--sm',
  md: 'nw-tag-input--md',
};

export interface TagInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'prefix'> {
  /** 태그 (제어). 없으면 defaultValue로 비제어 */
  value?: readonly string[];
  /** 처음 태그 (비제어) */
  defaultValue?: readonly string[];
  /** 태그를 더하거나 뺐을 때 — 새 목록 전체 */
  onChange?: (tags: string[]) => void;
  /**
   * 태그를 끊는 글자. Enter와 칸을 떠날 때는 늘 끊는다. 띄어쓰기로도 끊으려면 `/[,\s]/`
   * @default /[,\n]/
   */
  delimiter?: RegExp;
  /** 넣기 전에 다듬는다(앞의 # 떼기, 길이 자르기). 빈 글이 되면 넣지 않는다 @default 앞뒤 공백 떼기 */
  normalize?: (raw: string) => string;
  /** 태그 앞에 보이는 글자 — `'#'`. 값에는 들어가지 않는다 */
  tagPrefix?: string;
  /** 태그 목록의 접근 이름 @default '태그' */
  listLabel?: string;
  /** 빼기 버튼 이름 @default (tag) => `${tag} 빼기` */
  removeLabel?: (tag: string) => string;
  /**
   * 모양
   * @default 'field'
   */
  variant?: TagInputVariant;
  /**
   * 크기
   * @default 'md'
   */
  size?: TagInputSize;
  /** 보기만 — 입력칸과 빼기 버튼을 그리지 않는다 */
  readOnly?: boolean;
}

/**
 * NEOWAVE TagInput — `nw-tag-input`
 *
 * 글을 쳐서 태그를 더하고 ✕로 빼는 칸. 문서 태그, 문의 분류, 받는 사람처럼 짧은 낱말 여러 개를 모을 때.
 * 정해진 보기에서만 고르면 `Checkbox variant="chip"`.
 *
 * 키보드: Enter · 쉼표로 더하기(한글 조합 중 Enter는 조합만 끝낸다), 빈 칸에서 Backspace로 마지막 태그 빼기,
 * 칸을 떠나면 쓰던 글도 태그가 된다. 여러 개를 쉼표로 이어 붙여 넣어도 나뉜다. 같은 태그는 한 번만 들어간다.
 * `className` · `style`은 상자에, `ref`와 나머지 속성(`id` · `aria-*` · `list` · `maxLength`)은 안쪽 `<input>`에 붙는다.
 *
 * Motion: 새 태그는 --nw-spring-pop으로 튀어나온다(reduced에서 페이드만).
 *
 * @example
 * ```tsx
 * <TagInput aria-label="태그 추가" placeholder="태그 추가" value={tags} onChange={setTags} />
 * ```
 */
export const TagInput = forwardRef<HTMLInputElement, TagInputProps>(
  (
    {
      value,
      defaultValue = [],
      onChange,
      delimiter = /[,\n]/,
      normalize = (raw) => raw.trim(),
      tagPrefix,
      listLabel = '태그',
      removeLabel = (tag) => `${tag} 빼기`,
      variant = 'field',
      size = 'md',
      readOnly = false,
      disabled,
      className,
      style,
      onKeyDown,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const field = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => field.current as HTMLInputElement, []);
    const [inner, setInner] = useState<readonly string[]>(defaultValue);
    const [draft, setDraft] = useState('');
    const tags = value ?? inner;

    const commit = (next: string[]) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    };
    const add = (raws: readonly string[]) => {
      const next = [...tags];
      for (const raw of raws) {
        const tag = normalize(raw);
        if (tag && !next.includes(tag)) next.push(tag);
      }
      if (next.length !== tags.length) commit(next);
    };

    return (
      <div
        className={cx('nw-tag-input', VARIANT[variant], SIZE[size], className)}
        style={style}
        onMouseDown={(event) => {
          // 상자의 빈 곳을 눌러도 글 칸으로
          const target = event.target as HTMLElement;
          if (target === field.current || target.closest('button')) return;
          event.preventDefault();
          field.current?.focus();
        }}
      >
        {tags.length > 0 && (
          <ul className="nw-tag-input__list" aria-label={listLabel}>
            {tags.map((tag) => (
              <li key={tag} className="nw-tag-input__tag">
                <Badge
                  size={size}
                  variant="soft"
                  closable={!readOnly && !disabled}
                  closeLabel={removeLabel(tag)}
                  onClose={() => {
                    commit(tags.filter((item) => item !== tag));
                    field.current?.focus();
                  }}
                >
                  {`${tagPrefix ?? ''}${tag}`}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        {!readOnly && (
          <input
            type="text"
            autoComplete="off"
            {...props}
            ref={field}
            className="nw-tag-input__field"
            disabled={disabled}
            value={draft}
            onChange={(event) => {
              const parts = event.target.value.split(delimiter);
              const rest = parts.pop() ?? '';
              if (parts.length) add(parts);
              setDraft(rest);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
              if (event.key === 'Enter' && draft.trim()) {
                event.preventDefault();
                add([draft]);
                setDraft('');
              } else if (event.key === 'Backspace' && !draft && tags.length) {
                commit(tags.slice(0, -1));
              }
            }}
            onBlur={(event) => {
              onBlur?.(event);
              if (!draft.trim()) return;
              add([draft]);
              setDraft('');
            }}
          />
        )}
      </div>
    );
  },
);

TagInput.displayName = 'TagInput';

export default TagInput;
