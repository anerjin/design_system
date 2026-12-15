import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Sparkline } from './Sparkline';

const VISITS = [820, 932, 901, 934, 1290, 1330, 1240, 1180, 1420, 1390, 1510, 1640];
const HOURS = [3.2, 4.1, 2.6, 5.4, 3.8, 1.2, 2.4];
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

const meta: Meta<typeof Sparkline> = {
  title: 'Data Display/Sparkline',
  component: Sparkline,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '축 없는 작은 차트. 지표 옆 추이(선 · 면), 요일별 막대, 이퀄라이저 · 음성 파형(가운데 막대)을 그린다. 폭은 부모를 채우고, 값이 바뀌면 선과 막대가 새 값으로 이어진다.',
      cssClass: 'nw-sparkline',
      props: [
        { name: 'values', type: 'number[]' },
        { name: 'variant', type: 'line | area | bar', defaultValue: 'line' },
        { name: 'min', type: 'number', description: '세로 범위 아래 끝(막대 기본 0)' },
        { name: 'max', type: 'number', description: '세로 범위 위 끝' },
        { name: 'color', type: 'neutral | primary | … | error', description: '기본은 분류색 1' },
        { name: 'fill', type: 'string', description: '역할 이름이 아닌 CSS 색. color보다 앞선다' },
        { name: 'height', type: 'string', defaultValue: '2rem' },
        { name: 'highlight', type: 'number', description: '강조할 값(막대는 나머지가 옅어짐, 선은 점)' },
        { name: 'marker', type: 'boolean', defaultValue: 'true', description: '선 끝 점' },
        { name: 'align', type: 'bottom | center', defaultValue: 'bottom', description: 'center = 파형' },
        { name: 'labels', type: 'ReactNode[]', description: '그림 아래 이름. 막대는 같은 칸, 선 · 면은 점 바로 아래' },
        { name: 'label', type: 'string', description: '그림 설명(스크린리더)' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 선 — 지표 옆 추이. 끝 점이 마지막 값이다 */
export const Default: Story = {
  render: () => (
    <div style={{ width: 240 }}>
      <Sparkline values={VISITS} label="최근 12일 방문 수, 마지막 1,640" />
    </div>
  ),
};

/** 면과 실시간 — 값이 들어오면 선이 새 모양으로 이어진다 */
export const Live: Story = {
  render: () => {
    const [values, setValues] = useState(VISITS);
    const [running, setRunning] = useState(true);
    useEffect(() => {
      if (!running) return undefined;
      const timer = window.setInterval(() => {
        setValues((list) => [...list.slice(1), Math.max(600, list[list.length - 1] + (Math.random() - 0.48) * 220)]);
      }, 900);
      return () => window.clearInterval(timer);
    }, [running]);
    return (
      <div className="ex-stack" style={{ width: 260 }}>
        <Sparkline variant="area" values={values} height="3rem" color="success" label="실시간 방문 수" />
        <Button size="sm" variant="surface" onClick={() => setRunning((on) => !on)}>
          {running ? '멈추기' : '이어 받기'}
        </Button>
      </div>
    );
  },
};

/** 막대 — 요일별, 오늘을 강조한다 */
export const Bars: Story = {
  render: () => (
    <div style={{ width: 220 }}>
      <Sparkline
        variant="bar"
        values={HOURS}
        highlight={3}
        labels={DAYS}
        height="4rem"
        label="요일별 사용 시간, 목요일 5.4시간"
      />
    </div>
  ),
};

/** 선 아래 이름 — 이름이 그 값의 점 바로 아래에 놓인다. 지금(첫 값)을 강조한다 */
export const LineLabels: Story = {
  render: () => (
    <div style={{ width: 260 }}>
      <Sparkline
        values={[24, 24, 25, 24, 22, 20, 19]}
        highlight={0}
        labels={['지금', '12시', '13시', '14시', '15시', '16시', '17시']}
        color="primary"
        height="3rem"
        label="앞으로 7시간 기온, 지금 24도에서 19도까지"
      />
    </div>
  ),
};

/** 가운데 막대 — 음성 파형 · 이퀄라이저 */
export const Waveform: Story = {
  render: () => {
    const [levels, setLevels] = useState(() => Array.from({ length: 28 }, () => Math.random()));
    useEffect(() => {
      const timer = window.setInterval(() => setLevels((list) => list.map(() => 0.15 + Math.random() * 0.85)), 160);
      return () => window.clearInterval(timer);
    }, []);
    return (
      <div style={{ width: 220 }}>
        <Sparkline variant="bar" align="center" values={levels} min={0} max={1} color="primary" height="2.5rem" label="녹음 중인 소리 크기" />
      </div>
    );
  },
};
