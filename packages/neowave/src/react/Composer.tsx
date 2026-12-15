import React, { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { Button } from './Button';
import { Dropdown, type DropdownItem } from './Dropdown';
import { Icon } from './Icon';
import { Kbd, KbdGroup } from './Kbd';
import { cx } from './utils';

/** stacked: 글 칸 아래 도구 막대 · inline: 글 칸 오른쪽에 도구와 보내기 (한 줄 댓글) */
export type ComposerLayout = 'stacked' | 'inline';
/** enter: Enter 보내기 · Shift+Enter 줄바꿈 / mod-enter: Ctrl(⌘)+Enter 보내기 · Enter 줄바꿈 (긴 댓글) */
export type ComposerSubmitKey = 'enter' | 'mod-enter';

const HINT: Record<ComposerSubmitKey, string> = {
  enter: 'Enter로 보내고 Shift+Enter로 줄을 바꿉니다.',
  'mod-enter': 'Ctrl+Enter(Mac은 ⌘+Enter)로 보내고 Enter로 줄을 바꿉니다.',
};

export interface ComposerProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue' | 'onSubmit'> {
  /** 글 (제어). 없으면 defaultValue로 비제어 — 비제어는 보낸 뒤 스스로 비운다 */
  value?: string;
  /** 처음 글 (비제어) */
  defaultValue?: string;
  /** Enter(Shift·한글 조합 중 제외)나 보내기 버튼으로 보낼 때. 앞뒤 공백을 뺀 글이 온다 */
  onSubmit?: (text: string) => void;
  /** 아래 막대 왼쪽 — 파일 첨부·이모지·모델 선택 같은 도구 버튼 */
  tools?: React.ReactNode;
  /** 글과 아래 막대 사이 — 보낼 첨부 파일 목록 같은 것 */
  attachments?: React.ReactNode;
  /**
   * 보낼 수 있는가. 글이 비어도 첨부가 있으면 true로 준다
   * @default 글에 공백이 아닌 글자가 있으면 true
   */
  canSubmit?: boolean;
  /**
   * 답변을 쓰는 중·보내는 중. Enter로 보내지 않고, `onStop`이 있으면 보내기 버튼이 중지 버튼이 되고 Esc로도 멈춘다
   * @default false
   */
  busy?: boolean;
  /** busy일 때 중지 버튼·Esc */
  onStop?: () => void;
  /**
   * 글이 자라는 최대 줄 수. 넘으면 안에서 스크롤한다. 최소 줄 수는 `rows`
   * @default 6
   */
  maxRows?: number;
  /** 보내기 버튼 이름 @default '보내기' */
  submitLabel?: string;
  /** 중지 버튼 이름 @default '중지' */
  stopLabel?: string;
  /**
   * 보내기 버튼에 아이콘 대신 이름(submitLabel·stopLabel)을 글자로 보인다 — '댓글 등록', '게시'
   * @default false
   */
  showSubmitLabel?: boolean;
  /**
   * 보내기 버튼 옆 ▾ 메뉴 — '보내고 해결로 바꾸기', '나중에 보내기'처럼 다른 보내기. 항목의 `onClick`에서 보낸다.
   * 보낼 수 없거나 busy면 메뉴도 비활성. `showSubmitLabel`과 함께 쓴다
   */
  submitMenu?: DropdownItem[];
  /** 메뉴 버튼 이름 @default '다르게 보내기' */
  submitMenuLabel?: string;
  /**
   * 보내는 키. 'mod-enter'면 Ctrl(⌘)+Enter로 보내고 Enter는 줄을 바꾼다. 보내기 버튼 툴팁에도 '(Ctrl+Enter)'가 붙는다
   * @default 'enter'
   */
  submitKey?: ComposerSubmitKey;
  /**
   * 배치. 'inline'은 도구·보내기 버튼을 글 칸 오른쪽 한 줄에 둔다(첨부는 글 칸 위)
   * @default 'stacked'
   */
  layout?: ComposerLayout;
  /**
   * 화면 낭독기에만 들리는 키 안내(`aria-describedby`로 필드에 붙는다). false면 붙이지 않는다
   * @default submitKey에 맞는 안내 (+ onStop이 있으면 Esc 안내)
   */
  hint?: string | false;
  /**
   * 막대의 보내기 버튼 옆에 키 안내를 보인다(Kbd — 'Enter 보내기 · Shift+Enter 줄바꿈', mod-enter면 'Ctrl+Enter 보내기').
   * 화면 낭독기는 `hint`로 이미 듣으므로 숨긴다. 막대가 좁으면 …로 줄어든다
   * @default false
   */
  showHint?: boolean;
  /** 루트(테두리 상자)에 붙는 클래스. `style`도 루트에, 나머지 속성(`id`·`name`·`aria-*`·`placeholder`)과 ref는 안쪽 `<textarea>`에 붙는다 */
  className?: string;
}

