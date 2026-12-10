import {
  HEAD,
  chartElement,
  makeSlide,
  shapeElement,
  textElement,
  type Deck,
  type DeckColor,
  type MakeId,
  type SlideElement,
} from './presentation-model.ts';

/** 예시 문서 — 2027 상반기 제품 계획(8장, 한 장은 숨김) */
export function sampleDeck(): Deck {
  let count = 0;
  const newId: MakeId = (prefix) => `${prefix}-s${(count += 1)}`;
  const id = () => newId('el');
  const slide = (elements: SlideElement[], rest: Parameters<typeof makeSlide>[2]) => makeSlide(newId('slide'), elements, rest);
  const head = (text: string) => textElement(id(), HEAD, text, { size: 48, bold: true });
  const card = (x: number, color: DeckColor, figure: string, label: string, body: string): SlideElement[] => [
    shapeElement(id(), { x, y: 208, w: 352, h: 400 }, 'round', { color: 'soft' }),
    textElement(id(), { x: x + 32, y: 240, w: 288, h: 88 }, figure, { size: 64, bold: true, color }),
    textElement(id(), { x: x + 32, y: 344, w: 288, h: 48 }, label, { bold: true }),
    textElement(id(), { x: x + 32, y: 408, w: 288, h: 160 }, body, { size: 22, color: 'muted' }),
  ];
  const step = (x: number, color: DeckColor, when: string, text: string): SlideElement[] => [
    shapeElement(id(), { x, y: 264, w: 264, h: 104 }, 'arrow', { color, text: when, bold: true }),
    textElement(id(), { x, y: 400, w: 256, h: 176 }, text, { size: 22, list: true }),
  ];

  return {
    mode: 'light',
    slides: [
      slide(
        [
          { id: id(), kind: 'image', x: 720, y: 0, w: 560, h: 720, art: 'mountain', rounded: false },
          textElement(id(), { x: 80, y: 216, w: 600, h: 208 }, '2027 상반기\n제품 계획', { size: 80, bold: true }),
          textElement(id(), { x: 80, y: 440, w: 600, h: 48 }, '제품팀 전체 회의 · 2026년 12월', { size: 26, color: 'muted' }),
        ],
        { notes: '안녕하세요. 오늘은 내년 상반기에 무엇을 만들지, 왜 그것부터 하는지 15분 동안 말씀드리겠습니다. 질문은 마지막에 한꺼번에 받을게요.' },
      ),
      slide(
        [
          head('올해 무엇을 배웠나'),
          ...card(80, 'cat-1', '+38%', '활성 사용자', '온보딩을 세 단계로 줄인 뒤 첫 주에 남는 사람이 늘었습니다.'),
          ...card(464, 'cat-3', '4.6점', '만족도', '작년보다 0.4점 올랐고, 검색 속도를 가장 많이 꼽았습니다.'),
          ...card(848, 'cat-2', '27%', '모바일 이탈', '모바일 편집에서 떠나는 사람이 아직 네 명 중 한 명입니다.'),
        ],
        {
          notes:
            '좋은 숫자 두 개와 아쉬운 숫자 하나입니다. 활성 사용자와 만족도는 목표를 넘겼지만 모바일 편집에서 떠나는 분이 여전히 많습니다. 내년 계획은 여기서 시작합니다.',
        },
      ),
      slide(
        [
          head('분기별 새 팀 가입'),
          chartElement(
            id(),
            { x: 80, y: 184, w: 720, h: 464 },
            'bar',
            [
              ['1분기', 420],
              ['2분기', 560],
              ['3분기', 610],
              ['4분기', 840],
            ],
            newId,
          ),
          textElement(id(), { x: 864, y: 240, w: 336, h: 96 }, '840팀', { size: 72, bold: true, color: 'cat-1' }),
          textElement(id(), { x: 864, y: 352, w: 336, h: 208 }, '4분기에 가장 많이 늘었습니다. 템플릿을 공개한 10월부터 매주 60팀 넘게 새로 들어왔습니다.', {
            size: 26,
            color: 'muted',
          }),
        ],
        { notes: '10월에 템플릿을 공개한 뒤로 기울기가 달라졌습니다. 광고비는 그대로였다는 점을 강조해 주세요.', transition: 'push' },
      ),
      slide([textElement(id(), { x: 80, y: 276, w: 1120, h: 168 }, '그래서 내년에는\n모바일부터 고칩니다', { size: 64, bold: true, align: 'center' })], {
        background: 'invert',
        transition: 'zoom',
        notes: '여기서 잠깐 멈추고 청중을 봅니다.',
      }),
      slide(
        [
          head('세 가지에 집중합니다'),
          textElement(
            id(),
            { x: 80, y: 200, w: 560, h: 400 },
            '모바일 편집기를 처음부터 다시\n오프라인에서도 열리는 문서\n팀 템플릿을 한 번에 배포',
            { size: 32, list: true },
          ),
          { id: id(), kind: 'image', x: 704, y: 192, w: 496, h: 416, art: 'road', rounded: true },
        ],
        { notes: '하지 않기로 한 것도 말씀드리면, 데스크톱 앱 개편은 하반기로 미룹니다.' },
      ),
      slide(
        [
          head('일정'),
          ...step(80, 'cat-1', '1월', '모바일 편집기 설계\n사용자 12명 인터뷰'),
          ...step(368, 'cat-3', '2 – 3월', '핵심 편집 개발\n사내에서 먼저 쓰기'),
          ...step(656, 'cat-5', '4 – 5월', '공개 시험판\n오프라인 열기'),
          ...step(944, 'cat-2', '6월', '정식 출시\n팀 템플릿 배포'),
        ],
        { notes: '시험판은 4월 둘째 주가 목표입니다. 인터뷰에 함께할 분은 회의가 끝나고 알려 주세요.', transition: 'push' },
      ),
      slide(
        [
          head('인력 배분(안)'),
          chartElement(
            id(),
            { x: 80, y: 184, w: 1120, h: 464 },
            'donut',
            [
              ['모바일 편집기', 8],
              ['오프라인', 4],
              ['템플릿', 3],
              ['운영 · 지원', 3],
            ],
            newId,
          ),
        ],
        { hidden: true, notes: '질문이 나오면 보여 줄 예비 슬라이드입니다.' },
      ),
      slide(
        [
          textElement(id(), { x: 80, y: 264, w: 1120, h: 112 }, '고맙습니다', { size: 80, bold: true, align: 'center' }),
          textElement(id(), { x: 80, y: 400, w: 1120, h: 48 }, '질문을 기다립니다', { color: 'muted', align: 'center' }),
        ],
        { background: 'tint-1', notes: '질문이 없으면 시험판 일정만 한 번 더 짚고 끝냅니다.' },
      ),
    ],
  };
}
