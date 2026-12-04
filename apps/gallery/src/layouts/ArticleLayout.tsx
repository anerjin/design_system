import './article.css';
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import {
  Avatar,
  Badge,
  Button,
  Collapse,
  Dropdown,
  Highlight,
  Icon,
  ScrollProgress,
  SlidingNumber,
  cx,
  toast,
  type DropdownAlign,
  type DropdownItem,
  type DropdownPlacement,
} from '@neowave/core';
import { ARTICLE, ARTICLE_TOC, INITIAL_COMMENTS, RELATED_POSTS } from './article-data';
import { ArticleBody, ArticleHero } from './article-content';
import { ArticleComments } from './article-comments';

/**
 * 아티클 (NW-L-ARTICLE) — 블로그 글 읽기 화면.
 * 레이아웃 높이를 고정하고 안쪽 스크롤 상자 하나가 글 전체를 스크롤한다. 읽기 진행 막대(ScrollProgress)와
 * 목차 하이라이트(IntersectionObserver)는 모두 그 상자를 기준으로 한다.
 */

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollBehavior = (): ScrollBehavior => (prefersReduced() ? 'instant' : 'smooth');
/** 좁은 화면의 아래 도구 막대를 가리지 않게 토스트는 위에 띄운다 */
const TOAST_AT = 'top-center' as const;

/** 처음 누른 뒤에만 pop 애니메이션을 허락한다 — 처음부터 눌려 있던 버튼이 로드 때 튀지 않게 */
const markTouched = (event: MouseEvent<HTMLElement>) => {
  event.currentTarget.dataset.touched = '';
};

/* ---- 목차 ---------------------------------------------------------------- */

interface TocListProps {
  active: string;
  idFor: (key: string) => string;
  onJump: (key: string) => void;
}

