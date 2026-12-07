import { useState } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Timeline } from './Timeline';

const history = [
  { id: '1', start: '1984', end: '매킨토시 출시', done: true },
  { id: '2', start: '1998', end: 'iMac 출시', done: true },
  { id: '3', start: '2001', end: 'iPod 출시', done: true },
  { id: '4', start: '2007', end: 'iPhone 출시' },
  { id: '5', start: '2015', end: 'Apple Watch 출시' },
];

const meta: Meta<typeof Timeline> = {
  title: 'Data Display/Timeline',
  component: Timeline,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '시간 순서를 따라가는 목록. 가로·세로 모두 가능하며, 완료 구간은 짙은 회색 선으로 이어진다.',
      cssClass: 'nw-timeline',
      props: [
        { name: 'items', type: 'TimelineItem[]', description: 'start · end · icon · done · box · tone' },
        { name: 'item tone', type: "'success' | 'warning' | 'error' | 'info'", description: '표식을 상태 색으로(실패 · 장애 · 점검) — done 강조보다 앞선다' },
        { name: 'direction', type: 'vertical | horizontal', defaultValue: 'vertical' },
        { name: 'compact', type: 'boolean', defaultValue: 'false', description: '한쪽으로 몰아 붙인다' },
        {
          name: 'snapIcon',
          type: 'boolean',
          defaultValue: 'false',
          description: '표식을 선 시작점에 붙인다',
        },
        { name: 'fill', type: 'boolean', defaultValue: 'false', description: 'compact에서 내용이 줄 끝까지 채운다(펼치는 로그 · 활동 기록)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'select', options: ['vertical', 'horizontal'] },
    compact: { control: 'boolean' },
    snapIcon: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { items: history },
};

export const Horizontal: Story = {
  args: { items: history, direction: 'horizontal' },
};

/** 좁은 폭에서 한쪽으로 몰아 붙인다 */
export const Compact: Story = {
  args: { items: history, compact: true, snapIcon: true },
};

/** 표식을 직접 지정한다. 완료 항목의 표식은 강조색, 나머지는 보조 글자색을 따른다 */
export const CustomIcons: Story = {
  render: () => (
    <Timeline
      items={[
        {
          id: '1',
          start: '10:04',
          end: '주문 접수',
          done: true,
          icon: <Icon name="receipt" size="1em" />,
        },
        {
          id: '2',
          start: '10:22',
          end: '결제 완료',
          done: true,
          icon: <Icon name="credit-card" size="1em" />,
        },
        {
          id: '3',
          start: '11:40',
          end: '배송 준비 중',
          icon: <Icon name="package" size="1em" />,
        },
        {
          id: '4',
          start: '—',
          end: '배송 완료',
          icon: <Icon name="house" size="1em" />,
        },
      ]}
    />
  ),
};

/** 한쪽에만 내용을 두는 구성 */
export const OneSided: Story = {
  render: () => (
    <Timeline
      items={[
        { id: '1', end: '저장소 생성', done: true },
        { id: '2', end: 'NEOWAVE 토큰 도입', done: true },
        { id: '3', end: '컴포넌트 전환' },
        { id: '4', end: '문서 정리' },
      ]}
    />
  ),
};

/** 상자를 없애고 글자만 남긴다 */
export const WithoutBox: Story = {
  render: () => <Timeline items={history.map((item) => ({ ...item, box: false }))} />,
};

const releases = ['매킨토시', 'PowerBook', 'iMac', 'iPod', 'MacBook', 'iPhone', 'iPad', 'Apple Watch', 'AirPods', 'Vision Pro'].map((name, index) => ({
  id: String(index),
  start: `${index + 1}단계`,
  end: `${name} 출시`,
}));

/**
 * 모션: 세로 타임라인은 스크롤하면 항목이 아래에서 떠오르고, 완료 구간 선이 위에서부터 그려진다
 * (Chromium · Safari 26+, 동작 줄이기 설정이면 정적). `done`이 바뀌면 선이 시작 쪽부터 채워진다.
 */
export const Motion: Story = {
  render: function MotionStory() {
    const [done, setDone] = useState(3);

    return (
      <div className="ex-stack ex-gap-4">
        <div className="ex-row ex-gap-2 ex-nowrap">
          <Button variant="outline" size="sm" disabled={done === 0} onClick={() => setDone((n) => n - 1)}>
            이전
          </Button>
          <Button color="primary" size="sm" disabled={done === releases.length} onClick={() => setDone((n) => n + 1)}>
            다음
          </Button>
        </div>
        <div className="ex-card" style={{ height: '20rem', overflowY: 'auto' }}>
          <Timeline items={releases.map((item, index) => ({ ...item, done: index < done }))} />
        </div>
        <Timeline direction="horizontal" items={history.map((item, index) => ({ ...item, done: index < done }))} />
      </div>
    );
  },
};

/** 상태 색 — 배포 기록처럼 항목마다 결과가 다를 때. 실패는 error, 지연은 warning, 복구는 success */
export const Tones: Story = {
  render: () => (
    <div className="ex-max-sm">
      <Timeline
        compact
        snapIcon
        aria-label="배포 기록"
        items={[
          { id: 'd1', start: '14:02', end: 'v2.4.0 배포 시작', icon: <Icon name="rocket" size="1em" />, done: true, box: false },
          { id: 'd2', start: '14:05', end: '헬스 체크 지연 — 재시도 중', icon: <Icon name="clock" size="1em" />, tone: 'warning', box: false },
          { id: 'd3', start: '14:09', end: '결제 서비스 배포 실패', icon: <Icon name="circle-x" size="1em" />, tone: 'error', box: false },
          { id: 'd4', start: '14:21', end: 'v2.3.9로 되돌림 · 정상', icon: <Icon name="circle-check" size="1em" />, tone: 'success', box: false },
        ]}
      />
    </div>
  ),
};

/** 줄 끝까지 — 내용이 펼치는 카드 · 버튼 줄인 활동 기록 */
export const Fill: Story = {
  render: () => (
    <div className="ex-max-md">
      <Timeline
        compact
        snapIcon
        fill
        aria-label="활동 기록"
        items={[
          {
            id: 'f1',
            icon: <Icon name="pencil" size="1em" />,
            box: false,
            end: (
              <div className="ex-row ex-justify-between ex-items-center">
                <span>김서준 님이 요금제를 바꿨습니다</span>
                <Button size="xs" variant="ghost">
                  자세히
                </Button>
              </div>
            ),
          },
          {
            id: 'f2',
            icon: <Icon name="circle-x" size="1em" />,
            tone: 'error',
            box: false,
            end: (
              <div className="ex-row ex-justify-between ex-items-center">
                <span>결제 카드 승인이 거절됐습니다</span>
                <Button size="xs" variant="ghost">
                  다시 시도
                </Button>
              </div>
            ),
          },
        ]}
      />
    </div>
  ),
};
