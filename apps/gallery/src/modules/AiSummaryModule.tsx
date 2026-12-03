import './ai-summary.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  Alert,
  Button,
  CountingNumber,
  Icon,
  ShimmeringText,
  SkeletonText,
  Tabs,
  Textarea,
  TypingText,
  toast,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

type Length = 'line' | 'three' | 'detail';
const LENGTHS: { key: Length; label: string; into: string; lines: number; speed: number }[] = [
  { key: 'line', label: '한 줄', into: '한 줄로', lines: 1, speed: 26 },
  { key: 'three', label: '핵심 3줄', into: '핵심 3줄로', lines: 3, speed: 18 },
  { key: 'detail', label: '자세히', into: '자세한 요약으로', lines: 5, speed: 12 },
];
const MIN = 100;
const MAX = 5000;
const PHASES = ['문서를 읽는 중…', '핵심 문장을 고르는 중…', '요약을 다듬는 중…'];

const SAMPLE = `2027년 상반기 하이브리드 근무 제도 개편 안내

지난 10월 전 직원 412명을 대상으로 근무 방식 설문을 진행했습니다. 응답자의 78%가 현재의 주 3일 출근제에 대체로 만족한다고 답했지만, 출근일이 팀마다 달라 대면 협업이 어렵다는 의견이 가장 많았습니다. 특히 다른 팀과 함께하는 회의를 잡기 어렵고, 출근해도 정작 필요한 동료가 없는 날이 많다는 지적이 반복되었습니다.

이에 따라 내년 1월 6일부터 근무 제도를 다음과 같이 바꿉니다. 먼저 출근일을 주 2일로 줄이는 대신 화요일과 목요일을 전사 코어데이로 정해 모든 구성원이 사무실에서 일합니다. 나머지 요일에는 집이나 거점 오피스 등 원하는 곳에서 근무할 수 있습니다.

사무실 좌석은 팀별 고정석에서 자율 좌석제로 바뀝니다. 좌석은 사내 앱에서 하루 전까지 예약할 수 있으며, 팀이 함께 앉을 수 있도록 구역 단위 예약도 지원합니다. 집중 업무를 위해 오전 10시부터 12시까지는 회의를 잡지 않는 집중 근무 시간으로 운영합니다.

원격 근무 환경 지원도 늘립니다. 매달 지급하던 원격 근무 지원금을 5만 원에서 7만 원으로 올리고, 모니터와 의자 구매 비용을 연 1회 최대 30만 원까지 지원합니다.

새 제도는 1월부터 두 달간 시범 운영한 뒤, 설문과 좌석 이용 데이터를 바탕으로 보완해 3월부터 정식 시행합니다. 궁금한 점이나 의견은 피플팀 채널로 보내 주세요.`;

