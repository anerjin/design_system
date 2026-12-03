import './ai-chat.css';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Badge,
  Button,
  ChatBubble,
  Icon,
  Select,
  ShimmeringText,
  Textarea,
  Tooltip,
  toast,
  type IconName,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

type ModelId = 'pro' | 'fast' | 'ultra';
type Model = {
  value: ModelId;
  name: string;
  label: string;
  /** "생각 중" before the first token (ms) */
  think: number;
  /** One streaming tick (ms) and how many tokens it reveals */
  tick: number;
  perTick: number;
  /** The first attempt of every message fails (rate limited) */
  busy?: boolean;
};
const MODELS: Model[] = [
  { value: 'pro', name: 'NEO-4 Pro', label: 'NEO-4 Pro · 균형', think: 1300, tick: 40, perTick: 3 },
  { value: 'fast', name: 'NEO-4 Fast', label: 'NEO-4 Fast · 빠름', think: 550, tick: 28, perTick: 4 },
  { value: 'ultra', name: 'NEO-4 Ultra', label: 'NEO-4 Ultra · 혼잡', think: 1600, tick: 46, perTick: 3, busy: true },
];
const modelOf = (id: ModelId) => MODELS.find((model) => model.value === id)!;

type Suggestion = { icon: IconName; title: string; prompt: string; answers: string[] };
const FENCE = '```';
const SUGGESTIONS: Suggestion[] = [
  {
    icon: 'code-xml',
    title: 'React 디바운스 훅 만들기',
    prompt: 'React에서 검색창 입력을 디바운스하는 커스텀 훅을 만들어 줘.',
    answers: [
      `입력이 멈춘 뒤 잠시 기다렸다가 값을 반영하는 \`useDebounce\` 훅을 만들면 검색 요청 횟수를 크게 줄일 수 있어요.

${FENCE}ts
import { useEffect, useState } from 'react';

export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
${FENCE}

사용할 때는 이렇게 연결하면 됩니다.

- 입력값은 그대로 \`useState\`로 관리하고, 요청에는 \`useDebounce(query)\` 결과를 씁니다.
- 지연 시간은 **250~400ms**가 체감상 가장 자연스러워요.
- 값이 바뀔 때마다 이전 타이머를 지우므로 마지막 입력만 요청으로 이어집니다.`,
      `값 대신 함수를 늦게 부르는 \`useDebouncedCallback\` 방식도 많이 써요. 입력 이벤트에서 바로 요청 함수를 부를 때 편합니다.

${FENCE}ts
import { useEffect, useRef } from 'react';

export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delay = 300,
) {
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (...args: A) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => callback(...args), delay);
  };
}
${FENCE}

- 컴포넌트가 사라질 때 남은 타이머를 정리해 메모리 누수를 막습니다.
- 검색 결과처럼 **화면에 보이는 값**이 필요하면 \`useDebounce\`가, **요청만** 늦추면 이 방식이 더 간단해요.`,
    ],
  },
  {
    icon: 'text-align-start',
    title: '회의록 3줄 요약 요령',
    prompt: '긴 회의록을 3줄로 요약하는 요령을 알려 줘.',
    answers: [
      `회의록 3줄 요약은 **무엇을 정했고, 누가, 언제까지**만 남기는 게 핵심이에요.

1. **결정 사항**: 논의 과정은 빼고 합의된 결론만 한 문장으로 씁니다.
2. **담당자와 마감**: “김민지 · 12월 12일”처럼 이름과 날짜를 붙입니다.
3. **남은 쟁점**: 다음 회의로 넘긴 안건이 있으면 마지막 줄에 적습니다.

예를 들면 이렇게 정리할 수 있어요.

- 신규 온보딩은 B안으로 확정 (디자인 김민지, 12/12)
- 결제 오류는 이번 주 핫픽스로 배포 (개발 박준호, 12/6)
- 가격 정책 변경은 데이터 검토 후 다음 회의에서 결정`,
      `세 줄을 **결론 · 행동 · 보류** 칸으로 나눠 두면 매번 고민하지 않고 채울 수 있어요.

- **결론**: 이번 회의에서 바뀐 것 하나를 씁니다. 바뀐 게 없으면 “현행 유지”라고 적어요.
- **행동**: 회의가 끝나고 누군가 해야 하는 일을 담당자·마감일과 함께 적습니다.
- **보류**: 결정하지 못한 안건과 그 이유를 짧게 남깁니다.

회의가 끝나기 5분 전에 세 줄을 화면에 띄워 함께 확인하면 회의록을 따로 고칠 일이 거의 없어요.`,
    ],
  },
  {
    icon: 'mail',
    title: '배송 지연 사과 메일',
    prompt: '배송이 지연된 고객에게 보낼 사과 메일 초안을 써 줘.',
    answers: [
      `아래 초안을 상황에 맞게 다듬어 쓰세요. 지연 사유와 보상은 실제 내용으로 바꿔 주세요.

**제목: 주문하신 상품의 배송이 늦어져 죄송합니다**

안녕하세요, 고객님. 네오웨이브 고객지원팀입니다.

주문하신 상품(주문번호 \`NW-20261204-0381\`)이 물류센터 사정으로 예정보다 이틀 늦게 출고되었습니다. 기다리시게 해서 진심으로 죄송합니다.

- 새 도착 예정일: **12월 8일(화)**
- 다음 주문에 쓰실 수 있는 **5,000원 할인 쿠폰**을 계정에 넣어 드렸습니다.
- 배송 조회는 마이페이지 › 주문 내역에서 바로 하실 수 있습니다.

더 궁금하신 점은 이 메일에 회신해 주세요. 고맙습니다.`,
      `조금 더 짧고 담백한 버전이에요. 모바일에서 한 화면에 읽히도록 줄였습니다.

**제목: 배송 지연 안내와 사과 말씀 드립니다**

고객님, 주문하신 상품(\`NW-20261204-0381\`)의 출고가 늦어져 **12월 8일(화)**에 도착할 예정입니다. 약속드린 날짜를 지키지 못해 죄송합니다.

- 사과의 뜻으로 **무료 배송 쿠폰 2장**을 넣어 드렸어요.
- 도착일 전에 취소를 원하시면 수수료 없이 처리해 드립니다.

불편을 드려 다시 한번 사과드립니다.`,
    ],
  },
  {
    icon: 'chart-column',
    title: '분기 보고서 목차 짜기',
    prompt: '4분기 마케팅 성과 보고서 목차를 짜 줘.',
    answers: [
      `경영진이 5분 안에 읽을 수 있도록 **결론 → 근거 → 다음 계획** 순서로 구성해 보세요.

1. **요약**: 핵심 지표 3개와 목표 달성률
2. **채널별 성과**: 검색·SNS·이메일의 유입, 전환율, 고객 획득 비용
3. **캠페인 회고**: 잘된 점과 아쉬운 점, 원인 분석
4. **예산 집행**: 계획 대비 실제 지출과 남은 예산
5. **1분기 계획**: 우선순위 3가지와 필요한 지원

각 장의 첫 문장에 결론을 쓰고, 표와 그래프는 부록으로 빼면 훨씬 잘 읽힙니다.`,
      `숫자보다 **결정이 필요한 것**을 앞에 두는 구성도 좋아요.

1. **이번 분기 한 줄 평가**와 목표 대비 달성률
2. **결정 요청**: 예산 재배분, 신규 채널 테스트 승인
3. **지표 요약**: 매출 기여, 신규 가입, 고객 획득 비용 추이
4. **실험 결과**: 효과가 있었던 실험 3개와 멈춘 실험
5. **다음 분기 로드맵**

부록에는 캠페인별 상세 수치를 표로 모아 두세요.`,
    ],
  },
];

