/**
 * Numbers, money and sizes in gallery demos, formatted the same on every screen (ko-KR).
 */

const NUMBER = new Intl.NumberFormat('ko-KR');
const WON = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 });
const COMPACT = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 });

/** "12,345". Pass Intl options for digits or percent (`{ maximumFractionDigits: 1 }`). */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return options ? new Intl.NumberFormat('ko-KR', options).format(value) : NUMBER.format(value);
}

/** "₩12,000" — always the symbol in front, no decimals. */
export const won = (value: number): string => WON.format(Math.round(value));

/** "1.2만", "3.4억" */
export const compactNumber = (value: number): string => COMPACT.format(value);

/**
 * A change with its sign: "+4.3%p", "−1.2분", "±0.0%" — a real minus sign, and the same digits at zero.
 * `unit` follows the number ("%", "%p", "분" …).
 */
export function signedNumber(value: number, { digits = 1, unit = '' }: { digits?: number; unit?: string } = {}): string {
  const rounded = Number(value.toFixed(digits));
  const body = `${formatNumber(Math.abs(rounded), { minimumFractionDigits: digits, maximumFractionDigits: digits })}${unit}`;
  if (rounded === 0) return `±${body}`;
  return `${rounded > 0 ? '+' : '−'}${body}`;
}

/** "+4.3%" / "−1.2%" / "±0.0%" — signedNumber with a percent unit. */
export const signedPercent = (value: number, digits = 1): string => signedNumber(value, { digits, unit: '%' });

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
