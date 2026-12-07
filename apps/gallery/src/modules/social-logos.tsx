/*
 * 소셜 로그인 로고 마크 — 카카오 · 네이버 · 구글.
 * 남의 상표라 각 회사 가이드의 공식 색을 그대로 쓴다(그림 파일과 같은 취급 — NEOWAVE 토큰이 아니다).
 * 버튼 자체는 NEOWAVE 회색 버튼이고, 색은 이 마크에만 있다. 장식이라 aria-hidden; 이름은 버튼 글자가 맡는다.
 */

interface MarkProps {
  size?: number;
}

/** 카카오 — 노란 바탕 위 검은 말풍선 */
export function KakaoMark({ size = 20 }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect width="24" height="24" rx="6" fill="#FEE500" />
      <path
        fill="#191919"
        d="M12 5.5c-4.14 0-7.5 2.6-7.5 5.82 0 2.08 1.4 3.9 3.5 4.93l-.9 3.27c-.08.29.25.52.5.35l3.87-2.57c.17.01.35.02.53.02 4.14 0 7.5-2.6 7.5-5.82S16.14 5.5 12 5.5z"
      />
    </svg>
  );
}

/** 네이버 — 초록 바탕 위 흰 N */
export function NaverMark({ size = 20 }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect width="24" height="24" rx="6" fill="#03C75A" />
      <path fill="#FFFFFF" d="M7 6.5h3.4l3.3 4.9V6.5H17v11h-3.4l-3.3-4.9v4.9H7z" />
    </svg>
  );
}

/** 구글 — 네 색 G */
export function GoogleMark({ size = 20 }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