type Summary = { text: string; points: string[] };
const SAMPLE_SUMMARIES: Record<Length, Summary[]> = {
  line: [
    {
      text: '1월 6일부터 화·목 코어데이를 둔 주 2일 출근제와 자율 좌석제를 시범 운영하고, 원격 근무 지원금을 월 7만 원으로 올립니다.',
      points: ['주 2일 출근, 화·목은 전사 코어데이', '팀별 고정석 대신 앱으로 예약하는 자율 좌석제', '원격 근무 지원금 월 5만 원 → 7만 원'],
    },
    {
      text: '팀마다 다른 출근일 때문에 생긴 협업 문제를 줄이려고, 내년 1월부터 화·목 전사 출근을 축으로 근무 제도를 바꿉니다.',
      points: ['설문 응답자 78%가 현 제도에 만족', '가장 큰 불만은 팀마다 다른 출근일', '1~2월 시범 후 3월 정식 시행'],
    },
  ],
  three: [
    {
      text: '내년 1월 6일부터 출근일을 주 2일로 줄이고 화요일과 목요일을 전사 코어데이로 정합니다.\n좌석은 사내 앱으로 예약하는 자율 좌석제로 바뀌고, 오전 10~12시는 회의 없는 집중 근무 시간입니다.\n원격 근무 지원금은 월 7만 원으로 오르며, 두 달 시범 운영 후 3월부터 정식 시행합니다.',
      points: ['화·목 코어데이로 대면 협업일을 맞춤', '좌석은 하루 전까지, 구역 단위로도 예약', '모니터·의자 구매비 연 1회 최대 30만 원'],
    },
    {
      text: '설문에서 팀마다 다른 출근일 때문에 대면 협업이 어렵다는 의견이 가장 많았습니다.\n그래서 1월부터 주 2일 출근하되 화·목은 모두 사무실에서 일하고, 나머지 요일은 원하는 곳에서 근무합니다.\n자율 좌석제와 집중 근무 시간을 새로 도입하고 원격 근무 지원을 늘립니다.',
      points: ['전 직원 412명 대상 10월 설문 결과 반영', '오전 10~12시에는 회의를 잡지 않음', '의견은 피플팀 채널로 접수'],
    },
  ],
  detail: [
    {
      text: '10월 설문에서 직원 78%가 현재의 주 3일 출근제에 만족했지만, 팀마다 출근일이 달라 대면 협업이 어렵다는 지적이 가장 많았습니다. 이에 따라 내년 1월 6일부터 출근을 주 2일로 줄이는 대신 화요일과 목요일을 전사 코어데이로 정하고, 나머지 요일에는 집이나 거점 오피스에서 일할 수 있게 합니다. 사무실 좌석은 사내 앱으로 하루 전까지 예약하는 자율 좌석제로 바뀌며 팀 단위 구역 예약도 됩니다. 오전 10시부터 12시까지는 회의 없는 집중 근무 시간으로 운영합니다. 원격 근무 지원금은 월 5만 원에서 7만 원으로 오르고, 모니터·의자 구매비를 연 1회 최대 30만 원까지 지원합니다. 두 달간 시범 운영한 뒤 3월부터 정식 시행합니다.',
      points: ['배경: 팀마다 다른 출근일로 대면 협업이 어려움', '출근: 주 2일, 화·목 전사 코어데이', '좌석: 앱으로 예약하는 자율 좌석제', '지원: 원격 근무비 월 7만 원, 장비비 연 30만 원', '일정: 1월 6일 시범, 3월 정식 시행'],
    },
    {
      text: '이번 개편의 목표는 같은 날 함께 출근해 대면 협업을 늘리는 것입니다. 1월 6일부터 화요일과 목요일에는 전 직원이 사무실에서 일하고, 다른 요일에는 근무 장소를 자유롭게 고릅니다. 고정석이 사라지는 대신 사내 앱에서 개인이나 팀 구역 단위로 좌석을 예약하며, 오전 10~12시에는 회의를 잡지 않습니다. 집에서 일하는 날이 늘어나는 만큼 원격 근무 지원금을 월 7만 원으로 올리고 장비 구매비도 새로 지원합니다. 시범 기간의 설문과 좌석 이용 데이터를 보고 제도를 다듬어 3월에 확정합니다.',
      points: ['목표: 같은 날 출근해 대면 협업 늘리기', '고정석 폐지, 개인·팀 구역 단위 예약', '집중 근무 시간 오전 10~12시', '시범 기간 데이터로 3월에 확정'],
    },
  ],
};

/* Pasted text: a small extractive summarizer — sentences that share the document's frequent words win */
const STOP = new Set(['그리고', '하지만', '그러나', '또한', '이번', '이에', '따라', '대한', '있는', '있습니다', '합니다', '했습니다', '것을', '것이', '수', '등']);
const stem = (word: string) => word.replace(/[^가-힣A-Za-z0-9]/g, '').replace(/(으로|에서|에게|까지|부터|은|는|이|가|을|를|의|에|도|와|과|로|만)$/, '');
function extract(text: string, length: Length, variant: number): Summary {
  const sentences = text
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 8);
  if (sentences.length === 0) return { text: text.slice(0, 120), points: [] };
  const words = (sentence: string) =>
    sentence
      .split(/\s+/)
      .map(stem)
      .filter((word) => word.length >= 2 && !STOP.has(word));
  const freq = new Map<string, number>();
  sentences.forEach((sentence) => words(sentence).forEach((word) => freq.set(word, (freq.get(word) ?? 0) + 1)));
  const ranked = sentences
    .map((sentence, index) => {
      const list = words(sentence);
      const score = list.reduce((sum, word) => sum + (freq.get(word) ?? 0), 0) / Math.sqrt(list.length || 1);
      return { sentence, index, score: score + (index === 0 ? 0.5 : 0) };
    })
    .sort((a, b) => b.score - a.score);
  const count = Math.min(LENGTHS.find((item) => item.key === length)!.lines, sentences.length);
  // 다시 요약: skip the best sentence(s) to say it differently
  const offset = ranked.length > count ? variant % (ranked.length - count + 1) : 0;
  const chosen = ranked.slice(offset, offset + count).sort((a, b) => a.index - b.index);
  const clip = (sentence: string, max: number) => (sentence.length > max ? `${sentence.slice(0, max - 1)}…` : sentence);
  const used = new Set(chosen.map((item) => item.index));
  const points = ranked
    .filter((item) => !used.has(item.index))
    .slice(0, 3)
    .map((item) => clip(item.sentence.replace(/[.!?。]$/, ''), 42));
  return {
    text: chosen.map((item) => clip(item.sentence, length === 'line' ? 110 : 160)).join(length === 'three' ? '\n' : ' '),
    points,
  };
}

