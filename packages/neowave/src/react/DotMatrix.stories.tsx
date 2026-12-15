import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { DotMatrix } from './DotMatrix';

// 7일 × 하루 6칸(오전 · 점심 · 오후 …) 집중 시간 — 0~1 단계
const FOCUS = [
  0.25, 0.5, 1, 0.75, 0, 0.25, 0,
  0.5, 1, 0.75, 1, 0.25, 0, 0,
  1, 0.75, 0.5, 0.75, 0.5, 0.25, 0,
  0.25, 0.5, 0.25, 0.5, 1, 0, 0.25,
  0, 0.25, 0, 0.25, 0.5, 0.25, 0,
];

// 11 × 11 하트
const HEART = [
  '...........',
  '..##...##..',
  '.####.####.',
  '###########',
  '###########',
  '.#########.',
  '..#######..',
  '...#####...',
  '....###....',
  '.....#.....',
  '...........',
]
  .join('')
  .split('')
  .map((cell) => (cell === '#' ? 1 : 0));

const meta: Meta<typeof DotMatrix> = {
  title: 'Data Display/DotMatrix',
  component: DotMatrix,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '점을 격자로 늘어놓은 LED 판. 시간대별 히트맵, 1년 52주, 진행 띠, 그림을 그리는 판을 만든다. 칸마다 0~1 밝기를 받고, `marks` 칸은 primary로 지금 · 오늘을 가리킨다. `editable`이면 끌어서 칠하고 화살표 · Space로도 칠한다.',
      cssClass: 'nw-dot-matrix',
      props: [
        { name: 'cols', type: 'number', description: '열 수. 행 수는 values 길이로 정해진다' },
        { name: 'values', type: 'number[]', description: '칸마다 밝기 0~1' },
        { name: 'marks', type: 'number[]', description: '강조 칸 순서(primary, 살짝 큼)' },
        { name: 'color', type: 'neutral | primary | … | error', description: '켜진 점 색. 기본은 글자색' },
        { name: 'fill', type: 'string', description: '역할 이름이 아닌 CSS 색(분류색). color보다 앞선다' },
        { name: 'size', type: 'xs | sm | md | lg | fluid', defaultValue: 'sm', description: 'fluid = 부모 폭을 채움' },
        { name: 'shape', type: 'circle | square', defaultValue: 'circle' },
        { name: 'glow', type: 'boolean', defaultValue: 'false', description: '켜진 점 둘레 번짐' },
        { name: 'editable', type: 'boolean', defaultValue: 'false', description: '끌어서 칠하는 판' },
        { name: 'onValuesChange', type: '(values: number[]) => void' },
        { name: 'rowLabels', type: 'ReactNode[]', description: '왼쪽 행 이름 — 그 행 점의 가운데 높이' },
        { name: 'colLabels', type: 'ReactNode[]', description: '아래 열 이름 — 그 열 점의 가운데' },
        { name: 'label', type: 'string', description: '판 전체의 이름(스크린리더)' },
        { name: 'cellLabel', type: '(index, value) => string', description: '편집할 때 칸 이름. 기본은 행 · 열 이름, 없으면 "3행 5열"' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 히트맵 — 이번 주 집중 시간. 오늘(목요일 오후)을 강조한다 */
export const Default: Story = {
  render: () => (
    <DotMatrix cols={7} values={FOCUS} marks={[17]} size="md" label="이번 주 집중 시간, 목요일 오후가 지금" />
  ),
};

/** 행 · 열 이름 — 이름이 점의 가운데에 맞는다. 오늘은 진한 글자로 */
export const Labels: Story = {
  render: () => (
    <div style={{ width: 280 }}>
      <DotMatrix
        cols={7}
        size="fluid"
        values={FOCUS}
        marks={[17]}
        rowLabels={['오전', '점심', '오후', '저녁', '밤']}
        colLabels={['월', '화', '수', <strong key="today">목</strong>, '금', '토', '일']}
        label="이번 주 집중 시간, 목요일 오후가 지금"
      />
    </div>
  ),
};

/** 칠하는 판 — 누르거나 끌어서 켜고 끈다. 화살표로 옮기고 Space로 칠한다 */
export const Editable: Story = {
  render: () => {
    const [values, setValues] = useState<number[]>(HEART);
    return (
      <div className="ex-stack" style={{ alignItems: 'center' }}>
        <DotMatrix
          cols={11}
          values={values}
          onValuesChange={setValues}
          editable
          glow
          color="primary"
          size="md"
          label="도트 그림판"
        />
        <div className="ex-row">
          <Button size="sm" variant="surface" onClick={() => setValues(values.map(() => 0))}>
            지우기
          </Button>
          <Button size="sm" variant="surface" onClick={() => setValues(HEART)}>
            하트
          </Button>
          <Button size="sm" variant="surface" onClick={() => setValues(values.map(() => (Math.random() > 0.6 ? 1 : 0)))}>
            무작위
          </Button>
        </div>
      </div>
    );
  },
};

/** 크기와 모양 */
export const Sizes: Story = {
  render: () => {
    const values = Array.from({ length: 16 }, (_, index) => (index % 5 === 0 ? 0 : (index % 4) / 3));
    return (
      <div className="ex-row" style={{ alignItems: 'center' }}>
        <DotMatrix cols={4} values={values} size="xs" label="xs" />
        <DotMatrix cols={4} values={values} size="sm" label="sm" />
        <DotMatrix cols={4} values={values} size="md" label="md" />
        <DotMatrix cols={4} values={values} size="lg" shape="square" label="lg, 네모" />
      </div>
    );
  },
};

/** 1년 52주 — 지난 주는 켜고 이번 주를 강조한다. `fluid`는 부모 폭을 채운다 */
export const Year: Story = {
  render: () => {
    const week = 49;
    return (
      <div style={{ width: 280 }}>
        <DotMatrix
          cols={13}
          size="fluid"
          values={Array.from({ length: 52 }, (_, index) => (index < week ? 1 : 0))}
          marks={[week]}
          label={`올해 52주 중 ${week + 1}주째`}
        />
      </div>
    );
  },
};

/** 색 — 역할 색과 분류색(fill) */
export const Colors: Story = {
  render: () => {
    const strip = Array.from({ length: 12 }, (_, index) => (index < 8 ? 1 : 0));
    return (
      <div className="ex-stack">
        <DotMatrix cols={12} values={strip} color="primary" glow label="primary" />
        <DotMatrix cols={12} values={strip} color="success" label="success" />
        <DotMatrix cols={12} values={strip} fill="var(--nw-cat-2)" label="분류색 2" />
        <DotMatrix cols={12} values={strip} fill="var(--nw-cat-5)" shape="square" label="분류색 5" />
      </div>
    );
  },
};
