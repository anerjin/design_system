import { Icon, type IconName } from './Icon';
import { Button } from './Button';
import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { cx, type StatusColor } from './utils';
import { usePresence } from './motion';

export type AlertVariant = 'solid' | 'outline' | 'dash' | 'soft';
export type AlertLayout = 'horizontal' | 'vertical';

const COLOR: Record<StatusColor, string> = {
  info: 'nw-alert--info',
  success: 'nw-alert--success',
  warning: 'nw-alert--warning',
  error: 'nw-alert--error',
};

const VARIANT: Record<AlertVariant, string> = {
  solid: '',
  outline: 'nw-alert--outline',
  dash: 'nw-alert--dash',
  soft: 'nw-alert--soft',
};

const LAYOUT: Record<AlertLayout, string> = {
  horizontal: 'nw-alert--horizontal',
  vertical: 'nw-alert--vertical',
};

/** 색상별 기본 아이콘 (Lucide) */
const DEFAULT_ICON: Record<StatusColor, IconName> = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  error: 'circle-x',
};

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * 상태 아이콘 색상. 배경과 본문은 중립색을 유지한다.
   */
  color?: StatusColor;

  /**
   * 알림 스타일
   * @default 'solid'
   */
  variant?: AlertVariant;

  /**
   * 액션 배치 방향. 기본은 가로 배치이며, 공간이 부족하면 본문 아래로 줄바꿈한다.
   */
  layout?: AlertLayout;

  /** 제목 */
  title?: React.ReactNode;

  /** 설명 */
  description?: React.ReactNode;

  /**
   * 왼쪽 아이콘. `false`를 주면 기본 아이콘도 감춘다.
   */
  icon?: React.ReactNode | false;

  /** 액션 영역. 좁은 화면에서는 본문 아래로 배치된다. */
  actions?: React.ReactNode;

  /**
   * 닫기 버튼 표시
   * @default false
   */
  dismissible?: boolean;

  /** 지정한 밀리초 뒤 자동으로 닫는다 */
  autoClose?: number;

  /** 표시 여부 (제어 컴포넌트용) */
  visible?: boolean;

  /** 닫힐 때 호출된다 */
  onClose?: () => void;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Alert — `nw-alert`
 *
 * 배경과 본문은 중립색을 유지하고, 상태색은 아이콘에만 쓴다.
 *
 * @example
 * ```tsx
 * <Alert color="success" title="저장 완료" description="변경사항이 반영되었습니다." />
 * <Alert color="error" variant="soft" dismissible onClose={handleClose}>
 *   업로드에 실패했습니다.
 * </Alert>
 * ```
 */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  (
    {
      color,
      variant = 'solid',
      layout,
      title,
      description,
      icon,
      actions,
      dismissible = false,
      autoClose,
      visible = true,
      onClose,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const [isVisible, setIsVisible] = useState(visible);

    useEffect(() => setIsVisible(visible), [visible]);

    const handleClose = useCallback(() => {
      if (!isVisible) return; // 퇴장 중에 다시 눌러도 onClose는 한 번
      setIsVisible(false);
      onClose?.();
    }, [isVisible, onClose]);

    useEffect(() => {
      if (!autoClose || !isVisible) return undefined;
      const timer = setTimeout(handleClose, autoClose);
      return () => clearTimeout(timer);
    }, [autoClose, isVisible, handleClose]);

    // 진입은 CSS(@starting-style). 닫히면(닫기 버튼·autoClose·visible=false) 바로 빼지 않고
    // data-ending-style로 퇴장(흐려짐 → 높이 접힘)을 보여 준 뒤 언마운트한다.
    const rootRef = useRef<HTMLDivElement | null>(null);
    const { isMounted, presenceProps } = usePresence(isVisible, rootRef);
    const setRootRef = useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    if (!isMounted) return null;

    const resolvedIcon =
      icon === false ? null : (icon ?? (color ? <Icon name={DEFAULT_ICON[color]} size="1em" /> : null));

    return (
      <div
        ref={setRootRef}
        role="alert"
        className={cx(
          'nw-alert',
          color && COLOR[color],
          VARIANT[variant],
          layout && LAYOUT[layout],
          className,
        )}
        {...props}
        {...presenceProps}
      >
        {resolvedIcon && (
          <span className="nw-alert__icon" aria-hidden="true">
            {resolvedIcon}
          </span>
        )}

        <div className="nw-alert__body">
          <div className="nw-alert__content">
            {title && <h3 className="nw-alert__title">{title}</h3>}
            {description && <div className="nw-alert__description">{description}</div>}
            {children}
          </div>
          {actions && <div className="nw-alert__actions">{actions}</div>}
        </div>

        {dismissible && (
          <Button
            variant="ghost"
            size="sm"
            shape="circle"
            className="nw-alert__close"
            aria-label="닫기"
            onClick={handleClose}
          >
            <Icon name="x" size={16} aria-hidden="true" />
          </Button>
        )}
      </div>
    );
  },
);

Alert.displayName = 'Alert';

export default Alert;
