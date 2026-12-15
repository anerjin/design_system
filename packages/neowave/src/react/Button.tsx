import React, { forwardRef, useState } from 'react';

export type ButtonColor =
  | 'neutral'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export type ButtonVariant = 'solid' | 'surface' | 'outline' | 'dash' | 'soft' | 'ghost' | 'link';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type ButtonShape = 'square' | 'circle';

/** 내용(아이콘 + 글)을 놓는 곳. start는 줄 전체 버튼(block)에서 시작 쪽에 붙인다 */
export type ButtonAlign = 'center' | 'start';

/**
 * 클래스는 반드시 리터럴 문자열이어야 한다.
 * `nw-button--${color}`처럼 템플릿으로 조립하면 CSS의 클래스 이름으로 사용처를 검색할 수 없다.
 */
const COLOR: Record<ButtonColor, string> = {
  neutral: 'nw-button--neutral',
  primary: 'nw-button--primary',
  secondary: 'nw-button--secondary',
  accent: 'nw-button--accent',
  info: 'nw-button--info',
  success: 'nw-button--success',
  warning: 'nw-button--warning',
  error: 'nw-button--error',
};

const VARIANT: Record<ButtonVariant, string> = {
  solid: '',
  surface: 'nw-button--surface',
  outline: 'nw-button--outline',
  dash: 'nw-button--dash',
  soft: 'nw-button--soft',
  ghost: 'nw-button--ghost',
  link: 'nw-button--link',
};

const ALIGN: Record<ButtonAlign, string> = {
  center: '',
  start: 'nw-button--start',
};

const SIZE: Record<ButtonSize, string> = {
  xs: 'nw-button--xs',
  sm: 'nw-button--sm',
  md: 'nw-button--md',
  lg: 'nw-button--lg',
  xl: 'nw-button--xl',
};

const SHAPE: Record<ButtonShape, string> = {
  square: 'nw-button--square',
  circle: 'nw-button--circle',
};

/** 버튼 크기별 로딩 스피너 크기 */
const LOADING_SIZE: Record<ButtonSize, string> = {
  xs: 'nw-loading--xs',
  sm: 'nw-loading--sm',
  md: 'nw-loading--md',
  lg: 'nw-loading--lg',
  xl: 'nw-loading--xl',
};

/**
 * `as`로 어떤 태그든 렌더할 수 있으므로 속성도 넓게 받는다.
 * `color`·`size`는 HTML에도 같은 이름이 있어 걷어내고 아래에서 새로 정의한다.
 */
type ButtonBaseProps = Omit<React.AllHTMLAttributes<HTMLElement>, 'as' | 'color' | 'size' | 'type'>;

export interface ButtonProps extends ButtonBaseProps {
  /**
   * 렌더할 태그. `nw-button`은 `<a>`에도 쓸 수 있으므로
   * 링크에 버튼 모양을 입힐 때 `as="a"`를 준다.
   * @default 'button'
   */
  as?: React.ElementType;

  /**
   * 버튼 타입. `as`가 `button`일 때만 붙는다.
   * @default 'button'
   */
  type?: 'button' | 'submit' | 'reset';

  /**
   * 시맨틱 색상. 생략하면 기본 버튼(옅은 회색 표면 + 잉크 글자)으로 렌더된다.
   */
  color?: ButtonColor;

  /**
   * 버튼 스타일. `color`와 조합해서 쓴다 (예: variant="outline" color="primary").
   * `surface`는 취소·닫기에 사용하는 무채색 표면 버튼이며 `color`보다 우선한다.
   * `outline`·`dash`는 `color`가 없으면 입력칸과 같은 연한 선(`--nw-line-strong`), 있으면 그 색 선이다.
   * @default 'solid'
   */
  variant?: ButtonVariant;

  /**
   * 버튼 크기
   * @default 'md'
   */
  size?: ButtonSize;

  /**
   * 정사각형 / 원형 아이콘 전용 버튼
   */
  shape?: ButtonShape;

  /**
   * 좌우 여백을 넓힌 버튼
   * @default false
   */
  wide?: boolean;

  /**
   * 부모 너비를 꽉 채우는 버튼
   * @default false
   */
  block?: boolean;

  /**
   * 내용을 놓는 곳. 'start'는 아이콘과 글을 시작 쪽에 붙인다 — 사이드바 · 목록 끝의 '새 페이지', '카드 추가'처럼 줄 전체 버튼(`block`)
   * @default 'center'
   */
  align?: ButtonAlign;

  /**
   * 아이콘 위, 짧은 글(이름 · 개수) 아래로 쌓은 버튼 — 세로 도구 막대, 공유 시트, 삽입 메뉴, 추천 수.
   * 글은 12px, 높이는 내용을 따르고 44 × 44px보다 작아지지 않는다. 아이콘은 `leftIcon`이나 `children`의 첫 자리에 둔다.
   * `Join segmented`의 칸으로도 쓴다. `shape`와는 함께 쓰지 않는다
   * @default false
   */
  stacked?: boolean;

  /**
   * 보조 동작 — 글자를 흐리게(ink-muted) 두고 hover에서 진하게(꺼진 토글과 같은 모양). 카드 추가 · 뒤로 · 메시지 도구처럼
   * 주 동작보다 물러나야 할 때. 투명 모양(ghost · link · outline · dash)에서만 쓴다
   * @default false
   */
  quiet?: boolean;

  /**
   * 눌린 상태로 고정
   * @default false
   */
  active?: boolean;

