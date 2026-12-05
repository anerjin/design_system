import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { HighlightText, Icon, Input, Suggestions, suggestionId, suggestionsKeyDown, type SuggestionItem } from '@neowave/core';
import { HELP_ARTICLES, categoryById, searchArticles, searchTerms, type HelpArticle } from './help-center-data';

/*
 * 도움말 검색 — 입력하는 대로 맞는 글 5개를 제안(core Suggestions)하고 마지막 줄은 "검색 결과 모두 보기".
 * 포커스는 입력 칸에 둔다(aria-activedescendant). ↑↓로 고르고 Enter로 연다 — 아무것도 고르지 않은 Enter는 검색 결과로.
 * Esc는 목록만 닫고, Tab은 목록을 닫고 다음 칸으로 간다. 한글 조합 중에는 키를 가로채지 않는다.
 */

const ALL = '__all';

export interface HelpSearchProps {
  /** 처음 값(검색 결과 화면의 검색어) */
  initial?: string;
  /** 'lg' 첫 화면 · 'md' 다른 화면 위 @default 'md' */
  size?: 'md' | 'lg';
  articles?: readonly HelpArticle[];
  /** 글 열기 · 결과 보기 */
  onOpenArticle: (id: string) => void;
  onSearch: (query: string) => void;
  className?: string;
}

export function HelpSearch({ initial = '', size = 'md', articles = HELP_ARTICLES, onOpenArticle, onSearch, className }: HelpSearchProps) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const query = value.trim();
  const terms = searchTerms(query);
  const matches = useMemo(() => searchArticles(query, articles), [query, articles]);

  const items: SuggestionItem[] = query
    ? [
        ...matches.slice(0, 5).map((article) => {
          const category = categoryById(article.category);
          return {
            key: article.id,
            label: <HighlightText text={article.title} query={terms} />,
            description: `${category?.label ?? ''} · ${article.summary}`,
            icon: <Icon name={category?.icon ?? 'file-text'} size={16} />,
          };
        }),
        {
          key: ALL,
          label: matches.length ? `‘${query}’ 검색 결과 ${matches.length}개 모두 보기` : `‘${query}’ 검색 결과 보기`,
          icon: <Icon name="search" size={16} />,
        },
      ]
    : [];
  const shown = open && items.length > 0;

  const close = () => {
    setOpen(false);
    setIndex(-1);
  };
  const select = (item: SuggestionItem) => {
    close();
    if (item.key === ALL) onSearch(query);
    else onOpenArticle(item.key);
  };
  const submit = () => {
    if (!query) return;
    close();
    onSearch(query);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (shown) {
      if (event.key === 'Tab') return close();
      if (event.key === 'Enter' && index < 0) {
        event.preventDefault();
        return submit();
      }
      suggestionsKeyDown(event, { items, activeIndex: index, onActiveIndexChange: setIndex, onSelect: select, onClose: close });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    } else if (event.key === 'ArrowDown' && query) {
      event.preventDefault();
      setOpen(true);
    }
  };

  return (
    <form
      role="search"
      className={['help-center-search', className].filter(Boolean).join(' ')}
      data-size={size}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Input
        type="search"
        size={size}
        className="help-center-search-input"
        leftIcon={<Icon name="search" size={size === 'lg' ? 20 : 16} />}
        placeholder="궁금한 것을 적어 보세요"
        aria-label="도움말 검색"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={shown}
        aria-controls={shown ? listId : undefined}
        aria-activedescendant={shown && items[index] ? suggestionId(listId, items[index].key) : undefined}
        autoComplete="off"
        clearable
        clearLabel="검색어 지우기"
        onClear={() => {
          setValue('');
          close();
        }}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setIndex(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={close}
        onKeyDown={onKeyDown}
      />
      {shown && (
        <Suggestions
          id={listId}
          label="맞는 도움말"
          heading={matches.length ? `맞는 글 ${Math.min(matches.length, 5)}개` : '맞는 글이 없어요'}
          className="help-center-suggestions"
          style={{ insetInline: 0, width: 'auto' }}
          items={items}
          activeIndex={index}
          onActiveIndexChange={setIndex}
          onSelect={select}
        />
      )}
    </form>
  );
}
