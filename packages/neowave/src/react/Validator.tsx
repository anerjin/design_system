import React, { forwardRef } from 'react';
import { cx } from './utils';

export interface ValidatorProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 검증에 실패했을 때 보여줄 안내.
   * 브라우저 기본 검증(`required`, `type="email"`, `pattern` 등)이 통과하면 숨겨진다.
   */
  hint?: React.ReactNode;

  /**
   * 안내 문구가 들어갈 자리를 미리 비워 둬 레이아웃이 흔들리지 않게 한다.
   *
   * 안내는 기본이 `visibility: hidden`이라 보이지 않아도 자리를 차지한다.
   * 끄면 자리까지 없애고, 오류일 때만 나타나게 한다.
   *
   * @default true
   */
  reserveSpace?: boolean;

  /** 검증할 입력 요소. 안쪽 어디에 있어도 된다 */
  children: React.ReactNode;
}

/**
 * NEOWAVE Validator — `nw-validator`
 *
 * 브라우저 기본 폼 검증(HTML5)에 기대는 컴포넌트다. 별도 상태가 없다.
 * 사용자가 값을 바꾼 뒤(`:user-invalid` / `:user-valid`) 안쪽 입력의 테두리가
 * 오류·성공 색으로 바뀌고 안내가 나타난다. 입력에 따로 클래스를 붙일 필요는 없다.
 *
 * @example
 * ```tsx
 * <Validator hint="올바른 이메일을 입력하세요">
 *   <Input type="email" required placeholder="me@example.com" />
 * </Validator>
 * ```
 */
export const Validator = forwardRef<HTMLDivElement, ValidatorProps>(({
  hint,
  reserveSpace = true,
  className,
  children,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-validator', className)} {...props}>
    {children}
    {hint && (
      <p className={cx('nw-validator__hint', !reserveSpace && 'nw-validator__hint--collapse')}>{hint}</p>
    )}
  </div>
));

Validator.displayName = 'Validator';

export default Validator;
