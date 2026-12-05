import { useState, type CSSProperties } from 'react';
import { Breadcrumb, Button, EmptyState, Filter, HighlightText, Icon, Join } from '@neowave/core';
import { ContactFormModule } from '../modules/ContactFormModule';
import { FaqModule } from '../modules/FaqModule';
import { compactNumber } from '../shared/format';
import { SiteHero } from './site-frame';
import { HelpSearch } from './help-center-search';
import {
  HELP_ARTICLES,
  HELP_CATEGORIES,
  HELP_FAQ,
  HELP_FAQ_CATEGORIES,
  POPULAR_SEARCHES,
  articleById,
  categoryById,
  helpHref,
  readMinutes,
  searchArticles,
  searchTerms,
  updatedLabel,
  type HelpArticle,
  type HelpCategory,
} from './help-center-data';

/* 도움말 센터의 첫 화면 · 분류 · 검색 결과 · 문의하기 — 글 화면은 help-center-article. 모두 주소(#…&category= 등)로 옮겨 다닌다. */

const byViews = (a: HelpArticle, b: HelpArticle) => b.views - a.views;

/** 많이 찾는 검색어 — 결과로 가는 링크 */
function PopularSearches() {
  return (
    <div className="help-center-popular">
      <span>많이 찾는 검색어</span>
      {POPULAR_SEARCHES.map((term) => (
        <Button key={term} as="a" href={helpHref({ q: term })} size="xs" variant="surface">
          {term}
        </Button>
      ))}
    </div>
  );
}

/** 글 목록 한 줄 — 분류 화면 · 검색 결과 */
function ArticleRow({ article, terms, index }: { article: HelpArticle; terms?: string[]; index: number }) {
  const category = categoryById(article.category);
  return (
    <li style={{ '--i': index } as CSSProperties}>
      <a href={helpHref({ article: article.id })} className="help-center-row">
        <strong className="help-center-row-title">{terms ? <HighlightText text={article.title} query={terms} /> : article.title}</strong>
        <span className="help-center-row-summary">{terms ? <HighlightText text={article.summary} query={terms} /> : article.summary}</span>
        <span className="help-center-row-meta">
          {terms && category && (
            <>
              <Icon name={category.icon} size={12} />
              {category.label} ·{' '}
            </>
          )}
          {updatedLabel(article.updated)} · 읽는 데 {readMinutes(article)}분
        </span>
      </a>
    </li>
  );
}

/** 아직 해결되지 않았으면 — 글 아래 · 첫 화면 아래 */
export function HelpContactCta({ from, title = '찾는 답이 없나요?', text }: { from?: string; title?: string; text: string }) {
  return (
    <aside className="help-center-still" aria-label="문의하기">
      <span className="help-center-still-icon" aria-hidden="true">
        <Icon name="message-circle" size={18} />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
      <Button as="a" href={helpHref({ contact: '1', from })} size="sm" variant="outline">
        문의하기
      </Button>
    </aside>
  );
}

/* ---- 첫 화면 ------------------------------------------------------------------------------ */

