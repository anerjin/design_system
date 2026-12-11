/**
 * NEOWAVE 스타일 테마와 브랜드 색 프리셋 목록.
 *
 * 테마 CSS(`src/styles/themes/<id>.css`)는 `[data-nw-theme='<id>']` 안에서 토큰만 바꾼다.
 * 이 파일은 그 테마들의 표시 이름·설명·웹폰트·견본색을 담는다. 테마 고르개, Storybook 툴바,
 * 첫 페인트 스크립트(`themeScript`)가 이 목록을 읽는다. 테마를 추가하면 CSS 파일과 여기 둘 다 등록한다.
 *
 * 스타일 키워드의 출처: 정채린, 「그래픽 디자인의 대표적인 스타일과 미감 정리」(brunch, 2026-05-24).
 * 그 글은 키워드만 정리했고 수치는 없다. 토큰 값은 NEOWAVE가 정했다.
 */

export interface NeowaveThemeInfo {
  /** `data-nw-theme` 값 */
  id: string;
  /** 표시 이름 */
  label: string;
  /** 영문 이름 */
  labelEn: string;
  /** 한 줄 설명 */
  description: string;
  /** 스타일을 설명하는 키워드 */
  keywords: readonly string[];
  /**
   * 고를 때 불러올 웹폰트 스타일시트 URL. 코어 CSS는 `@font-face`를 싣지 않는다.
   * 비어 있으면 Pretendard(기본 글꼴)만 쓴다.
   */
  fonts: readonly string[];
  /** 고르개 견본: [바탕, 글자, 프라이머리] (라이트 기준) */
  swatch: readonly [canvas: string, ink: string, primary: string];
}

export const NEOWAVE_STYLE_THEMES = [
  {
    id: 'neowave',
    label: '네오웨이브',
    labelEn: 'NEOWAVE',
    description: '흰색과 검은색 사이의 순수 회색, 알약 버튼, 큰 라운드, 중립 그림자.',
    keywords: ['회색조', '알약 버튼', '큰 라운드', '섬세한 모션'],
    fonts: [],
    swatch: ['#fafafa', '#171717', '#171717'],
  },
  {
    id: 'swiss',
    label: '스위스',
    labelEn: 'Swiss',
    description: '그리드와 산세리프, 감정 없는 권위. 각진 모양, 그림자 없음, 스위스 레드.',
    keywords: ['그리드', '산세리프', '비대칭', '정보 중심'],
    fonts: [],
    swatch: ['#ffffff', '#111111', '#cc3333'],
  },
  {
    id: 'brutalism',
    label: '네오 브루탈리즘',
    labelEn: 'Neo Brutalism',
    description: '두꺼운 검정 선, 딱딱한 오프셋 그림자, 일부러 안 다듬은 느낌.',
    keywords: ['투박함', '검정 선', '하드 그림자', '친절함 거부'],
    fonts: ['https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap'],
    swatch: ['#fffdf2', '#000000', '#ffde03'],
  },
  {
    id: 'aero',
    label: '프루티거 에어로',
    labelEn: 'Frutiger Aero',
    description: '푸른 하늘, 유리 UI, 초록 잎, 물방울. 반투명 표면과 광택.',
    keywords: ['푸른 하늘', '유리 UI', '초록 잎', '물방울'],
    fonts: [],
    swatch: ['#e8f4ff', '#0b2540', '#1e90ff'],
  },
  {
    id: 'luxury',
    label: '럭셔리 인스티튜셔널',
    labelEn: 'Luxury Institutional',
    description: '미술관과 명품 브랜드의 정적. 세리프 제목, 대문자 라벨, 헤어라인.',
    keywords: ['미술관', '갤러리', '세리프', '은행 + 성당 + 패션쇼'],
    fonts: ['https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Noto+Serif+KR:wght@400;600&display=swap'],
    swatch: ['#f5f3ee', '#1b1b1b', '#1b1b1b'],
  },
  {
    id: 'glass',
    label: '글래스모피즘',
    labelEn: 'Glassmorphism',
    description: '색 없는 반투명 유리 상자 뒤로 여러 색 빛이 비친다. 흐린 팝업, 밝은 윗변, 부드러운 그림자.',
    keywords: ['무색 유리', '흐림', '여러 색 빛', '빛나는 테두리'],
    fonts: [],
    swatch: ['#fafafa', '#171717', '#171717'],
  },
] as const satisfies readonly NeowaveThemeInfo[];

export type NeowaveStyleTheme = (typeof NEOWAVE_STYLE_THEMES)[number]['id'];

/** 기본 스타일 테마. `data-nw-theme`이 없을 때도 tokens.css의 `:root`가 이 테마다. */
export const DEFAULT_STYLE_THEME: NeowaveStyleTheme = 'neowave';

export interface NeowaveBrandPreset {
  /** `data-nw-brand` 값 */
  id: string;
  label: string;
  /** 라이트 모드 채움색. 다크 채움·글자색은 brand.css가 파생한다. */
  color: string;
}

/** 브랜드 색 프리셋. 값은 brand.css의 `[data-nw-brand='<id>']`와 같아야 한다(테스트가 확인). */
export const BRAND_PRESETS = [
  { id: 'blue', label: '파랑', color: '#2563eb' },
  { id: 'indigo', label: '남색', color: '#4f46e5' },
  { id: 'violet', label: '보라', color: '#7c3aed' },
  { id: 'pink', label: '분홍', color: '#db2777' },
  { id: 'red', label: '빨강', color: '#dc2626' },
  { id: 'orange', label: '주황', color: '#ea580c' },
  { id: 'green', label: '초록', color: '#15803d' },
  { id: 'teal', label: '청록', color: '#0f766e' },
] as const satisfies readonly NeowaveBrandPreset[];

export type NeowaveBrandPresetId = (typeof BRAND_PRESETS)[number]['id'];

export function findStyleTheme(id: string | null | undefined): NeowaveThemeInfo | undefined {
  return NEOWAVE_STYLE_THEMES.find((theme) => theme.id === id);
}

export function findBrandPreset(id: string | null | undefined): NeowaveBrandPreset | undefined {
  return BRAND_PRESETS.find((preset) => preset.id === id);
}
