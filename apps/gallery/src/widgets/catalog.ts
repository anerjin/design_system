import type { IconName } from '@neowave/core';

/**
 * 위젯 — 홈 화면에 놓는 작은 타일 하나 분량의, 혼자 도는 기능(시계 · 날씨 · 걸음 수 …).
 * `#/widgets` 격자에 분류별로 놓이고 PAGE ID는 `NW-W-<ID>`(`#/widgets?widget=NW-W-<ID>`).
 */
export interface WidgetDefinition {
  /** 케밥, 고유 — CSS 접두사 `wg-<id>-`, 파일 `wg-<id>.css` */
  id: string;
  pageId: string;
  /** 타일 아래 이름(한국어, 짧게) */
  title: string;
  /** 한 줄 설명 — 무엇이 움직이고 무엇을 누르는지 */
  description: string;
  category: WidgetCategory;
  icon: IconName;
  /** 화면에 보이는 core 컴포넌트(간접으로 쓰는 Icon 포함) */
  components: string[];
  source: string;
  /** 두 칸(가로 2 : 세로 1) 타일 */
  wide?: boolean;
}

export const widgetCategories = ['시간', '날씨 · 환경', '건강', '미디어', '기기', '생활'] as const;
export type WidgetCategory = (typeof widgetCategories)[number];

