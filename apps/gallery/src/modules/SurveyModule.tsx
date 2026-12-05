import './survey.css';
import './step-panel.css';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  CheckboxGroup,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Progress,
  Radio,
  RadioGroup,
  StepPanel,
  Textarea,
  type StepPanelDirection,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import {
  DEMO_FEATURE_COUNTS,
  DEMO_NPS_COUNTS,
  DEMO_SURVEY,
  NPS_ID,
  answerText,
  isBlank,
  netPromoter,
  npsGroup,
  problem,
  visibleQuestions,
  type SurveyAnswer,
  type SurveyAnswers,
  type SurveyOthers,
  type SurveyQuestion,
} from './surveyData';

export type { SurveyAnswers, SurveyOthers, SurveyQuestion } from './surveyData';

export interface SurveyModuleProps {
  /** 문항(기본: 제품 사용 설문 데모). `when`으로 앞 답에 따라 보이는 문항을 정한다 */
  questions?: SurveyQuestion[];
  /** 첫 화면 제목 */
  title?: string;
  /** 첫 화면 설명 */
  description?: string;
  /** 보냈을 때 — 보이는 문항의 답만 */
  onSubmit?: (answers: SurveyAnswers, others: SurveyOthers) => void;
  /** 보낸 뒤 결과 대신 보여 줄 것. 없으면 데모 집계(추천 지수 · 기능별) */
  result?: ReactNode;
  /** 첫 화면의 "응답 n개 모임" — 수를 주면 그 수, null이면 그 줄을 뺀다(새 설문 · 미리보기). 기본: 데모 집계 합 */
  responses?: number | null;
}

type Phase = 'intro' | 'question' | 'review' | 'done';

/**
 * NW-M-SURVEY — 한 번에 한 문항씩 묻는 설문.
 * 단일 선택(+기타 직접 입력) · 여러 개 선택(최대 개수) · 행렬(항목별 5단계) · 0–10 척도 · 글/이메일.
 * 앞 답에 따라 문항이 나타나고(추천 점수 낮으면 "아쉬운 점", 인터뷰 "네"면 이메일), 진행 막대가 그 수를 따른다.
 * 다음에서 검사해 첫 오류로 포커스, 검토 화면에서 고치기 → 바뀐 조건으로 새로 생긴 문항을 거쳐 다시 검토로.
 */