const summarize = (text: string, length: Length, variant: number): Summary =>
  text.trim() === SAMPLE.trim()
    ? SAMPLE_SUMMARIES[length][variant % SAMPLE_SUMMARIES[length].length]
    : extract(text, length, variant);

type Result = Summary & { source: string; variant: number; id: number };

/* ---- Module ---------------------------------------------------------- */

export function AiSummaryModule() {
  const uid = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);
  const runs = useRef(0);

  const [text, setText] = useState('');
  const [length, setLength] = useState<Length>('three');
  const [results, setResults] = useState<Partial<Record<Length, Result>>>({});
  const [loading, setLoading] = useState<Length | null>(null);
  const [phase, setPhase] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('');
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const source = text.trim();
  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const run = (target: Length, variant: number) => {
    clearTimers();
    setLoading(target);
    setPhase(0);
    setError('');
    setStatus('요약하는 중입니다.');
    const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    later(800, () => setPhase(1));
    later(1600, () => setPhase(2));
    later(2300, () => {
      const summary = summarize(source, target, variant);
      setResults((current) => ({ ...current, [target]: { ...summary, source, variant, id: (runs.current += 1) } }));
      setLoading(null);
      const label = LENGTHS.find((item) => item.key === target)!.label;
      setStatus(`${label} 요약을 마쳤습니다. ${summary.text}`);
    });
  };

  const validate = () => {
    if (!source) return '요약할 문서를 붙여 넣어 주세요.';
    if (source.length < MIN) return `요약하려면 ${MIN}자 이상이 필요합니다. 지금은 ${source.length}자예요.`;
    return '';
  };

  const submit = (target: Length = length) => {
    const problem = validate();
    if (problem) {
      setError(problem);
      setAttempt((value) => value + 1);
      setStatus('');
      textRef.current?.focus();
      return;
    }
    const previous = results[target];
    run(target, previous && previous.source === source ? previous.variant + 1 : 0);
  };

  const cancel = () => {
    clearTimers();
    setLoading(null);
    setStatus('요약을 취소했습니다.');
  };

  // Switching length after a summary: summarize the same document at that length too
  const changeLength = (next: Length) => {
    setLength(next);
    if (loading) return;
    const summarized = Object.values(results).some((result) => result?.source === source);
    const cached = results[next];
    if (summarized && !(cached && cached.source === source) && source.length >= MIN) run(next, 0);
  };

  const copy = async (result: Result) => {
    const body = [result.text, '', ...result.points.map((point) => `- ${point}`)].join('\n');
    try {
      await navigator.clipboard.writeText(body);
      toast.success('요약을 복사했습니다.', { placement: 'bottom-end', autoClose: 2200 });
    } catch {
      toast.error('복사하지 못했습니다. 요약을 직접 선택해 복사해 주세요.', { placement: 'bottom-end' });
    }
  };

  const panel = (key: Length) => {
    const spec = LENGTHS.find((item) => item.key === key)!;
    const result = results[key];
    if (loading === key)
      return (
        <div className="ai-summary-loading" aria-busy="true">
          <div className="ai-summary-loading-head">
            <Icon name="sparkles" size={16} className="ai-summary-spark" />
            <ShimmeringText key={phase} className="ai-summary-phase">
              {PHASES[phase]}
            </ShimmeringText>
            <Button size="xs" variant="ghost" className="ai-summary-cancel" onClick={cancel}>
              취소
            </Button>
          </div>
          <SkeletonText lines={spec.lines + 1} />
        </div>
      );
    if (!result)
      return (
        <div className="ai-summary-idle">
          <Icon name="text-align-start" size={18} />
          <span>
            문서를 넣고 <strong>요약하기</strong>를 누르면 {spec.into} 정리합니다.
          </span>
        </div>
      );
    const stale = result.source !== source;
    const duration = reduced ? 0 : result.text.length * spec.speed;
    const ratio = Math.max(0, 1 - result.text.length / result.source.length);
    return (
      <div className="ai-summary-result" data-stale={stale || undefined}>
        {stale && (
          <p className="ai-summary-stale">
            <Icon name="info" size={14} />
            문서가 바뀌었습니다. 다시 요약하면 새 내용으로 정리합니다.
          </p>
        )}
        <p className="ai-summary-text">
          <TypingText key={result.id} text={result.text} speed={spec.speed} />
        </p>
        {result.points.length > 0 && (
          <div className="ai-summary-points">
            <h3 className="ai-summary-points-title" id={`${uid}-${key}-points`}>
              핵심 포인트
            </h3>
            <ul key={result.id} aria-labelledby={`${uid}-${key}-points`}>
              {result.points.map((point, index) => (
                <li key={point} style={{ '--i': index, '--after': `${duration}ms` } as CSSProperties}>
                  <Icon name="check" size={14} />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="ai-summary-foot">
          <span className="module-small ai-summary-meta">
            원문 {result.source.length.toLocaleString('ko-KR')}자 → 요약 {result.text.length.toLocaleString('ko-KR')}자 ·{' '}
            <CountingNumber key={result.id} value={ratio} format={{ style: 'percent' }} /> 줄임
          </span>
          <div className="ai-summary-actions">
            <Button
              size="xs"
              variant="ghost"
              leftIcon={<Icon name="copy" size={14} />}
              onClick={() => void copy(result)}
            >
              복사
            </Button>
            <Button
              size="xs"
              variant="ghost"
              className="ai-summary-again"
              leftIcon={<Icon name="refresh-cw" size={14} />}
              onClick={() => submit(key)}
            >
              다시 요약
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const count = text.length;
  const short = count > 0 && source.length < MIN;

  return (
    <div className="ai-summary">
      <div className="ai-summary-input">
        <label htmlFor={`${uid}-text`} className="ai-summary-label">
          요약할 문서
        </label>
        <Textarea
          ref={textRef}
          id={`${uid}-text`}
          className="ai-summary-textarea"
          rows={7}
          maxLength={MAX}
          placeholder="회의록, 기사, 보고서처럼 긴 글을 붙여 넣으세요. (100자 이상)"
          value={text}
          color={error ? 'error' : undefined}
          aria-invalid={Boolean(error) || undefined}
          data-shake={error ? attempt % 2 : undefined}
          aria-describedby={`${uid}-count${error ? ` ${uid}-error` : ''}`}
          onChange={(event) => {
            setText(event.target.value);
            if (error) setError('');
          }}
        />
        <div className="ai-summary-tools">
          <Button
            size="xs"
            variant="surface"
            leftIcon={<Icon name="file" size={12} />}
            onClick={() => {
              setText(SAMPLE);
              setError('');
              textRef.current?.focus();
            }}
          >
            예시 문서 넣기
          </Button>
          <Button
            size="xs"
            variant="ghost"
            leftIcon={<Icon name="x" size={12} />}
            disabled={!text}
            onClick={() => {
              setText('');
              setError('');
              textRef.current?.focus();
            }}
          >
            지우기
          </Button>
          <span id={`${uid}-count`} className="ai-summary-count" data-short={short || undefined}>
            {count.toLocaleString('ko-KR')} / {MAX.toLocaleString('ko-KR')}자
          </span>
        </div>
        {error && (
          <Alert
            key={error}
            id={`${uid}-error`}
            color="error"
            className="ai-summary-error"
            icon={<Icon name="triangle-alert" size={16} />}
            description={error}
          />
        )}
      </div>

      <Button
        color="primary"
        block
        className="ai-summary-submit"
        leftIcon={<Icon name="sparkles" size={16} />}
        disabled={loading !== null}
        onClick={() => submit()}
      >
        {loading ? '요약하는 중…' : '요약하기'}
      </Button>

      <Tabs
        variant="box"
        size="sm"
        justified
        className="ai-summary-tabs"
        aria-label="요약 길이"
        activeKey={length}
        onChange={(key) => changeLength(key as Length)}
        items={LENGTHS.map(({ key, label }) => ({
          key,
          label,
          badge:
            results[key]?.source === source && source ? (
              <Icon name="check" size={12} aria-label="요약됨" />
            ) : undefined,
          content: panel(key),
        }))}
      />
      <p className="nw-sr-only" role="status">
        {status}
      </p>
    </div>
  );
}
