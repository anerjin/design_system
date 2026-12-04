import { useEffect, type ReactNode, type RefObject } from 'react';
import { Button, Icon, type IconName } from '@neowave/core';
import { fileKind, fileKindIcons, type SearchOptions } from './code-editor-model';

/** Icon for a file, tinted by its kind (code-editor.css maps data-kind to a categorical token). */
export function FileIcon({ path, size = 16 }: { path: string; size?: number }) {
  const kind = fileKind(path);
  return <Icon name={fileKindIcons[kind]} size={size} className="code-editor-file-icon" data-kind={kind} />;
}

/** Text with the characters at `indices` marked (quick open, command palette). */
export function MatchText({ text, indices, offset = 0 }: { text: string; indices: number[]; offset?: number }) {
  if (!indices.length) return <>{text}</>;
  const marked = new Set(indices.map((index) => index - offset));
  const parts: ReactNode[] = [];
  let run = '';
  let runMarked = false;
  const flush = (key: number) => {
    if (!run) return;
    parts.push(
      runMarked ? (
        <mark key={key} className="code-editor-match">
          {run}
        </mark>
      ) : (
        run
      ),
    );
    run = '';
  };
  Array.from(text).forEach((char, index) => {
    const hit = marked.has(index);
    if (hit !== runMarked) {
      flush(index);
      runMarked = hit;
    }
    run += char;
  });
  flush(text.length);
  return <>{parts}</>;
}

type ToggleKey = 'caseSensitive' | 'wholeWord' | 'regexp';

const TOGGLES: { key: ToggleKey; label: string; icon: IconName }[] = [
  { key: 'caseSensitive', label: '대/소문자 구분', icon: 'case-sensitive' },
  { key: 'wholeWord', label: '단어 단위로', icon: 'whole-word' },
  { key: 'regexp', label: '정규식 사용', icon: 'regex' },
];

/** Case / whole word / regex switches inside a search field (sidebar search and the find widget). */
export function SearchToggles({
  options,
  onChange,
}: {
  options: Pick<SearchOptions, ToggleKey>;
  onChange: (key: ToggleKey, value: boolean) => void;
}) {
  return (
    <span className="code-editor-toggles">
      {TOGGLES.map((toggle) => (
        <Button
          key={toggle.key}
          type="button"
          size="xs"
          shape="square"
          variant={options[toggle.key] ? 'soft' : 'ghost'}
          color={options[toggle.key] ? 'primary' : undefined}
          aria-pressed={options[toggle.key]}
          aria-label={toggle.label}
          title={toggle.label}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChange(toggle.key, !options[toggle.key])}
        >
          <Icon name={toggle.icon} size={16} />
        </Button>
      ))}
    </span>
  );
}

/** `inert` for a region that is collapsed to zero size but stays mounted (keeps its state). */
export function useInert(ref: RefObject<HTMLElement>, inert: boolean) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.toggleAttribute('inert', inert);
  }, [ref, inert]);
}

/** Typing into a field (not the code editor): global shortcuts stay out of the way. */
export function isTypingTarget(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  if (element.closest('.cm-editor .cm-content')) return false;
  if (element.isContentEditable) return true;
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true;
  if (element instanceof HTMLInputElement) return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset'].includes(element.type);
  return false;
}
