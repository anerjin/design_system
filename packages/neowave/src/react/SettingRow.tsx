import React, { forwardRef, useId } from 'react';
import { AutoHeight } from './AutoHeight';
import { cx } from './utils';

/** 이름 · 설명과 컨트롤의 배치 — 한 줄(컨트롤이 오른쪽 끝) · 쌓기(컨트롤이 아래에서 폭을 채움) */
export type SettingRowLayout = 'inline' | 'stacked';

const LAYOUT: Record<SettingRowLayout, string> = {
  inline: 'nw-setting-row--inline',
  stacked: 'nw-setting-row--stacked',
};

/** 줄 묶음 — 놓인 상자의 여백에 붙는 줄들(plain) · 제 테두리와 안쪽 여백이 있는 상자(card) */
export type SettingGroupVariant = 'plain' | 'card';

const GROUP_VARIANT: Record<SettingGroupVariant, string> = {
  plain: 'nw-setting-group--plain',
  card: 'nw-setting-group--card',
};

export interface SettingRowProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 설정 이름 */
  label: React.ReactNode;

  /** 이름 아래 설명. 컨트롤의 `aria-describedby`로 이어진다 */
  description?: React.ReactNode;

  /** 앞쪽 아이콘(장식) — 둥근 네모 타일에 담는다 */
  icon?: React.ReactNode;

  /**
   * 배치. stacked는 컨트롤이 이름 · 설명 아래로 내려가 줄 폭을 채운다 — 슬라이더 · 나눔 버튼 · 긴 입력칸
   * @default 'inline'
   */
  layout?: SettingRowLayout;

  /**
   * 줄 아래 덧붙는 내용(켜면 나오는 링크 · 세부 설정). 바뀌면 높이가 부드럽게 열리고 닫힌다 —
   * 켤 때만 보이려면 `detail={on && …}`. 아이콘이 있으면 글자 줄에 맞춰 들여 쓴다
   */
  detail?: React.ReactNode;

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
const GROUPS = new Set(['RadioGroup', 'SwatchGroup', 'Join']);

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
 * 설정 한 줄: (아이콘) 이름 + 설명 | 컨트롤(`layout="stacked"`면 아래에서 폭을 채움) + 켜면 나오는 덧붙임(`detail`).
 * 여러 줄은 `SettingGroup`으로 묶어 구분선으로 나눈다. 폼 컨트롤이면 이름이 그 `<label>`이 되어 이름을 눌러도 Toggle이 바뀌고,
 * 설명은 컨트롤이 읽을 때 함께 읽힌다(버튼은 제 글이 이름이고 설명만 붙는다). 좁으면 컨트롤이 다음 줄로 내려간다.
 * 줄 사이 간격·구분선은 놓는 화면이 정한다(`SettingGroup`이 정해 준다).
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
  layout = 'inline',
  detail,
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
    <div ref={ref} className={cx('nw-setting-row', LAYOUT[layout], className)} {...props}>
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
      {detail !== undefined && (
        <AutoHeight className="nw-setting-row__detail">
          {detail !== null && detail !== false && <div className="nw-setting-row__detail-body">{detail}</div>}
        </AutoHeight>
      )}
    </div>
  );
});

SettingRow.displayName = 'SettingRow';

export interface SettingGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * plain은 놓인 상자(카드 · 패널)의 여백에 붙어 첫 줄 위 · 끝 줄 아래 여백이 없고, card는 제 테두리 · 바탕 · 안쪽 여백을 가진다
   * @default 'plain'
   */
  variant?: SettingGroupVariant;

  /** SettingRow들. 줄에 딸린 내용과 함께 감싼 요소도 한 칸으로 나뉜다 */
  children: React.ReactNode;
}

/**
 * NEOWAVE SettingGroup — `nw-setting-group`
 *
 * SettingRow 여러 줄을 구분선으로 나눈 묶음. 줄마다 위아래 여백을 주고, plain은 놓인 카드의 여백에 맞춰
 * 첫 줄 위 · 끝 줄 아래를 비운다. 이름을 주면(`aria-label` · `aria-labelledby`) `role="group"`이 된다.
 *
 * @example
 * ```tsx
 * <SettingGroup variant="card" aria-label="알림">
 *   <SettingRow label="멘션"><Toggle id="mention" /></SettingRow>
 *   <SettingRow label="주간 요약"><Toggle id="digest" /></SettingRow>
 * </SettingGroup>
 * ```
 */
export const SettingGroup = forwardRef<HTMLDivElement, SettingGroupProps>(
  ({ variant = 'plain', className, children, ...props }, ref) => {
    const named = !!(props['aria-label'] || props['aria-labelledby']);
    return (
      <div
        ref={ref}
        role={named ? 'group' : undefined}
        className={cx('nw-setting-group', GROUP_VARIANT[variant], className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

SettingGroup.displayName = 'SettingGroup';

export default SettingRow;