const genericAnswers = (question: string) => {
  const topic = question.length > 28 ? `${question.slice(0, 28)}…` : question;
  return [
    `‘${topic}’에 대해 정리해 볼게요.

이 갤러리의 어시스턴트는 실제 모델 대신 준비된 답변을 보여 줍니다. 실제 서비스라면 이런 순서로 답해요.

- **핵심 답**: 질문에 대한 결론을 먼저 한두 문장으로 제시합니다.
- **근거와 예시**: 판단 근거와 바로 따라 할 수 있는 예시를 덧붙입니다.
- **다음 단계**: 더 알아보면 좋을 내용이나 확인할 점을 정리합니다.

새 대화를 열고 예시 질문을 눌러 보면 코드 블록과 목록이 들어간 답변을 볼 수 있어요.`,
    `다시 정리해 볼게요. ‘${topic}’처럼 열린 질문은 범위를 좁히면 더 정확한 답을 받을 수 있어요.

1. **목표**: 무엇을 하려는지 한 문장으로 적어 주세요.
2. **조건**: 사용하는 도구, 기한, 분량 같은 제약을 알려 주세요.
3. **형식**: 표, 목록, 코드처럼 원하는 답의 모양을 정해 주세요.

예: “React로 검색창을 만들 때 요청을 줄이는 코드를 \`TypeScript\`로 보여 줘.”`,
  ];
};

