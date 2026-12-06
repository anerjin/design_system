import './social-art.css';
import { cx } from '@neowave/core';

/*
 * 소셜 게시물 그림 — 사진 대신 그린 회색조 장면(노을 바다)과 무늬 8가지.
 * 소셜 피드(SocialPostModule)의 사진 칸과 프로필 카드(ProfileCardModule)의 격자 칸이 같이 쓴다.
 * 부모를 꽉 채운다(position: absolute; inset: 0) — 크기 · 비율 · 모서리는 부모가 정한다.
 * 테마와 상관없이 같은 그림이 되도록 neutral 팔레트 · 라이트 모드로 그린다. 장식이라 aria-hidden — 설명은 부모가 단다.
 */

export type SocialArtName = 'sunset' | 'arch' | 'grid' | 'night' | 'type' | 'dots' | 'rain' | 'rings' | 'stripes';

const ART: Record<SocialArtName, string> = {
  sunset: 'social-art--sunset',
  arch: 'social-art--arch',
  grid: 'social-art--grid',
  night: 'social-art--night',
  type: 'social-art--type',
  dots: 'social-art--dots',
  rain: 'social-art--rain',
  rings: 'social-art--rings',
  stripes: 'social-art--stripes',
};

export const SOCIAL_ARTS = Object.keys(ART) as SocialArtName[];

export interface SocialArtProps {
  art: SocialArtName;
  className?: string;
}

export function SocialArt({ art, className }: SocialArtProps) {
  return (
    <span className={cx('social-art', ART[art], className)} data-nw-palette="neutral" data-nw-mode="light" aria-hidden="true">
      {art === 'sunset' && (
        <>
          <span className="social-art-sun" />
          <span className="social-art-sea" />
          <span className="social-art-peak" />
        </>
      )}
    </span>
  );
}
