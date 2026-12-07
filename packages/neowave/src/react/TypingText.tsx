import React, { forwardRef, useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from './motion';
import { cx } from './utils';

/** 커서 모양 — bar: 세로 막대 · block: 글자 칸 상자(터미널) · underline: 밑줄 */
export type TypingTextCaret = 'bar' | 'block' | 'underline';
/** 한 번에 치는 단위 — char: 글자 · word: 낱말(띄어쓰기까지) */
export type TypingTextUnit = 'char' | 'word';

const CARET: Record<TypingTextCaret, string | undefined> = {
  bar: undefined,
  block: 'nw-typing-text--caret-block',
  underline: 'nw-typing-text--caret-underline',
};

export interface TypingTextProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 칠 문구. 배열이면 하나씩 치고 지우며 돌아간다 */
  text: string | string[];
  /**
   * 한 글자를 치는 간격(ms). 지울 때는 절반
   * @default 70
   */
  speed?: number;
  /**
   * 다 친 뒤 지우기 전까지 머무는 시간(ms)
   * @default 1800
   */
  pause?: number;
  /**
   * 치기 시작하기 전 지연(ms)
   * @default 0
   */
  delay?: number;
  /**
   * 다 친 뒤 지우고 다시 친다. 배열이면 기본 true, 문자열이면 기본 false
   */
  loop?: boolean;
  /**
   * 커서(캐럿)를 보여 준다
   * @default true
   */
  caret?: boolean;
  /**
   * 커서 모양
   * @default 'bar'
   */
  caretShape?: TypingTextCaret;
  /**
   * 한 번에 치는 단위. word면 speed는 낱말 하나의 간격
   * @default 'char'
   */
  unit?: TypingTextUnit;
}

type Phase = 'typing' | 'holding' | 'deleting';

interface TypingState {
  index: number;
  length: number;
  phase: Phase;
}

const INITIAL: TypingState = { index: 0, length: 0, phase: 'typing' };

/**
 * NEOWAVE TypingText — `nw-typing-text`
 *
 * 문구를 한 글자씩 쳐서 보여 준다. 문자열 배열이면 치고 → 머물고 → 지우고 → 다음 문구로 돌아간다.
 * 치는 동안 캐럿은 켜져 있고, 멈춰 있을 때만 깜빡인다.
 * 화면의 글자는 `aria-hidden`이고 전체 문구가 `.nw-sr-only`로 한 번 읽힌다(바뀔 때마다 읽지 않음).
 * reduced motion이면 문구를 통째로 보여 주고(배열은 통째로 바뀜) 캐럿은 깜빡이지 않는다.
 *
 * @example
 * ```tsx
 * <TypingText text={['디자이너', '개발자', '기획자']} />
 * ```
 */
export const TypingText = forwardRef<HTMLSpanElement, TypingTextProps>(({
  text,
  speed = 70,
  pause = 1800,
  delay = 0,
  loop,
  caret = true,
  caretShape = 'bar',
  unit = 'char',
  className,
  ...props
}, ref) => {
  const reduced = useReducedMotion();
  const textKey = Array.isArray(text) ? text.join('\u0000') : text;
  // 인라인 배열이 렌더마다 새로 와도 내용이 같으면 같은 목록으로 본다
  // 치는 단위로 나눈다 — 낱말이면 띄어쓰기를 앞 낱말에 붙여 둔다
  const texts = useMemo(
    () => (Array.isArray(text) ? text : [text]).map((item) => (unit === 'word' ? item.match(/\S+\s*|\s+/g) ?? [] : Array.from(item))),
    [textKey, unit],
  );
  const cycle = loop ?? texts.length > 1;

  const [state, setState] = useState<TypingState>(INITIAL);
  const [started, setStarted] = useState(delay <= 0);

  // 문구가 바뀌면 처음부터
  useEffect(() => {
    setState(INITIAL);
  }, [textKey]);

  useEffect(() => {
    if (started) return;
    const timer = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timer);
  }, [started, delay]);

  useEffect(() => {
    if (!started) return;
    const chars = texts[state.index] ?? [];

    // reduced: 통째로 보여 주고, 돌아가는 목록이면 통째로 바꾼다
    if (reduced) {
      if (!cycle) return;
      const timer = setTimeout(
        () => setState((current) => ({ index: (current.index + 1) % texts.length, length: 0, phase: 'holding' })),
        pause + speed * chars.length,
      );
      return () => clearTimeout(timer);
    }

    let next: TypingState;
    let wait: number;
    if (state.phase === 'typing') {
      if (state.length < chars.length) {
        next = { ...state, length: state.length + 1 };
        wait = speed;
      } else {
        next = { ...state, phase: 'holding' };
        wait = 0;
      }
    } else if (state.phase === 'holding') {
      if (!cycle) return;
      next = { ...state, phase: 'deleting' };
      wait = pause;
    } else if (state.length > 0) {
      next = { ...state, length: state.length - 1 };
      wait = speed / 2;
    } else {
      next = { index: (state.index + 1) % texts.length, length: 0, phase: 'typing' };
      wait = speed * 4;
    }

    const timer = setTimeout(() => setState(next), wait);
    return () => clearTimeout(timer);
  }, [state, started, reduced, texts, cycle, speed, pause]);

  const current = texts[state.index] ?? texts[0] ?? [];
  const visible = reduced ? current.join('') : current.slice(0, state.length).join('');
  const idle = reduced || !started || state.phase === 'holding';
  const full = texts.map((chars) => chars.join('')).join(', ');

  return (
    <span ref={ref} className={cx('nw-typing-text', CARET[caretShape], className)} data-state={idle ? 'idle' : 'typing'} {...props}>
      <span className="nw-typing-text__value" aria-hidden="true">
        {visible}
        {caret && <span className="nw-typing-text__caret" />}
      </span>
      <span className="nw-sr-only">{full}</span>
    </span>
  );
});

TypingText.displayName = 'TypingText';

export default TypingText;
