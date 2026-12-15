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

  /**
   * 세그먼트 컨트롤 모양. 묶음 바깥에 입력란과 같은 테두리·라운드·그림자를 두고, 자식은 테두리 없이
   * 안쪽으로 들어간 둥근 칸이 된다(hover도 같은 모양). 선택된 자식(`aria-pressed` 등)은 미끄러지는
   * 하이라이트로 표시된다. 기간·보기 전환·정렬처럼 **하나를 고르는 토글 그룹**에 쓴다.
   * 자식 `Button`의 `variant`·`color`는 적용되지 않고, 높이는 같은 `size`의 Select·Input과 같다.
   * `role="group"`이 기본으로 붙으니 `aria-label`로 무엇을 고르는지만 알려 주면 된다.
   * @default false
   */
  segmented?: boolean;

  /**
   * 부모 폭을 꽉 채우고 자식을 같은 폭으로 나눈다(가로 방향). 글이 칸 가운데 놓이므로 자식 `Button`의
   * 좌우 여백은 4px로 줄어든다 — 좁은 칸에서도 글이 잘리지 않게 화면 CSS로 여백을 덮을 필요가 없다.
   * @default false
   */
  fill?: boolean;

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
 * 하나를 고르는 토글 그룹(기간, 보기 전환 등)은 `segmented`로 만든다. 화면마다 따로 꾸미지 않는다.
 *
 * @example
 * ```tsx
 * <Join>
 *   <Button>이전</Button>
 *   <Button>다음</Button>
 * </Join>
 *
 * <Join segmented aria-label="기간">
 *   {periods.map((p) => (
 *     <Button key={p} size="sm" aria-pressed={period === p} onClick={() => setPeriod(p)}>{p}</Button>
 *   ))}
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
  segmented = false,
  fill = false,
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
      className={cx(
        'nw-join',
        DIRECTION[direction],
        segmented && 'nw-join--segmented',
        fill && 'nw-join--fill',
        className,
      )}
      // A segmented group names its choice (aria-label); the name needs a role to be read. A role in props wins.
      role={segmented ? 'group' : undefined}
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