  /**
   * 켜고 끄는 버튼(별표·좋아요·찜·북마크·투표). 주면 `aria-pressed`가 붙고, 켜지면 안의 아이콘이 채워지며
   * `color`의 톤이 된다(꺼져 있을 때는 무채색, `color`가 없으면 선택 색). 처음 그릴 때는 가만히 있고
   * 사용자가 눌러 켤 때만 아이콘이 튄다.
   * 여럿 중 하나를 고르는 묶음(`Join segmented`)은 이 prop 대신 `aria-pressed`를 그대로 준다 — 아이콘을 채우지 않는다.
   */
  pressed?: boolean;

  /**
   * 글 줄 안에 놓는 버튼. 높이·안쪽 여백을 없애고 글자 크기·줄 높이를 둘레에서 받는다.
   * 문장 속 링크(`variant="link"`)에 쓴다. 링크는 밑줄이 늘 옅게 보인다(색만으로 구분하지 않게).
   * @default false
   */
  inline?: boolean;

  /**
   * 로딩 상태. 스피너를 표시하고 버튼을 비활성화한다.
   * @default false
   */
  loading?: boolean;

  /**
   * 비활성화. `button`이 아닌 태그(`as="a"` 등)에서는 `href`를 빼고 `aria-disabled="true"`,
   * `tabIndex={-1}`을 붙이며 `onClick`을 막는다. `tabIndex`를 직접 주면 그 값을 따른다.
   * @default false
   */
  disabled?: boolean;

  /**
   * 왼쪽 아이콘
   */
  leftIcon?: React.ReactNode;

  /**
   * 오른쪽 아이콘
   */
  rightIcon?: React.ReactNode;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Button — `nw-button`
 *
 * @example
 * ```tsx
 * <Button color="primary">저장</Button>
 * <Button variant="surface">취소</Button>
 * <Button color="primary" size="sm">삭제</Button>
 * <Button shape="circle" aria-label="닫기"><Icon name="x" /></Button>
 * <Button as="a" href="/docs" variant="outline">문서 보기</Button>
 * <Button variant="ghost" shape="circle" color="error" pressed={liked} aria-label="좋아요" onClick={toggleLike}>
 *   <Icon name="heart" />
 * </Button>
 * <Button variant="ghost" stacked leftIcon={<Icon name="link" size={20} />}>링크 복사</Button>
 * 계정이 없으신가요? <Button variant="link" inline onClick={openSignup}>회원가입</Button>
 * ```
 */
export const Button = forwardRef<HTMLElement, ButtonProps>(({
  as: Component = 'button',
  type = 'button',
  color,
  variant = 'solid',
  size = 'md',
  shape,
  wide = false,
  block = false,
  align = 'center',
  stacked = false,
  quiet = false,
  active = false,
  pressed,
  inline = false,
  loading = false,
  leftIcon,
  rightIcon,
  disabled = false,
  children,
  className,
  onClick,
  ...props
}, ref) => {
  const inactive = disabled || loading;
  const isNativeButton = Component === 'button';
  const toggle = pressed !== undefined;
  // The icon pops only when the user turns it on — not on first paint, not when data arrives later.
  const [touched, setTouched] = useState(false);
  // A toggle wears its color only while on; off, it is the plain variant. On with no color: the selection color.
  const tone = toggle && !pressed ? '' : color ? COLOR[color] : toggle ? 'nw-button--selected' : '';

  const classes = [
    'nw-button',
    tone,
    VARIANT[variant],
    SIZE[size],
    shape ? SHAPE[shape] : '',
    wide ? 'nw-button--wide' : '',
    block ? 'nw-button--block' : '',
    ALIGN[align],
    stacked ? 'nw-button--stacked' : '',
    quiet ? 'nw-button--quiet' : '',
    toggle ? 'nw-button--toggle' : '',
    inline ? 'nw-button--inline' : '',
    active ? 'is-active' : '',
    // <a>에는 disabled 속성이 없으므로 클래스로 대신 막는다
    !isNativeButton && inactive ? 'is-disabled' : '',
    className,
  ].filter(Boolean).join(' ');

  /** button이 아닐 때는 button 전용 속성을 붙이지 않는다 */
  const elementProps = isNativeButton
    ? { type, disabled: inactive }
    : { 'aria-disabled': inactive || undefined };

  /**
   * CSS `pointer-events`는 마우스만 막는다. `<a href>`는 Tab+Enter로도 이동하므로
   * 비활성이면 `href`를 빼고 탭 순서에서 빼고 클릭을 막는다. 호출자의 값보다 우선한다.
   * `href`가 빠지면 `<a>`가 링크 역할을 잃으므로 `role="link"`를 대신 붙인다.
   */
  const inactiveProps = !isNativeButton && inactive
    ? {
        href: undefined,
        tabIndex: props.tabIndex ?? -1,
        role: props.role ?? (Component === 'a' ? 'link' : undefined),
        onClick: (event: React.MouseEvent<HTMLElement>) => event.preventDefault(),
      }
    : undefined;

  return (
    <Component
      ref={ref}
      className={classes}
      aria-busy={loading || undefined}
      {...elementProps}
      onClick={
        toggle
          ? (event: React.MouseEvent<HTMLElement>) => {
              onClick?.(event);
              setTouched(true);
            }
          : onClick
      }
      {...props}
      aria-pressed={toggle ? pressed : props['aria-pressed']}
      data-touched={toggle && touched ? '' : undefined}
      {...inactiveProps}
    >
      {loading && <span className={['nw-loading', 'nw-loading--spinner', LOADING_SIZE[size]].join(' ')} />}
      {!loading && leftIcon}
      {children}
      {!loading && rightIcon}
    </Component>
  );
});

Button.displayName = 'Button';

export default Button;