/** Enter가 한글 조합을 끝내는 중이면 true — 이때 보내지 않는다 */
const composing = (event: React.KeyboardEvent) => event.nativeEvent.isComposing || event.keyCode === 229;

/**
 * NEOWAVE Composer — `nw-composer`
 *
 * 채팅·문의 답변·AI 프롬프트의 입력 상자. 테두리 상자 안에 글 칸이 있고, 그 아래 막대 왼쪽에 도구(`tools`),
 * 오른쪽에 둥근 보내기 버튼이 있다. 글 칸은 내용에 맞춰 `rows`에서 `maxRows` 줄까지 자란다.
 *
 * `layout="inline"`이면 도구와 보내기 버튼이 글 칸 오른쪽에 붙는다(한 줄 댓글 입력).
 *
 * 키보드: Enter 보내기 · Shift+Enter 줄바꿈(`submitKey="mod-enter"`면 Ctrl/⌘+Enter 보내기 · Enter 줄바꿈) ·
 * 한글 조합 중 Enter는 조합만 끝낸다 · busy + onStop이면 Esc로 중지.
 * 소비자의 `onKeyDown`이 먼저 불리고, 거기서 `preventDefault()`하면 Composer는 그 키를 처리하지 않는다(멘션 목록 등).
 * 보내기·중지 버튼을 눌러도 포커스는 글 칸에 남는다.
 *
 * Motion: 상자 테두리·포커스 링은 --nw-transition-fast, 보내기 ↔ 중지 글리프는 --nw-spring-pop으로 돌며 바뀐다(reduced에서 페이드만).
 *
 * @example
 * ```tsx
 * <Composer
 *   aria-label="메시지"
 *   placeholder="메시지 보내기"
 *   value={draft}
 *   onChange={(event) => setDraft(event.target.value)}
 *   onSubmit={(text) => { send(text); setDraft(''); }}
 *   tools={<Button size="sm" shape="circle" variant="ghost" aria-label="파일 첨부"><Icon name="paperclip" /></Button>}
 * />
 * ```
 */