const answerFor = (prompt: string, variant: number) => {
  const answers = SUGGESTIONS.find((item) => item.prompt === prompt)?.answers ?? genericAnswers(prompt);
  return answers[variant % answers.length];
};

/* Streaming splits the answer into tokens: a code fence and a list marker arrive whole,
 * Korean in one- or two-syllable pieces, Latin words in short chunks. */
const TOKEN = /```[a-z]*\n|\n(?:[-*] |\d+\. )?|[ \t]+|\*\*|[A-Za-z0-9_]{1,5}|[가-힣]{1,2}|./gu;
const boundaries = (text: string) => {
  const cuts: number[] = [];
  let end = 0;
  for (const token of text.match(TOKEN) ?? []) cuts.push((end += token.length));
  return cuts;
};

type UserMessage = { id: string; role: 'user'; text: string };
type AnswerState = 'thinking' | 'streaming' | 'done' | 'stopped' | 'error';
type AssistantMessage = {
  id: string;
  role: 'assistant';
  prompt: string;
  model: ModelId;
  variant: number;
  text: string;
  /** Characters revealed so far */
  shown: number;
  state: AnswerState;
  feedback?: 'up' | 'down';
  reason?: string;
};
type Message = UserMessage | AssistantMessage;

const REASONS = ['사실과 달라요', '질문과 상관없어요', '너무 길어요'];

/* ---- Markdown-ish rendering ------------------------------------------- */

type Block =
  | { type: 'p'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'code'; lang: string; code: string };

function parse(source: string): Block[] {
  const lines = source.split('\n');
  const blocks: Block[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (line.startsWith(FENCE)) {
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].startsWith(FENCE)) body.push(lines[index++]);
      blocks.push({ type: 'code', lang: line.slice(3).trim() || 'text', code: body.join('\n') });
      index += 1;
    } else if (/^[-*] /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const pattern = ordered ? /^\d+\. / : /^[-*] /;
      const items: string[] = [];
      while (index < lines.length && pattern.test(lines[index])) items.push(lines[index++].replace(pattern, ''));
      // A marker that arrived without its text yet (or was cut off by 중지) shows nothing
      const filled = items.filter((item) => item.trim());
      if (filled.length) blocks.push({ type: ordered ? 'ol' : 'ul', items: filled });
    } else if (!line.trim()) {
      index += 1;
    } else {
      const text: string[] = [];
      while (index < lines.length && lines[index].trim() && !/^([-*] |\d+\. |```)/.test(lines[index]))
        text.push(lines[index++]);
      blocks.push({ type: 'p', text: text.join(' ') });
    }
  }
  return blocks;
}

