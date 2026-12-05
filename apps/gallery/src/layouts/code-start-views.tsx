import { forwardRef, useId, useRef, useState } from 'react';
import { Button, EmptyState, Icon, Join, Modal } from '@neowave/core';
import { relativeTime } from '../shared/time';
import { CODE_USER, SUGGESTIONS, type CodeSuggestion } from './code-start-data';
import {
  STATUS_LABEL,
  filterSessions,
  matchesFilter,
  sessionStatus,
  type CodeSession,
  type SessionFilter,
  type TurnStatus,
} from './code-start-model';
import { SessionStatusBadge } from './code-start-session';

/** 제안 카드의 선 그림 — 장식. 선은 옅은 잉크, 점 하나만 강조색 */
function IdeaArt({ art }: { art: CodeSuggestion['art'] }) {
  return (
    <svg className="code-start-idea-art" viewBox="0 0 88 72" aria-hidden="true" focusable="false">
      {art === 'zones' && (
        <>
          <path pathLength={1} d="M6 14 L40 10 L80 8" />
          <path pathLength={1} d="M6 30 L40 36 L80 28" />
          <path pathLength={1} d="M6 46 L40 38 L80 50" />
          <path pathLength={1} d="M6 62 L40 58 L80 64" />
          <circle cx="40" cy="10" r="2.2" />
          <circle cx="40" cy="36" r="2.2" />
          <circle className="code-start-idea-dot" cx="40" cy="38" r="3" />
          <circle cx="80" cy="50" r="2.2" />
          <circle cx="80" cy="8" r="2.2" />
          <circle cx="6" cy="62" r="2.2" />
        </>
      )}
      {art === 'timer' && (
        <>
          <path pathLength={1} d="M10 36 C10 12 44 12 44 36 C44 60 78 60 78 36 C78 12 44 12 44 36 C44 60 10 60 10 36 Z" />
          <path pathLength={1} d="M22 22 C40 4 70 28 60 50 C52 66 24 62 22 44" />
          <circle className="code-start-idea-dot" cx="60" cy="20" r="3" />
          <circle cx="22" cy="44" r="2.2" />
          <circle cx="44" cy="36" r="2.2" />
        </>
      )}
      {art === 'site' && (
        <>
          <path pathLength={1} d="M6 70 C18 40 30 20 44 18 C58 16 70 40 82 70" />
          <path pathLength={1} d="M14 70 C20 46 34 34 50 40" strokeDasharray="0.02 0.03" />
          <path pathLength={1} d="M28 14 C40 26 56 26 70 14" strokeDasharray="0.02 0.03" />
          <circle className="code-start-idea-dot" cx="62" cy="30" r="3.4" />
          <circle cx="44" cy="18" r="2.2" />
        </>
      )}
    </svg>
  );
}

export interface CodeStartStartProps {
  prompt: React.ReactNode;
  onPick: (suggestion: CodeSuggestion) => void;
}

