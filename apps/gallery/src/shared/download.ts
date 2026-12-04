/**
 * File downloads and CSV for gallery demos. Pure apart from `downloadFile`, which touches the DOM.
 */

/** Saves `content` as a file through a temporary link. The object URL is released after the click. */
export function downloadFile(name: string, content: BlobPart | BlobPart[], type = 'text/plain;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob(Array.isArray(content) ? content : [content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers start the download asynchronously; revoking at once can cancel it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * One CSV cell. Numbers and booleans are written as they are. Text is quoted when it holds a quote,
 * comma or line break, and text a spreadsheet would run as a formula (starting with = + - @ tab or CR)
 * gets a leading apostrophe — CSV formula injection.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Rows (first row usually the header) → CSV text with CRLF line ends. */
export function toCsv(rows: readonly (readonly unknown[])[]): string {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

/** Downloads rows as a UTF-8 CSV with a BOM, so Excel reads Korean correctly. */
export function downloadCsv(name: string, rows: readonly (readonly unknown[])[]): void {
  downloadFile(name.endsWith('.csv') ? name : `${name}.csv`, ['﻿', toCsv(rows)], 'text/csv;charset=utf-8');
}
