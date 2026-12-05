/**
 * Markdown-style formatting in a plain textarea — the composer toolbars (team chat, board editor) and their
 * Ctrl+B / Ctrl+K shortcuts. Pure: each function takes the text and the selection and returns the new text
 * and the range to select, so the caller sets the value and then `setSelectionRange(from, to)`.
 */

export type TextFormat = 'bold' | 'italic' | 'strike' | 'code' | 'link' | 'heading' | 'list' | 'quote';

export interface TextEdit {
  text: string;
  /** selection to restore after the edit */
  from: number;
  to: number;
}

const WRAP: Record<'bold' | 'italic' | 'strike' | 'code', string> = { bold: '**', italic: '_', strike: '~', code: '`' };
const PREFIX: Record<'heading' | 'list' | 'quote', string> = { heading: '## ', list: '- ', quote: '> ' };

/**
 * Wraps the selection (`**굵게**`, `_기울임_`, `~취소~`, `` `코드` ``), turns it into a link with `https://`
 * selected, or prefixes every selected line (`## `, `- `, `> `) — and takes the prefix off again when every
 * line already has it. With nothing selected a placeholder word is wrapped and selected.
 */
export function applyTextFormat(text: string, start: number, end: number, kind: TextFormat): TextEdit {
  const selected = text.slice(start, end);
  if (kind === 'link') {
    const label = selected || '링크 텍스트';
    const url = 'https://';
    const from = start + label.length + 3;
    return { text: `${text.slice(0, start)}[${label}](${url})${text.slice(end)}`, from, to: from + url.length };
  }
  if (kind === 'heading' || kind === 'list' || kind === 'quote') {
    const prefix = PREFIX[kind];
    const lineStart = text.lastIndexOf('\n', start - 1) + 1;
    // a selection that ends right after a line break does not take in the next line
    const tail = end > start && text[end - 1] === '\n' ? end - 1 : end;
    const found = text.indexOf('\n', tail);
    const lineEnd = found < 0 ? text.length : found;
    const lines = text.slice(lineStart, lineEnd).split('\n');
    const bare = (line: string) => (kind === 'heading' ? line.replace(/^#{1,6} /, '') : line);
    const on = lines.every((line) => line.startsWith(prefix));
    const block = lines.map((line) => (on ? line.slice(prefix.length) : `${prefix}${bare(line)}`)).join('\n');
    const next = text.slice(0, lineStart) + block + text.slice(lineEnd);
    const blockEnd = lineStart + block.length;
    // nothing selected: caret at the end of the line; a selection: keep the changed lines selected
    return start === end ? { text: next, from: blockEnd, to: blockEnd } : { text: next, from: lineStart, to: blockEnd };
  }
  const mark = WRAP[kind];
  const inner = selected || (kind === 'code' ? '코드' : '텍스트');
  const from = start + mark.length;
  return { text: `${text.slice(0, start)}${mark}${inner}${mark}${text.slice(end)}`, from, to: from + inner.length };
}

/**
 * Puts a one-line block (an image `![설명](attachment:id)`, a divider) at `at` on its own paragraph — a blank
 * line before and after unless one is already there. Returns the caret after the block.
 */
export function insertTextBlock(text: string, at: number, snippet: string): { text: string; caret: number } {
  const before = text.slice(0, at);
  const after = text.slice(at);
  const lead = !before ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const trail = !after ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const inserted = `${lead}${snippet}${trail}`;
  return { text: before + inserted + after, caret: before.length + inserted.length };
}
