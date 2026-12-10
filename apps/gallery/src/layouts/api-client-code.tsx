/**
 * API 테스트 — 본문 편집기와 응답 보기(CodeMirror). 무거워서 쓰는 쪽이 lazy로 부른다.
 * 색 · 접기 · 팝업 모양은 code-theme(코드 편집기와 같다). Tab은 묶지 않는다 — 키보드로 편집기를 나갈 수 있어야 한다.
 */
import { useEffect, useRef } from 'react';
import { EditorState, StateEffect, StateField, type Extension } from '@codemirror/state';
import { Decoration, EditorView, highlightSpecialChars, keymap, lineNumbers, type DecorationSet } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, foldKeymap, indentOnInput } from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { linter } from '@codemirror/lint';
import { json } from '@codemirror/lang-json';
import { jsonProblem, type Variables } from './api-client-model';
import { codeFoldGutter, codeTheme } from './code-theme';

export interface ApiCodeProps {
  value: string;
  language: 'json' | 'text';
  /** 접근성 이름 */
  label: string;
  /** 없으면 읽기 전용 */
  onChange?: (value: string) => void;
  /** {{ 를 적으면 뜨는 후보 */
  variables?: Variables;
  /** 찾은 자리와 그 길이, 지금 보는 것 */
  matches?: readonly number[];
  matchLength?: number;
  activeMatch?: number;
}

const setMarks = StateEffect.define<DecorationSet>();
const marks = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(setMarks)) return effect.value;
    return value.map(transaction.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});
const found = Decoration.mark({ class: 'cm-searchMatch' });
const foundActive = Decoration.mark({ class: 'cm-searchMatch cm-searchMatch-selected' });

const jsonLinter = linter((view) => {
  const text = view.state.doc.toString();
  const problem = text.trim() ? jsonProblem(text) : null;
  if (!problem) return [];
  const from = Math.min(problem.at, Math.max(0, text.length - 1));
  return [{ from, to: Math.min(text.length, from + 1), severity: 'error', message: problem.message }];
});

export default function ApiCode({ value, language, label, onChange, variables, matches, matchLength = 0, activeMatch = 0 }: ApiCodeProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const latest = useRef({ value, onChange, variables });
  latest.current = { value, onChange, variables };
  const editable = onChange !== undefined;

  useEffect(() => {
    if (!host.current) return undefined;
    const complete = (context: CompletionContext): CompletionResult | null => {
      const word = context.matchBefore(/\{\{\s*[^\s{}"]*$/);
      if (!word) return null;
      const from = word.from + (/^\{\{\s*/.exec(word.text)?.[0].length ?? 2);
      return {
        from,
        options: [...(latest.current.variables?.values() ?? [])].map((variable) => ({
          label: variable.name,
          detail: variable.secret ? '가린 값' : variable.value,
          apply: (target, _completion, start, end) => {
            // 자동으로 닫힌 }}가 있으면 겹치지 않게
            const rest = /^\s*\}\}/.exec(target.state.sliceDoc(end, target.state.doc.lineAt(end).to))?.[0].length ?? 0;
            const insert = `${variable.name}}}`;
            target.dispatch({ changes: { from: start, to: end + rest, insert }, selection: { anchor: start + insert.length }, userEvent: 'input.complete' });
          },
        })),
        validFor: /^[^\s{}"]*$/,
      };
    };
    const editing: Extension = editable
      ? [
          history(),
          bracketMatching(),
          indentOnInput(),
          closeBrackets(),
          autocompletion({ override: [complete], icons: false }),
          language === 'json' ? jsonLinter : [],
          EditorView.updateListener.of((update) => {
            if (!update.docChanged) return;
            const text = update.state.doc.toString();
            if (text !== latest.current.value) latest.current.onChange?.(text);
          }),
          keymap.of([...closeBracketsKeymap, ...completionKeymap, ...historyKeymap]),
        ]
      : EditorState.readOnly.of(true);
    const created = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: latest.current.value,
        extensions: [
          lineNumbers(),
          language === 'json' ? [json(), codeFoldGutter()] : [],
          highlightSpecialChars(),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': label, ...(editable ? {} : { 'aria-readonly': 'true', tabindex: '0' }) }),
          marks,
          editing,
          keymap.of([...foldKeymap, ...defaultKeymap]),
          codeTheme,
        ],
      }),
    });
    view.current = created;
    return () => {
      created.destroy();
      view.current = null;
    };
  }, [editable, label, language]);

  // 바깥에서 바뀐 글(줄 맞춤, 다음 응답)과 찾은 자리를 편집기로
  useEffect(() => {
    const target = view.current;
    if (!target) return;
    const changed = target.state.doc.toString() !== value;
    if (changed) target.dispatch({ changes: { from: 0, to: target.state.doc.length, insert: value } });
    const length = target.state.doc.length;
    const ranges = (matches ?? []).filter((from) => from + matchLength <= length).map((from, index) => (index === activeMatch ? foundActive : found).range(from, from + matchLength));
    const active = matches?.[activeMatch];
    target.dispatch({
      effects: [
        setMarks.of(matchLength ? Decoration.set(ranges) : Decoration.none),
        ...(matchLength && active !== undefined && active <= length ? [EditorView.scrollIntoView(active, { y: 'center' })] : []),
      ],
    });
  }, [value, matches, matchLength, activeMatch, editable, label, language]);

  return <div ref={host} className="api-client-code" />;
}
