/**
 * CodeMirror 6 setup for the code editor layout.
 *
 * Colors: the theme and the syntax highlight style hold only CSS custom properties
 * (`var(--nw-*)`, plus the `--_syn-*` mixes declared on `.code-editor` in code-editor.css).
 * Nothing reads a color in JS, so light/dark (`data-nw-mode`) and the style themes
 * (`data-nw-theme`) recolor the editor on their own.
 */
import { Compartment, EditorState, Facet, Prec, type Extension } from '@codemirror/state';
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  highlightWhitespace,
  keymap,
  lineNumbers,
  rectangularSelection,
  type Panel,
  type ViewUpdate,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import {
  HighlightStyle,
  LanguageDescription,
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search';
import { linter, lintKeymap, type Diagnostic } from '@codemirror/lint';
import { javascript } from '@codemirror/lang-javascript';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { html } from '@codemirror/lang-html';
import { tags as t } from '@lezer/highlight';
import { checkFile, languageOf, type CodeLanguage } from './code-editor-model';

/* ---- settings -------------------------------------------------------------------- */

export type CodeFontSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface CodeEditorSettings {
  /** --nw-control-fs-* step (12–16px) */
  fontSize: CodeFontSize;
  wordWrap: boolean;
  whitespace: boolean;
  closeBrackets: boolean;
  autoSave: boolean;
  /** Indentation for files that do not show one yet */
  defaultIndent: 2 | 4;
}

export const defaultCodeEditorSettings: CodeEditorSettings = {
  fontSize: 'sm',
  wordWrap: false,
  whitespace: false,
  closeBrackets: true,
  autoSave: false,
  defaultIndent: 2,
};

/* ---- languages ------------------------------------------------------------------- */

/** Languages for fenced code in Markdown */
const fencedLanguages = [
  LanguageDescription.of({ name: 'TypeScript', alias: ['ts', 'tsx', 'typescript'], support: javascript({ typescript: true, jsx: true }) }),
  LanguageDescription.of({ name: 'JavaScript', alias: ['js', 'jsx', 'javascript'], support: javascript({ jsx: true }) }),
  LanguageDescription.of({ name: 'CSS', alias: ['css'], support: css() }),
  LanguageDescription.of({ name: 'JSON', alias: ['json'], support: json() }),
  LanguageDescription.of({ name: 'HTML', alias: ['html'], support: html() }),
];

function languageSupport(language: CodeLanguage): Extension {
  switch (language) {
    case 'tsx':
      return javascript({ typescript: true, jsx: true });
    case 'ts':
      return javascript({ typescript: true });
    case 'jsx':
      return javascript({ jsx: true });
    case 'js':
      return javascript();
    case 'css':
      return css();
    case 'json':
      return json();
    case 'markdown':
      return markdown({ codeLanguages: fencedLanguages });
    case 'html':
      return html();
    case 'text':
      return [];
  }
}

/** The path of the file a state belongs to (the linter and the accessible name read it). */
export const filePath = Facet.define<string, string>({ combine: (values) => values[0] ?? '' });

/* ---- compartments (shared by every state, reconfigured on change) ----------------- */

const languageSlot = new Compartment();
const indentSlot = new Compartment();
const wrapSlot = new Compartment();
const whitespaceSlot = new Compartment();
const bracketSlot = new Compartment();

const languageExtensions = (path: string): Extension => [
  filePath.of(path),
  languageSupport(languageOf(path)),
  EditorView.contentAttributes.of({ 'aria-label': `${path} 코드` }),
];
const indentExtensions = (size: 2 | 4): Extension => [indentUnit.of(' '.repeat(size)), EditorState.tabSize.of(size)];
const wrapExtensions = (on: boolean): Extension => (on ? EditorView.lineWrapping : []);
const whitespaceExtensions = (on: boolean): Extension => (on ? highlightWhitespace() : []);
const bracketExtensions = (on: boolean): Extension => (on ? [closeBrackets(), keymap.of(closeBracketsKeymap)] : []);

/** Effects that bring a stored state up to the current settings, path and indentation. */
export function reconfigure(path: string, indent: 2 | 4, settings: CodeEditorSettings) {
  return [
    languageSlot.reconfigure(languageExtensions(path)),
    indentSlot.reconfigure(indentExtensions(indent)),
    wrapSlot.reconfigure(wrapExtensions(settings.wordWrap)),
    whitespaceSlot.reconfigure(whitespaceExtensions(settings.whitespace)),
    bracketSlot.reconfigure(bracketExtensions(settings.closeBrackets)),
  ];
}

/* ---- lint (same checks as the Problems panel) ------------------------------------ */

const problemsLinter = linter(
  (view): Diagnostic[] =>
    checkFile(view.state.facet(filePath), view.state.doc.toString()).map((problem) => ({
      from: Math.min(problem.from, view.state.doc.length),
      to: Math.min(Math.max(problem.to, problem.from), view.state.doc.length),
      severity: problem.severity,
      message: problem.message,
      source: problem.code,
    })),
  { delay: 350 },
);

/* ---- theme ----------------------------------------------------------------------- */

const mix = (token: string, percent: number) => `color-mix(in srgb, var(${token}) ${percent}%, transparent)`;

export const codeEditorTheme = EditorView.theme({
  '&': {
    height: '100%',
    color: 'var(--nw-ink)',
    backgroundColor: 'var(--nw-card)',
    fontSize: 'var(--_code-fs)',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: 'var(--nw-font-mono)',
    lineHeight: '1.65',
    overscrollBehavior: 'contain',
  },
  '.cm-content': {
    padding: '8px 0 40px',
    caretColor: 'var(--nw-selected)',
  },
  '.cm-line': { padding: '0 24px 0 6px' },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: 'var(--nw-selected)',
    borderLeftWidth: 'var(--nw-indicator-width)',
  },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: mix('--nw-selected', 24),
  },
  '.cm-selectionBackground': { backgroundColor: mix('--nw-selected', 14) },
  '.cm-activeLine': { backgroundColor: 'var(--nw-selected-soft)' },
  '.cm-gutters': {
    backgroundColor: 'var(--nw-card)',
    color: 'var(--nw-ink-subtle)',
    border: 'none',
  },
  '.cm-lineNumbers .cm-gutterElement': {
    minWidth: '3ch',
    padding: '0 10px 0 16px',
    fontVariantNumeric: 'tabular-nums',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'transparent',
    color: 'var(--nw-selected-strong)',
    boxShadow: 'inset var(--nw-indicator-width) 0 0 var(--nw-selected)',
  },
  '.cm-foldGutter .cm-gutterElement': {
    display: 'grid',
    placeItems: 'center',
    width: '16px',
    color: 'var(--nw-ink-subtle)',
    cursor: 'pointer',
  },
  '.cm-foldPlaceholder': {
    margin: '0 2px',
    padding: '0 6px',
    border: 'var(--nw-border-width) solid var(--nw-line)',
    borderRadius: 'var(--nw-radius-mark)',
    backgroundColor: 'var(--nw-elevated)',
    color: 'var(--nw-ink-muted)',
  },
  '&.cm-focused .cm-matchingBracket, .cm-matchingBracket': {
    backgroundColor: mix('--nw-selected', 16),
    outline: `var(--nw-border-width) solid ${mix('--nw-selected', 55)}`,
    color: 'inherit',
  },
  '&.cm-focused .cm-nonmatchingBracket, .cm-nonmatchingBracket': {
    backgroundColor: mix('--nw-error', 14),
    color: 'var(--nw-error-strong)',
  },
  '.cm-searchMatch': {
    backgroundColor: mix('--nw-selected', 14),
    outline: `var(--nw-border-width) solid ${mix('--nw-selected', 45)}`,
  },
  '.cm-searchMatch.cm-searchMatch-selected': { backgroundColor: mix('--nw-selected', 38) },
  '.cm-selectionMatch': { backgroundColor: mix('--nw-selected', 12) },
  '.cm-specialChar': { color: 'var(--nw-error-strong)' },
  '.cm-highlightSpace': {
    backgroundImage: 'radial-gradient(circle at 50% 55%, var(--nw-ink-subtle) 12%, transparent 14%)',
  },
  '.cm-placeholder': { color: 'var(--nw-ink-subtle)' },

  /* panels (the find widget is a React panel on top) */
  '.cm-panels': { backgroundColor: 'var(--nw-card)', color: 'var(--nw-ink)' },
  '.cm-panels.cm-panels-top': { borderBottom: 'var(--nw-divider-width) solid var(--nw-divider-color)' },
  '.cm-panels.cm-panels-bottom': { borderTop: 'var(--nw-divider-width) solid var(--nw-divider-color)' },

  /* tooltips: autocomplete and lint */
  '.cm-tooltip': {
    border: 'var(--nw-border-width) solid var(--nw-line)',
    borderRadius: 'var(--nw-radius-popup)',
    backgroundColor: 'var(--nw-popup-fill)',
    color: 'var(--nw-ink)',
    boxShadow: 'var(--nw-depth-popup)',
    overflow: 'hidden',
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul': {
    padding: '4px',
    fontFamily: 'var(--nw-font-mono)',
    fontSize: 'var(--_code-fs)',
    maxHeight: '16em',
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li': {
    padding: '2px 8px',
    borderRadius: 'var(--nw-radius-item)',
    lineHeight: '1.6',
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]': {
    backgroundColor: 'var(--nw-selected-soft)',
    color: 'var(--nw-selected-strong)',
  },
  '.cm-completionIcon': { color: 'var(--nw-ink-muted)', opacity: '1', width: '1.4em' },
  '.cm-completionLabel': { color: 'inherit' },
  '.cm-completionMatchedText': {
    textDecoration: 'none',
    fontWeight: 'var(--nw-weight-strong)',
    color: 'var(--nw-selected-strong)',
  },
  '.cm-completionDetail': { marginLeft: '1em', color: 'var(--nw-ink-muted)', fontStyle: 'normal' },
  '.cm-completionInfo': {
    padding: '8px 10px',
    border: 'var(--nw-border-width) solid var(--nw-line)',
    borderRadius: 'var(--nw-radius-popup)',
    backgroundColor: 'var(--nw-popup-fill)',
    fontFamily: 'var(--nw-font-sans)',
    fontSize: 'var(--nw-text-xs)',
  },
  '.cm-tooltip.cm-tooltip-lint': { padding: '4px' },
  '.cm-diagnostic': {
    padding: '6px 10px',
    borderLeft: 'var(--nw-indicator-width) solid var(--nw-line-strong)',
    borderRadius: 'var(--nw-radius-mark)',
    fontFamily: 'var(--nw-font-sans)',
    fontSize: 'var(--nw-text-xs)',
  },
  '.cm-diagnostic-error': { borderLeftColor: 'var(--nw-error)' },
  '.cm-diagnostic-warning': { borderLeftColor: 'var(--nw-warning)' },
  '.cm-diagnostic-info': { borderLeftColor: 'var(--nw-info)' },
  '.cm-diagnosticSource': { color: 'var(--nw-ink-muted)', opacity: '1' },
  '.cm-lintRange': {
    backgroundImage: 'none',
    paddingBottom: '0',
    textDecorationLine: 'underline',
    textDecorationStyle: 'wavy',
    textDecorationSkipInk: 'none',
    textUnderlineOffset: '3px',
  },
  '.cm-lintRange-error': { textDecorationColor: 'var(--nw-error)' },
  '.cm-lintRange-warning': { textDecorationColor: 'var(--nw-warning)' },
  '.cm-lintRange-info': { textDecorationColor: 'var(--nw-info)' },
  '.cm-lintRange-active': { backgroundColor: mix('--nw-selected', 12) },
});