export function SurveyModule({
  questions = DEMO_SURVEY,
  title = '제품 사용 설문',
  description = '네오웨이브를 더 낫게 만들려고 해요. 답은 익명으로 모으고, 인터뷰를 원하실 때만 이메일을 받습니다.',
  onSubmit,
  result,
  responses = DEMO_NPS_COUNTS.reduce((sum, count) => sum + count, 0),
}: SurveyModuleProps) {
  const uid = useId();
  const [phase, setPhase] = useState<Phase>('intro');
  const [currentId, setCurrentId] = useState(questions[0]?.id ?? '');
  const [direction, setDirection] = useState<StepPanelDirection>('next');
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [others, setOthers] = useState<SurveyOthers>({});
  const [tried, setTried] = useState<Record<string, boolean>>({});
  const [fromReview, setFromReview] = useState(false);
  const [sending, setSending] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const formRef = useRef<HTMLFormElement>(null);

  const visible = visibleQuestions(questions, answers);
  const index = Math.max(0, visible.findIndex((question) => question.id === currentId));
  const question = visible[index];
  const answered = visible.filter((item) => !isBlank(item, answers[item.id])).length;

  const setAnswer = (id: string, value: SurveyAnswer | undefined) => setAnswers((current) => ({ ...current, [id]: value }));
  const setOther = (id: string, value: string) => setOthers((current) => ({ ...current, [id]: value }));

  const go = (id: string, dir: StepPanelDirection) => {
    setDirection(dir);
    setCurrentId(id);
    setPhase('question');
  };

  const focusFirstInvalid = () =>
    requestAnimationFrame(() => {
      const form = formRef.current;
      const target =
        form?.querySelector<HTMLElement>('[data-invalid] input:checked, [data-invalid] input:not(:disabled)') ??
        form?.querySelector<HTMLElement>('[aria-invalid="true"]');
      target?.focus();
    });

  /** 다음 — 검사 통과 뒤 다음 문항(검토에서 왔으면 새로 생긴 빈 문항이나 검토로) */
  const next = (event: FormEvent) => {
    event.preventDefault();
    if (!question) return;
    const error = problem(question, answers[question.id], others[question.id]);
    if (error) {
      setTried((current) => ({ ...current, [question.id]: true }));
      announce(error);
      focusFirstInvalid();
      return;
    }
    const after = visible.slice(index + 1);
    if (fromReview) {
      const gap = after.find((item) => problem(item, answers[item.id], others[item.id]) || (item.required && isBlank(item, answers[item.id])));
      if (gap) go(gap.id, 'next');
      else {
        setFromReview(false);
        setDirection('next');
        setPhase('review');
      }
      return;
    }
    if (after.length) go(after[0].id, 'next');
    else {
      setDirection('next');
      setPhase('review');
    }
  };

  const back = () => {
    if (index === 0) {
      setDirection('back');
      setPhase('intro');
    } else go(visible[index - 1].id, 'back');
  };

  const submit = () => {
    const gap = visible.find((item) => problem(item, answers[item.id], others[item.id]));
    if (gap) {
      setTried((current) => ({ ...current, [gap.id]: true }));
      setFromReview(true);
      go(gap.id, 'back');
      announce('답하지 않은 문항이 있어요.');
      return;
    }
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setDirection('next');
      setPhase('done');
      const kept = Object.fromEntries(visible.map((item) => [item.id, answers[item.id]]));
      const keptOthers = Object.fromEntries(visible.filter((item) => others[item.id]).map((item) => [item.id, others[item.id]]));
      onSubmit?.(kept, keptOthers);
      announce('응답을 보냈어요. 고맙습니다.');
    }, 700);
  };

  const restart = () => {
    setAnswers({});
    setOthers({});
    setTried({});
    setFromReview(false);
    setCurrentId(questions[0]?.id ?? '');
    setDirection('back');
    setPhase('intro');
  };

  const panelKey = phase === 'question' ? `q-${currentId}` : phase;

  return (
    <div className="survey">
      {phase === 'question' || phase === 'review' ? (
        <Progress
          size="xs"
          layout="inline"
          showValue
          value={phase === 'review' ? visible.length : index}
          max={visible.length}
          formatValue={(shown, max) => (shown >= max ? '검토' : `${shown + 1} / ${max}`)}
          aria-label="설문 진행"
          aria-valuetext={phase === 'review' ? '모든 문항 끝, 검토 중' : `${visible.length}문항 중 ${index + 1}번째`}
        />
      ) : null}

      <StepPanel step={panelKey} direction={direction}>
        {phase === 'intro' && (
          <div className="survey-intro">
            <span className="survey-intro-icon" aria-hidden="true">
              <Icon name="clipboard-list" size={22} />
            </span>
            <h3 className="step-panel-title">{title}</h3>
            <p className="module-muted">{description}</p>
            <ul className="survey-facts">
              <li>
                <Icon name="square-check" size={15} /> 문항 {visibleQuestions(questions, {}).length}개 안팎(답에 따라 달라져요)
              </li>
              <li>
                <Icon name="timer" size={15} /> 약 2분
              </li>
              {responses !== null && (
                <li>
                  <Icon name="users" size={15} /> 응답 {responses.toLocaleString('ko-KR')}개 모임
                </li>
              )}
            </ul>
            <div className="step-panel-actions">
              <span />
              <Button color="primary" size="sm" rightIcon={<Icon name="arrow-right" size={14} />} onClick={() => go(visible[0]?.id ?? '', 'next')}>
                {answered ? '이어서 하기' : '시작하기'}
              </Button>
            </div>
          </div>
        )}

        {phase === 'question' && question && (
          <form ref={formRef} className="module-form survey-form" noValidate onSubmit={next}>
            <QuestionField
              uid={uid}
              question={question}
              answer={answers[question.id]}
              other={others[question.id] ?? ''}
              showError={!!tried[question.id]}
              onAnswer={(value) => setAnswer(question.id, value)}
              onOther={(value) => setOther(question.id, value)}
              onSubmitShortcut={() => formRef.current?.requestSubmit()}
            />
            <div className="step-panel-actions">
              <Button size="sm" variant="ghost" leftIcon={<Icon name="arrow-left" size={14} />} onClick={back}>
                {index === 0 ? '처음으로' : '이전'}
              </Button>
              <Button type="submit" size="sm" color="primary" rightIcon={<Icon name="arrow-right" size={14} />}>
                {fromReview ? '검토로 돌아가기' : index === visible.length - 1 ? '검토하기' : '다음'}
              </Button>
            </div>
          </form>
        )}

        {phase === 'review' && (
          <div className="survey-review">
            <div>
              <h3 className="step-panel-title">답을 확인해 주세요</h3>
              <p className="module-muted">보내기 전에 고칠 문항이 있으면 ‘고치기’를 눌러 주세요.</p>
            </div>
            <ol className="survey-review-list">
              {visible.map((item, position) => {
                const missing = !!problem(item, answers[item.id], others[item.id]);
                const blank = isBlank(item, answers[item.id]);
                return (
                  <li key={item.id} className="survey-review-item">
                    <div className="survey-review-body">
                      <span className="survey-review-question">
                        {position + 1}. {item.title}
                      </span>
                      <span className={blank ? 'survey-review-answer survey-review-blank' : 'survey-review-answer'}>
                        {answerText(item, answers[item.id], others[item.id])}
                      </span>
                      {missing && (
                        <FieldsetHint color="error" icon>
                          답이 필요해요.
                        </FieldsetHint>
                      )}
                    </div>
                    <Button
                      size="xs"
                      variant="ghost"
                      leftIcon={<Icon name="pencil" size={13} />}
                      aria-label={`${position + 1}번 고치기: ${item.title}`}
                      onClick={() => {
                        setFromReview(true);
                        go(item.id, 'back');
                      }}
                    >
                      고치기
                    </Button>
                  </li>
                );
              })}
            </ol>
            <div className="step-panel-actions">
              <Button size="sm" variant="ghost" leftIcon={<Icon name="arrow-left" size={14} />} onClick={() => go(visible[visible.length - 1].id, 'back')}>
                이전
              </Button>
              <Button size="sm" color="primary" loading={sending} rightIcon={<Icon name="send" size={14} />} onClick={submit}>
                보내기
              </Button>
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="survey-done">
            <EmptyState
              size="sm"
              icon={<Icon name="circle-check-big" />}
              titleAs="h3"
              title="응답해 주셔서 고마워요"
              description={
                answers.interview === 'yes'
                  ? `인터뷰 일정은 ${String(answers.email ?? '').trim()}(으)로 3일 안에 안내해 드릴게요.`
                  : '보내 주신 답은 다음 업데이트를 정할 때 씁니다.'
              }
            />
            {result ?? <SurveyResults answers={answers} titleId={`${uid}-results`} />}
            <div className="survey-done-actions">
              <Button size="sm" variant="surface" leftIcon={<Icon name="rotate-ccw" size={14} />} onClick={restart}>
                다시 응답하기
              </Button>
            </div>
          </div>
        )}
      </StepPanel>
      <LiveRegion message={announcement} />
    </div>
  );
}

