import React, { forwardRef } from 'react';
import { Icon } from './Icon';
import { cx } from './utils';

export type ListVariant = 'card' | 'plain';
export type ListItemTone = 'default' | 'error';
export type ListSize = 'sm' | 'md';

const VARIANT: Record<ListVariant, string | undefined> = {
  card: undefined,
  plain: 'nw-list--plain',
};

const SIZE: Record<ListSize, string | undefined> = {
  sm: 'nw-list--sm',
  md: undefined,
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

  /**
   * 본문 바로 아래 흐린 한 줄(계좌 번호 · 마지막 메시지 · 설정 설명). 넘치면 말줄임.
   * 주면 본문은 이름 줄이 되어 조금 굵어진다
   */
  description?: React.ReactNode;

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

  /** 지금 보고 있는 행(설정 메뉴 · 목록-상세) — 선택색 바탕, `aria-current` */
  selected?: boolean;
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

  /**
   * 크기 — sm은 낮은 줄 · 작은 글자(사이드바 · 팝오버 · 좁은 패널)
   * @default 'md'
   */
  size?: ListSize;

  children?: React.ReactNode;
}

function RowParts({ item, pressable }: { item: ListItem; pressable: boolean }) {
  const Part = pressable ? 'span' : 'div';
  return (
    <>
      {item.leading}
      {item.description != null ? (
        <Part className="nw-list__grow">
          <Part className="nw-list__label">{item.content}</Part>
          <Part className="nw-list__description">{item.description}</Part>
        </Part>
      ) : (
        <Part className="nw-list__grow">{item.content}</Part>
      )}
      {item.wrapped && <Part className="nw-list__wrap">{item.wrapped}</Part>}
      {item.trailing}
      {item.chevron && <Icon name="chevron-right" size={16} className="nw-list__chevron" aria-hidden="true" />}
    </>
  );
}

function Row({ item }: { item: ListItem }) {
  const tone = TONE[item.tone ?? 'default'];
  const selected = item.selected && 'nw-list__row--selected';
  if (item.href !== undefined) {
    return (
      <li className="nw-list__item">
        <a
          href={item.disabled ? undefined : item.href}
          className={cx('nw-list__row', 'nw-list__row--action', tone, selected)}
          aria-label={item.label}
          aria-current={item.selected ? 'page' : undefined}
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
          className={cx('nw-list__row', 'nw-list__row--action', tone, selected)}
          aria-label={item.label}
          aria-current={item.selected || undefined}
          disabled={item.disabled}
          onClick={item.onClick}
        >
          <RowParts item={item} pressable />
        </button>
      </li>
    );
  }
  return (
    <li className={cx('nw-list__row', tone, selected)} aria-current={item.selected || undefined}>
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
 * 모바일 화면처럼 상자 없이 폭 그대로 놓으려면 `variant="plain"`, 좁은 패널은 `size="sm"`.
 * 이름 아래 흐린 한 줄은 항목의 `description`, 지금 보고 있는 행은 `selected`.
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
  size = 'md',
  className,
  children,
  ...props
}, ref) => (
  <ul
    ref={ref}
    className={cx('nw-list', VARIANT[variant], SIZE[size], className)}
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
