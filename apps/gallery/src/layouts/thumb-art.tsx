import './thumb-art.css';
import type { ReactNode } from 'react';
import { Icon, type IconName } from '@neowave/core';

/*
 * 썸네일 그림 — 상품·강의·서비스 사진 대신 쓰는 회색조 CSS 그림(톤 그라디언트 + 아이콘).
 * 쇼핑몰·강의 목록/상세·서비스 마켓이 같이 쓴다. 장식이라 aria-hidden; 이름은 카드 제목이 맡는다.
 */

export type ThumbTone = 1 | 2 | 3 | 4;
export type ThumbRatio = 'wide' | 'photo' | 'square';

const RATIO: Record<ThumbRatio, string> = {
  wide: 'thumb-art--wide',
  photo: 'thumb-art--photo',
  square: 'thumb-art--square',
};

export interface ThumbArtProps {
  tone: ThumbTone;
  icon: IconName;
  /** wide 16:9 · photo 4:3 · square 1:1 @default 'photo' */
  ratio?: ThumbRatio;
  /** 아이콘 크기(px) @default 36 */
  iconSize?: number;
  /** 모서리를 둥글게(카드 밖에 홀로 놓일 때) */
  rounded?: boolean;
  /** 그림 위에 얹을 것(재생 단추 등) — 그림 가운데에 놓인다 */
  children?: ReactNode;
  className?: string;
}

export function ThumbArt({ tone, icon, ratio = 'photo', iconSize = 36, rounded, children, className }: ThumbArtProps) {
  return (
    <span className={['thumb-art', RATIO[ratio], rounded && 'thumb-art--rounded', className].filter(Boolean).join(' ')} data-tone={tone}>
      <Icon name={icon} size={iconSize} aria-hidden="true" />
      {children}
    </span>
  );
}
