import { forwardRef, useEffect, useRef } from 'react';
import { Alert, Avatar, Badge, Button, Icon, Loading, ShimmeringText, Tooltip, TooltipShortcut, type BadgeProps } from '@neowave/core';
import { scrollBehavior } from '../shared/motion';
import { relativeTime } from '../shared/time';
import { CODE_EDITOR_HREF, CODE_USER, EFFORTS, MODELS, MODES } from './code-start-data';
import {
  STATUS_LABEL,
  STEPS,
  planFor,
  sessionStatus,
  type CodeSession,
  type CodeTurn,
  type TurnStatus,
} from './code-start-model';

const STATUS_COLOR: Record<TurnStatus, BadgeProps['color']> = {
  running: 'info',
  waiting: 'warning',
  done: 'success',
  error: 'error',
  stopped: 'neutral',
};

export function SessionStatusBadge({ status }: { status: TurnStatus }) {
  return (
    <Badge size="sm" variant="soft" color={STATUS_COLOR[status]}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

interface TurnProps {
  turn: CodeTurn;
  latest: boolean;
  onApprove: () => void;
  onStop: () => void;
  onRetry: () => void;
  onOpenFile: (file: string) => void;
  onOpenPreview: () => void;
}

function stepState(turn: CodeTurn, index: number): 'done' | 'current' | 'pending' {
  if (index < turn.done) return 'done';
  if (index === turn.done && (turn.status === 'running' || turn.status === 'waiting')) return 'current';
  return 'pending';
}

/** 요청 하나: 사용자 요청 + 진행 단계 + (계획 확인 | 오류 | 만든 파일) */
function Turn({ turn, latest, onApprove, onStop, onRetry, onOpenFile, onOpenPreview }: TurnProps) {
  const meta = [
    MODES.find((option) => option.value === turn.mode)?.label,
    MODELS.find((option) => option.value === turn.model)?.label,
    EFFORTS.find((option) => option.value === turn.effort)?.label,
  ]
    .filter(Boolean)
    .join(' · ');
  const waiting = turn.status === 'waiting';

  return (
    <li className="code-start-turn" data-status={turn.status}>
      <div className="code-start-ask">
        <Avatar size="xs" initials={CODE_USER.initials} color="neutral" />
        <div className="code-start-ask-body">
          <p>{turn.prompt}</p>
          {turn.attachments.length > 0 && (
            <ul className="code-start-ask-files" aria-label="첨부한 파일">
              {turn.attachments.map((file) => (
                <li key={file.id}>
                  <Icon name="paperclip" size={12} />
                  {file.name}
                </li>
              ))}
            </ul>
          )}
          <small>{meta}</small>
        </div>
      </div>

      <div className="code-start-answer">
        <span className="code-start-answer-mark" aria-hidden="true">
          <Icon name="sparkles" size={14} />
        </span>
        <div className="code-start-answer-body">
          <ol className="code-start-steps" aria-label="진행 단계">
            {STEPS.map((step, index) => {
              const state = stepState(turn, index);
              const paused = state === 'current' && waiting;
              return (
                <li key={step} data-state={paused ? 'paused' : state}>
                  <span className="code-start-step-icon" aria-hidden="true">
                    {state === 'done' ? (
                      <Icon name="check" size={12} />
                    ) : state === 'current' && !paused ? (
                      <Loading size="xs" variant="spinner" />
                    ) : null}
                  </span>
                  {state === 'current' && !paused ? <ShimmeringText>{step}</ShimmeringText> : <span>{step}</span>}
                  <span className="nw-sr-only">
                    , {state === 'done' ? '끝남' : paused ? '확인 기다림' : state === 'current' ? '진행 중' : '대기'}
                  </span>
                </li>
              );
            })}
          </ol>

          {waiting && (
            <div className="code-start-plan">
              <p className="code-start-plan-title">이렇게 만들까요?</p>
              <ul>
                {planFor(turn).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {latest && (
                <div className="code-start-actions">
                  <Button type="button" size="sm" color="primary" onClick={onApprove}>
                    이대로 진행
                  </Button>
                  <Button type="button" size="sm" variant="surface" onClick={onStop}>
                    중지
                  </Button>
                </div>
              )}
            </div>
          )}

          {turn.status === 'error' && (
            <Alert
              color="error"
              variant="soft"
              title="만들지 못했습니다"
              description={turn.error}
              actions={
                latest ? (
                  <Button type="button" size="sm" variant="surface" onClick={onRetry}>
                    다시 시도
                  </Button>
                ) : undefined
              }
            />
          )}

          {turn.status === 'stopped' && (
            <div className="code-start-note">
              <span>중지했습니다.</span>
              {latest && (
                <Button type="button" size="xs" variant="link" onClick={onRetry}>
                  이어서 만들기
                </Button>
              )}
            </div>
          )}

          {turn.files.length > 0 && (
            <div className="code-start-files">
              <div className="code-start-files-head">
                <p>{turn.status === 'done' ? `파일 ${turn.files.length}개를 만들었습니다.` : '만드는 중인 파일'}</p>
                {turn.status === 'done' && (
                  <Button type="button" size="xs" variant="surface" leftIcon={<Icon name="eye" size={13} />} onClick={onOpenPreview}>
                    결과 미리 보기
                  </Button>
                )}
              </div>
              <ul aria-label="만든 파일">
                {turn.files.map((file, index) => (
                  <li key={file} style={{ '--i': index } as React.CSSProperties}>
                    <button
                      type="button"
                      className="code-start-file-link"
                      aria-label={`${file} 코드 보기`}
                      onClick={() => onOpenFile(file)}
                    >
                      <Icon name="file-code" size={14} />
                      <code>{file}</code>
                      <Icon name="chevron-right" size={14} className="code-start-file-go" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export interface CodeStartSessionProps {
  session: CodeSession;
  now: number;
  onApprove: () => void;
  onStop: () => void;
  onRetry: () => void;
  /** 아래에 붙는 이어서 요청하기 입력 */
  composer: React.ReactNode;
  /** 오른쪽 패널 */
  panelId: string;
  panelOpen: boolean;
  onTogglePanel: () => void;
  onOpenFile: (file: string) => void;
  onOpenPreview: () => void;
}

/** 세션 화면 — 머리(이름·상태·편집기 열기) · 요청 기록(안에서 스크롤) · 아래 입력 */
export const CodeStartSession = forwardRef<HTMLHeadingElement, CodeStartSessionProps>(
  ({ session, now, onApprove, onStop, onRetry, composer, panelId, panelOpen, onTogglePanel, onOpenFile, onOpenPreview }, headingRef) => {
    const scroller = useRef<HTMLDivElement>(null);
    const status = sessionStatus(session);
    const last = session.turns[session.turns.length - 1];
    const progress = `${session.turns.length}-${last?.done ?? 0}-${last?.status ?? ''}`;

    // 새 요청·단계가 생기면 맨 아래로 (세션을 바꾸면 바로, 같은 세션에서는 부드럽게)
    const shownSession = useRef(session.id);
    useEffect(() => {
      const node = scroller.current;
      if (!node) return;
      const same = shownSession.current === session.id;
      shownSession.current = session.id;
      node.scrollTo({ top: node.scrollHeight, behavior: same ? scrollBehavior() : 'auto' });
    }, [session.id, progress]);

    return (
      <section className="code-start-session" aria-labelledby={`${session.id}-title`}>
        <header className="code-start-session-head">
          <div className="code-start-session-titles">
            <p>
              <Icon name="folder" size={13} />
              {session.project}
              <span aria-hidden="true">·</span>
              <time dateTime={new Date(session.updatedAt).toISOString()}>{relativeTime(session.updatedAt, now)}</time>
            </p>
            <h1 id={`${session.id}-title`} ref={headingRef} tabIndex={-1}>
              {session.title}
            </h1>
          </div>
          <SessionStatusBadge status={status} />
          <Button as="a" href={CODE_EDITOR_HREF} size="sm" variant="surface" leftIcon={<Icon name="code-xml" size={15} />}>
            <span className="code-start-hide-sm">편집기에서 </span>열기
          </Button>
          <Tooltip
            content={<TooltipShortcut label={panelOpen ? '패널 닫기' : '미리 보기·코드 패널 열기'} keys={[']']} />}
            placement="bottom"
            align="end"
          >
            <Button
              type="button"
              size="sm"
              shape="square"
              variant={panelOpen ? 'soft' : 'ghost'}
              aria-label="미리 보기·코드 패널"
              aria-expanded={panelOpen}
              aria-controls={panelOpen ? panelId : undefined}
              aria-keyshortcuts="]"
              onClick={onTogglePanel}
            >
              <Icon name="panel-right" size={17} />
            </Button>
          </Tooltip>
        </header>

        <div ref={scroller} className="code-start-session-scroll" tabIndex={0} aria-label="요청 기록">
          <ol className="code-start-turns">
            {session.turns.map((turn, index) => (
              <Turn
                key={turn.id}
                turn={turn}
                latest={index === session.turns.length - 1}
                onApprove={onApprove}
                onStop={onStop}
                onRetry={onRetry}
                onOpenFile={onOpenFile}
                onOpenPreview={onOpenPreview}
              />
            ))}
          </ol>
        </div>

        <div className="code-start-session-composer">{composer}</div>
      </section>
    );
  },
);
CodeStartSession.displayName = 'CodeStartSession';
