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
   * 이름이 가리킬 컨트롤 id. 생략하면 폼 컨트롤(자식 하나)의 `id`를 쓰고,
   * 그것도 없으면 그 컨트롤에 `aria-labelledby`를 붙인다
   */
  htmlFor?: string;

  /**
   * 오른쪽 컨트롤. 폼 컨트롤(Toggle·Select·Input·NumberInput·Checkbox·Range·RadioGroup …) 하나면 이름·설명을 잇고,
   * 버튼·링크는 제 글(“비밀번호 변경”)이 이름이라 설명만 잇는다
   */
  children: React.ReactNode;
}

/** 이름을 `<label for>`로 이을 수 있는 컨트롤(id가 안쪽 입력에 닿는다) */
const LABELABLE = new Set(['input', 'select', 'textarea', 'Toggle', 'Select', 'Input', 'Textarea', 'NumberInput', 'Checkbox', 'Range']);
/** label이 닿지 않는 묶음 — aria-labelledby로 잇는다 */
const GROUPS = new Set(['RadioGroup', 'SwatchGroup']);

/** 요소의 이름(태그 또는 컴포넌트 displayName) */
function typeName(element: React.ReactElement): string {
  const type = element.type as string | { displayName?: string; name?: string };
  return typeof type === 'string' ? type : type.displayName ?? type.name ?? '';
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
 * 설정 한 줄: (아이콘) 이름 + 설명 | 컨트롤. 폼 컨트롤이면 이름이 그 `<label>`이 되어 이름을 눌러도 Toggle이 바뀌고,
 * 설명은 컨트롤이 읽을 때 함께 읽힌다(버튼은 제 글이 이름이고 설명만 붙는다). 좁으면 컨트롤이 다음 줄로 내려간다.
 * 줄 사이 간격·구분선은 놓는 화면이 정한다.
 *
 * @example
 * ```tsx
 * <SettingRow label="새 기기 로그인 알림" description="처음 보는 기기에서 로그인하면 메일을 보냅니다.">
 *   <Toggle id="login-alert" checked={on} onChange={(e) => setOn(e.target.checked)} />
 * </SettingRow>
 * <SettingRow label="비밀번호" description="마지막 변경 3개월 전">
 *   <Button size="sm" variant="outline">비밀번호 변경</Button>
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
  const kind = only ? typeName(only) : '';
  const labelable = LABELABLE.has(kind);
  const forId = htmlFor ?? (labelable ? only?.props.id : undefined);

  let control = children;
  if (only) {
    const own = only.props;
    const extra: ControlProps = {};
    if (description) extra['aria-describedby'] = [own['aria-describedby'], descId].filter(Boolean).join(' ');
    if (!forId && (labelable || GROUPS.has(kind)) && !own['aria-label'] && !own['aria-labelledby']) {
      extra['aria-labelledby'] = labelId;
    }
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
