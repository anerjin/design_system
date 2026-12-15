import './quiz.css';
import './step-panel.css';
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  ChoiceCard,
  FieldsetHint,
  Icon,
  IconTile,
  Input,
  Kbd,
  Progress,
  RadialProgress,
  Radio,
  StepPanel,
  type StepPanelDirection,
  type BadgeCategory,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import {
  DEMO_QUIZ,
  answerLabel,
  duration,
  isAnswered,
  isCorrect,
  optionResult,
  optionsOf,
  responseLabel,
  type QuizQuestion,
  type QuizResponse,
} from './quizData';

export type { QuizQuestion, QuizResponse } from './quizData';

export interface QuizResult {
  correct: number;
  total: number;
  passed: boolean;
  /** 걸린 시간(ms) */
  elapsed: number;
}

export interface QuizModuleProps {
  /** 문제(기본: 웹 접근성 기초 6문제) */
  questions?: QuizQuestion[];
  /** 첫 화면 제목 */
  title?: string;
  /** 첫 화면 설명 */
  description?: string;
  /** 통과 기준(0–1) */
  passRate?: number;
  /** 처음부터 푼 판이 끝났을 때(다시 풀기 판은 부르지 않는다) */
  onComplete?: (result: QuizResult) => void;
}

type Phase = 'intro' | 'question' | 'result';

/** 문항 종류마다 분류색 번호 하나 — 문항 머리의 종류 배지 */
const KIND_CATEGORY: Record<QuizQuestion['type'], BadgeCategory> = {
  single: 1,
  multi: 4,
  boolean: 2,
  short: 3,
};
const KIND_LABEL: Record<QuizQuestion['type'], string> = {
  single: '하나 고르기',
  multi: '모두 고르기',
  boolean: 'O · X',
  short: '단답',
};

const RESULT_TEXT = { correct: '정답', wrong: '내가 고른 오답', missed: '놓친 정답' } as const;

/**
 * NW-M-QUIZ — 한 문제씩 풀고 바로 채점하는 퀴즈.
 * 하나 고르기 · 모두 고르기 · O/X · 단답(대소문자·따옴표 무시, 여러 표기 인정). 확인하면 옵션마다 정답·오답·놓친 정답 표시와 해설.
 * 숫자 키로 고르기, Enter로 확인/다음. 결과: 점수 원 · 통과 여부 · 걸린 시간 · 최고 기록 · 문제별 돌아보기 · 틀린 문제만 다시 풀기.
 */