/** **bold** and `code`; a marker still open mid-stream styles the rest of the line */
function inline(text: string, caret: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  const parts = text.split(/(\*\*|`)/);
  let bold = false;
  let code = false;
  parts.forEach((part, index) => {
    if (part === '**' && !code) bold = !bold;
    else if (part === '`') code = !code;
    else if (part) {
      let node: ReactNode = part;
      if (code) node = <code className="ai-chat-inline-code">{node}</code>;
      if (bold) node = <strong>{node}</strong>;
      out.push(<span key={index}>{node}</span>);
    }
  });
  if (caret) out.push(caret);
  return out;
}

const plain = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.startsWith(FENCE))
    .join(' ')
    .replace(/\*\*|`/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <Tooltip content={copied ? '복사됨' : label}>
      <Button
        size="xs"
        shape="circle"
        variant="ghost"
        className="ai-chat-copy"
        data-copied={copied || undefined}
        aria-label={copied ? '복사됨' : label}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast.success(done, { placement: 'bottom-end', autoClose: 2200 });
          } catch {
            toast.error('복사하지 못했습니다. 직접 선택해 복사해 주세요.', { placement: 'bottom-end' });
          }
        }}
      >
        <span className="ai-chat-swap" aria-hidden="true">
          <Icon name="copy" size={14} className="ai-chat-swap-off" />
          <Icon name="check" size={14} className="ai-chat-swap-on" />
        </span>
      </Button>
    </Tooltip>
  );
}

function Markdown({ source, streaming }: { source: string; streaming: boolean }) {
  const blocks = parse(source);
  const caret = streaming ? <span key="caret" className="ai-chat-caret" aria-hidden="true" /> : null;
  return (
    <div className="ai-chat-md">
      {blocks.map((block, index) => {
        const last = index === blocks.length - 1 ? caret : null;
        if (block.type === 'code')
          return (
            <figure key={index} className="ai-chat-code">
              <figcaption className="ai-chat-code-head">
                <span>{block.lang}</span>
                {!streaming && <CopyButton text={block.code} label="코드 복사" done="코드를 복사했습니다." />}
              </figcaption>
              <pre tabIndex={0} aria-label={`${block.lang} 코드`}>
                <code>
                  {block.code}
                  {last}
                </code>
              </pre>
            </figure>
          );
        if (block.type === 'p') return <p key={index}>{inline(block.text, last)}</p>;
        const List = block.type;
        return (
          <List key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{inline(item, itemIndex === block.items.length - 1 ? last : null)}</li>
            ))}
          </List>
        );
      })}
      {blocks.length === 0 && caret}
    </div>
  );
}

/* ---- Module ---------------------------------------------------------- */

export function AiChatModule() {
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const timer = useRef(0);
  const cuts = useRef<number[]>([]);
  const failedOnce = useRef<Set<string>>(new Set());
  const stick = useRef(true);
  const count = useRef(0);
  const hintId = useId();

  const [messages, setMessages] = useState<Message[]>([]);
  const [model, setModel] = useState<ModelId>('pro');
  const [draft, setDraft] = useState('');
  const [announce, setAnnounce] = useState('');
  const [below, setBelow] = useState(false);

  const active = messages.find(
    (message): message is AssistantMessage =>
      message.role === 'assistant' && (message.state === 'thinking' || message.state === 'streaming'),
  );
  const generating = Boolean(active);
  const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant')?.id;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const patch = (id: string, update: Partial<AssistantMessage>) =>
    setMessages((list) =>
      list.map((message) => (message.id === id && message.role === 'assistant' ? { ...message, ...update } : message)),
    );

  /** 생각 중 → (busy model fails once) → stream token by token → done */
  const run = (id: string, prompt: string, modelId: ModelId, variant: number) => {
    window.clearTimeout(timer.current);
    const spec = modelOf(modelId);
    const text = answerFor(prompt, variant);
    cuts.current = boundaries(text);
    stick.current = true;
    timer.current = window.setTimeout(() => {
      if (spec.busy && !failedOnce.current.has(id)) {
        failedOnce.current.add(id);
        patch(id, { state: 'error' });
        return;
      }
      patch(id, { state: 'streaming', shown: 0 });
      let step = 0;
      const tick = () => {
        step += spec.perTick;
        const shown = cuts.current[Math.min(step, cuts.current.length) - 1] ?? text.length;
        if (step >= cuts.current.length) {
          patch(id, { state: 'done', shown: text.length });
          setAnnounce(`${spec.name} 답변 완료. ${plain(text)}`);
          return;
        }
        patch(id, { shown });
        timer.current = window.setTimeout(tick, spec.tick + Math.random() * spec.tick);
      };
      timer.current = window.setTimeout(tick, spec.tick);
    }, spec.think);
  };

  const ask = (prompt: string) => {
    const text = prompt.trim();
    if (!text || generating) return;
    const id = `a-${(count.current += 1)}`;
    setMessages((list) => [
      ...list,
      { id: `u-${count.current}`, role: 'user', text },
      { id, role: 'assistant', prompt: text, model, variant: 0, text: answerFor(text, 0), shown: 0, state: 'thinking' },
    ]);
    setDraft('');
    setAnnounce('');
    run(id, text, model, 0);
  };

  const stop = () => {
    if (!active) return;
    window.clearTimeout(timer.current);
    patch(active.id, { state: 'stopped' });
    setAnnounce('답변 생성을 중지했습니다.');
    inputRef.current?.focus();
  };

  const retry = (message: AssistantMessage) => {
    patch(message.id, { state: 'thinking', shown: 0 });
    run(message.id, message.prompt, message.model, message.variant);
  };

  const regenerate = (message: AssistantMessage) => {
    const variant = message.variant + 1;
    patch(message.id, {
      state: 'thinking',
      shown: 0,
      variant,
      model,
      text: answerFor(message.prompt, variant),
      feedback: undefined,
      reason: undefined,
    });
    setAnnounce('');
    run(message.id, message.prompt, model, variant);
  };

  const reset = () => {
    window.clearTimeout(timer.current);
    setMessages([]);
    setAnnounce('새 대화를 시작했습니다.');
    setBelow(false);
    inputRef.current?.focus();
  };

  // Follow the answer while it streams, unless the reader scrolled up to read
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log) return;
    if (stick.current) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      log.scrollTo({ top: log.scrollHeight, behavior: generating || reduced ? 'auto' : 'smooth' });
    } else setBelow(true);
  }, [messages, generating]);

  // Composer grows with its content up to five lines
  useLayoutEffect(() => {
    const node = inputRef.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(node.scrollHeight, 132)}px`;
  }, [draft]);

  const onScroll = () => {
    const log = logRef.current;
    if (!log) return;
    const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
    stick.current = atBottom;
    if (atBottom) setBelow(false);
  };
  const toLatest = () => {
    const log = logRef.current;
    if (!log) return;
    stick.current = true;
    setBelow(false);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    log.scrollTo({ top: log.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  };

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (generating) stop();
    else ask(draft);
  };

  const spec = modelOf(model);

  return (
    <div className="ai-chat">
      <header className="ai-chat-head">
        <div className="ai-chat-title">
          <span className="ai-chat-mark" data-busy={generating || undefined} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          <strong>NEO 어시스턴트</strong>
        </div>
        <Select
          size="sm"
          className="ai-chat-model"
          aria-label="모델"
          value={model}
          disabled={generating}
          onChange={(event) => setModel(event.target.value as ModelId)}
          options={MODELS.map(({ value, label }) => ({ value, label }))}
        />
        <Tooltip content="새 대화">
          <Button
            size="sm"
            shape="circle"
            variant="ghost"
            aria-label="새 대화"
            disabled={messages.length === 0}
            onClick={reset}
          >
            <Icon name="plus" size={16} />
          </Button>
        </Tooltip>
      </header>

      <div className="ai-chat-body">
        <section
          ref={logRef}
          className="ai-chat-log"
          aria-label="대화 내용"
          tabIndex={0}
          onScroll={onScroll}
        >
          {messages.length === 0 ? (
            <div className="ai-chat-empty">
              <span className="ai-chat-empty-mark" aria-hidden="true">
                <Icon name="sparkles" size={24} />
              </span>
              <h3 className="ai-chat-empty-title">무엇을 도와드릴까요?</h3>
              <p className="module-muted">질문을 입력하거나 아래 예시로 시작해 보세요.</p>
              <ul className="ai-chat-suggestions" aria-label="예시 질문">
                {SUGGESTIONS.map((item, index) => (
                  <li key={item.prompt} style={{ '--i': index } as CSSProperties}>
                    <button type="button" className="ai-chat-suggestion" onClick={() => ask(item.prompt)}>
                      <Icon name={item.icon} size={16} />
                      <span>
                        <strong>{item.title}</strong>
                        <span>{item.prompt}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            messages.map((message) =>
              message.role === 'user' ? (
                <ChatBubble
                  key={message.id}
                  side="end"
                  color="primary"
                  className="ai-chat-user"
                  header={<span className="nw-sr-only">나</span>}
                >
                  <span className="ai-chat-user-text">{message.text}</span>
                </ChatBubble>
              ) : (
                <AnswerBubble
                  key={message.id}
                  message={message}
                  isLast={message.id === lastAssistant}
                  busy={generating}
                  onRetry={() => retry(message)}
                  onRegenerate={() => regenerate(message)}
                  onFeedback={(feedback) => {
                    const next = message.feedback === feedback ? undefined : feedback;
                    patch(message.id, { feedback: next, reason: undefined });
                    if (next === 'up') toast.success('의견을 보내 주셔서 고맙습니다.', { placement: 'bottom-end', autoClose: 2200 });
                  }}
                  onReason={(reason) => {
                    patch(message.id, { reason });
                    toast.success('의견을 보냈습니다. 답변 품질 개선에 쓰입니다.', { placement: 'bottom-end', autoClose: 2600 });
                  }}
                />
              ),
            )
          )}
        </section>
        {below && (
          <Button
            size="sm"
            shape="circle"
            variant="surface"
            className="ai-chat-latest"
            aria-label="최신 답변으로 이동"
            onClick={toLatest}
          >
            <Icon name="chevrons-down" size={16} />
          </Button>
        )}
      </div>
      <p className="nw-sr-only" aria-live="polite">
        {announce}
      </p>

      <form className="ai-chat-composer" onSubmit={submit}>
        <Textarea
          ref={inputRef}
          rows={1}
          size="sm"
          className="ai-chat-input"
          aria-label="어시스턴트에게 질문"
          aria-describedby={hintId}
          placeholder={`${spec.name}에게 무엇이든 물어보세요`}
          maxLength={2000}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && generating) {
              event.preventDefault();
              stop();
            }
            // Enter sends, Shift+Enter breaks the line; never mid-composition (Korean IME)
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (!generating) ask(draft);
            }
          }}
        />
        <span id={hintId} className="nw-sr-only">
          Enter로 보내고 Shift+Enter로 줄을 바꿉니다. 답변을 작성하는 동안 Esc로 중지합니다.
        </span>
        <Button
          type="submit"
          size="sm"
          color="primary"
          className="ai-chat-send"
          data-mode={generating ? 'stop' : 'send'}
          aria-label={generating ? '답변 중지' : '보내기'}
          disabled={!generating && !draft.trim()}
        >
          <span className="ai-chat-swap" aria-hidden="true">
            <Icon name="send" size={16} className="ai-chat-swap-off" />
            <span className="ai-chat-swap-on ai-chat-stop-glyph" />
          </span>
          <span className="ai-chat-send-label">{generating ? '중지' : '보내기'}</span>
        </Button>
      </form>
    </div>
  );
}

