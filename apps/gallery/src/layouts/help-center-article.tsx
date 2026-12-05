import { useId, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Alert, AutoHeight, Breadcrumb, CopyButton, Icon, Skeleton } from '@neowave/core';
import { FeedbackModule } from '../modules/FeedbackModule';
import { HelpfulVote, type HelpfulAnswer } from '../modules/helpful-vote';
import { formatNumber } from '../shared/format';
import { useElementWidth } from '../shared/size';
import { DetailPage, DetailSection } from './detail-page';
import { SectionNav, useSectionSpy } from './section-nav';
import { articleById, categoryById, helpHref, readMinutes, updatedLabel, type HelpArticle, type HelpBlock } from './help-center-data';
import { HelpContactCta } from './help-center-views';

/*
 * 도움말 글 — 상세 틀(detail-page): 머리(검색 · 경로 · 제목 · 고친 날 · 읽는 시간 · 링크 복사) / 본문 | 옆 칸 목차.
 * 구역은 DetailSection(목차가 점프해 포커스하는 제목), 목차는 section-nav — 넓으면 옆 칸 세로, DetailPage가 한 줄이 되는
 * 1023px 이하면 본문 위에 붙는 가로 줄. "이 글이 도움이 됐나요?"(HelpfulVote) → 아니요면 무엇이 아쉬웠는지(FeedbackModule,
 * 별점 없이), 관련 글, 아직 해결되지 않았으면 문의하기. 다른 글로 옮기면 잠깐 본문 자리 표시(Skeleton).
 */

/** detail-page.css가 한 줄로 접는 폭 */
const ONE_COLUMN = 1023;

const NOT_HELPFUL = [
  { value: 'hard', label: '설명이 어려워요' },
  { value: 'wrong', label: '틀렸거나 오래된 내용이에요' },
  { value: 'other', label: '찾던 내용이 아니에요' },
  { value: 'etc', label: '기타' },
];