export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(
  (
    {
      value,
      defaultValue = '',
      onSubmit,
      tools,
      attachments,
      canSubmit,
      busy = false,
      onStop,
      maxRows = 6,
      submitLabel = '보내기',
      stopLabel = '중지',
      showSubmitLabel = false,
      submitMenu,
      submitMenuLabel = '다르게 보내기',
      submitKey = 'enter',
      layout = 'stacked',
      hint,
      showHint = false,
      className,
      style,
      rows = 1,
      disabled,
      onChange,
      onKeyDown,
      'aria-describedby': describedBy,
      ...props
    },
    ref,
  ) => {
    const field = useRef<HTMLTextAreaElement>(null);
    useImperativeHandle(ref, () => field.current as HTMLTextAreaElement, []);
    const hintId = useId();
    const [inner, setInner] = useState(defaultValue);
    const text = value ?? inner;
    const ready = !disabled && (canSubmit ?? text.trim() !== '');
    const stoppable = busy && !!onStop;
    const hintText =
      hint === false
        ? ''
        : (hint ?? `${HINT[submitKey]}${onStop ? ' 작성 중에는 Esc로 중지합니다.' : ''}`);
    const inline = layout === 'inline';
    const buttonLabel = stoppable ? stopLabel : submitLabel;
    // 마우스로 보는 키 안내: Ctrl+Enter로 보내는 입력은 버튼 툴팁에 키를 붙인다
    const buttonTitle = !stoppable && submitKey === 'mod-enter' ? `${submitLabel} (Ctrl+Enter)` : buttonLabel;

    // 내용에 맞춰 자란다. 최대 높이는 CSS(maxRows 줄)가 막고, 넘으면 안에서 스크롤한다
    const fit = useCallback(() => {
      const node = field.current;
      if (!node) return;
      node.style.height = 'auto';
      node.style.height = `${node.scrollHeight}px`;
    }, []);
    useLayoutEffect(fit, [text, rows, fit]);
    useEffect(() => {
      const node = field.current;
      if (!node || typeof ResizeObserver === 'undefined') return;
      let width = node.clientWidth;
      const observer = new ResizeObserver(() => {
        if (node.clientWidth === width) return;
        width = node.clientWidth;
        fit();
      });
      observer.observe(node);
      return () => observer.disconnect();
    }, [fit]);

    const submit = () => {
      if (busy || !ready) return;
      onSubmit?.(text.trim());
      if (value === undefined) setInner('');
    };
    const stop = () => {
      if (stoppable) onStop?.();
    };

    const submitButton = (
      <Button
        type="button"
        size="sm"
        shape={showSubmitLabel ? undefined : 'circle'}
        color="primary"
        className="nw-composer__submit"
        data-stop={stoppable || undefined}
        aria-label={showSubmitLabel ? undefined : buttonLabel}
        title={showSubmitLabel && buttonTitle === buttonLabel ? undefined : buttonTitle}
        disabled={stoppable ? false : busy || !ready}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (stoppable) stop();
          else submit();
          field.current?.focus();
        }}
      >
        {showSubmitLabel ? (
          buttonLabel
        ) : (
          <span className="nw-composer__glyphs" aria-hidden="true">
            <Icon name="send" size={16} className="nw-composer__send" />
            <span className="nw-composer__stop" />
          </span>
        )}
      </Button>
    );

    return (
      <div
        className={cx('nw-composer', inline && 'nw-composer--inline', className)}
        style={{ '--_rows': maxRows, ...style } as React.CSSProperties}
        onMouseDown={(event) => {
          // 상자의 빈 곳을 눌러도 글 칸으로 — 도구·버튼·첨부 목록은 그대로
          const target = event.target as HTMLElement;
          if (target === event.currentTarget || target.classList.contains('nw-composer__bar')) {
            event.preventDefault();
            field.current?.focus();
          }
        }}
      >
        {inline && attachments}
        <textarea
          ref={field}
          className="nw-composer__field"
          rows={rows}
          value={text}
          disabled={disabled}
          aria-describedby={cx(describedBy, hintText && hintId) || undefined}
          onChange={(event) => {
            if (value === undefined) setInner(event.target.value);
            onChange?.(event);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || composing(event)) return;
            const sendKey = (submitKey === 'mod-enter') === (event.ctrlKey || event.metaKey);
            if (event.key === 'Escape' && stoppable) {
              event.preventDefault();
              event.stopPropagation(); // 바깥 Modal·Drawer는 닫지 않는다
              stop();
            } else if (event.key === 'Enter' && !event.shiftKey && !event.altKey && sendKey) {
              event.preventDefault();
              submit();
            }
          }}
          {...props}
        />
        {hintText && (
          <span id={hintId} className="nw-sr-only">
            {hintText}
          </span>
        )}
        {!inline && attachments}
        <div className="nw-composer__bar">
          {tools && <div className="nw-composer__tools">{tools}</div>}
          {showHint && (
            <span className="nw-composer__keys" aria-hidden="true">
              {submitKey === 'enter' ? (
                <>
                  <Kbd size="xs">Enter</Kbd> 보내기 · <KbdGroup keys={['Shift', 'Enter']} size="xs" /> 줄바꿈
                </>
              ) : (
                <>
                  <KbdGroup keys={['Ctrl', 'Enter']} size="xs" /> 보내기
                </>
              )}
            </span>
          )}
          {submitMenu?.length ? (
            <div className="nw-composer__submit-group">
              {submitButton}
              <Dropdown
                placement="top"
                align="end"
                size="sm"
                trigger={
                  <Button
                    size="sm"
                    color="primary"
                    className="nw-composer__more"
                    aria-label={submitMenuLabel}
                    title={submitMenuLabel}
                    disabled={busy || !ready}
                  >
                    <Icon name="chevron-down" size={14} />
                  </Button>
                }
                items={submitMenu}
              />
            </div>
          ) : (
            submitButton
          )}
        </div>
      </div>
    );
  },
);

Composer.displayName = 'Composer';

export default Composer;