/** 새 세션 — 큰 제목 · 프롬프트 카드 · 먼저 해 볼 것 3장 */
export const CodeStartStart = forwardRef<HTMLHeadingElement, CodeStartStartProps>(({ prompt, onPick }, headingRef) => {
  const ideasId = useId();
  return (
    <div className="code-start-start">
      <h1 ref={headingRef} tabIndex={-1} className="code-start-hero">
        함께 만들어 볼까요?
      </h1>
      {prompt}
      <section className="code-start-ideas" aria-labelledby={ideasId}>
        <h2 id={ideasId}>먼저 이렇게 해 보세요</h2>
        <ul>
          {SUGGESTIONS.map((idea, index) => (
            <li key={idea.key} style={{ '--i': index } as React.CSSProperties}>
              <button type="button" className="code-start-idea" onClick={() => onPick(idea)}>
                <span className="code-start-idea-figure">
                  <IdeaArt art={idea.art} />
                </span>
                <span className="code-start-idea-title">{idea.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
});
CodeStartStart.displayName = 'CodeStartStart';

const SUMMARY: { status: TurnStatus; filter: SessionFilter }[] = [
  { status: 'running', filter: 'running' },
  { status: 'done', filter: 'done' },
  { status: 'error', filter: 'error' },
];

export interface CodeStartHomeProps {
  sessions: CodeSession[];
  now: number;
  onOpen: (id: string) => void;
  onNew: () => void;
}

/** 홈 — 인사 · 상태 요약 · 최근 세션 3개 */
export const CodeStartHome = forwardRef<HTMLHeadingElement, CodeStartHomeProps>(({ sessions, now, onOpen, onNew }, headingRef) => {
  const recentId = useId();
  const recent = filterSessions(sessions, '', 'all').slice(0, 3);
  return (
    <div className="code-start-home">
      <div className="code-start-home-head">
        <div>
          <h1 ref={headingRef} tabIndex={-1}>
            안녕하세요, {CODE_USER.initials} 님
          </h1>
          <p>최근 세션을 이어서 하거나 새 세션을 시작하세요.</p>
        </div>
        <Button color="primary" leftIcon={<Icon name="plus" size={16} />} onClick={onNew}>
          새 세션
        </Button>
      </div>

      <dl className="code-start-summary">
        {SUMMARY.map((item) => (
          <div key={item.status} data-status={item.status}>
            <dt>{item.status === 'error' ? '오류·중지' : STATUS_LABEL[item.status]}</dt>
            <dd>{sessions.filter((session) => matchesFilter(sessionStatus(session), item.filter)).length}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby={recentId} className="code-start-recent">
        <h2 id={recentId}>최근 세션</h2>
        {recent.length ? (
          <ul>
            {recent.map((session, index) => (
              <li key={session.id} style={{ '--i': index } as React.CSSProperties}>
                <button type="button" className="code-start-recent-card" onClick={() => onOpen(session.id)}>
                  <span className="code-start-recent-top">
                    <Icon name="folder" size={16} />
                    <SessionStatusBadge status={sessionStatus(session)} />
                  </span>
                  <strong>{session.title}</strong>
                  <small>
                    요청 {session.turns.length}개 · {relativeTime(session.updatedAt, now)}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState size="sm" align="start" className="code-start-recent-empty" description="아직 세션이 없습니다. 새 세션으로 시작해 보세요." />
        )}
      </section>
    </div>
  );
});
CodeStartHome.displayName = 'CodeStartHome';

const WORK_FILTERS: { value: SessionFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'running', label: '진행 중' },
  { value: 'done', label: '완료' },
  { value: 'error', label: '오류·중지' },
];

export interface CodeStartWorkProps {
  sessions: CodeSession[];
  now: number;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

/** 내 작업 — 모든 세션을 상태로 거르고, 열거나 지운다(확인 대화상자) */
export const CodeStartWork = forwardRef<HTMLHeadingElement, CodeStartWorkProps>(
  ({ sessions, now, onOpen, onDelete, onNew }, headingRef) => {
    const [filter, setFilter] = useState<SessionFilter>('all');
    const [confirming, setConfirming] = useState<CodeSession | null>(null);
    const openButtons = useRef(new Map<string, HTMLButtonElement>());
    const heading = useRef<HTMLHeadingElement | null>(null);
    const rows = filterSessions(sessions, '', filter);
    const count = (value: SessionFilter) => sessions.filter((session) => matchesFilter(sessionStatus(session), value)).length;

    const confirmDelete = () => {
      if (!confirming) return;
      const index = rows.findIndex((row) => row.id === confirming.id);
      const neighbour = rows[index + 1] ?? rows[index - 1];
      onDelete(confirming.id);
      setConfirming(null);
      // 지운 행의 다음(없으면 앞) 행으로, 목록이 비면 제목으로 포커스를 옮긴다
      requestAnimationFrame(() => {
        const next = neighbour ? openButtons.current.get(neighbour.id) : null;
        (next ?? heading.current)?.focus();
      });
    };

    return (
      <div className="code-start-work">
        <div className="code-start-work-head">
          <h1
            ref={(node) => {
              heading.current = node;
              if (typeof headingRef === 'function') headingRef(node);
              else if (headingRef) headingRef.current = node;
            }}
            tabIndex={-1}
          >
            내 작업
          </h1>
          <Join segmented role="group" aria-label="상태로 거르기" className="code-start-work-filters">
            {WORK_FILTERS.map((option) => (
              <Button key={option.value} size="sm" aria-pressed={filter === option.value} onClick={() => setFilter(option.value)}>
                {option.label}
                <span className="code-start-count">{count(option.value)}</span>
              </Button>
            ))}
          </Join>
        </div>

        {rows.length ? (
          <ul className="code-start-work-list">
            {rows.map((session, index) => {
              const status = sessionStatus(session);
              return (
                <li key={session.id} style={{ '--i': index } as React.CSSProperties}>
                  <button
                    ref={(node) => {
                      if (node) openButtons.current.set(session.id, node);
                      else openButtons.current.delete(session.id);
                    }}
                    type="button"
                    className="code-start-work-open"
                    onClick={() => onOpen(session.id)}
                  >
                    <Icon name="folder" size={17} />
                    <span className="code-start-work-text">
                      <strong>{session.title}</strong>
                      <small>
                        {session.project} · 요청 {session.turns.length}개 · {relativeTime(session.updatedAt, now)}
                      </small>
                    </span>
                  </button>
                  <SessionStatusBadge status={status} />
                  <Button
                    type="button"
                    size="sm"
                    shape="square"
                    variant="ghost"
                    aria-label={`${session.title} 삭제`}
                    onClick={() => setConfirming(session)}
                  >
                    <Icon name="trash-2" size={16} />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            role="status"
            variant="dashed"
            icon={<Icon name="folder-open" />}
            title={filter === 'all' ? '아직 세션이 없습니다.' : '이 상태의 세션이 없습니다.'}
            actions={
              filter === 'all' ? (
                <Button size="sm" color="primary" onClick={onNew}>
                  새 세션 시작
                </Button>
              ) : (
                <Button size="sm" variant="surface" onClick={() => setFilter('all')}>
                  전체 보기
                </Button>
              )
            }
          />
        )}

        <Modal
          open={!!confirming}
          size="sm"
          title="세션을 삭제할까요?"
          onClose={() => setConfirming(null)}
          footer={
            <>
              <Button variant="surface" onClick={() => setConfirming(null)}>
                취소
              </Button>
              <Button color="error" onClick={confirmDelete}>
                삭제
              </Button>
            </>
          }
        >
          <p className="code-start-dialog-text">
            ‘{confirming?.title}’ 세션과 요청 기록이 사라집니다. 되돌릴 수 없습니다.
          </p>
        </Modal>
      </div>
    );
  },
);
CodeStartWork.displayName = 'CodeStartWork';

/** 자동화 — 빈 상태 */
export const CodeStartAutomations = forwardRef<HTMLHeadingElement, { onCreate: () => void }>(({ onCreate }, headingRef) => (
  <div className="code-start-automations">
    <h1 ref={headingRef} tabIndex={-1}>
      자동화
    </h1>
    <EmptyState
      variant="dashed"
      icon={<Icon name="repeat" />}
      title="아직 자동화가 없습니다."
      description="정해진 시간마다 세션을 실행해 테스트·의존성 점검 같은 일을 맡길 수 있습니다."
      actions={
        <Button size="sm" color="primary" leftIcon={<Icon name="plus" size={15} />} onClick={onCreate}>
          자동화 만들기
        </Button>
      }
    />
  </div>
));
CodeStartAutomations.displayName = 'CodeStartAutomations';
