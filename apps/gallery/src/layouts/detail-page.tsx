import './detail-page.css';
import type { ReactNode } from 'react';

/*
 * 상세 페이지 틀 — 사이트형 앱의 상세(공고 · 숙소 · 강의 · 서비스)가 같이 쓰는 머리 / 본문 | 붙는 옆 칸.
 *
 *   <DetailPage head aside asideLabel after className>{본문 — SectionNav + DetailSection…}</DetailPage>
 *     넓으면 머리(두 칸 가득) 아래에 본문 | 옆 칸(스크롤해도 붙어 있음). 가운데 1200px, 양옆 여백은 폭에 따라.
 *     컨테이너 1023px 이하는 한 줄 — 옆 칸이 머리 바로 아래로 온다. after는 두 칸 아래 전체 폭(비슷한 목록 등).
 *     옆 칸 폭 · 칸 사이는 --detail-aside(360px) · --detail-gap(40px)로 화면이 바꾼다.
 *   <DetailSection id title extra divided>…</DetailSection>
 *     구역 하나 — 제목 h2(목차가 점프해 포커스하는 곳: tabIndex -1, 붙은 목차 아래로 숨지 않는 scroll-margin, 키보드 포커스 고리).
 *     id는 SectionNav · useSectionSpy가 쓰는 요소 id 그대로, 제목 id는 `${id}-h`.
 *     divided면 위아래 여백 + 구역 사이 줄(공고 · 숙소), 아니면 구역 사이는 본문 칸의 gap이 정한다(강의 · 서비스).
 */

export interface DetailPageProps {
  head: ReactNode;
  aside?: ReactNode;
  /** 옆 칸 이름(스크린 리더) */
  asideLabel?: string;
  /** 두 칸 아래 전체 폭 */
  after?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function DetailPage({ head, aside, asideLabel, after, className, children }: DetailPageProps) {
  return (
    <div className={['detail-page', className].filter(Boolean).join(' ')}>
      <div className="detail-page-body">
        <header className="detail-page-head">{head}</header>
        {aside && (
          <aside className="detail-page-aside" aria-label={asideLabel}>
            {aside}
          </aside>
        )}
        <div className="detail-page-main">{children}</div>
      </div>
      {after && <div className="detail-page-after">{after}</div>}
    </div>
  );
}

export interface DetailSectionProps {
  id: string;
  title: ReactNode;
  /** 제목 줄 오른쪽(개수 · 더 보기 등) */
  extra?: ReactNode;
  /** 위아래 여백 + 구역 사이 줄 @default false */
  divided?: boolean;
  className?: string;
  children: ReactNode;
}

export function DetailSection({ id, title, extra, divided = false, className, children }: DetailSectionProps) {
  return (
    <section
      id={id}
      className={['detail-section', divided && 'detail-section--divided', className].filter(Boolean).join(' ')}
      aria-labelledby={`${id}-h`}
    >
      <div className="detail-section-head">
        <h2 id={`${id}-h`} tabIndex={-1}>
          {title}
        </h2>
        {extra}
      </div>
      {children}
    </section>
  );
}