function AnswerBubble({
  message,
  isLast,
  busy,
  onRetry,
  onRegenerate,
  onFeedback,
  onReason,
}: {
  message: AssistantMessage;
  isLast: boolean;
  /** Another answer is being written: one generation at a time */
  busy: boolean;
  onRetry: () => void;
  onRegenerate: () => void;
  onFeedback: (feedback: 'up' | 'down') => void;
  onReason: (reason: string) => void;
}) {
  const spec = modelOf(message.model);
  const { state } = message;
  const settled = state === 'done' || state === 'stopped';
  const source = state === 'done' ? message.text : message.text.slice(0, message.shown);
  return (
    <ChatBubble
      side="start"
      className="ai-chat-answer"
      data-state={state}
      aria-busy={state === 'thinking' || state === 'streaming' || undefined}
      avatar={
        <span className="ai-chat-avatar" data-busy={state === 'thinking' || undefined} aria-hidden="true">
          <Icon name="sparkles" size={14} />
        </span>
      }
      header={
        <>
          NEO 어시스턴트
          <span className="ai-chat-model-tag">{spec.name}</span>
        </>
      }
      footer={
        settled ? (
          <>
            <div className="ai-chat-actions">
              {state === 'stopped' && (
                <Badge size="sm" variant="outline" className="ai-chat-stopped">
                  중지됨
                </Badge>
              )}
              {source && <CopyButton text={plain(source)} label="답변 복사" done="답변을 복사했습니다." />}
              {source && (
                <>
                  <Tooltip content="좋은 답변">
                    <Button
                      size="xs"
                      shape="circle"
                      variant="ghost"
                      className="ai-chat-vote"
                      aria-label="좋은 답변"
                      aria-pressed={message.feedback === 'up'}
                      onClick={() => onFeedback('up')}
                    >
                      <Icon name="thumbs-up" size={14} />
                    </Button>
                  </Tooltip>
                  <Tooltip content="아쉬운 답변">
                    <Button
                      size="xs"
                      shape="circle"
                      variant="ghost"
                      className="ai-chat-vote"
                      aria-label="아쉬운 답변"
                      aria-pressed={message.feedback === 'down'}
                      onClick={() => onFeedback('down')}
                    >
                      <Icon name="thumbs-down" size={14} />
                    </Button>
                  </Tooltip>
                </>
              )}
              {isLast && (
                <Button
                  size="xs"
                  variant="ghost"
                  className="ai-chat-regenerate"
                  leftIcon={<Icon name="refresh-cw" size={14} />}
                  onClick={onRegenerate}
                >
                  다시 생성
                </Button>
              )}
            </div>
            {message.feedback === 'down' && settled && (
              <div className="ai-chat-reasons" role="group" aria-label="아쉬운 점">
                {message.reason ? (
                  <span className="module-small">의견을 보내 주셔서 고맙습니다.</span>
                ) : (
                  REASONS.map((reason, index) => (
                    <button
                      key={reason}
                      type="button"
                      className="ai-chat-reason"
                      style={{ '--i': index } as CSSProperties}
                      onClick={() => onReason(reason)}
                    >
                      {reason}
                    </button>
                  ))
                )}
              </div>
            )}
          </>
        ) : undefined
      }
    >
      {state === 'thinking' ? (
        <ShimmeringText className="ai-chat-thinking">생각 중…</ShimmeringText>
      ) : state === 'error' ? (
        <div className="ai-chat-error" role="alert">
          <Icon name="triangle-alert" size={16} />
          <span>
            <strong>요청이 많아 답변하지 못했습니다.</strong>
            <span className="module-small">{spec.name} 모델이 혼잡합니다. 잠시 후 다시 시도해 주세요.</span>
          </span>
          <Button
            size="xs"
            variant="outline"
            leftIcon={<Icon name="refresh-cw" size={12} />}
            disabled={busy}
            onClick={onRetry}
          >
            다시 시도
          </Button>
        </div>
      ) : (
        <>
          <Markdown source={source} streaming={state === 'streaming'} />
          {state === 'stopped' && !source && <p className="module-small">답변을 시작하기 전에 중지했습니다.</p>}
        </>
      )}
    </ChatBubble>
  );
}
