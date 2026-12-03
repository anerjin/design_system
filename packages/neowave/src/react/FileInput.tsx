import React, { forwardRef } from 'react';
import { cx, type Size } from './utils';
import type { FieldColor } from './Input';

const COLOR: Record<FieldColor, string> = {
  neutral: 'nw-file-input--neutral',
  primary: 'nw-file-input--primary',
  secondary: 'nw-file-input--secondary',
  accent: 'nw-file-input--accent',
  info: 'nw-file-input--info',
  success: 'nw-file-input--success',
  warning: 'nw-file-input--warning',
  error: 'nw-file-input--error',
  ghost: 'nw-file-input--ghost',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-file-input--xs',
  sm: 'nw-file-input--sm',
  md: 'nw-file-input--md',
  lg: 'nw-file-input--lg',
  xl: 'nw-file-input--xl',
};

export interface FileInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** 색상. 검증 결과 표시에도 쓴다 */
  color?: FieldColor;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;
}

/**
 * NEOWAVE FileInput — `nw-file-input`
 *
 * 네이티브 `<input type="file">`다. 파일 선택 버튼(`::file-selector-button`)이 필드 안쪽 왼쪽에 붙는다.
 *
 * @example
 * ```tsx
 * <FileInput accept="image/*" />
 * <FileInput color="primary" multiple />
 * ```
 */
export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(({
  color,
  size = 'md',
  className,
  ...props
}, ref) => (
  <input
    ref={ref}
    type="file"
    className={cx('nw-file-input', color && COLOR[color], SIZE[size], className)}
    {...props}
  />
));

FileInput.displayName = 'FileInput';

export default FileInput;
