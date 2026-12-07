import React, { forwardRef } from 'react';
import { Icon } from './Icon';
import { cx } from './utils';

/** 창 버튼 — mac: 왼쪽 점 세 개 · windows: 오른쪽 끝 최소화 · 최대화 · 닫기 · none: 없음 */
export type MockupWindowButtons = 'mac' | 'windows' | 'none';

const BUTTONS: Record<MockupWindowButtons, string | undefined> = {
  mac: undefined,
  windows: 'nw-mockup--buttons-windows',
  none: 'nw-mockup--buttons-none',
};

/** windows 창 버튼 — 장식이라 읽지 않는다 */
function WindowsButtons() {
  return (
    <span className="nw-mockup__window-buttons" aria-hidden="true">
      <Icon name="minus" size="1em" />
      <Icon name="square" size="0.8em" />
      <Icon name="x" size="1em" />
    </span>
  );
}

export interface MockupBrowserProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 주소 표시줄에 넣을 주소 */
  url?: string;

  /**
   * 테두리를 그린다
   * @default true
   */
  bordered?: boolean;

  /**
   * 창 버튼 모양
   * @default 'mac'
   */
  buttons?: MockupWindowButtons;

  /**
   * 주소 표시줄 앞에 뒤로 · 앞으로 · 새로고침 버튼(장식)
   * @default false
   */
  navigation?: boolean;

  /** 위 탭 줄의 탭 이름들. 주면 탭 줄 아래에 주소 줄이 따로 생긴다 */
  tabs?: readonly string[];

  /**
   * 지금 탭(tabs의 순서)
   * @default 0
   */
  activeTab?: number;

  children: React.ReactNode;
}

/**
 * NEOWAVE MockupBrowser — `nw-mockup nw-mockup--browser`
 *
 * 창 버튼과 알약 모양 주소 표시줄이 있는 브라우저 틀. 탭 줄(`tabs`) · 이동 버튼(`navigation`) · 창 버튼 모양(`buttons`)을 고른다.
 * @example
 * ```tsx
 * <MockupBrowser url="https://example.com" navigation tabs={['NEOWAVE', '문서']}>
 *   <img src="/screenshot.png" alt="서비스 첫 화면" style={{ display: 'block', width: '100%' }} />
 * </MockupBrowser>
 * ```
 */
export const MockupBrowser = forwardRef<HTMLDivElement, MockupBrowserProps>(({
  url,
  bordered = true,
  buttons = 'mac',
  navigation = false,
  tabs,
  activeTab = 0,
  className,
  children,
  ...props
}, ref) => {
  const nav = navigation && (
    <span className="nw-mockup__nav" aria-hidden="true">
      <Icon name="arrow-left" size="1em" />
      <Icon name="arrow-right" size="1em" className="nw-mockup__nav-off" />
      <Icon name="refresh-cw" size="0.9em" />
    </span>
  );
  const address = url && (
    <div className="nw-mockup__address">
      <Icon name="lock" size="1em" aria-hidden="true" />
      <span className="nw-mockup__url">{url}</span>
    </div>
  );
  const tabbed = Boolean(tabs?.length);

  return (
    <div
      ref={ref}
      className={cx('nw-mockup', 'nw-mockup--browser', bordered && 'nw-mockup--bordered', BUTTONS[buttons], className)}
      {...props}
    >
      <div className={cx('nw-mockup__toolbar', tabbed && 'nw-mockup__toolbar--tabs')}>
        {tabbed ? (
          <div className="nw-mockup__tabs">
            {tabs?.map((tab, index) => (
              <span key={`${index}-${tab}`} className="nw-mockup__tab" data-active={index === activeTab ? '' : undefined}>
                <span className="nw-mockup__tab-label">{tab}</span>
                <Icon name="x" size="0.875em" className="nw-mockup__tab-close" aria-hidden="true" />
              </span>
            ))}
            <Icon name="plus" size="1em" className="nw-mockup__tab-new" aria-hidden="true" />
          </div>
        ) : (
          <>
            {nav}
            {address}
          </>
        )}
        {buttons === 'windows' && <WindowsButtons />}
      </div>
      {tabbed && (nav || address) && (
        <div className="nw-mockup__addressbar">
          {nav}
          {address}
        </div>
      )}
      <div className="nw-mockup__body">{children}</div>
    </div>
  );
});

MockupBrowser.displayName = 'MockupBrowser';

/** 줄 글자색 — 밝은 바탕에서도 읽히는 `--nw-<역할>-strong` */
export type MockupCodeTone = 'info' | 'success' | 'warning' | 'error';
/** 바뀐 줄 — added: 더한 줄(+, 옅은 success 바탕) · removed: 뺀 줄(−, 옅은 error 바탕) */
export type MockupCodeDiff = 'added' | 'removed';

