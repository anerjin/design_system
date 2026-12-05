import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Button, type ButtonProps, type ButtonSize } from './Button';
import { Icon } from './Icon';
import { cx } from './utils';

export type CopyButtonStatus = 'idle' | 'copied' | 'failed';

/** 버튼 크기별 아이콘 크기 */
const ICON_SIZE: Record<ButtonSize, number> = {
  xs: 14,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
};

/**
 * 텍스트를 클립보드에 복사하고, 정말 복사됐는지 돌려준다(실패를 성공으로 알리지 않는다).
 * 비동기 Clipboard API를 먼저 쓰고, 없거나 막힌 곳(LAN의 http 주소처럼 보안 컨텍스트가 아닌 곳)에서는
 * 숨긴 textarea + `execCommand('copy')`로 한 번 더 시도한다.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 아래의 예전 방식으로
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    const active = document.activeElement as HTMLElement | null;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    active?.focus?.({ preventScroll: true });
    return ok;
  } catch {
    return false;
  }
}

export interface CopyButtonProps
  extends Omit<
    ButtonProps,
    'as' | 'children' | 'value' | 'label' | 'onCopy' | 'onError' | 'pressed' | 'loading' | 'leftIcon' | 'rightIcon'
  > {
  /** 복사할 글. 누를 때 정해지는 값이면 함수로 */
  value: string | (() => string);

  /**
   * 버튼 글자. `iconOnly`면 접근 가능한 이름(aria-label)이 된다 — 그때는 문자열로 준다
   * @default '복사'
   */
  label?: React.ReactNode;

  /**
   * 복사된 뒤 잠깐 보이는 글자(스크린리더에도 알린다)
   * @default '복사됨'
   */
  copiedLabel?: React.ReactNode;

  /**
   * 복사하지 못했을 때 버튼 글자 — 다시 누르면 다시 시도한다
   * @default '다시 시도'
   */
  failedLabel?: React.ReactNode;

  /**
   * 복사하지 못했을 때 스크린리더에 알리는 문장
   * @default '복사하지 못했습니다. 직접 선택해 복사해 주세요.'
   */
  failedMessage?: string;

  /** 아이콘만(정사각형). 이름은 `label`이 aria-label로 */
  iconOnly?: boolean;

  /**
   * '복사됨'에서 처음으로 돌아가는 시간(ms)
   * @default 2000
   */
  resetAfter?: number;

  /** 복사했을 때 */
  onCopy?: (text: string) => void;

  /** 복사하지 못했을 때 */
  onError?: (text: string) => void;

  /** 복사 방법을 바꿀 때(테스트, 앱 고유의 클립보드). 기본은 `copyToClipboard` */
  copy?: (text: string) => Promise<boolean>;
}

const text = (node: React.ReactNode) => (typeof node === 'string' || typeof node === 'number' ? String(node) : undefined);

/**
 * NEOWAVE CopyButton — `nw-copy-button`
 *
 * 누르면 글을 클립보드에 복사하고, 아이콘이 체크로 튀며 글자가 '복사됨'으로 바뀌었다가 돌아온다.
 * 복사·복사됨은 같은 칸에 겹쳐 두어 버튼 폭이 흔들리지 않는다(드문 실패 글자는 그 자리를 대신한다).
 * 결과는 버튼 옆 숨은 `role="status"`로 알린다. 실패를 성공으로 알리지 않는다.
 *
 * @example
 * ```tsx
 * <CopyButton value={apiKey} size="sm" variant="surface" />
 * <CopyButton value={() => editor.getValue()} iconOnly label="코드 복사" variant="ghost" size="xs" />
 * ```
 */
export const CopyButton = forwardRef<HTMLElement, CopyButtonProps>(
  (
    {
      value,
      label = '복사',
      copiedLabel = '복사됨',
      failedLabel = '다시 시도',
      failedMessage = '복사하지 못했습니다. 직접 선택해 복사해 주세요.',
      iconOnly = false,
      resetAfter = 2000,
      onCopy,
      onError,
      copy = copyToClipboard,
      size = 'md',
      shape,
      className,
      onClick,
      ...props
    },
    ref,
  ) => {
    const [status, setStatus] = useState<CopyButtonStatus>('idle');
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const handleClick = async (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event);
      if (event.defaultPrevented) return;
      const content = typeof value === 'function' ? value() : value;
      window.clearTimeout(timer.current);
      const ok = await copy(content);
      setStatus(ok ? 'copied' : 'failed');
      if (ok) {
        onCopy?.(content);
        timer.current = window.setTimeout(() => setStatus('idle'), resetAfter);
      } else {
        onError?.(content);
      }
    };

    const current = status === 'copied' ? copiedLabel : status === 'failed' ? failedLabel : label;
    const iconSize = ICON_SIZE[size];

    return (
      <>
        <Button
          ref={ref}
          size={size}
          shape={iconOnly ? (shape ?? 'square') : shape}
          className={cx('nw-copy-button', iconOnly && 'nw-copy-button--icon', className)}
          data-status={status}
          aria-label={props['aria-label'] ?? (iconOnly ? text(current) : undefined)}
          onClick={handleClick}
          {...props}
        >
          <span className="nw-copy-button__icon" aria-hidden="true">
            <Icon name="copy" size={iconSize} className="nw-copy-button__glyph" data-for="idle" />
            <Icon name="check" size={iconSize} className="nw-copy-button__glyph" data-for="copied" />
            <Icon name="circle-x" size={iconSize} className="nw-copy-button__glyph" data-for="failed" />
          </span>
          {/* 복사·복사됨은 한 칸에 겹쳐 폭을 고정한다. 드문 실패 글자는 그 자리를 대신한다 */}
          {!iconOnly && (
            <span className="nw-copy-button__labels">
              {status === 'failed' ? (
                <span className="nw-copy-button__label" data-for="failed">
                  {failedLabel}
                </span>
              ) : (
                <>
                  <span className="nw-copy-button__label" data-for="idle">
                    {label}
                  </span>
                  <span className="nw-copy-button__label" data-for="copied">
                    {copiedLabel}
                  </span>
                </>
              )}
            </span>
          )}
        </Button>
        <span className="nw-sr-only" role="status">
          {status === 'copied' ? text(copiedLabel) : status === 'failed' ? failedMessage : ''}
        </span>
      </>
    );
  },
);

CopyButton.displayName = 'CopyButton';

export default CopyButton;
