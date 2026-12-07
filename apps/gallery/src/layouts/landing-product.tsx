import { useEffect, useState, type CSSProperties } from 'react';
import { Badge, Icon, IconTile, Mask, MockupBrowser, Progress, ShimmeringText, Status, type BadgeCategory, type IconName } from '@neowave/core';

/* Hero product visual for the 랜딩 페이지 layout: an app window drawn with tokens only.
 * It plays one short story — the AI panel "thinks", then lists the decisions and two new
 * tasks drop into the board — and stays on the finished state. Decorative: the figure has a
 * text label and everything inside is aria-hidden.
 *
 * Colour: the app chrome stays gray; content carries meaning — task tags and projects get a
 * category colour (one fixed number per tag or project), column heads and the in-progress bars
 * a status colour, the weekly chart one series (cat-1). */

const sideItems: { icon: IconName; label: string; active?: boolean }[] = [
  { icon: 'house', label: '홈' },
  { icon: 'layout-grid', label: '스프린트 보드', active: true },
  { icon: 'book-open', label: '문서' },
  { icon: 'calendar', label: '일정' },
  { icon: 'messages-square', label: '회의' },
];

const projects: { name: string; category: BadgeCategory }[] = [
  { name: '12월 캠페인', category: 1 },
  { name: '브랜드 리뉴얼', category: 2 },
  { name: '가입 퍼널 개선', category: 3 },
];

type Tag = 'AI' | '영업' | '데이터' | '디자인' | '보고';

/** 태그마다 분류색 하나 — 같은 태그는 어디서나 같은 번호 */
const TAG_CATEGORY: Record<Tag, BadgeCategory> = {
  보고: 1,
  영업: 2,
  데이터: 3,
  디자인: 4,
  AI: 5,
};

type Task = { title: string; tag: Tag; who: string; progress?: number; fresh?: boolean };

const columns: { id: string; title: string; status: 'neutral' | 'info' | 'success'; tasks: Task[] }[] = [
  {
    id: 'todo',
    title: '할 일',
    status: 'neutral',
    tasks: [
      { title: '랜딩 카피 A/B 시안 두 개', tag: 'AI', who: '하', fresh: true },
      { title: '뉴스레터 발송일 확정', tag: 'AI', who: '준', fresh: true },
      { title: '파트너사 미팅 자료 준비', tag: '영업', who: '서' },
    ],
  },
  {
    id: 'doing',
    title: '진행 중',
    status: 'info',
    tasks: [
      { title: '신규 가입 퍼널 분석', tag: '데이터', who: '윤', progress: 64 },
      { title: 'SNS 캠페인 소재 제작', tag: '디자인', who: '하', progress: 30 },
    ],
  },
  {
    id: 'done',
    title: '완료',
    status: 'success',
    tasks: [
      { title: '11월 성과 보고서', tag: '보고', who: '준' },
      { title: '브랜드 가이드 v2 배포', tag: '디자인', who: '서' },
    ],
  },
];

const decisions = ['랜딩 카피는 A/B 두 안으로 테스트', '뉴스레터는 12월 12일 오전 발송', '다음 회의 전 퍼널 수치 공유'];

const weekBars = [42, 55, 48, 70, 62, 84];

export function LandingProduct() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDone(true), 2600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <figure
      className="landing-product"
      data-done={done || undefined}
      aria-label="릴레이 작업 화면 예시: 스프린트 보드와 AI 회의 요약 패널"
    >
      {/* Bleeds into the page at the bottom */}
      <Mask fade="bottom" fadeSize="lg">
        <MockupBrowser url="relay.app/마케팅팀/스프린트" className="landing-product-window" aria-hidden="true">
          <div className="landing-product-body">
            <div className="landing-product-side">
              <div className="landing-product-workspace">
                <span className="landing-product-workspace-mark">마</span>
                <span>
                  <strong>마케팅팀</strong>
                  <small>멤버 12명</small>
                </span>
              </div>
              <ul>
                {sideItems.map((item) => (
                  <li key={item.label} data-active={item.active || undefined}>
                    <Icon name={item.icon} size={14} />
                    {item.label}
                  </li>
                ))}
              </ul>
              <p className="landing-product-side-label">프로젝트</p>
              <ul>
                {projects.map((project) => (
                  <li key={project.name}>
                    <span className="landing-product-swatch" data-category={project.category} />
                    {project.name}
                  </li>
                ))}
              </ul>
            </div>

            <div className="landing-product-main">
              <div className="landing-product-head">
                <div>
                  <small>12월 2주차</small>
                  <strong>스프린트 보드</strong>
                </div>
                <span className="landing-product-people">
                  {['하', '준', '서', '윤'].map((name) => (
                    <i key={name}>{name}</i>
                  ))}
                </span>
              </div>
              <div className="landing-product-board">
                {columns.map((column) => (
                  <div key={column.id} className="landing-product-column" data-column={column.id}>
                    <p className="landing-product-column-title">
                      <span className="landing-product-column-name">
                        <Status size="sm" color={column.status} />
                        {column.title}
                      </span>
                      <span className="landing-product-column-count">{column.tasks.filter((task) => done || !task.fresh).length}</span>
                    </p>
                    {column.tasks.map((task, index) => (
                      <div
                        key={task.title}
                        className="landing-product-task-slot"
                        data-fresh={task.fresh || undefined}
                        style={{ '--i': index } as CSSProperties}
                      >
                        <div className="landing-product-task-clip">
                          <div className="landing-product-task">
                            <p>{task.title}</p>
                            {task.progress !== undefined && (
                              <Progress size="xs" color="info" value={task.progress} />
                            )}
                            <span className="landing-product-task-meta">
                              <Badge size="xs" variant="soft" category={TAG_CATEGORY[task.tag]}>
                                {task.tag === 'AI' && <Icon name="sparkles" size={10} />}
                                {task.tag}
                              </Badge>
                              <i>{task.who}</i>
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="landing-product-ai">
              <p className="landing-product-ai-title">
                <Icon name="sparkles" size={14} />
                AI 회의 요약
              </p>
              <p className="landing-product-ai-meta">주간 마케팅 회의 · 42분 · 참석 4명</p>
              <div className="landing-product-ai-state">
                {done ? (
                  <span className="landing-product-ai-done">
                    <Icon name="circle-check" size={13} />
                    정리 완료 · 결정 사항 3개
                  </span>
                ) : (
                  <ShimmeringText duration={1800}>회의 내용을 정리하는 중…</ShimmeringText>
                )}
              </div>
              <ul className="landing-product-decisions">
                {decisions.map((decision, index) => (
                  <li key={decision} style={{ '--i': index } as CSSProperties}>
                    <Icon name="check" size={12} />
                    {decision}
                  </li>
                ))}
              </ul>
              <span className="landing-product-ai-action">
                <Icon name="plus" size={12} />할 일 2개 만듦
              </span>
            </div>
          </div>
        </MockupBrowser>
      </Mask>

      <div className="landing-product-float landing-product-float-chart" aria-hidden="true">
        <small>이번 주 처리량</small>
        <strong>
          42건 <span>+18%</span>
        </strong>
        <span className="landing-product-mini-bars">
          {weekBars.map((value, index) => (
            <i key={index} style={{ '--v': value / 100, '--i': index } as CSSProperties} />
          ))}
        </span>
      </div>
      <div className="landing-product-float landing-product-float-toast" aria-hidden="true">
        <IconTile name="square-check" size="xs" shape="circle" tone="success" variant="solid" />
        결정 사항이 할 일이 됐어요
      </div>
    </figure>
  );
}
