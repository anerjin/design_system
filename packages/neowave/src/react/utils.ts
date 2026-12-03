/**
 * 클래스 문자열 조립 헬퍼.
 *
 * 주의: 클래스는 반드시 리터럴 문자열이어야 한다.
 * `nw-button--${color}`처럼 조립하면 CSS에 정의된 클래스를 TSX에서 검색으로 찾을 수 없으므로,
 * 조건부 클래스는 항상 리터럴 룩업 맵(`Record<T, string>`)을 거쳐서 넣는다.
 */
export function cx(...parts: unknown[]): string {
  // `cond && 'class'`에서 cond가 ReactNode일 수 있으므로 문자열만 남긴다
  return parts.filter((part): part is string => typeof part === 'string' && part !== '').join(' ');
}

/** NEOWAVE 역할 색상 (tokens.css의 --nw-<role>) */
export type Color =
  | 'neutral'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

/** NEOWAVE 크기 스케일 (--nw-control-*) */
export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** 상태 표현용 색상 (성공/경고/오류/정보) */
export type StatusColor = 'info' | 'success' | 'warning' | 'error';