export const widgetCatalog: WidgetDefinition[] = [
  // ---- 시간 ----
  {
    id: 'analog-clock',
    pageId: 'NW-W-ANALOG-CLOCK',
    title: '아날로그 시계',
    description: '60개 점 눈금 위로 초침이 흐릅니다. 누르면 째깍이는 초침으로 바뀝니다.',
    category: '시간',
    icon: 'clock',
    components: [],
    source: 'AnalogClockWidget.tsx',
  },
  {
    id: 'digital-clock',
    pageId: 'NW-W-DIGITAL-CLOCK',
    title: '디지털 시계',
    description: '콜론이 깜박이고 아래 점 띠가 초를 셉니다. 누르면 12 · 24시간을 바꿉니다.',
    category: '시간',
    icon: 'clock-3',
    components: ['DotMatrix', 'SlidingNumber'],
    source: 'DigitalClockWidget.tsx',
  },
  {
    id: 'world-clock',
    pageId: 'NW-W-WORLD-CLOCK',
    title: '세계 시계',
    description: '세 도시의 시각과 낮 · 밤을 함께 봅니다. 도시를 눌러 다른 도시로 바꿉니다.',
    category: '시간',
    icon: 'globe',
    components: ['Status'],
    source: 'WorldClockWidget.tsx',
  },
  {
    id: 'calendar',
    pageId: 'NW-W-CALENDAR',
    title: '달력',
    description: '오늘이 골라진 한 달 달력입니다. 화살표로 달을 넘기고 오늘 버튼으로 돌아옵니다.',
    category: '시간',
    icon: 'calendar',
    components: ['Calendar', 'Button'],
    source: 'CalendarWidget.tsx',
  },
  {
    id: 'focus-timer',
    pageId: 'NW-W-FOCUS-TIMER',
    title: '집중 타이머',
    description: '줄어드는 링으로 남은 시간을 봅니다. 15 · 25 · 50분, 시작 · 일시정지 · 처음부터.',
    category: '시간',
    icon: 'timer',
    components: ['RadialProgress', 'Join', 'Button', 'Icon'],
    source: 'FocusTimerWidget.tsx',
  },
  {
    id: 'year-dots',
    pageId: 'NW-W-YEAR-DOTS',
    title: '올해의 점',
    description: '올해 52주를 점으로 보고, 새해까지 남은 시간을 셉니다.',
    category: '시간',
    icon: 'calendar-days',
    components: ['DotMatrix', 'CountdownTimer'],
    source: 'YearDotsWidget.tsx',
  },
  // ---- 날씨 · 환경 ----
  {
    id: 'weather',
    pageId: 'NW-W-WEATHER',
    title: '날씨',
    description: '도는 햇살과 떠가는 구름, 앞으로 8시간 기온 선. 누르면 날씨가 바뀝니다.',
    category: '날씨 · 환경',
    icon: 'cloud-sun',
    components: ['Sparkline', 'SlidingNumber', 'Icon'],
    source: 'WeatherWidget.tsx',
  },
  {
    id: 'air-quality',
    pageId: 'NW-W-AIR-QUALITY',
    title: '대기 질',
    description: '떠다니는 먼지 점 위로 대기 질 지수와 상태를 보여 줍니다. 누르면 다음 측정값으로 바뀝니다.',
    category: '날씨 · 환경',
    icon: 'wind',
    components: ['DotMatrix', 'Badge', 'SlidingNumber', 'Status'],
    source: 'AirQualityWidget.tsx',
  },
  {
    id: 'compass',
    pageId: 'NW-W-COMPASS',
    title: '나침반',
    description: '바늘이 흔들리며 방향을 찾아 멈춥니다. 누르면 방향이 바뀝니다.',
    category: '날씨 · 환경',
    icon: 'compass',
    components: [],
    source: 'CompassWidget.tsx',
  },
  {
    id: 'sun-tracker',
    pageId: 'NW-W-SUN-TRACKER',
    title: '태양 위치',
    description: '해의 방위각과 고도를 원 위에 그립니다. 앞뒤로 시간을 옮겨 봅니다.',
    category: '날씨 · 환경',
    icon: 'sun',
    components: ['Badge', 'Button'],
    source: 'SunTrackerWidget.tsx',
  },
  // ---- 건강 ----
  {
    id: 'steps',
    pageId: 'NW-W-STEPS',
    title: '걸음 수',
    description: '목표 10,000보까지 링이 찹니다. 걷기를 더하거나 처음부터 셉니다.',
    category: '건강',
    icon: 'footprints',
    components: ['RadialProgress', 'CountingNumber', 'Badge', 'Button', 'Icon'],
    source: 'StepsWidget.tsx',
  },
  {
    id: 'heart-rate',
    pageId: 'NW-W-HEART-RATE',
    title: '심박수',
    description: '심박에 맞춰 심전도가 흐릅니다. 휴식 · 걷기 · 달리기를 고릅니다.',
    category: '건강',
    icon: 'heart-pulse',
    components: ['Sparkline', 'Join', 'Button', 'CountingNumber', 'Icon'],
    source: 'HeartRateWidget.tsx',
  },
  {
    id: 'sleep',
    pageId: 'NW-W-SLEEP',
    title: '수면',
    description: '깸 · 렘 · 얕은 잠 · 깊은 잠을 점 행렬로 그린 어젯밤 수면입니다. 화살표로 다른 밤을 봅니다.',
    category: '건강',
    icon: 'moon',
    components: ['DotMatrix', 'Button', 'Icon'],
    source: 'SleepWidget.tsx',
  },
  {
    id: 'activity-rings',
    pageId: 'NW-W-ACTIVITY-RINGS',
    title: '활동 링',
    description: '움직이기 · 운동 · 일어서기 세 링이 겹쳐 찹니다. 운동을 더해 봅니다.',
    category: '건강',
    icon: 'activity',
    components: ['RadialProgress', 'Status', 'CountingNumber', 'Button', 'Icon'],
    source: 'ActivityRingsWidget.tsx',
  },
  {
    id: 'weekly-focus',
    pageId: 'NW-W-WEEKLY-FOCUS',
    title: '주간 집중',
    description: '요일 × 시간대 몰입 시간을 점으로 봅니다. 칸을 누를 때마다 1시간씩 칠합니다.',
    category: '건강',
    icon: 'brain',
    components: ['DotMatrix', 'Button', 'Icon'],
    source: 'WeeklyFocusWidget.tsx',
    wide: true,
  },
  // ---- 미디어 ----
  {
    id: 'now-playing',
    pageId: 'NW-W-NOW-PLAYING',
    title: '지금 재생 중',
    description: '도는 음반, 움직이는 이퀄라이저, 재생 위치. 재생 · 넘기기 · 좋아요.',
    category: '미디어',
    icon: 'music',
    components: ['Range', 'Sparkline', 'Button', 'Icon'],
    source: 'NowPlayingWidget.tsx',
    wide: true,
  },
  {
    id: 'voice-memo',
    pageId: 'NW-W-VOICE-MEMO',
    title: '음성 메모',
    description: '녹음하는 동안 파형이 소리에 반응하고 시간이 흐릅니다. 멈추면 메모로 저장됩니다.',
    category: '미디어',
    icon: 'mic',
    components: ['Sparkline', 'Button', 'Icon', 'Status'],
    source: 'VoiceMemoWidget.tsx',
  },
  {
    id: 'audio-studio',
    pageId: 'NW-W-AUDIO-STUDIO',
    title: '공간 음향',
    description: '12밴드 스펙트럼이 춤춥니다. 끔 · 주변음 · 소음 차단을 고릅니다.',
    category: '미디어',
    icon: 'audio-lines',
    components: ['Sparkline', 'Join', 'Button', 'Icon'],
    source: 'AudioStudioWidget.tsx',
  },
  {
    id: 'earbuds',
    pageId: 'NW-W-EARBUDS',
    title: '이어폰 배터리',
    description: '왼쪽 · 오른쪽 · 케이스 배터리를 칸으로 봅니다. 케이스를 열면 충전됩니다.',
    category: '미디어',
    icon: 'headphones',
    components: ['DotMatrix', 'Status', 'Button', 'Icon'],
    source: 'EarbudsWidget.tsx',
  },
  // ---- 기기 ----
  {
    id: 'battery',
    pageId: 'NW-W-BATTERY',
    title: '배터리',
    description: '충전 링과 깜박이는 번개. 누르면 충전을 끄고 켭니다.',
    category: '기기',
    icon: 'battery-charging',
    components: ['RadialProgress', 'Badge', 'Icon'],
    source: 'BatteryWidget.tsx',
  },
  {
    id: 'quick-toggles',
    pageId: 'NW-W-QUICK-TOGGLES',
    title: '빠른 설정',
    description: 'Wi-Fi · 블루투스 · 손전등 · 방해 금지를 누르는 대로 켜고 끕니다.',
    category: '기기',
    icon: 'toggle-right',
    components: ['Button', 'Icon'],
    source: 'QuickTogglesWidget.tsx',
  },
  {
    id: 'screen-time',
    pageId: 'NW-W-SCREEN-TIME',
    title: '스크린 타임',
    description: '최근 7일 요일별 사용 시간 막대. 누르면 지난주 · 2주 전을 봅니다.',
    category: '기기',
    icon: 'smartphone',
    components: ['Sparkline'],
    source: 'ScreenTimeWidget.tsx',
  },
  {
    id: 'storage',
    pageId: 'NW-W-STORAGE',
    title: '저장 공간',
    description: '앱 · 미디어 · 시스템이 차지한 공간을 세 갈래 도넛으로 봅니다. 정리를 누르면 캐시를 비웁니다.',
    category: '기기',
    icon: 'hard-drive',
    components: ['Legend', 'Button', 'Icon'],
    source: 'StorageWidget.tsx',
  },
  {
    id: 'power-hub',
    pageId: 'NW-W-POWER-HUB',
    title: '전력 사용',
    description: '8칸 배터리 띠와 남은 시간, 앱별 소모 비율을 실시간으로 봅니다.',
    category: '기기',
    icon: 'battery-medium',
    components: ['Progress', 'Legend', 'Button', 'Icon'],
    source: 'PowerHubWidget.tsx',
  },
  {
    id: 'system-monitor',
    pageId: 'NW-W-SYSTEM-MONITOR',
    title: '시스템 모니터',
    description: '칩 온도 · 메모리 · NPU · 무선 신호를 실시간으로 읽습니다. 진단을 돌려 봅니다.',
    category: '기기',
    icon: 'cpu',
    components: ['Status', 'Sparkline', 'Badge', 'Button', 'Icon'],
    source: 'SystemMonitorWidget.tsx',
  },
  {
    id: 'cooling',
    pageId: 'NW-W-COOLING',
    title: '냉각 팬',
    description: '모드에 따라 팬 속도와 칩 온도가 바뀝니다. 조용히 · 보통 · 최대.',
    category: '기기',
    icon: 'fan',
    components: ['Join', 'Button', 'CountingNumber', 'IconTile', 'Icon', 'Badge'],
    source: 'CoolingWidget.tsx',
  },
  // ---- 생활 ----
  {
    id: 'stock-ticker',
    pageId: 'NW-W-STOCK-TICKER',
    title: '주가',
    description: '실시간으로 오르내리는 시세 선. 사고팔면 보유 수량이 바뀝니다.',
    category: '생활',
    icon: 'chart-line',
    components: ['Sparkline', 'Badge', 'Button'],
    source: 'StockTickerWidget.tsx',
  },
  {
    id: 'delivery',
    pageId: 'NW-W-DELIVERY',
    title: '배달 진행',
    description: '점 띠가 주문 · 조리 · 배달 · 도착을 따라 찹니다. 도착하면 처음부터 다시.',
    category: '생활',
    icon: 'bike',
    components: ['DotMatrix', 'Steps', 'SlidingNumber', 'Button', 'Icon'],
    source: 'DeliveryWidget.tsx',
  },
  {
    id: 'smart-lights',
    pageId: 'NW-W-SMART-LIGHTS',
    title: '스마트 조명',
    description: '장면을 골라 색온도와 밝기를 한 번에 바꿉니다. 전원도 켜고 끕니다.',
    category: '생활',
    icon: 'lightbulb',
    components: ['Toggle', 'Range', 'Button', 'Status', 'IconTile', 'Icon'],
    source: 'SmartLightsWidget.tsx',
  },
  {
    id: 'dot-matrix',
    pageId: 'NW-W-DOT-MATRIX',
    title: '도트 그림판',
    description: '점을 눌러 끌며 그림을 그립니다. 지우기 · 하트 · 무작위(넓은 타일에서는 반전도).',
    category: '생활',
    icon: 'grid-3x3',
    components: ['DotMatrix', 'Button', 'Icon'],
    source: 'DotMatrixWidget.tsx',
    wide: true,
  },
];

export const findWidget = (idOrPageId?: string | null) =>
  widgetCatalog.find((widget) => widget.id === idOrPageId || widget.pageId === idOrPageId);

export const widgetsIn = (category: WidgetCategory) => widgetCatalog.filter((widget) => widget.category === category);
