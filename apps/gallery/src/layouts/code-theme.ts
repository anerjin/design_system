/**
 * CodeMirror 6 look shared by the code editor and the API client: colors, gutters, popups, syntax colors, fold marks.
 * Put the class `code-theme` on an ancestor (code-theme.css declares the syntax colors there) and set `--_code-fs`.
 *
 * Only CSS custom properties: nothing reads a color in JS, so light/dark (`data-nw-mode`) and the style themes
 * (`data-nw-theme`) recolor the editor on their own.
 */
import './code-theme.css';
import { EditorView } from '@codemirror/view';
import { HighlightStyle, foldGutter, syntaxHighlighting } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { tags as t } from '@lezer/highlight';

const mix = (token: string, percent: number) => `color-mix(in srgb, var(${token}) ${percent}%, transparent)`;

const editorTheme = EditorView.theme({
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
 * code-theme.css so they stay readable in every style theme.
 */
const highlightStyle = HighlightStyle.define([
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

export const codeTheme: Extension = [editorTheme, syntaxHighlighting(highlightStyle)];

export const codeFoldGutter = (): Extension =>
  foldGutter({
    markerDOM: (open) => {
      const marker = document.createElement('span');
      marker.className = 'code-theme-fold';
      marker.dataset.open = open ? 'true' : 'false';
      marker.title = open ? '접기' : '펼치기';
      return marker;
    },
  });
