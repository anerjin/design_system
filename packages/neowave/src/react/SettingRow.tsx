import React, { forwardRef, useId } from 'react';
import { cx } from './utils';

export interface SettingRowProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 설정 이름 */
  label: React.ReactNode;

  /** 이름 아래 설명. 컨트롤의 `aria-describedby`로 이어진다 */
  description?: React.ReactNode;

  /** 앞쪽 아이콘(장식) — 둥근 네모 타일에 담는다 */
  icon?: React.ReactNode;

  /**
   * 이름이 가리킬 컨트롤 id. 생략하면 컨트롤(자식 하나)의 `id`를 쓰고,
   * 그것도 없으면 컨트롤에 `aria-labelledby`를 붙인다
   */
  htmlFor?: string;

  /** 오른쪽 컨트롤(Toggle·Select·Button …). 요소 하나면 이름·설명을 자동으로 잇는다 */
  children: React.ReactNode;
}

type ControlProps = {
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
};

/**
 * NEOWAVE SettingRow — `nw-setting-row`
 *
 * 설정 한 줄: (아이콘) 이름 + 설명 | 컨트롤. 이름은 컨트롤의 `<label>`이 되어 이름을 눌러도 Toggle이 바뀌고,
 * 설명은 컨트롤이 읽을 때 함께 읽힌다. 좁으면 컨트롤이 다음 줄로 내려간다.
 * 줄 사이 간격·구분선은 놓는 화면이 정한다.
 *
 * @example
 * ```tsx
 * <SettingRow label="새 기기 로그인 알림" description="처음 보는 기기에서 로그인하면 메일을 보냅니다.">
 *   <Toggle id="login-alert" checked={on} onChange={(e) => setOn(e.target.checked)} />
 * </SettingRow>
 * ```
 */
export const SettingRow = forwardRef<HTMLDivElement, SettingRowProps>(({
  label,
  description,
  icon,
  htmlFor,
  className,
  children,
  ...props
}, ref) => {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const descId = `${baseId}-desc`;

  const only = React.Children.count(children) === 1 && React.isValidElement<ControlProps>(children) ? children : null;
  const forId = htmlFor ?? only?.props.id;

  let control = children;
  if (only) {
    const own = only.props;
    const extra: ControlProps = {};
    if (description) extra['aria-describedby'] = [own['aria-describedby'], descId].filter(Boolean).join(' ');
    if (!forId && !own['aria-label'] && !own['aria-labelledby']) extra['aria-labelledby'] = labelId;
    control = React.cloneElement(only, extra);
  }

  return (
    <div ref={ref} className={cx('nw-setting-row', className)} {...props}>
      {icon && (
        <span className="nw-setting-row__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="nw-setting-row__text">
        {forId ? (
          <label id={labelId} htmlFor={forId} className="nw-setting-row__label">
            {label}
          </label>
        ) : (
          <span id={labelId} className="nw-setting-row__label">
            {label}
          </span>
        )}
        {description && (
          <span id={descId} className="nw-setting-row__desc">
            {description}
          </span>
        )}
      </div>
      <div className="nw-setting-row__control">{control}</div>
    </div>
  );
});

SettingRow.displayName = 'SettingRow';

export default SettingRow;