/**
 * Syntax colors. `--_syn-*` are mixes of the categorical tokens with ink, declared in
 * code-editor.css so they stay readable in every style theme.
 */
export const codeHighlightStyle = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword, t.modifier, t.self], color: 'var(--_syn-keyword)', fontWeight: '600' },
  { tag: [t.string, t.special(t.string), t.character, t.attributeValue, t.regexp, t.monospace], color: 'var(--_syn-string)' },
  { tag: [t.number, t.bool, t.null, t.atom, t.unit, t.color, t.escape], color: 'var(--_syn-number)' },
  { tag: [t.typeName, t.className, t.namespace, t.standard(t.typeName), t.labelName], color: 'var(--_syn-type)' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: 'var(--_syn-function)' },
  { tag: [t.propertyName, t.attributeName], color: 'var(--_syn-property)' },
  { tag: [t.tagName, t.special(t.variableName)], color: 'var(--_syn-tag)' },
  { tag: [t.variableName, t.definition(t.variableName)], color: 'var(--nw-ink)' },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment, t.quote], color: 'var(--nw-ink-muted)', fontStyle: 'italic' },
  { tag: [t.operator, t.punctuation, t.separator, t.bracket, t.angleBracket, t.derefOperator], color: 'var(--nw-ink-muted)' },
  { tag: [t.meta, t.documentMeta, t.processingInstruction, t.contentSeparator], color: 'var(--nw-ink-muted)' },
  { tag: t.heading, color: 'var(--_syn-keyword)', fontWeight: '700' },
  { tag: [t.link, t.url], color: 'var(--_syn-string)', textDecoration: 'underline' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strong, fontWeight: '700' },
  { tag: t.strikethrough, textDecoration: 'line-through' },
  { tag: t.invalid, color: 'var(--nw-error-strong)' },
]);