/* ---- 문항 하나 ----------------------------------------------------------- */

function QuestionField({
  uid,
  question,
  answer,
  other,
  showError,
  onAnswer,
  onOther,
  onSubmitShortcut,
}: {
  uid: string;
  question: SurveyQuestion;
  answer: SurveyAnswer | undefined;
  other: string;
  showError: boolean;
  onAnswer: (value: SurveyAnswer | undefined) => void;
  onOther: (value: string) => void;
  onSubmitShortcut: () => void;
}) {
  const base = `${uid}-${question.id}`;
  const headingId = `${base}-title`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const error = showError ? problem(question, answer, other) : null;
  const describedBy = [question.hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;
  const invalid = error ? true : undefined;

  const otherInput = (show: boolean) =>
    show && (
      <Input
        size="sm"
        className="survey-other"
        aria-label={`${question.title} — 기타 직접 입력`}
        placeholder="직접 입력"
        maxLength={40}
        value={other}
        aria-invalid={invalid && !other.trim() ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onOther(event.target.value)}
      />
    );

  let field: ReactNode = null;
  switch (question.type) {
    case 'single': {
      const picked = question.options.find((option) => option.value === answer);
      field = (
        <>
          <RadioGroup
            className="survey-choices"
            name={base}
            value={(answer as string) ?? ''}
            aria-labelledby={headingId}
            aria-describedby={describedBy}
            data-invalid={invalid && !answer ? '' : undefined}
            onChange={(event) => onAnswer(event.target.value)}
          >
            {question.options.map((option) => (
              <Radio key={option.value} value={option.value} label={option.label} aria-invalid={invalid && !answer ? true : undefined} />
            ))}
          </RadioGroup>
          {otherInput(!!picked?.other)}
        </>
      );
      break;
    }
    case 'multi': {
      const picked = (answer as string[] | undefined) ?? [];
      const full = !!question.max && picked.length >= question.max;
      field = (
        <>
          <CheckboxGroup
            inline
            className="survey-chips"
            aria-labelledby={headingId}
            aria-describedby={describedBy}
            data-invalid={invalid && !picked.length ? '' : undefined}
          >
            {question.options.map((option) => {
              const checked = picked.includes(option.value);
              return (
                <Checkbox
                  key={option.value}
                  variant="chip"
                  label={option.label}
                  checked={checked}
                  disabled={full && !checked}
                  onChange={(event) =>
                    onAnswer(event.target.checked ? [...picked, option.value] : picked.filter((value) => value !== option.value))
                  }
                />
              );
            })}
          </CheckboxGroup>
          {question.max && (
            <p className="module-small module-muted" aria-live="polite">
              {full ? `${question.max}개를 모두 골랐어요. 바꾸려면 하나를 빼 주세요.` : `${picked.length} / ${question.max}개 골랐어요.`}
            </p>
          )}
          {otherInput(question.options.some((option) => option.other && picked.includes(option.value)))}
        </>
      );
      break;
    }
    case 'matrix': {
      const rows = (answer as Record<string, number> | undefined) ?? {};
      field = (
        <div className="survey-matrix" role="group" aria-labelledby={headingId} aria-describedby={describedBy}>
          <p className="survey-matrix-legend" aria-hidden="true">
            <span>1 {question.scale[0]}</span>
            <span>
              {question.scale.length} {question.scale[question.scale.length - 1]}
            </span>
          </p>
          {question.rows.map((row) => {
            const rowId = `${base}-${row.id}`;
            const missing = invalid && rows[row.id] === undefined;
            return (
              <div key={row.id} className="survey-matrix-row" role="radiogroup" aria-labelledby={`${rowId}-label`} data-invalid={missing ? '' : undefined}>
                <span id={`${rowId}-label`} className="survey-matrix-label">
                  {row.label}
                </span>
                <div className="survey-matrix-options">
                  {question.scale.map((meaning, value) => (
                    <Radio
                      key={meaning}
                      variant="chip"
                      size="sm"
                      name={rowId}
                      value={String(value)}
                      label={String(value + 1)}
                      aria-label={`${value + 1} ${meaning}`}
                      aria-invalid={missing ? true : undefined}
                      checked={rows[row.id] === value}
                      onChange={() => onAnswer({ ...rows, [row.id]: value })}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      );
      break;
    }
    case 'scale': {
      const values = Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i);
      const endsId = `${base}-ends`;
      field = (
        <div className="survey-scale">
          <RadioGroup
            inline
            className="survey-scale-options"
            name={base}
            value={typeof answer === 'number' ? String(answer) : ''}
            aria-labelledby={headingId}
            aria-describedby={[endsId, describedBy].filter(Boolean).join(' ')}
            data-invalid={invalid ? '' : undefined}
            onChange={(event) => onAnswer(Number(event.target.value))}
          >
            {values.map((value) => (
              <Radio key={value} variant="chip" size="sm" value={String(value)} label={String(value)} aria-label={`${value}점`} aria-invalid={invalid} />
            ))}
          </RadioGroup>
          <p id={endsId} className="survey-scale-ends">
            <span>
              {question.min} = {question.low}
            </span>
            <span>
              {question.max} = {question.high}
            </span>
          </p>
          {typeof answer === 'number' && question.id === NPS_ID && (
            <p className="module-small module-muted">
              {answer}점 — {npsGroup(answer)}
            </p>
          )}
        </div>
      );
      break;
    }
    case 'text': {
      const common = {
        id: `${base}-input`,
        'aria-labelledby': headingId,
        'aria-describedby': describedBy,
        'aria-invalid': invalid,
        maxLength: question.maxLength,
        placeholder: question.placeholder,
        value: (answer as string) ?? '',
      };
      field = question.multiline ? (
        <Textarea
          {...common}
          className="module-fill"
          rows={4}
          showCount={!!question.maxLength}
          onChange={(event) => onAnswer(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              onSubmitShortcut();
            }
          }}
        />
      ) : (
        <Input
          {...common}
          className="module-fill"
          type={question.format === 'email' ? 'email' : 'text'}
          inputMode={question.format === 'email' ? 'email' : undefined}
          autoComplete={question.format === 'email' ? 'email' : undefined}
          onChange={(event) => onAnswer(event.target.value)}
        />
      );
      break;
    }
  }

  return (
    <div className="survey-question">
      <div className="survey-question-head">
        <h3 id={headingId} className="step-panel-title survey-question-title">
          {question.title}
        </h3>
        {!question.required && (
          <Badge size="sm" variant="soft">
            선택
          </Badge>
        )}
      </div>
      {question.hint && (
        <p id={hintId} className="module-small module-muted">
          {question.hint}
        </p>
      )}
      {field}
      {error && (
        <FieldsetHint id={errorId} color="error" icon>
          {error}
        </FieldsetHint>
      )}
      {question.type === 'text' && question.multiline && (
        <p className="module-small module-muted">Ctrl+Enter로 다음 문항</p>
      )}
    </div>
  );
}

/* ---- 보낸 뒤: 데모 집계 ------------------------------------------------------- */

function SurveyResults({ answers, titleId }: { answers: SurveyAnswers; titleId: string }) {
  const mine = typeof answers[NPS_ID] === 'number' ? (answers[NPS_ID] as number) : null;
  const counts = DEMO_NPS_COUNTS.map((count, score) => count + (score === mine ? 1 : 0));
  const nps = netPromoter(counts);
  const picked = (answers.features as string[] | undefined) ?? [];
  const featureQuestion = DEMO_SURVEY.find((item) => item.id === 'features');
  const features = featureQuestion?.type === 'multi' ? featureQuestion.options : [];
  const groups = [
    { key: '추천', label: '추천(9–10)', value: nps.promoters },
    { key: '중립', label: '중립(7–8)', value: nps.passives },
    { key: '비추천', label: '비추천(0–6)', value: nps.detractors },
  ];
  const percent = (value: number) => Math.round((value / nps.total) * 100);

  return (
    <section className="survey-results" aria-labelledby={titleId}>
      <div className="survey-results-head">
        <h4 id={titleId} className="survey-results-title">
          지금까지의 결과
        </h4>
        <span className="module-small module-muted">응답 {nps.total}개 · 내 응답 포함</span>
      </div>
      <div className="survey-nps">
        <span className="survey-nps-score">{nps.score > 0 ? `+${nps.score}` : nps.score}</span>
        <span className="module-small module-muted">순 추천 지수(추천 비율 − 비추천 비율)</span>
      </div>
      <ul className="survey-bars">
        {groups.map((group) => (
          <li key={group.key} className="survey-bar">
            <span className="survey-bar-label">
              {group.label}
              {mine !== null && npsGroup(mine) === group.key && (
                <Badge size="sm" color="primary" variant="soft">
                  내 답
                </Badge>
              )}
            </span>
            <Progress size="sm" value={group.value} max={nps.total} aria-label={`${group.label} ${percent(group.value)}%`} />
            <span className="survey-bar-value">{percent(group.value)}%</span>
          </li>
        ))}
      </ul>
      {picked.length > 0 && (
        <>
          <h4 className="survey-results-title">도움이 된다고 고른 것</h4>
          <ul className="survey-bars">
            {features
              .filter((option) => !option.other)
              .map((option) => {
                const count = (DEMO_FEATURE_COUNTS[option.value] ?? 0) + (picked.includes(option.value) ? 1 : 0);
                return (
                  <li key={option.value} className="survey-bar">
                    <span className="survey-bar-label">
                      {option.label}
                      {picked.includes(option.value) && (
                        <Badge size="sm" color="primary" variant="soft">
                          내 답
                        </Badge>
                      )}
                    </span>
                    <Progress size="sm" value={count} max={nps.total} aria-label={`${option.label} ${percent(count)}%`} />
                    <span className="survey-bar-value">{percent(count)}%</span>
                  </li>
                );
              })}
          </ul>
        </>
      )}
    </section>
  );
}