const LINE_TONE: Record<MockupCodeTone, string> = {
  info: 'nw-mockup__line--info',
  success: 'nw-mockup__line--success',
  warning: 'nw-mockup__line--warning',
  error: 'nw-mockup__line--error',
};
const LINE_DIFF: Record<MockupCodeDiff, string> = {
  added: 'nw-mockup__line--added',
  removed: 'nw-mockup__line--removed',
};
const DIFF_MARK: Record<MockupCodeDiff, string> = {
  added: '+',
  removed: '−',
};

export interface MockupCodeLine {
  /** 줄 앞에 붙는 표식 (`$`, `>`, 줄 번호 등) */
  prefix?: string;

  /** 줄 내용 */
  content: React.ReactNode;

  /**
   * 줄에 붙일 클래스. 줄 색은 `nw-mockup__line--info` · `--success` · `--warning` · `--error`,
   * 강조 줄은 `nw-mockup__line--highlight`를 준다. 보통은 tone · highlight · diff를 쓴다.
   */
  className?: string;

  /** 줄 글자색 */
  tone?: MockupCodeTone;

  /** 이 줄을 강조한다(accent 옅은 바탕) */
  highlight?: boolean;

  /** 바뀐 줄 — prefix가 없고 lineNumbers도 아니면 +/− 표식이 붙는다 */
  diff?: MockupCodeDiff;
}

export interface MockupCodeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 코드 줄 목록 */
  lines: MockupCodeLine[];

  /** 위 줄에 보일 이름(파일 이름 · 셸). 주면 창 버튼과 같은 줄에 놓인다 */
  title?: React.ReactNode;

  /**
   * 창 버튼 — mac: 왼쪽 점 세 개 · windows: 오른쪽 끝 최소화 · 최대화 · 닫기 · none: 없음
   * @default 'mac'
   */
  buttons?: MockupWindowButtons;

  /**
   * 줄 번호(1부터). 줄에 prefix가 있으면 그것을 쓴다
   * @default false
   */
  lineNumbers?: boolean;
}

/**
 * NEOWAVE MockupCode — `nw-mockup nw-mockup--code`
 *
 * 터미널 출력이나 코드 조각을 보여준다. 바탕은 테마의 `elevated` 면이라
 * 줄 색 수정자(`nw-mockup__line--<역할>`)는 밝은 바탕에서 읽히는 `--nw-<역할>-strong`을 쓴다.
 *
 * @example
 * ```tsx
 * <MockupCode
 *   lines={[
 *     { prefix: '$', content: 'npm i @neowave/core' },
 *     { prefix: '>', content: '설치 중…', className: 'nw-mockup__line--warning' },
 *     { prefix: '>', content: '완료', className: 'nw-mockup__line--success' },
 *   ]}
 * />
 * ```
 */
export const MockupCode = forwardRef<HTMLDivElement, MockupCodeProps>(({
  lines,
  title,
  buttons = 'mac',
  lineNumbers = false,
  className,
  ...props
}, ref) => {
  // 이름이 있거나 windows 버튼이면 창 버튼 · 이름을 한 줄(toolbar)에 놓는다
  const toolbar = title != null || buttons === 'windows';
  // diff 줄이 있으면 바뀌지 않은 줄에도 빈 표식 칸을 두어 글자가 맞게 한다
  const diffGutter = !lineNumbers && lines.some((line) => line.diff);
  return (
    <div
      ref={ref}
      className={cx('nw-mockup', 'nw-mockup--code', BUTTONS[buttons], toolbar && 'nw-mockup--code-titled', className)}
      {...props}
    >
      {toolbar && (
        <div className="nw-mockup__toolbar">
          {title != null && <span className="nw-mockup__title">{title}</span>}
          {buttons === 'windows' && <WindowsButtons />}
        </div>
      )}
      {lines.map((line, index) => {
        const prefix = line.prefix ?? (lineNumbers ? String(index + 1) : line.diff ? DIFF_MARK[line.diff] : diffGutter ? ' ' : undefined);
        return (
          <pre
            key={index}
            data-prefix={prefix}
            className={cx(
              'nw-mockup__line',
              line.tone && LINE_TONE[line.tone],
              line.highlight && 'nw-mockup__line--highlight',
              line.diff && LINE_DIFF[line.diff],
              line.className,
            )}
          >
            <code>{line.content}</code>
          </pre>
        );
      })}
    </div>
  );
});

MockupCode.displayName = 'MockupCode';

/** 전면 카메라 — island: 가운데 알약 · notch: 위 가장자리에 붙은 홈 · punch: 작은 구멍 · none: 없음 */
export type MockupPhoneCamera = 'island' | 'notch' | 'punch' | 'none';
export type MockupPhoneOrientation = 'portrait' | 'landscape';

