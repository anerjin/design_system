import React, { forwardRef } from 'react';
import { Icon } from './Icon';
import { cx } from './utils';

export interface MockupBrowserProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 주소 표시줄에 넣을 주소 */
  url?: string;

  /**
   * 테두리를 그린다
   * @default true
   */
  bordered?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE MockupBrowser — `nw-mockup nw-mockup--browser`
 *
 * 창 버튼 세 개(밝기가 다른 회색 톤)와 알약 모양 주소 표시줄이 있는 브라우저 틀.
 * @example
 * ```tsx
 * <MockupBrowser url="https://example.com" className="w-full">
 *   <div className="grid h-64 place-content-center">안녕하세요</div>
 * </MockupBrowser>
 * ```
 */
export const MockupBrowser = forwardRef<HTMLDivElement, MockupBrowserProps>(({
  url,
  bordered = true,
  className,
  children,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cx('nw-mockup', 'nw-mockup--browser', bordered && 'nw-mockup--bordered', className)}
    {...props}
  >
    <div className="nw-mockup__toolbar">
      {url && (
        <div className="nw-mockup__address">
          <Icon name="lock" size="1em" aria-hidden="true" />
          <span className="nw-mockup__url">{url}</span>
        </div>
      )}
    </div>
    <div className="nw-mockup__body">{children}</div>
  </div>
));

MockupBrowser.displayName = 'MockupBrowser';

export interface MockupCodeLine {
  /** 줄 앞에 붙는 표식 (`$`, `>`, 줄 번호 등) */
  prefix?: string;

  /** 줄 내용 */
  content: React.ReactNode;

  /** 줄에 줄 색 (Tailwind 클래스). 예: `text-warning-strong`, `bg-success text-success-content` */
  className?: string;
}

export interface MockupCodeProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 코드 줄 목록 */
  lines: MockupCodeLine[];
}

/**
 * NEOWAVE MockupCode — `nw-mockup nw-mockup--code`
 *
 * 터미널 출력이나 코드 조각을 보여준다. 바탕은 테마의 `elevated` 면이라
 * 줄 색에는 밝은 바탕에서 읽히는 `text-<역할>-strong`을 쓴다.
 *
 * @example
 * ```tsx
 * <MockupCode
 *   lines={[
 *     { prefix: '$', content: 'npm i @neowave/core' },
 *     { prefix: '>', content: '설치 중…', className: 'text-warning-strong' },
 *     { prefix: '>', content: '완료', className: 'text-success-strong' },
 *   ]}
 * />
 * ```
 */
export const MockupCode = forwardRef<HTMLDivElement, MockupCodeProps>(({
  lines,
  className,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-mockup', 'nw-mockup--code', className)} {...props}>
    {lines.map((line, index) => (
      <pre key={index} data-prefix={line.prefix} className={cx('nw-mockup__line', line.className)}>
        <code>{line.content}</code>
      </pre>
    ))}
  </div>
));

MockupCode.displayName = 'MockupCode';

export interface MockupPhoneProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * NEOWAVE MockupPhone — `nw-mockup nw-mockup--phone`
 *
 * 최대 너비 22rem의 휴대폰 틀. `className`으로 `max-w-*`를 주면 비율을 유지한 채 크기가 바뀐다.
 * @example
 * ```tsx
 * <MockupPhone>
 *   <div className="grid h-full place-content-center bg-elevated">앱 화면</div>
 * </MockupPhone>
 * ```
 */
export const MockupPhone = forwardRef<HTMLDivElement, MockupPhoneProps>(({
  className,
  children,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-mockup', 'nw-mockup--phone', className)} {...props}>
    <div className="nw-mockup__camera" />
    <div className="nw-mockup__display">{children}</div>
  </div>
));

MockupPhone.displayName = 'MockupPhone';

export interface MockupWindowProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 테두리를 그린다
   * @default true
   */
  bordered?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE MockupWindow — `nw-mockup nw-mockup--window`
 *
 * 주소 표시줄 없이 창 버튼만 있는 데스크톱 창 틀.
 * @example
 * ```tsx
 * <MockupWindow className="w-full">
 *   <div className="grid h-64 place-content-center">창 안의 내용</div>
 * </MockupWindow>
 * ```
 */
export const MockupWindow = forwardRef<HTMLDivElement, MockupWindowProps>(({
  bordered = true,
  className,
  children,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cx('nw-mockup', 'nw-mockup--window', bordered && 'nw-mockup--bordered', className)}
    {...props}
  >
    <div className="nw-mockup__toolbar" />
    <div className="nw-mockup__body">{children}</div>
  </div>
));

MockupWindow.displayName = 'MockupWindow';
