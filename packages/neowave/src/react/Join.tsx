import React, { forwardRef, useCallback, useRef, useState } from 'react';
import { useActiveIndicator } from './motion';
import { cx } from './utils';

/** 토글 그룹처럼 쓸 때 "선택된" 직접 자식. 하이라이트가 이 자식 뒤로 미끄러진다 */
const SELECTED =
  ':scope > :is([aria-pressed="true"], [aria-selected="true"], input:checked, :has(> input:is([type="radio"], [type="checkbox"]):checked))';

export type JoinDirection = 'horizontal' | 'vertical';

const DIRECTION: Record<JoinDirection, string> = {
  horizontal: 'nw-join--horizontal',
  vertical: 'nw-join--vertical',
};

export interface JoinProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 이어붙이는 방향
   * @default 'horizontal'
   */
  direction?: JoinDirection;

  children: React.ReactNode;
}

export interface JoinItemProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 렌더할 태그. 기본은 `div`다. 버튼·입력은 `Join`의 직접 자식으로 두면 되므로
   * 감쌀 필요가 없다. 글자·아이콘 같은 임의 내용을 붙일 때 쓴다.
   */
  as?: React.ElementType;

  children: React.ReactNode;
}

/**
 * NEOWAVE Join — `nw-join`
 *
 * 여러 요소를 붙여서 하나의 덩어리로 보이게 한다.
 * **직접 자식은 모두 이어 붙는다.** 안쪽 모서리는 각지고, 바깥 모서리만 둥글다
 * (가로는 알약, 세로는 필드 라운드). 별도 클래스가 필요 없다.
 *
 * @example
 * ```tsx
 * <Join>
 *   <Button>이전</Button>
 *   <Button>다음</Button>
 * </Join>
 *
 * <Join>
 *   <Join.Item style={{ paddingInline: '0.75rem', border: '1px solid var(--nw-line-strong)', background: 'var(--nw-elevated)' }}>https://</Join.Item>
 *   <Input placeholder="example.com" />
 * </Join>
 * ```
 */
const Join = forwardRef<HTMLDivElement, JoinProps>(({
  direction = 'horizontal',
  className,
  children,
  onChange,
  ...props
}, ref) => {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // 선택된 자식이 있으면 그 뒤의 하이라이트가 미끄러진다(join.css ::before). 없으면 data-indicator="hidden".
  // 부모가 aria-pressed 등을 바꾸면 children이 바뀌어 다시 재고, 비제어 radio/checkbox는 change로 다시 잰다.
  const [changes, setChanges] = useState(0);
  useActiveIndicator(innerRef, { active: SELECTED, deps: [children, direction, changes] });

  return (
    <div
      ref={setRefs}
      className={cx('nw-join', DIRECTION[direction], className)}
      onChange={(event) => {
        setChanges((count) => count + 1);
        onChange?.(event);
      }}
      {...props}
    >
      {children}
    </div>
  );
});

Join.displayName = 'Join';

/** Join.Item — 임의 내용을 Join 안에 붙이는 얇은 래퍼 (`nw-join__item`) */
export const JoinItem = forwardRef<HTMLDivElement, JoinItemProps>(({
  as: Component = 'div',
  className,
  children,
  ...props
}, ref) => (
  <Component ref={ref} className={cx('nw-join__item', className)} {...props}>
    {children}
  </Component>
));

JoinItem.displayName = 'JoinItem';

export interface JoinComponent
  extends React.ForwardRefExoticComponent<JoinProps & React.RefAttributes<HTMLDivElement>> {
  Item: typeof JoinItem;
}

const JoinWithSubcomponents = Join as JoinComponent;
JoinWithSubcomponents.Item = JoinItem;

export { JoinWithSubcomponents as Join };
export default JoinWithSubcomponents;