function Block({ block }: { block: HelpBlock }) {
  if (typeof block === 'string') return <p>{block}</p>;
  if ('steps' in block) {
    return (
      <ol className="help-center-steps">
        {block.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    );
  }
  return <Alert color={block.tone ?? 'info'} variant="soft" description={block.note} className="help-center-note" />;
}

export interface HelpArticleViewProps {
  article: HelpArticle;
  /** 목차가 따라가는 스크롤 상자(SiteFrame 본문) */
  scrollerRef: RefObject<HTMLElement | null>;
  /** 머리 맨 위(검색) */
  search?: ReactNode;
  /** 다른 글로 옮긴 직후(본문 자리 표시) */
  loading: boolean;
  vote: HelpfulAnswer | undefined;
  onVote: (value: HelpfulAnswer) => void;
}

export function HelpArticleView({ article, scrollerRef, search, loading, vote, onVote }: HelpArticleViewProps) {
  const uid = useId();
  const box = useRef<HTMLElement>(null);
  const width = useElementWidth(box);
  const wide = width === 0 || width > ONE_COLUMN;
  const category = categoryById(article.category);
  const ids = loading ? [] : article.sections.map((section) => section.id);
  const elementId = (id: string) => `${uid}-${article.id}-${id}`;
  const spy = useSectionSpy(scrollerRef, ids, elementId);
  const active = ids.includes(spy.active) ? spy.active : ids[0];
  const toc = article.sections.map((section) => ({ id: section.id, label: section.title }));
  const tocHref = (section: string) => helpHref({ article: article.id, section });
  const yes = article.helpful.yes + (vote === 'yes' ? 1 : 0);
  const total = article.helpful.total + (vote ? 1 : 0);
  const related = article.related.map(articleById).filter((entry): entry is HelpArticle => Boolean(entry));

  const head = (
    <>
      {search}
      <Breadcrumb
        items={[
          { id: 'home', label: '도움말 홈', href: helpHref() },
          { id: 'category', label: category?.label ?? '분류', href: helpHref({ category: article.category }) },
          { id: 'article', label: article.title },
        ]}
      />
      <div className="help-center-article-head">
        <h1 id={`${uid}-title`} className="help-center-title" tabIndex={-1} data-help-title>
          {article.title}
        </h1>
        <p className="help-center-lead">{article.summary}</p>
        <div className="help-center-meta">
          <span>
            <Icon name="clock" size={14} />
            {updatedLabel(article.updated)}
          </span>
          <span>읽는 데 {readMinutes(article)}분</span>
          <span>
            {formatNumber(total)}명 중 {formatNumber(yes)}명에게 도움이 됐어요
          </span>
          <CopyButton
            size="xs"
            variant="ghost"
            value={() => `${window.location.href.split('#')[0]}${helpHref({ article: article.id })}`}
            label="링크 복사"
            copiedLabel="복사됨"
          />
        </div>
      </div>
    </>
  );

  const aside = wide ? (
    <div className="help-center-toc">
      <p className="help-center-toc-title" aria-hidden="true">
        이 글의 차례
      </p>
      {!loading && <SectionNav label="이 글의 차례" orientation="vertical" items={toc} active={active} href={tocHref} onJump={spy.jump} />}
    </div>
  ) : undefined;

  return (
    <article ref={box} className="help-center-article" aria-labelledby={`${uid}-title`}>
      <DetailPage className="help-center-detail" head={head} aside={aside} asideLabel="목차">
        {!wide && !loading && (
          <SectionNav label="이 글의 차례" items={toc} active={active} href={tocHref} onJump={spy.jump} className="help-center-toc-bar" />
        )}
        <div className="help-center-article-body">
          {loading ? (
            <div className="help-center-skeleton" role="status" aria-label="글을 불러오는 중">
              <Skeleton className="help-center-skeleton-heading" />
              <Skeleton className="help-center-skeleton-line" />
              <Skeleton className="help-center-skeleton-line" />
              <Skeleton className="help-center-skeleton-line" data-short="" />
            </div>
          ) : (
            article.sections.map((section, index) => (
              <div key={section.id} className="help-center-article-section" style={{ '--i': index } as CSSProperties}>
                <DetailSection id={elementId(section.id)} title={section.title}>
                  {section.blocks.map((block, blockIndex) => (
                    <Block key={blockIndex} block={block} />
                  ))}
                </DetailSection>
              </div>
            ))
          )}

          <div className="help-center-vote">
            <HelpfulVote
              size="sm"
              label="이 글이 도움이 됐나요?"
              value={vote}
              onChange={onVote}
              thanks={{
                yes: '도움이 됐다니 다행이에요. 의견 고마워요!',
                no: '알려 주셔서 고마워요. 무엇이 아쉬웠는지 남겨 주시면 고칠 때 참고할게요.',
              }}
            >
              <AutoHeight>
                {vote === 'no' && (
                  <div className="help-center-feedback">
                    <FeedbackModule
                      key={article.id}
                      rating={false}
                      topics={NOT_HELPFUL}
                      topicLabel="무엇이 아쉬웠나요?"
                      textLabel="더 알려 주실 내용 (선택)"
                      placeholder="어느 부분이 어려웠는지 적어 주세요."
                      reply={false}
                      label="아쉬운 점 보내기"
                      thanksTitle="알려 주셔서 고맙습니다"
                      thanksText="이 글을 고칠 때 꼭 참고할게요."
                    />
                  </div>
                )}
              </AutoHeight>
            </HelpfulVote>
          </div>

          {related.length > 0 && (
            <section className="help-center-related" aria-labelledby={`${uid}-related`}>
              <h2 id={`${uid}-related`} className="help-center-h2">
                관련 글
              </h2>
              <ul className="help-center-links">
                {related.map((entry) => (
                  <li key={entry.id}>
                    <a href={helpHref({ article: entry.id })} className="help-center-link">
                      <Icon name={categoryById(entry.category)?.icon ?? 'file-text'} size={16} />
                      <span>{entry.title}</span>
                      <Icon name="chevron-right" size={14} className="help-center-link-arrow" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <HelpContactCta from={article.id} title="아직 해결되지 않았나요?" text="이 글을 읽고 남은 궁금한 점을 보내 주세요. 보통 4시간 안에 답해 드려요." />
        </div>
      </DetailPage>
    </article>
  );
}
