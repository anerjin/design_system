/**
 * Form rules shared by every gallery screen, so the same input is accepted or rejected everywhere.
 */

/** Something@domain.tld with a 2+ letter tld, no spaces. `a@b.c` is rejected on every screen. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (value: string): boolean => EMAIL_PATTERN.test(value.trim());

/** The message for an email field, or '' when it is valid. */
export function emailError(value: string): string {
  if (!value.trim()) return '이메일을 입력해 주세요.';
  return isEmail(value) ? '' : '이메일 형식을 확인해 주세요. 예: name@company.com';
}

export const PASSWORD_MIN_LENGTH = 8;

/** The checklist a new password is scored against, in display order. */
export const PASSWORD_RULES = [
  { id: 'length', label: `${PASSWORD_MIN_LENGTH}자 이상`, test: (value: string) => value.length >= PASSWORD_MIN_LENGTH },
  { id: 'letter', label: '영문 포함', test: (value: string) => /[a-z]/i.test(value) },
  { id: 'number', label: '숫자 포함', test: (value: string) => /\d/.test(value) },
  { id: 'symbol', label: '특수문자 포함', test: (value: string) => /[^a-z0-9\s]/i.test(value) },
] as const;

export type PasswordScore = 0 | 1 | 2 | 3 | 4;

/** How many rules the password passes; 0 while it is empty. */
export function passwordScore(value: string): PasswordScore {
  if (!value) return 0;
  return PASSWORD_RULES.filter((rule) => rule.test(value)).length as PasswordScore;
}

/** Label and status color per score (index = score). Pair the color with the label, never alone. */
export const PASSWORD_STRENGTH = [
  { label: '입력 전', color: undefined },
  { label: '약함', color: 'error' },
  { label: '보통', color: 'warning' },
  { label: '좋음', color: 'info' },
  { label: '강함', color: 'success' },
] as const;
