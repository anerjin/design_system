import './help-center.css';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button, EmptyState, Icon, Modal, ShortcutList, Status, Tooltip, TooltipShortcut } from '@neowave/core';
import type { HelpfulAnswer } from '../modules/helpful-vote';
import { useHashParam } from '../shared/hash';
import { isTypingTarget } from '../shared/keyboard';
import { SiteFrame } from './site-frame';
import { HelpArticleView } from './help-center-article';
import { articleById, categoryById, helpHref } from './help-center-data';
import { HelpSearch } from './help-center-search';
import { HelpCategoryView, HelpContactView, HelpHome, HelpResultsView } from './help-center-views';

/*
 * 도움말 센터 — 고객이 스스로 답을 찾는 곳(상담원 작업 화면은 NW-L-HELPDESK).
 * 첫 화면(검색 + 실시간 제안, 분류 카드, 많이 본 글, FaqModule, 문의 안내) · 분류 · 검색 결과 · 글(목차, 도움이 됐나요 →
 * FeedbackModule, 관련 글) · 문의하기(ContactFormModule). 화면은 모두 주소(&article= · &category= · &q= · &contact=)라
 * 뒤로 가기 · 새 탭 · 링크 복사가 된다. 화면을 옮기면 본문 맨 위로, 제목에 포커스.
 * 키: / 검색, ? 단축키(입력 중에는 무시). 글은 상세 틀(detail-page) — 넓으면 목차가 옆 칸, 한 줄이면 위에 붙는 가로 줄.
 */

const SHORTCUTS = [
  { label: '검색으로 가기', keys: ['/'] },
  { label: '제안 사이 옮기기', keys: [['↑'], ['↓']] },
  { label: '고른 제안 열기 · 검색', keys: ['Enter'] },
  { label: '제안 닫기', keys: ['Esc'] },
  { label: '단축키 보기', keys: ['?'] },
];

const go = (params: Record<string, string>) => {
  window.location.hash = helpHref(params);
};

export function HelpCenterLayout() {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const articleParam = useHashParam('article');
  const categoryParam = useHashParam('category');
  const query = useHashParam('q');
  const contact = useHashParam('contact');
  const from = useHashParam('from');
  const view = articleParam ? 'article' : contact ? 'contact' : query !== null ? 'search' : categoryParam ? 'category' : 'home';
  const article = articleById(articleParam);
  const category = categoryById(categoryParam);
  const [votes, setVotes] = useState<Record<string, HelpfulAnswer>>({});
  const [loading, setLoading] = useState(false);
  const [help, setHelp] = useState(false);

  // 화면이 바뀌면(처음 그릴 때는 빼고) 본문 맨 위로, 제목에 포커스. 글은 잠깐 자리 표시 뒤에 본문.
  const viewKey = [view, articleParam, categoryParam, query, contact, from].join('|');
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    body.current?.scrollTo({ top: 0 });
    let timer = 0;
    if (view === 'article' && article) {
      setLoading(true);
      timer = window.setTimeout(() => setLoading(false), 350);
    } else setLoading(false);
    const frame = requestAnimationFrame(() => {
      const title = body.current?.querySelector<HTMLElement>('[data-help-title]') ?? body.current?.querySelector<HTMLElement>('h1');
      if (!title) return;
      if (!title.hasAttribute('tabindex')) title.tabIndex = -1;
      title.focus({ preventScroll: true });
    });
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
    // 주소가 바뀔 때만
  }, [viewKey]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
    if (isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
    if (event.key === '/') {
      event.preventDefault();
      root.current?.querySelector<HTMLInputElement>('.help-center-search input')?.focus();
    } else if (event.key === '?') {
      event.preventDefault();
      setHelp(true);
    }
  };

  const openArticle = (id: string) => go({ article: id });
  const search = (value: string) => go({ q: value });

  const notFound = (title: string) => (
    <EmptyState
      icon={<Icon name="file-text" size={24} />}
      title={title}
      titleAs="h2"
      description="주소가 바뀌었거나 지워졌을 수 있어요. 검색으로 찾아보세요."
      actions={
        <Button as="a" href={helpHref()} size="sm" color="primary">
          도움말 홈으로
        </Button>
      }
    />
  );

  let content;
  if (view === 'home') content = <HelpHome onOpenArticle={openArticle} onSearch={search} />;
  else if (view === 'article')
    content = article ? (
      <HelpArticleView
        key={article.id}
        article={article}
        scrollerRef={body}
        search={<HelpSearch onOpenArticle={openArticle} onSearch={search} className="help-center-topsearch" />}
        loading={loading}
        vote={votes[article.id]}
        onVote={(value) => setVotes((current) => ({ ...current, [article.id]: value }))}
      />
    ) : (
      notFound('글을 찾을 수 없어요')
    );
  else if (view === 'contact') content = <HelpContactView from={from} />;
  else if (view === 'search') content = <HelpResultsView key={`results-${query}`} query={query ?? ''} />;
  else content = category ? <HelpCategoryView key={category.id} category={category} /> : notFound('분류를 찾을 수 없어요');

  return (
    <div ref={root} className="help-center" onKeyDown={onKeyDown}>
      <SiteFrame
        className="help-center-frame"
        brand={{ icon: 'book-open', label: 'NEOWAVE 도움말', href: helpHref() }}
        nav={[
          { label: '도움말 홈', href: helpHref(), current: view === 'home' },
          { label: '문의하기', href: helpHref({ contact: '1' }), current: view === 'contact' },
        ]}
        actions={
          <>
            <span className="help-center-status">
              <Status color="success" size="sm" aria-hidden="true" />
              모든 서비스 정상
            </span>
            <Tooltip content={<TooltipShortcut label="단축키" keys={['?']} />} placement="bottom">
              <Button size="sm" variant="ghost" shape="circle" aria-label="단축키 보기" aria-keyshortcuts="?" onClick={() => setHelp(true)}>
                <Icon name="circle-help" size={18} />
              </Button>
            </Tooltip>
          </>
        }
        bodyRef={body}
      >
        <div className="help-center-page" data-view={view}>
          {view !== 'home' && view !== 'article' && (
            <HelpSearch key={`search-${query ?? ''}`} initial={query ?? ''} onOpenArticle={openArticle} onSearch={search} className="help-center-topsearch" />
          )}
          {content}
        </div>
      </SiteFrame>
      <Modal open={help} onClose={() => setHelp(false)} title="도움말 센터 단축키" size="sm">
        <ShortcutList items={SHORTCUTS} />
      </Modal>
    </div>
  );
}
