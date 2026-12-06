import React from 'react';
import { Badge } from './Badge';
import { Indicator } from './Indicator';

/**
 * 아이콘 모서리의 개수 · 점 — Dock 항목과 AppBarAction이 함께 쓴다(내부용, `index.ts`로 공개하지 않는다).
 * 수 > 0이면 개수(99+), `true`면 점, 0 · `false` · 없음이면 아무것도 없다.
 */
export type IconBadgeValue = number | boolean | undefined;

const shown = (badge: IconBadgeValue) => badge === true || (typeof badge === 'number' && badge > 0);

/** 화면 낭독기가 읽을 문구. 보이는 개수는 aria-hidden이라 이 문구가 대신한다 */
export function iconBadgeText(badge: IconBadgeValue, label?: string): string | undefined {
  if (!shown(badge)) return undefined;
  if (label) return label;
  return badge === true ? '새 소식 있음' : `${badge}개`;
}

/** 아이콘을 감싸 모서리에 Badge를 띄운다. 버튼 · 링크 안에 들어가므로 `span` */
export function BadgedIcon({ icon, badge }: { icon: React.ReactNode; badge: IconBadgeValue }) {
  const item = !shown(badge) ? undefined : badge === true ? (
    <Badge dot color="error" size="xs" aria-hidden="true" />
  ) : (
    <Badge count={badge as number} color="error" size="xs" aria-hidden="true" />
  );
  return (
    <Indicator as="span" item={item}>
      {icon}
    </Indicator>
  );
}
