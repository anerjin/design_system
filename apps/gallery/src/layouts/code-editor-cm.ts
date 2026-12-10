/** CodeMirror 6 setup for the code editor layout. Colors, gutters and popups: code-theme.ts (shared with the API client). */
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
  LanguageDescription,
  bracketMatching,
  foldKeymap,
  indentOnInput,
  indentUnit,
} from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search';
import { linter, lintKeymap, type Diagnostic } from '@codemirror/lint';
import { javascript } from '@codemirror/lang-javascript';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { html } from '@codemirror/lang-html';
import { checkFile, languageOf, type CodeLanguage } from './code-editor-model';
import { codeFoldGutter, codeTheme } from './code-theme';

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
      codeFoldGutter(),
      drawSelection(),
      dropCursor(),
      EditorState.allowMultipleSelections.of(true),
      indentOnInput(),
      codeTheme,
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
      EditorView.updateListener.of(hooks.onUpdate),
    ],
  });
}
