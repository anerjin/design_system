import React, { forwardRef } from 'react';
import { Icon } from './Icon';
import { cx } from './utils';

export type ListVariant = 'card' | 'plain';
export type ListItemTone = 'default' | 'error';

const VARIANT: Record<ListVariant, string | undefined> = {
  card: undefined,
  plain: 'nw-list--plain',
};

const TONE: Record<ListItemTone, string | undefined> = {
  default: undefined,
  error: 'nw-list__row--error',
};

export interface ListItem {
  /** 고유 식별자 */
  id: string;

  /** 왼쪽 영역 (아바타·아이콘·번호) */
  leading?: React.ReactNode;

  /** 본문. 남는 폭을 차지한다. 누르는 행(onClick·href)이면 `<div>` 대신 `<span>`으로 쓴다 */
  content: React.ReactNode;

  /** 본문 아래로 줄바꿈되는 보조 내용 */
  wrapped?: React.ReactNode;

  /** 오른쪽 영역 (값·Badge·버튼 등). 누르는 행에서는 값·Badge처럼 누를 수 없는 것만 */
  trailing?: React.ReactNode;

  /**
   * 행 전체를 누르는 버튼으로 만든다(다음 화면으로 넘어가기 · 고르기).
   * 행 안에 Toggle · Button 같은 다른 컨트롤이 있으면 쓰지 않는다 — 버튼 안에 버튼을 둘 수 없다.
   */
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;

  /** 행 전체를 링크로 만든다(onClick과 함께 주면 링크 + 클릭 핸들러) */
  href?: string;

  /** 오른쪽 끝에 꺾쇠 — 누르면 다음 화면으로 넘어간다는 표시. trailing 뒤에 붙는다 */
  chevron?: boolean;

  /** 위험한 동작의 행(로그아웃 · 삭제) — 글자를 error로 */
  tone?: ListItemTone;

  /** 누르는 행의 접근성 이름. 주지 않으면 행의 글자 전체 */
  label?: string;

  /** 누르는 행을 끈다 */
  disabled?: boolean;
}

// `title`은 HTML의 툴팁 속성과 이름이 겹치므로 걷어내고 새로 정의한다
export interface ListProps extends Omit<React.HTMLAttributes<HTMLUListElement>, 'title'> {
  /** 항목 목록. 주지 않으면 `children`을 그대로 렌더한다 */
  items?: ListItem[];

  /** 목록 위에 붙일 제목 */
  title?: React.ReactNode;

  /**
   * card: 테두리 · 바탕이 있는 상자 / plain: 테두리 · 바탕 없이 놓인 자리의 폭 그대로(모바일 화면의 구역)
   * @default 'card'
   */
  variant?: ListVariant;

  children?: React.ReactNode;
}

function RowParts({ item, pressable }: { item: ListItem; pressable: boolean }) {
  const Part = pressable ? 'span' : 'div';
  return (
    <>
      {item.leading}
      <Part className="nw-list__grow">{item.content}</Part>
      {item.wrapped && <Part className="nw-list__wrap">{item.wrapped}</Part>}
      {item.trailing}
      {item.chevron && <Icon name="chevron-right" size={16} className="nw-list__chevron" aria-hidden="true" />}
    </>
  );
}

function Row({ item }: { item: ListItem }) {
  const tone = TONE[item.tone ?? 'default'];
  if (item.href !== undefined) {
    return (
      <li className="nw-list__item">
        <a
          href={item.disabled ? undefined : item.href}
          className={cx('nw-list__row', 'nw-list__row--action', tone)}
          aria-label={item.label}
          aria-disabled={item.disabled || undefined}
          onClick={item.disabled ? (event) => event.preventDefault() : item.onClick}
        >
          <RowParts item={item} pressable />
        </a>
      </li>
    );
  }
  if (item.onClick) {
    return (
      <li className="nw-list__item">
        <button
          type="button"
          className={cx('nw-list__row', 'nw-list__row--action', tone)}
          aria-label={item.label}
          disabled={item.disabled}
          onClick={item.onClick}
        >
          <RowParts item={item} pressable />
        </button>
      </li>
    );
  }
  return (
    <li className={cx('nw-list__row', tone)}>
      <RowParts item={item} pressable={false} />
    </li>
  );
}

/**
 * NEOWAVE List — `nw-list`
 *
 * `nw-list__row` 안의 자식은 한 줄에 순서대로 배치되고, `nw-list__grow`가 붙은 칸이
 * 남는 폭을 차지한다. `nw-list__wrap`은 다음 줄로 넘어간다.
 * `items` 대신 `children`으로 직접 그릴 때도 같은 클래스를 붙인다.
 *
 * 항목에 `onClick`이나 `href`를 주면 행 전체가 버튼 · 링크가 된다(`chevron`으로 오른쪽 꺾쇠).
 * 행 안에 Toggle 같은 다른 컨트롤이 있으면 onClick 없이 쓴다 — 버튼 안에 버튼을 둘 수 없다.
 * 모바일 화면처럼 상자 없이 폭 그대로 놓으려면 `variant="plain"`.
 *
 * @example
 * ```tsx
 * <List
 *   title="최근 재생"
 *   items={[
 *     {
 *       id: '1',
 *       leading: <Avatar src="/a.jpg" size="xs" />,
 *       content: <><div>Dio Lupa</div><div style={{ fontSize: 'var(--nw-text-xs)', color: 'var(--nw-ink-muted)' }}>Remaining Reason</div></>,
 *       trailing: <Button variant="ghost" shape="circle" size="sm"><Icon name="play" size="1em"  /></Button>,
 *     },
 *   ]}
 * />
 * ```
 */
export const List = forwardRef<HTMLUListElement, ListProps>(({
  items,
  title,
  variant = 'card',
  className,
  children,
  ...props
}, ref) => (
  <ul
    ref={ref}
    className={cx('nw-list', VARIANT[variant], className)}
    {...props}
  >
    {title && (
      <li className="nw-list__title">{title}</li>
    )}

    {items ? items.map((item) => <Row key={item.id} item={item} />) : children}
  </ul>
));

List.displayName = 'List';

export default List;
