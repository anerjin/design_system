/**
 * Numbers, money and sizes in gallery demos, formatted the same on every screen (ko-KR).
 */

const NUMBER = new Intl.NumberFormat('ko-KR');
const WON = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 });
const COMPACT = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 });

/** "12,345" */
export const formatNumber = (value: number): string => NUMBER.format(value);

/** "₩12,000" — always the symbol in front, no decimals. */
export const won = (value: number): string => WON.format(Math.round(value));

/** "1.2만", "3.4억" */
export const compactNumber = (value: number): string => COMPACT.format(value);

/** "+4.3%" / "−1.2%" / "±0%" with a real minus sign, for change indicators. */
export function signedPercent(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits));
  if (rounded === 0) return '±0%';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded).toFixed(digits)}%`;
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

/** Binary file sizes: "532 KB", "4.2 MB", "1 GB" (one decimal below 10). */
export function fileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const shown = unit === 0 || value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${shown} ${SIZE_UNITS[unit]}`;
}