const CAMERA: Record<MockupPhoneCamera, string | undefined> = {
  island: undefined,
  notch: 'nw-mockup--camera-notch',
  punch: 'nw-mockup--camera-punch',
  none: undefined,
};
const ORIENTATION: Record<MockupPhoneOrientation, string | undefined> = {
  portrait: undefined,
  landscape: 'nw-mockup--landscape',
};

export interface MockupPhoneProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 전면 카메라 모양
   * @default 'island'
   */
  camera?: MockupPhoneCamera;

  /**
   * 화면 위 상태 표시줄(시각 · 신호 · 와이파이 · 배터리, 장식). 켜면 내용은 상태 표시줄 아래에 들어간다
   * @default false
   */
  statusBar?: boolean;

  /**
   * 상태 표시줄의 시각
   * @default '9:41'
   */
  time?: string;

  /**
   * 화면 아래 홈 막대(장식). 켜면 내용은 그 위에서 끝난다
   * @default false
   */
  homeIndicator?: boolean;

  /**
   * 방향 — landscape는 옆으로 눕힌 휴대폰(카메라가 왼쪽)
   * @default 'portrait'
   */
  orientation?: MockupPhoneOrientation;

  children: React.ReactNode;
}

/**
 * NEOWAVE MockupPhone — `nw-mockup nw-mockup--phone`
 *
 * 최대 너비 22rem(가로 방향은 46rem)의 휴대폰 틀. `max-width`를 바꾸면(`style={{ maxWidth: '16rem' }}`) 비율을 유지한 채 크기가 바뀐다.
 * 상태 표시줄 · 홈 막대는 화면 폭에 맞춰 함께 커지고 줄어든다.
 * @example
 * ```tsx
 * <MockupPhone statusBar homeIndicator>
 *   <img src="/app-screen.png" alt="앱 화면" />
 * </MockupPhone>
 * ```
 */
export const MockupPhone = forwardRef<HTMLDivElement, MockupPhoneProps>(({
  camera = 'island',
  statusBar = false,
  time = '9:41',
  homeIndicator = false,
  orientation = 'portrait',
  className,
  children,
  ...props
}, ref) => {
  const framed = statusBar || homeIndicator;
  return (
    <div
      ref={ref}
      className={cx('nw-mockup', 'nw-mockup--phone', CAMERA[camera], ORIENTATION[orientation], className)}
      {...props}
    >
      {camera !== 'none' && <div className="nw-mockup__camera" />}
      {framed ? (
        <div className="nw-mockup__display nw-mockup__display--framed">
          {statusBar && (
            <div className="nw-mockup__status" aria-hidden="true">
              <span>{time}</span>
              <span className="nw-mockup__status-icons">
                <Icon name="signal" size="1em" />
                <Icon name="wifi" size="1em" />
                <Icon name="battery-full" size="1.2em" />
              </span>
            </div>
          )}
          <div className="nw-mockup__screen">{children}</div>
          {homeIndicator && <div className="nw-mockup__home" aria-hidden="true" />}
        </div>
      ) : (
        <div className="nw-mockup__display">{children}</div>
      )}
    </div>
  );
});

MockupPhone.displayName = 'MockupPhone';

export interface MockupWindowProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * 테두리를 그린다
   * @default true
   */
  bordered?: boolean;

  /**
   * 창 버튼 모양
   * @default 'mac'
   */
  buttons?: MockupWindowButtons;

  /** 제목 표시줄의 창 이름 — mac은 가운데, windows는 왼쪽 */
  title?: React.ReactNode;

  children: React.ReactNode;
}

/**
 * NEOWAVE MockupWindow — `nw-mockup nw-mockup--window`
 *
 * 주소 표시줄 없이 창 버튼(과 창 이름)만 있는 데스크톱 창 틀.
 * @example
 * ```tsx
 * <MockupWindow title="메모" buttons="windows">
 *   <img src="/desktop-app.png" alt="데스크톱 앱 화면" style={{ display: 'block', width: '100%' }} />
 * </MockupWindow>
 * ```
 */
export const MockupWindow = forwardRef<HTMLDivElement, MockupWindowProps>(({
  bordered = true,
  buttons = 'mac',
  title,
  className,
  children,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cx('nw-mockup', 'nw-mockup--window', bordered && 'nw-mockup--bordered', BUTTONS[buttons], className)}
    {...props}
  >
    <div className="nw-mockup__toolbar">
      {title && <span className="nw-mockup__title">{title}</span>}
      {buttons === 'windows' && <WindowsButtons />}
    </div>
    <div className="nw-mockup__body">{children}</div>
  </div>
));

MockupWindow.displayName = 'MockupWindow';
