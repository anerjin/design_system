import React, { forwardRef, useEffect, useId, useState } from 'react';
import { cx } from './utils';

export type AccordionVariant = 'bordered' | 'ghost' | 'filled' | 'flush';
export type AccordionHeadingLevel = 2 | 3 | 4 | 5 | 6;
export type AccordionIcon = 'arrow' | 'plus' | 'none';

const VARIANT: Record<AccordionVariant, string> = {
  bordered: 'nw-accordion--bordered',
  ghost: 'nw-accordion--ghost',
  filled: 'nw-accordion--filled',
  flush: 'nw-accordion--flush',
};

const HEADING: Record<AccordionHeadingLevel, 'h2' | 'h3' | 'h4' | 'h5' | 'h6'> = {
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
};

const ICON: Record<AccordionIcon, string> = {
  arrow: 'nw-accordion--arrow',
  plus: 'nw-accordion--plus',
  none: '',
};

export interface AccordionItem {
  id: string;
  title: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccordionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** 아코디언 항목 목록 */
  items: AccordionItem[];

  /** 처음에 열려 있을 항목 id 목록 (비제어) */
  defaultActiveIds?: string[];

  /** 열려 있는 항목 id 목록 (제어) */
  activeIds?: string[];

  /**
   * 한 번에 하나만 열리게 한다
   * @default false
   */
  exclusive?: boolean;

  /**
   * 항목 외형. `flush`는 사이드바·패널 안의 목차처럼 칸 없이 구분선으로 나뉘고,
   * 펼친 본문에 안쪽 여백이 없다(목록·메뉴를 그대로 넣는다)
   * @default 'bordered'
   */
  variant?: AccordionVariant;

  /**
   * 항목 제목을 감쌀 제목 수준. 문서 개요에 항목이 나와야 할 때(목차의 장, FAQ 묶음) 준다
   */
  headingLevel?: AccordionHeadingLevel;

  /**
   * 펼침 표시 아이콘
   * @default 'arrow'
   */
  icon?: AccordionIcon;

  /** 열린 항목이 바뀔 때 호출된다 */
  onChange?: (activeIds: string[]) => void;
}

/**
 * NEOWAVE Accordion — `nw-accordion`
 *
 * 열림 상태는 React가 쥐고 항목에 `is-open`을 붙인다. 패널은 CSS grid 행 높이(0fr → 1fr)로
 * 펼쳐지므로 높이를 재는 JS가 필요 없다. 닫힌 패널은 보조기기에서도 감춰진다.
 *
 * @example
 * ```tsx
 * <Accordion
 *   exclusive
 *   defaultActiveIds={['a']}
 *   items={[
 *     { id: 'a', title: '계정은 어떻게 만드나요?', content: '가입 버튼을 누르세요.' },
 *     { id: 'b', title: '비밀번호를 잊었어요', content: '재설정 링크를 보내드립니다.' },
 *   ]}
 * />
 * ```
 */
export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(({
  items,
  defaultActiveIds = [],
  activeIds,
  exclusive = false,
  variant = 'bordered',
  icon = 'arrow',
  headingLevel,
  onChange,
  className,
  ...props
}, ref) => {
  const isControlled = activeIds !== undefined;
  const Heading = headingLevel ? HEADING[headingLevel] : null;
  const [openIds, setOpenIds] = useState<string[]>(activeIds ?? defaultActiveIds);
  // 같은 id를 쓰는 Accordion이 한 페이지에 둘 있어도 패널 id가 겹치지 않게 한다
  const baseId = useId();

  useEffect(() => {
    if (isControlled && activeIds) setOpenIds(activeIds);
  }, [activeIds, isControlled]);

  const toggle = (id: string) => {
    const isOpen = openIds.includes(id);
    const next = exclusive
      ? (isOpen ? [] : [id])
      : (isOpen ? openIds.filter((v) => v !== id) : [...openIds, id]);

    if (!isControlled) setOpenIds(next);
    onChange?.(next);
  };

  return (
    <div
      ref={ref}
      className={cx('nw-accordion', VARIANT[variant], ICON[icon], className)}
      {...props}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const trigger = (
          <div
            className="nw-accordion__trigger"
            role="button"
            tabIndex={item.disabled ? -1 : 0}
            aria-expanded={isOpen}
            aria-controls={`${baseId}accordion-panel-${item.id}`}
            aria-disabled={item.disabled}
            onClick={() => !item.disabled && toggle(item.id)}
            onKeyDown={(event) => {
              if (item.disabled) return;
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggle(item.id);
              }
            }}
          >
            {item.title}
          </div>
        );

        return (
          <div
            key={item.id}
            className={cx(
              'nw-accordion__item',
              isOpen && 'is-open',
              item.disabled && 'is-disabled',
            )}
          >
            {Heading ? <Heading className="nw-accordion__heading">{trigger}</Heading> : trigger}
            <div
              id={`${baseId}accordion-panel-${item.id}`}
              className="nw-accordion__panel"
              role="region"
            >
              <div className="nw-accordion__content">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
});

Accordion.displayName = 'Accordion';

export default Accordion;
