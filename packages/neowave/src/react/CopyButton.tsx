import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { Button, type ButtonProps, type ButtonSize } from './Button';
import { Icon } from './Icon';
import { Input, Textarea } from './Input';
import { cx, type Size } from './utils';

export type CopyButtonStatus = 'idle' | 'copied' | 'failed';

/** 복사한 뒤 보이는 알림 — 버튼 글자가 '복사됨'으로 · 버튼 위 작은 말풍선 */
export type CopyButtonFeedback = 'label' | 'bubble';

const FEEDBACK: Record<CopyButtonFeedback, string> = {
  label: 'nw-copy-button--feedback-label',
  bubble: 'nw-copy-button--feedback-bubble',
};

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
   * 복사할 글 자체를 버튼에 보인다(고정폭 글꼴, 길면 …, 아이콘은 글 뒤) — 주문 번호 · 오류 ID · 쿠폰 코드.
   * 이름은 '<값> <label>'
   * @default false
   */
  showValue?: boolean;
  /**
   * 복사한 뒤 보이는 알림. bubble은 버튼 위에 `copiedLabel` 말풍선이 잠깐 뜬다 —
   * `iconOnly` · `showValue`처럼 버튼 글자가 바뀌지 않는 버튼에
   * @default 'label'
   */
  feedback?: CopyButtonFeedback;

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
 * <CopyButton value="ER-7F3A21" showValue feedback="bubble" variant="surface" size="xs" />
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
      showValue = false,
      feedback = 'label',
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
    const shown = showValue ? (typeof value === 'function' ? value() : value) : undefined;
    const name = iconOnly ? text(current) : showValue ? `${shown} ${text(label) ?? ''}`.trim() : undefined;

    return (
      <>
        <Button
          ref={ref}
          size={size}
          shape={iconOnly ? (shape ?? 'square') : shape}
          className={cx(
            'nw-copy-button',
            iconOnly && 'nw-copy-button--icon',
            showValue && 'nw-copy-button--value',
            FEEDBACK[feedback],
            className,
          )}
          data-status={status}
          aria-label={props['aria-label'] ?? name}
          onClick={handleClick}
          {...props}
        >
          {showValue && <span className="nw-copy-button__value">{shown}</span>}
          <span className="nw-copy-button__icon" aria-hidden="true">
            <Icon name="copy" size={iconSize} className="nw-copy-button__glyph" data-for="idle" />
            <Icon name="check" size={iconSize} className="nw-copy-button__glyph" data-for="copied" />
            <Icon name="circle-x" size={iconSize} className="nw-copy-button__glyph" data-for="failed" />
          </span>
          {/* 복사·복사됨은 한 칸에 겹쳐 폭을 고정한다. 드문 실패 글자는 그 자리를 대신한다 */}
          {!iconOnly && !showValue && (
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
          {feedback === 'bubble' && status === 'copied' && (
            <span className="nw-copy-button__bubble" aria-hidden="true">
              {copiedLabel}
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

export interface CopyFieldProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'id' | 'children' | 'onCopy' | 'onError' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
  > {
  /** 보여 주고 복사할 글(읽기 전용) */
  value: string;
  /** 칸의 id — 바깥 `<label htmlFor>`가 가리킨다 */
  id?: string;
  /** 보이는 라벨이 없을 때 칸 이름 */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /**
   * 여러 줄(삽입 코드 · 인증서) — Textarea로 그리고 버튼은 위에 맞춘다
   * @default false
   */
  multiline?: boolean;
  /**
   * 여러 줄일 때 줄 수
   * @default 3
   */
  rows?: number;
  /**
   * 고정폭 글꼴(키 · 코드)
   * @default multiline과 같다
   */
  mono?: boolean;
  /**
   * 칸과 버튼 크기
   * @default 'md'
   */
  size?: Size;
  /**
   * 버튼 글자(`iconOnly`면 이름)
   * @default '복사'
   */
  copyLabel?: React.ReactNode;
  /**
   * @default '복사됨'
   */
  copiedLabel?: React.ReactNode;
  /**
   * 복사하지 못해 칸의 글을 선택했을 때 알리는 문장
   * @default '글을 선택했습니다. Ctrl+C(⌘C)로 복사해 주세요.'
   */
  failedMessage?: string;
  /**
   * 버튼을 아이콘만으로(좁은 곳). 이름은 `copyLabel`
   * @default false
   */
  iconOnly?: boolean;
  /** 복사했을 때 */
  onCopy?: (text: string) => void;
  /** 복사하지 못했을 때(칸의 글은 이미 선택돼 있다) */
  onError?: (text: string) => void;
  /** 복사 방법을 바꿀 때(테스트). 기본은 `copyToClipboard` */
  copy?: (text: string) => Promise<boolean>;
}

/**
 * NEOWAVE CopyField — `nw-copy-field`
 *
 * 읽기 전용 칸 + 복사 버튼 — 공유 링크 · API 키 · 삽입 코드. 칸에 포커스가 오면 글 전체를 선택하고,
 * 복사하지 못하면 칸으로 포커스를 옮겨 글을 선택해 두어 바로 Ctrl+C로 복사할 수 있다(실패를 성공으로 알리지 않는다).
 * `id` · `aria-*`는 칸에, `className` · `style`은 바깥 줄에 붙는다.
 *
 * @example
 * ```tsx
 * <Label htmlFor="share-link">공유 링크</Label>
 * <CopyField id="share-link" value={link} size="sm" />
 * <CopyField aria-label="삽입 코드" value={embed} multiline copyLabel="코드 복사" />
 * ```
 */
export const CopyField = forwardRef<HTMLInputElement | HTMLTextAreaElement, CopyFieldProps>(
  (
    {
      value,
      id,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      'aria-describedby': ariaDescribedby,
      multiline = false,
      rows = 3,
      mono = multiline,
      size = 'md',
      copyLabel = '복사',
      copiedLabel = '복사됨',
      failedMessage = '글을 선택했습니다. Ctrl+C(⌘C)로 복사해 주세요.',
      iconOnly = false,
      onCopy,
      onError,
      copy,
      className,
      ...props
    },
    ref,
  ) => {
    const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
    const setRefs = useCallback(
      (node: HTMLInputElement | HTMLTextAreaElement | null) => {
        field.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );
    const selectAll = (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => event.currentTarget.select();
    const shared = {
      id,
      value,
      readOnly: true,
      size,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      'aria-describedby': ariaDescribedby,
      className: 'nw-copy-field__control',
      onFocus: selectAll,
    };
    return (
      <div
        className={cx('nw-copy-field', multiline && 'nw-copy-field--multiline', mono && 'nw-copy-field--mono', className)}
        {...props}
      >
        {multiline ? (
          <Textarea ref={setRefs as React.Ref<HTMLTextAreaElement>} rows={rows} {...shared} />
        ) : (
          <Input ref={setRefs as React.Ref<HTMLInputElement>} {...shared} />
        )}
        <CopyButton
          value={value}
          size={size}
          iconOnly={iconOnly}
          label={copyLabel}
          copiedLabel={copiedLabel}
          failedMessage={failedMessage}
          copy={copy}
          onCopy={onCopy}
          onError={(text) => {
            field.current?.focus();
            field.current?.select();
            onError?.(text);
          }}
        />
      </div>
    );
  },
);

CopyField.displayName = 'CopyField';

export default CopyButton;