function TocList({ active, idFor, onJump }: TocListProps) {
  const activeIndex = ARTICLE_TOC.findIndex((entry) => entry.key === active);
  // 소제목이 활성이면 그 위의 큰 제목도 진하게 둔다
  const parent = ARTICLE_TOC.slice(0, activeIndex + 1).reverse().find((entry) => entry.level === 2)?.key;
  let section = 0;
  return (
    <Highlight mode="active" activeSelector='[aria-current="location"]' className="article-toc-list">
      <ol>
        {ARTICLE_TOC.map((entry) => {
          if (entry.level === 2) section += 1;
          const current = entry.key === active;
          return (
            <li key={entry.key} data-level={entry.level}>
              <a
                href={`#${idFor(entry.key)}`}
                className="article-toc-link"
                aria-current={current ? 'location' : undefined}
                data-trail={!current && entry.key === parent ? '' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onJump(entry.key);
                }}
              >
                {entry.level === 2 && (
                  <span className="article-toc-num" aria-hidden="true">
                    {String(section).padStart(2, '0')}
                  </span>
                )}
                <span className="article-toc-text">{entry.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </Highlight>
  );
}

/* ---- 공유 메뉴 ------------------------------------------------------------ */

interface ShareMenuProps {
  items: DropdownItem[];
  placement?: DropdownPlacement;
  align?: DropdownAlign;
  trigger: ReactNode;
}

function ShareMenu({ items, placement = 'bottom', align, trigger }: ShareMenuProps) {
  return <Dropdown className="article-share" placement={placement} align={align} size="sm" items={items} trigger={trigger} />;
}

/* ---- 레이아웃 ------------------------------------------------------------- */

export function ArticleLayout() {
  const uid = useId().replace(/:/g, '');
  const idFor = useCallback((key: string) => `article-${uid}-${key}`, [uid]);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const topbarRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const mobileTocRef = useRef<HTMLDivElement>(null);
  const commentsRef = useRef<HTMLElement>(null);
  const commentsHeadingRef = useRef<HTMLHeadingElement>(null);
  /** 목차를 눌러 이동하는 동안에는 관찰 결과로 활성 항목을 바꾸지 않는다 */
  const lockRef = useRef(false);
  const pendingRef = useRef<(() => void) | null>(null);
  const flipRef = useRef(false);

  const [active, setActive] = useState(ARTICLE_TOC[0].key);
  const [pastTitle, setPastTitle] = useState(false);
  const [commentsInView, setCommentsInView] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [tocSnap, setTocSnap] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [liked, setLiked] = useState(false);
  const [following, setFollowing] = useState(false);
  const [comments, setComments] = useState(INITIAL_COMMENTS);
  const [status, setStatus] = useState('');

  const announce = useCallback((message: string) => {
    // 같은 문장을 연달아 알려도 다시 읽히게 보이지 않는 글자를 번갈아 붙인다
    flipRef.current = !flipRef.current;
    setStatus(flipRef.current ? message + String.fromCharCode(160) : message);
  }, []);

  /** 스크롤 상자 안에서 요소를 sticky 머리글 아래(start) 또는 가운데로 옮긴다. 이동할 거리를 돌려준다 */
  const reveal = useCallback((element: HTMLElement, align: 'start' | 'center' = 'start') => {
    const root = scrollerRef.current;
    if (!root) return 0;
    const bar = topbarRef.current?.offsetHeight ?? 0;
    const top = element.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
    const target =
      align === 'center'
        ? top - bar - Math.max(0, (root.clientHeight - bar - element.offsetHeight) / 2)
        : top - bar - 24;
    const next = Math.min(Math.max(0, target), root.scrollHeight - root.clientHeight);
    const distance = Math.abs(next - root.scrollTop);
    root.scrollTo({ top: next, behavior: scrollBehavior() });
    return distance;
  }, []);

  /** 목차 이동: 활성 항목을 먼저 바꾸고, 스크롤이 멈추면 도착한 제목을 잠깐 강조한다 */
  const jump = useCallback(
    (key: string, fromMobile = false) => {
      const root = scrollerRef.current;
      const heading = root?.querySelector<HTMLElement>(`[data-toc="${key}"]`);
      if (!root || !heading) return;
      // 접히는 목차가 위에 있으면 먼저 바로 접어야 목적지 위치가 맞는다(어차피 화면 밖으로 지나간다)
      if (fromMobile) {
        flushSync(() => {
          setTocSnap(true);
          setTocOpen(false);
        });
      }
      pendingRef.current?.();
      lockRef.current = true;
      setActive(key);

      let timer = 0;
      const cleanup = () => {
        window.clearTimeout(timer);
        root.removeEventListener('scrollend', finish);
        pendingRef.current = null;
      };
      function finish() {
        cleanup();
        lockRef.current = false;
        // 휠 등으로 부드러운 이동이 중간에 끊겨 목적지 제목이 읽는 띠(위 35%)에 없으면, 목차를 읽는 위치로 다시 맞춘다.
        // 맨 아래까지 내려가 더 못 내려가는 경우는 클릭한 항목을 그대로 둔다.
        const top = heading!.getBoundingClientRect().top - root!.getBoundingClientRect().top;
        const atEnd = root!.scrollTop + root!.clientHeight >= root!.scrollHeight - 2;
        if (!atEnd && (top < -4 || top > root!.clientHeight * 0.35)) root!.dispatchEvent(new Event('scrollend'));
        heading!.classList.remove('is-target');
        void heading!.offsetWidth;
        heading!.classList.add('is-target');
      }
      pendingRef.current = cleanup;

      const distance = reveal(heading);
      heading.focus({ preventScroll: true });
      if (distance < 1) {
        finish();
        return;
      }
      root.addEventListener('scrollend', finish);
      timer = window.setTimeout(finish, 1500);
    },
    [reveal],
  );

  useEffect(() => () => pendingRef.current?.(), []);

  // 강조 애니메이션이 끝나면 클래스를 걷어 다음 이동 때 다시 재생되게 한다
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const clear = (event: AnimationEvent) => {
      if (event.target instanceof HTMLElement && event.animationName === 'article-target') {
        event.target.classList.remove('is-target');
      }
    };
    root.addEventListener('animationend', clear);
    return () => root.removeEventListener('animationend', clear);
  }, []);

  /* 읽는 위치 → 목차 활성 항목.
   * 위 35% 띠를 지나가는 제목이 생길 때마다(IntersectionObserver) 띠의 아래 선을 넘은 마지막 제목을 고른다.
   * Home/End나 스크롤바 끌기처럼 한 번에 띠를 건너뛰는 이동은 scrollend에서 한 번 더 맞춘다. */
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const headings = Array.from(root.querySelectorAll<HTMLElement>('[data-toc]'));
    const compute = () => {
      if (lockRef.current || !headings.length) return;
      const line = root.getBoundingClientRect().top + root.clientHeight * 0.35;
      let current = headings[0].dataset.toc!;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > line) break;
        current = heading.dataset.toc!;
      }
      setActive(current);
    };
    const observer = new IntersectionObserver(compute, { root, rootMargin: '0px 0px -65% 0px' });
    headings.forEach((heading) => observer.observe(heading));
    root.addEventListener('scrollend', compute);
    return () => {
      observer.disconnect();
      root.removeEventListener('scrollend', compute);
    };
  }, []);

  // 제목이 머리글 밑으로 지나가면 머리글에 글 제목을 띄우고, 좁은 화면의 떠 있는 도구 막대를 보인다.
  // 댓글에 이르면 막대를 숨겨 입력창을 가리지 않는다.
  useEffect(() => {
    const root = scrollerRef.current;
    const title = titleRef.current;
    const commentsSection = commentsRef.current;
    if (!root || !title || !commentsSection) return;
    const bar = topbarRef.current?.offsetHeight ?? 60;
    const titleObserver = new IntersectionObserver(
      ([entry]) => {
        const top = entry.rootBounds?.top ?? root.getBoundingClientRect().top + bar;
        setPastTitle(!entry.isIntersecting && entry.boundingClientRect.top < top);
      },
      { root, rootMargin: `-${bar}px 0px 0px 0px` },
    );
    titleObserver.observe(title);
    const commentsObserver = new IntersectionObserver(([entry]) => setCommentsInView(entry.isIntersecting), {
      root,
      rootMargin: '0px 0px -15% 0px',
    });
    commentsObserver.observe(commentsSection);
    return () => {
      titleObserver.disconnect();
      commentsObserver.disconnect();
    };
  }, []);

  const activeEntry = ARTICLE_TOC.find((entry) => entry.key === active) ?? ARTICLE_TOC[0];
  const likeCount = ARTICLE.likes + (liked ? 1 : 0);

  const toTop = () => {
    scrollerRef.current?.scrollTo({ top: 0, behavior: scrollBehavior() });
    titleRef.current?.focus({ preventScroll: true });
  };

  const goComments = () => {
    const heading = commentsHeadingRef.current;
    if (!heading) return;
    reveal(heading);
    heading.focus({ preventScroll: true });
  };

  const openMobileToc = () => {
    const box = mobileTocRef.current;
    if (!box) return;
    setTocSnap(false);
    setTocOpen(true);
    reveal(box);
    box.querySelector<HTMLElement>('.nw-collapse__trigger')?.focus({ preventScroll: true });
  };

  const toggleBookmark = (event: MouseEvent<HTMLElement>) => {
    markTouched(event);
    const next = !bookmarked;
    setBookmarked(next);
    if (next) toast.success('북마크에 저장했어요. 내 서재에서 다시 볼 수 있어요.', { placement: TOAST_AT, autoClose: 2500 });
    else toast.info('북마크에서 뺐어요.', { placement: TOAST_AT, autoClose: 2000 });
  };

  const toggleLike = (event: MouseEvent<HTMLElement>) => {
    markTouched(event);
    setLiked((value) => !value);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('글 링크를 복사했어요.', { placement: TOAST_AT, autoClose: 2500 });
    } catch {
      toast.error('링크를 복사하지 못했어요. 주소창에서 직접 복사해 주세요.', { placement: TOAST_AT, autoClose: 3500 });
    }
  };

  const shareItems: DropdownItem[] = [
    { key: 'copy', label: '링크 복사', icon: <Icon name="link" size={16} />, onClick: copyLink },
    {
      key: 'mail',
      label: '메일로 보내기',
      icon: <Icon name="mail" size={16} />,
      href: `mailto:?subject=${encodeURIComponent(ARTICLE.title)}&body=${encodeURIComponent(window.location.href)}`,
    },
  ];

  const likeButton = (
    <button
      type="button"
      className="article-action article-like"
      aria-pressed={liked}
      aria-label={`좋아요 ${likeCount}개`}
      onClick={toggleLike}
    >
      <Icon name="heart" size={20} />
      <SlidingNumber value={likeCount} className="article-action-count" />
    </button>
  );
  const commentButton = (
    <button type="button" className="article-action" aria-label={`댓글 ${comments.length}개 보기`} onClick={goComments}>
      <Icon name="message-circle" size={20} />
      <SlidingNumber value={comments.length} className="article-action-count" />
    </button>
  );
  const bookmarkButton = (
    <button
      type="button"
      className="article-action article-bookmark"
      aria-pressed={bookmarked}
      aria-label="북마크"
      onClick={toggleBookmark}
    >
      <Icon name="bookmark" size={20} />
    </button>
  );
  const shareTrigger = (
    <button type="button" className="article-action" aria-label="공유하기">
      <Icon name="share-2" size={20} />
    </button>
  );

  return (
    <div className="article-page">
      <div ref={scrollerRef} className="article-scroller">
        {/* ---- 머리글 (sticky) ---- */}
        <header ref={topbarRef} className="article-topbar">
          <div className="article-topbar-row">
            <div className="article-brand">
              <span className="article-brand-mark" aria-hidden="true">
                <Icon name="book-open" size={16} />
              </span>
              <span className="article-brand-name">
                NEOWAVE <span>저널</span>
              </span>
            </div>
            <span className="article-topbar-sep" aria-hidden="true" />
            <div className="article-topbar-context" data-past={pastTitle || undefined}>
              <span className="article-topbar-section">{ARTICLE.section}</span>
              {/* 본문 h1과 같은 글이라 보조기기에는 숨긴다 */}
              <span className="article-topbar-title" aria-hidden="true">
                {ARTICLE.title}
              </span>
            </div>
            <div className="article-topbar-actions">
              <ShareMenu
                items={shareItems}
                align="end"
                trigger={
                  <Button variant="ghost" shape="circle" size="sm" aria-label="공유하기">
                    <Icon name="share-2" size={18} />
                  </Button>
                }
              />
              <Button
                variant="ghost"
                shape="circle"
                size="sm"
                className="article-bookmark"
                aria-pressed={bookmarked}
                aria-label="북마크"
                onClick={toggleBookmark}
              >
                <Icon name="bookmark" size={18} />
              </Button>
            </div>
          </div>
          <ScrollProgress position="inline" container={scrollerRef} className="article-progress" />
        </header>

        <div className="article-shell">
          {/* ---- 왼쪽 떠 있는 반응 막대 (넓은 화면) ---- */}
          <aside className="article-rail" aria-label="글 반응">
            <div className="article-rail-inner">
              {likeButton}
              {commentButton}
              <span className="article-rail-sep" aria-hidden="true" />
              {bookmarkButton}
              <ShareMenu items={shareItems} placement="right" trigger={shareTrigger} />
            </div>
          </aside>

          {/* ---- 본문 ---- */}
          <div className="article-main">
            <article className="article" aria-labelledby={`${uid}-title`}>
              <header className="article-head">
                <div className="article-kicker">
                  <Badge variant="soft" color="neutral" size="sm">
                    {ARTICLE.section}
                  </Badge>
                  <span>에디터 픽</span>
                </div>
                <h1 ref={titleRef} id={`${uid}-title`} className="article-title" tabIndex={-1}>
                  {ARTICLE.title}
                </h1>
                <p className="article-dek">{ARTICLE.dek}</p>
                <div className="article-byline">
                  <Avatar initials={ARTICLE.author.initials} color="accent" />
                  <div className="article-byline-text">
                    <span className="article-byline-name">
                      {ARTICLE.author.name}
                      <span className="article-byline-role">{ARTICLE.author.role}</span>
                    </span>
                    <span className="article-byline-meta">
                      <time dateTime={ARTICLE.date}>{ARTICLE.dateLabel}</time>
                      <span aria-hidden="true">·</span>
                      <span className="article-byline-read">
                        <Icon name="clock" size={14} />
                        {ARTICLE.readMinutes}분 읽기
                      </span>
                    </span>
                  </div>
                </div>
              </header>

              {/* 좁은 화면: 목차를 글 위에 접어 둔다 */}
              <div ref={mobileTocRef} className="article-toc-mobile">
                <Collapse
                  className={cx('article-toc-collapse', tocSnap && 'is-snap')}
                  open={tocOpen}
                  onOpenChange={(open) => {
                    setTocSnap(false);
                    setTocOpen(open);
                  }}
                  title={
                    <span className="article-toc-summary">
                      <Icon name="list" size={16} />
                      <span className="article-toc-summary-label">목차</span>
                      <span key={active} className="article-toc-summary-current">
                        <span className="nw-sr-only">, 지금 읽는 곳: </span>
                        {activeEntry.title}
                      </span>
                    </span>
                  }
                >
                  <nav aria-label="목차">
                    <TocList active={active} idFor={idFor} onJump={(key) => jump(key, true)} />
                  </nav>
                </Collapse>
              </div>

              <ArticleHero />
              <ArticleBody idFor={idFor} announce={announce} />

              <footer className="article-foot">
                <ul className="article-tags" aria-label="태그">
                  {ARTICLE.tags.map((tag) => (
                    <li key={tag}>
                      <Badge variant="outline" size="sm">
                        #{tag}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <div className="article-author">
                  <Avatar initials={ARTICLE.author.initials} color="accent" size="lg" />
                  <div className="article-author-text">
                    <span className="article-author-label">글쓴이</span>
                    <span className="article-author-name">{ARTICLE.author.name}</span>
                    <p className="article-author-bio">{ARTICLE.author.bio}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={following ? 'surface' : 'outline'}
                    leftIcon={<Icon name={following ? 'check' : 'plus'} size={14} />}
                    onClick={() => {
                      setFollowing(!following);
                      announce(following ? `${ARTICLE.author.name} 님 팔로우를 취소했어요.` : `${ARTICLE.author.name} 님을 팔로우해요.`);
                    }}
                  >
                    {following ? '팔로잉' : '팔로우'}
                  </Button>
                </div>
              </footer>
            </article>

            {/* ---- 관련 글 ---- */}
            <section className="article-related" aria-labelledby={`${uid}-related`}>
              <h2 id={`${uid}-related`} className="article-section-title">
                함께 읽으면 좋은 글
              </h2>
              <ul className="article-related-list">
                {RELATED_POSTS.map((post, index) => (
                  <li key={post.id} style={{ '--i': index } as CSSProperties}>
                    <a
                      href={`#${idFor(post.id)}`}
                      className="article-related-card"
                      onClick={(event) => {
                        event.preventDefault();
                        toast.info('예제 화면이라 다른 글로 이동하지 않아요.', { placement: TOAST_AT, autoClose: 2000 });
                      }}
                    >
                      <span className="article-related-thumb" data-art={post.art} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="article-related-text">
                        <span className="article-related-section">{post.section}</span>
                        <span className="article-related-title">{post.title}</span>
                        <span className="article-related-meta">
                          {post.minutes}분 읽기 · {post.date}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            {/* ---- 댓글 ---- */}
            <ArticleComments
              comments={comments}
              setComments={setComments}
              announce={announce}
              reveal={reveal}
              sectionRef={commentsRef}
              headingRef={commentsHeadingRef}
            />
          </div>

          {/* ---- 오른쪽 목차 (넓은 화면) ---- */}
          <nav className="article-toc" aria-label="목차">
            <p className="article-toc-heading">이 글의 목차</p>
            <TocList active={active} idFor={idFor} onJump={(key) => jump(key)} />
            <div className="article-toc-foot">
              <span>
                {ARTICLE.readMinutes}분 · 섹션 {ARTICLE_TOC.filter((entry) => entry.level === 2).length}개
              </span>
              <Button variant="ghost" size="xs" leftIcon={<Icon name="chevron-up" size={14} />} onClick={toTop}>
                맨 위로
              </Button>
            </div>
          </nav>
        </div>

        <footer className="article-sitefoot">
          <span>© 2026 NEOWAVE 저널</span>
          <span>샘플 글 · 좋아요·북마크·댓글은 이 화면에서만 유지됩니다.</span>
        </footer>
      </div>

      {/* ---- 좁은 화면: 아래에 떠 있는 도구 막대 ---- */}
      <div className="article-dock" data-show={(pastTitle && !commentsInView) || undefined} role="group" aria-label="글 도구">
        <button type="button" className="article-action" onClick={openMobileToc}>
          <Icon name="list" size={20} />
          <span className="article-action-count">목차</span>
        </button>
        {likeButton}
        {commentButton}
        {bookmarkButton}
        <ShareMenu items={shareItems} placement="top" align="end" trigger={shareTrigger} />
      </div>

      <p className="nw-sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