/* ---- state ----------------------------------------------------------------------- */

export interface CodeEditorHooks {
  onUpdate: (update: ViewUpdate) => void;
  createFindPanel: (view: EditorView) => Panel;
  /** Ctrl+F: open (or focus) the find widget */
  openFind: (view: EditorView) => boolean;
  /** Ctrl+H: open the find widget with the replace row */
  openReplace: (view: EditorView) => boolean;
  /** Ctrl+Alt+G: go to line (the layout's quick open in `:` mode) */
  goToLine: () => boolean;
}

export function createEditorState(
  path: string,
  doc: string,
  indent: 2 | 4,
  settings: CodeEditorSettings,
  hooks: CodeEditorHooks,
): EditorState {
  return EditorState.create({
    doc,
    extensions: [
      languageSlot.of(languageExtensions(path)),
      indentSlot.of(indentExtensions(indent)),
      wrapSlot.of(wrapExtensions(settings.wordWrap)),
      whitespaceSlot.of(whitespaceExtensions(settings.whitespace)),
      bracketSlot.of(bracketExtensions(settings.closeBrackets)),
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightSpecialChars(),
      history(),
      foldGutter({
        markerDOM: (open) => {
          const marker = document.createElement('span');
          marker.className = 'code-editor-fold';
          marker.dataset.open = open ? 'true' : 'false';
          marker.title = open ? '접기' : '펼치기';
          return marker;
        },
      }),
      drawSelection(),
      dropCursor(),
      EditorState.allowMultipleSelections.of(true),
      indentOnInput(),
      syntaxHighlighting(codeHighlightStyle),
      bracketMatching(),
      autocompletion({ icons: true }),
      rectangularSelection(),
      crosshairCursor(),
      highlightActiveLine(),
      highlightSelectionMatches(),
      search({ top: true, createPanel: hooks.createFindPanel }),
      problemsLinter,
      Prec.high(
        keymap.of([
          { key: 'Mod-f', run: hooks.openFind, scope: 'editor search-panel', preventDefault: true },
          { key: 'Mod-h', run: hooks.openReplace, scope: 'editor search-panel' },
          { key: 'Mod-Alt-g', run: hooks.goToLine },
        ]),
      ),
      keymap.of([
        ...defaultKeymap,
        ...searchKeymap,
        ...historyKeymap,
        ...foldKeymap,
        ...completionKeymap,
        ...lintKeymap,
        indentWithTab,
      ]),
      codeEditorTheme,
      EditorView.updateListener.of(hooks.onUpdate),
    ],
  });
}