export function HelpHome({ onOpenArticle, onSearch }: { onOpenArticle: (id: string) => void; onSearch: (query: string) => void }) {
  const popular = [...HELP_ARTICLES].sort(byViews).slice(0, 5);
  return (
    <div className="help-center-home">
      <SiteHero
        className="help-center-hero"
        eyebrow="NEOWAVE 도움말 센터"
        title="무엇을 도와드릴까요?"
        lead={`도움말 ${HELP_ARTICLES.length}개 · 평일 오전 9시 ~ 오후 6시 상담`}
      >
        <HelpSearch size="lg" onOpenArticle={onOpenArticle} onSearch={onSearch} />
        <PopularSearches />
      </SiteHero>

      <section className="help-center-section" aria-labelledby="help-center-categories">
        <h2 id="help-center-categories" className="help-center-h2">
          분류로 찾기
        </h2>
        <ul className="help-center-categories">
          {HELP_CATEGORIES.map((category, index) => (
            <li key={category.id} style={{ '--i': index } as CSSProperties}>
              <a href={helpHref({ category: category.id })} className="help-center-category">
                <span className="help-center-category-icon" aria-hidden="true">
                  <Icon name={category.icon} size={20} />
                </span>
                <strong>{category.label}</strong>
                <span className="help-center-category-desc">{category.description}</span>
                <span className="help-center-category-count">
                  글 {HELP_ARTICLES.filter((article) => article.category === category.id).length}개
                  <Icon name="arrow-right" size={14} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div className="help-center-split">
        <section className="help-center-section" aria-labelledby="help-center-top">
          <h2 id="help-center-top" className="help-center-h2">
            많이 본 글
          </h2>
          <ol className="help-center-top">
            {popular.map((article, index) => (
              <li key={article.id}>
                <a href={helpHref({ article: article.id })} className="help-center-top-link">
                  <span className="help-center-rank" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="help-center-top-text">
                    <strong>{article.title}</strong>
                    <span>
                      {categoryById(article.category)?.label} · 조회 {compactNumber(article.views)}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </section>
        <section className="help-center-section" aria-labelledby="help-center-faq">
          <h2 id="help-center-faq" className="help-center-h2">
            자주 묻는 질문
          </h2>
          <FaqModule categories={HELP_FAQ_CATEGORIES} items={HELP_FAQ} suggestions={['해지', '오프라인', '휴지통']} defaultOpen={[]} placeholder="자주 묻는 질문에서 찾기" />
        </section>
      </div>

      <HelpContactCta text="평일 오전 9시 ~ 오후 6시에 답해 드려요. 보통 4시간 안에 답장이 가요." />
    </div>
  );
}

/* ---- 분류 --------------------------------------------------------------------------------- */

export function HelpCategoryView({ category }: { category: HelpCategory }) {
  const [sort, setSort] = useState<'views' | 'updated'>('views');
  const list = HELP_ARTICLES.filter((article) => article.category === category.id).sort(sort === 'views' ? byViews : (a, b) => a.updated - b.updated);
  return (
    <div className="help-center-view">
      <Breadcrumb items={[{ id: 'home', label: '도움말 홈', href: helpHref() }, { id: category.id, label: category.label }]} />
      <header className="help-center-view-head">
        <span className="help-center-category-icon" aria-hidden="true">
          <Icon name={category.icon} size={20} />
        </span>
        <div>
          <h1 className="help-center-title" tabIndex={-1} data-help-title>
            {category.label}
          </h1>
          <p className="help-center-lead">
            {category.description} · 글 {list.length}개
          </p>
        </div>
      </header>
      <Join segmented role="group" aria-label="정렬" className="help-center-sort">
        <Button size="sm" aria-pressed={sort === 'views'} onClick={() => setSort('views')}>
          많이 본 순
        </Button>
        <Button size="sm" aria-pressed={sort === 'updated'} onClick={() => setSort('updated')}>
          최근 고친 순
        </Button>
      </Join>
      <ul className="help-center-list" key={sort}>
        {list.map((article, index) => (
          <ArticleRow key={article.id} article={article} index={index} />
        ))}
      </ul>
      <nav className="help-center-others" aria-label="다른 분류">
        <span>다른 분류</span>
        {HELP_CATEGORIES.filter((entry) => entry.id !== category.id).map((entry) => (
          <Button key={entry.id} as="a" href={helpHref({ category: entry.id })} size="xs" variant="surface" leftIcon={<Icon name={entry.icon} size={14} />}>
            {entry.label}
          </Button>
        ))}
      </nav>
    </div>
  );
}

/* ---- 검색 결과 ---------------------------------------------------------------------------- */

export function HelpResultsView({ query }: { query: string }) {
  const [only, setOnly] = useState('');
  const terms = searchTerms(query);
  const results = searchArticles(query);
  const shown = only ? results.filter((article) => article.category === only) : results;
  const facets = HELP_CATEGORIES.flatMap((category) => {
    const count = results.filter((article) => article.category === category.id).length;
    return count ? [{ value: category.id, label: `${category.label} ${count}` }] : [];
  });
  return (
    <div className="help-center-view">
      <Breadcrumb items={[{ id: 'home', label: '도움말 홈', href: helpHref() }, { id: 'search', label: '검색 결과' }]} />
      <h1 className="help-center-title" tabIndex={-1} data-help-title>
        {query.trim() ? `‘${query.trim()}’ 검색 결과` : '검색 결과'}
        <span className="help-center-title-count">{results.length}개</span>
      </h1>
      {results.length > 0 ? (
        <>
          {facets.length > 1 && <Filter name="help-center-facet" options={facets} value={only} onChange={setOnly} resetLabel="모든 분류" />}
          <ul className="help-center-list" key={only}>
            {shown.map((article, index) => (
              <ArticleRow key={article.id} article={article} terms={terms} index={index} />
            ))}
          </ul>
          <HelpContactCta title="원하는 글이 없나요?" text="찾던 내용을 적어 보내 주시면 담당자가 직접 답해 드려요." />
        </>
      ) : (
        <EmptyState
          icon={<Icon name="search" size={24} />}
          title={query.trim() ? `‘${query.trim()}’에 맞는 글을 찾지 못했어요` : '검색어를 적어 주세요'}
          description="낱말을 줄이거나 다르게 적어 보세요. 아래 검색어도 많이 찾아요."
          actions={
            <div className="help-center-empty-actions">
              <PopularSearches />
              <Button as="a" href={helpHref({ contact: '1' })} size="sm" color="primary">
                문의하기
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}

/* ---- 문의하기 ------------------------------------------------------------------------------ */

export function HelpContactView({ from }: { from: string | null }) {
  const article = articleById(from);
  const category = categoryById(article?.category);
  const reading = (article ? article.related.map(articleById) : [...HELP_ARTICLES].sort(byViews).slice(0, 3)).filter((entry): entry is HelpArticle => Boolean(entry));
  return (
    <div className="help-center-view">
      <Breadcrumb items={[{ id: 'home', label: '도움말 홈', href: helpHref() }, { id: 'contact', label: '문의하기' }]} />
      <h1 className="help-center-title" tabIndex={-1} data-help-title>
        문의하기
      </h1>
      <p className="help-center-lead">평일 오전 9시 ~ 오후 6시에 답해 드려요. 보통 4시간 안에 답장이 가요.</p>
      <div className="help-center-contact">
        <ContactFormModule
          key={from ?? 'none'}
          defaultValues={{ type: category?.contactType ?? 'usage', subject: article ? `‘${article.title}’ 글을 읽고 문의해요` : '' }}
        />
        <aside className="help-center-contact-side" aria-labelledby="help-center-before">
          <h2 id="help-center-before" className="help-center-h2">
            {article ? '이 글과 함께 읽어 보세요' : '보내기 전에 읽어 보세요'}
          </h2>
          <ul className="help-center-links">
            {reading.map((entry) => (
              <li key={entry.id}>
                <a href={helpHref({ article: entry.id })} className="help-center-link">
                  <Icon name={categoryById(entry.category)?.icon ?? 'file-text'} size={16} />
                  <span>{entry.title}</span>
                  <Icon name="chevron-right" size={14} className="help-center-link-arrow" />
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