export function QuizModule({
  questions = DEMO_QUIZ,
  title = '웹 접근성 기초 퀴즈',
  description = '접근성을 처음 공부할 때 자주 틀리는 것만 모았어요. 문제마다 바로 채점하고 해설을 보여 드려요.',
  passRate = 0.7,
  onComplete,
}: QuizModuleProps) {
  const uid = useId();
  const [phase, setPhase] = useState<Phase>('intro');
  const [direction, setDirection] = useState<StepPanelDirection>('next');
  const [order, setOrder] = useState<string[]>(() => questions.map((question) => question.id));
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, QuizResponse>>({});
  const [graded, setGraded] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const formRef = useRef<HTMLFormElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const byId = new Map(questions.map((question) => [question.id, question]));
  const roundQuestions = order.map((id) => byId.get(id)).filter((question): question is QuizQuestion => !!question);
  const question = roundQuestions[index];
  const done = question ? !!graded[question.id] : false;
  const response = question ? responses[question.id] : undefined;
  const correctCount = roundQuestions.filter((item) => graded[item.id] && isCorrect(item, responses[item.id])).length;

  const start = (ids: string[], nextRound: number) => {
    setOrder(ids);
    setRound(nextRound);
    setIndex(0);
    setResponses((current) => {
      const kept = { ...current };
      ids.forEach((id) => delete kept[id]);
      return kept;
    });
    setGraded((current) => {
      const kept = { ...current };
      ids.forEach((id) => delete kept[id]);
      return kept;
    });
    setTried(false);
    setStartedAt(Date.now());
    setDirection('next');
    setPhase('question');
  };

  const respond = (value: QuizResponse) => {
    if (!question || done) return;
    setResponses((current) => ({ ...current, [question.id]: value }));
  };

  const finish = () => {
    const took = Date.now() - startedAt;
    setElapsed(took);
    setDirection('next');
    setPhase('result');
    const total = roundQuestions.length;
    if (round === 0) {
      const percent = total ? Math.round((correctCount / total) * 100) : 0;
      setNewBest(best !== null && percent > best);
      setBest((current) => (current === null ? percent : Math.max(current, percent)));
      onComplete?.({ correct: correctCount, total, passed: correctCount / total >= passRate, elapsed: took });
    } else setNewBest(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!question) return;
    if (done) {
      if (index < roundQuestions.length - 1) {
        setIndex(index + 1);
        setTried(false);
        setDirection('next');
      } else finish();
      return;
    }
    if (!isAnswered(response)) {
      setTried(true);
      announce('답을 고르거나 적어 주세요.');
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('input:not(:disabled)')?.focus());
      return;
    }
    const right = isCorrect(question, response);
    setGraded((current) => ({ ...current, [question.id]: true }));
    announce(right ? '정답이에요.' : `아쉬워요. 정답은 ${answerLabel(question)}입니다.`);
    requestAnimationFrame(() => feedbackRef.current?.focus());
  };

  /** 숫자 키로 고르기, 라디오·체크박스에서 Enter로 확인 */
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (!question || event.nativeEvent.isComposing || event.keyCode === 229) return;
    const target = event.target as HTMLInputElement;
    if (event.key === 'Enter' && done && target === feedbackRef.current) {
      event.preventDefault();
      formRef.current?.requestSubmit();
      return;
    }
    const typing = target.tagName === 'INPUT' && target.type === 'text';
    if (event.key === 'Enter' && (target.type === 'radio' || target.type === 'checkbox')) {
      event.preventDefault();
      formRef.current?.requestSubmit();
      return;
    }
    if (typing || done || event.ctrlKey || event.metaKey || event.altKey) return;
    const options = optionsOf(question);
    const number = Number(event.key);
    if (!Number.isInteger(number) || number < 1 || number > options.length) return;
    event.preventDefault();
    const option = options[number - 1];
    if (question.type === 'multi') {
      const picked = (response as string[] | undefined) ?? [];
      respond(picked.includes(option.id) ? picked.filter((id) => id !== option.id) : [...picked, option.id]);
    } else respond(option.id);
    formRef.current?.querySelectorAll<HTMLInputElement>('input')[number - 1]?.focus();
  };

  const total = roundQuestions.length;
  const percent = total ? Math.round((correctCount / total) * 100) : 0;
  const passed = correctCount / Math.max(1, total) >= passRate;
  const wrongIds = roundQuestions.filter((item) => !isCorrect(item, responses[item.id])).map((item) => item.id);
  const promptId = `${uid}-prompt`;
  const errorId = `${uid}-error`;

  return (
    <div className="quiz">
      {phase === 'question' && (
        <div className="quiz-status">
          <Progress
            size="xs"
            layout="inline"
            showValue
            className="quiz-progress"
            value={index}
            max={total}
            formatValue={(shown, max) => `${Math.min(shown + 1, max)} / ${max}`}
            aria-label={round ? '다시 풀기 진행' : '퀴즈 진행'}
            aria-valuetext={`${total}문제 중 ${index + 1}번째`}
          />
          <Badge size="sm" variant="soft" className="quiz-score">
            <Icon name="check" size={12} /> {correctCount}
          </Badge>
        </div>
      )}

      <StepPanel step={phase === 'question' ? `${round}-${question?.id}` : `${phase}-${round}`} direction={direction}>
        {phase === 'intro' && (
          <div className="quiz-intro">
            <IconTile name="graduation-cap" size="md" tone="ink" />
            <h3 className="step-panel-title">{title}</h3>
            <p className="module-muted">{description}</p>
            <ul className="quiz-facts">
              <li>
                <Icon name="square-check" size={15} /> {questions.length}문제
              </li>
              <li>
                <Icon name="flag" size={15} /> {Math.round(passRate * 100)}% 이상이면 통과
              </li>
              {best !== null && (
                <li>
                  <Icon name="trophy" size={15} /> 최고 기록 {best}%
                </li>
              )}
            </ul>
            <p className="module-small module-muted quiz-keys">
              <Kbd size="sm">1</Kbd>–<Kbd size="sm">4</Kbd> 고르기 · <Kbd size="sm">Enter</Kbd> 확인 · 다음
            </p>
            <div className="step-panel-actions">
              <span />
              <Button
                size="sm"
                color="primary"
                rightIcon={<Icon name="arrow-right" size={14} />}
                onClick={() => start(questions.map((item) => item.id), 0)}
              >
                시작하기
              </Button>
            </div>
          </div>
        )}

        {phase === 'question' && question && (
          <form ref={formRef} className="quiz-form" noValidate onSubmit={submit} onKeyDown={onKeyDown}>
            <div className="quiz-question">
              <Badge size="sm" category={KIND_CATEGORY[question.type]} variant="soft" className="quiz-kind">
                {KIND_LABEL[question.type]}
              </Badge>
              <h3 id={promptId} className="step-panel-title quiz-prompt">
                {question.prompt}
              </h3>
              {question.code && <code className="quiz-code">{question.code}</code>}
            </div>

            {question.type === 'short' ? (
              <div className="quiz-short" data-result={done ? (isCorrect(question, response) ? 'correct' : 'wrong') : undefined}>
                <Input
                  className="module-fill"
                  aria-labelledby={promptId}
                  aria-describedby={tried && !isAnswered(response) ? errorId : undefined}
                  aria-invalid={tried && !isAnswered(response) ? true : undefined}
                  placeholder={question.placeholder}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  maxLength={60}
                  readOnly={done}
                  value={(response as string | undefined) ?? ''}
                  onChange={(event) => respond(event.target.value)}
                />
              </div>
            ) : (
              <fieldset
                className="quiz-options"
                data-kind={question.type}
                aria-labelledby={promptId}
                aria-describedby={tried && !isAnswered(response) ? errorId : undefined}
              >
                {optionsOf(question).map((option, position) => {
                  const result = done ? optionResult(question, response, option.id) : null;
                  const picked = Array.isArray(response) ? response.includes(option.id) : response === option.id;
                  const control =
                    question.type === 'multi' ? (
                      <Checkbox
                        checked={picked}
                        disabled={done}
                        onChange={(event) => {
                          const list = (response as string[] | undefined) ?? [];
                          respond(event.target.checked ? [...list, option.id] : list.filter((id) => id !== option.id));
                        }}
                      />
                    ) : (
                      <Radio name={`${uid}-${question.id}`} value={option.id} checked={picked} disabled={done} onChange={() => respond(option.id)} />
                    );
                  return (
                    <ChoiceCard
                      key={option.id}
                      className="quiz-option"
                      data-result={result ?? undefined}
                      control={control}
                      trailing={
                        result && (
                          <span className="quiz-option-mark">
                            <Icon name={result === 'wrong' ? 'circle-x' : 'circle-check'} size={16} />
                            <span className="nw-sr-only">{RESULT_TEXT[result]}</span>
                          </span>
                        )
                      }
                    >
                      <span className="quiz-option-label">
                        <span className="quiz-option-key" aria-hidden="true">
                          {question.type === 'boolean' ? option.id.toUpperCase() : position + 1}
                        </span>
                        <span className="quiz-option-text">{option.text}</span>
                      </span>
                    </ChoiceCard>
                  );
                })}
              </fieldset>
            )}

            {tried && !isAnswered(response) && (
              <FieldsetHint id={errorId} color="error" icon>
                {question.type === 'short' ? '답을 적어 주세요.' : '답을 골라 주세요.'}
              </FieldsetHint>
            )}

            {done && (
              <div ref={feedbackRef} tabIndex={-1} className="quiz-feedback">
                <Alert
                  color={isCorrect(question, response) ? 'success' : 'error'}
                  title={isCorrect(question, response) ? '정답이에요!' : `아쉬워요 — 정답: ${answerLabel(question)}`}
                  description={question.explanation}
                />
              </div>
            )}

            <div className="step-panel-actions">
              <span className="module-small module-muted">{round ? '틀린 문제 다시 풀기' : `맞힌 문제 ${correctCount}`}</span>
              <Button type="submit" size="sm" color="primary" rightIcon={<Icon name={done ? 'arrow-right' : 'check'} size={14} />}>
                {!done ? '확인' : index < total - 1 ? '다음 문제' : '결과 보기'}
              </Button>
            </div>
          </form>
        )}

        {phase === 'result' && (
          <div className="quiz-result">
            <div className="quiz-score-head">
              <RadialProgress
                value={percent}
                color={round === 0 ? (passed ? 'success' : 'warning') : wrongIds.length ? 'warning' : 'success'}
                aria-label={`정답률 ${percent}%`}
              >
                <span className="quiz-score-ring">
                  <strong>{correctCount}</strong>/{total}
                </span>
              </RadialProgress>
              <div className="quiz-score-text">
                <h3 className="step-panel-title">
                  {round === 0 ? (passed ? '통과했어요' : '조금만 더 해 봐요') : wrongIds.length ? `${wrongIds.length}문제가 남았어요` : '모두 맞혔어요'}
                </h3>
                <p className="module-muted">
                  {round === 0
                    ? `정답률 ${percent}% · 통과 기준 ${Math.round(passRate * 100)}% · ${duration(elapsed)}`
                    : `틀렸던 ${total}문제 중 ${correctCount}문제를 맞혔어요 · ${duration(elapsed)}`}
                </p>
                {round === 0 && best !== null && (
                  <p className="module-small module-muted quiz-best">
                    <Icon name="trophy" size={13} /> 최고 기록 {best}%
                    {newBest && (
                      <Badge size="sm" color="success" variant="soft">
                        새 기록
                      </Badge>
                    )}
                  </p>
                )}
              </div>
            </div>

            <ol className="quiz-review" aria-label="문제별 돌아보기">
              {roundQuestions.map((item, position) => {
                const right = isCorrect(item, responses[item.id]);
                return (
                  <li key={item.id} className="quiz-review-item" data-result={right ? 'correct' : 'wrong'}>
                    <span className="quiz-review-mark">
                      <Icon name={right ? 'circle-check' : 'circle-x'} size={16} />
                      <span className="nw-sr-only">{right ? '정답' : '오답'}</span>
                    </span>
                    <div className="quiz-review-body">
                      <span className="quiz-review-prompt">
                        {position + 1}. {item.prompt}
                      </span>
                      <span className="module-small">
                        내 답: {responseLabel(item, responses[item.id])}
                        {!right && ` · 정답: ${answerLabel(item)}`}
                      </span>
                      {!right && <span className="module-small module-muted">{item.explanation}</span>}
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="quiz-result-actions">
              <Button size="sm" variant="surface" leftIcon={<Icon name="rotate-ccw" size={14} />} onClick={() => start(questions.map((item) => item.id), 0)}>
                처음부터 다시
              </Button>
              {wrongIds.length > 0 && (
                <Button size="sm" color="primary" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={() => start(wrongIds, round + 1)}>
                  틀린 문제만 다시 풀기 ({wrongIds.length})
                </Button>
              )}
            </div>
          </div>
        )}
      </StepPanel>
      <LiveRegion message={announcement} />
    </div>
  );
}
