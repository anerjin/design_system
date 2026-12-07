import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { Diff } from './Diff';

/**
 * 데모용 판.
 *
 * 색을 직접 박지 않고 테마 색으로 칠한다 — 툴바에서 테마를 바꾸면 함께 바뀐다.
 *
 * 크기는 지정하지 않는다. `.nw-diff__before > *`와 `.nw-diff__after > *`는
 * `width: 100cqi`로 컨테이너 전체 폭까지 늘어나는데, 여기서 `w-full`을 주면
 * 그게 덮여 칸 너비에만 그려지고 반대쪽 판에 가려진다.
 */
const Panel = ({ style, label, align }: {
  style: CSSProperties;
  label: string;
  /* 두 판 모두 전체 폭을 차지하므로 글자를 가운데 두면 서로 겹친다 */
  align: 'start' | 'end';
}) => (
  <div
    style={{
      display: 'grid',
      alignItems: 'center',
      fontSize: 'var(--nw-text-3xl)',
      lineHeight: 'var(--nw-text-3xl-leading)',
      fontWeight: 700,
      ...(align === 'start'
        ? { justifyItems: 'start', paddingInlineStart: 32 }
        : { justifyItems: 'end', paddingInlineEnd: 32 }),
      ...style,
    }}
  >
    {label}
  </div>
);

const BIG: CSSProperties = {
  display: 'grid',
  placeContent: 'center',
  fontSize: 'var(--nw-text-6xl)',
  lineHeight: 'var(--nw-text-6xl-leading)',
  fontWeight: 900,
};

const meta: Meta<typeof Diff> = {
  title: 'Data Display/Diff',
  component: Diff,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '손잡이를 끌어 두 내용을 겹쳐 비교한다. 모서리 표시 · 처음 위치 · 동그란 화살표 손잡이를 고를 수 있다.',
      cssClass: 'nw-diff',
      props: [
        { name: 'before', type: 'ReactNode', description: '왼쪽(기준) 내용' },
        { name: 'after', type: 'ReactNode', description: '오른쪽(비교) 내용' },
        { name: 'beforeLabel / afterLabel', type: 'ReactNode', description: '왼쪽 위 · 오른쪽 위 모서리 표시(판과 함께 가려진다)' },
        { name: 'defaultPosition', type: 'number', defaultValue: '50', description: '처음 손잡이 위치(왼쪽에서 %)' },
        { name: 'handle', type: 'bar | arrows', defaultValue: 'bar', description: 'arrows = 좌우 화살표가 든 동그라미' },
        { name: 'className', type: 'string', description: '높이를 직접 줘야 한다 (aspect-* 등)' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 가운데 손잡이를 좌우로 끌어 비교한다 */
export const Default: Story = {
  render: () => (
    <Diff
      className="ex-max-xl" style={{ aspectRatio: '16 / 9', borderRadius: 'var(--nw-radius-lg)' }}
      before={<Panel align="start" style={{ background: 'var(--nw-surface)', color: 'var(--nw-ink)' }} label="BEFORE" />}
      after={<Panel align="end" style={{ background: 'var(--nw-primary)', color: 'var(--nw-primary-content)' }} label="AFTER" />}
    />
  ),
};

/** 이미지가 아니어도 된다 */
export const TextComparison: Story = {
  render: () => (
    <Diff
      className="ex-max-xl" style={{ aspectRatio: '16 / 9', borderRadius: 'var(--nw-radius-lg)' }}
      label="글꼴 비교"
      before={(
        <div style={{ ...BIG, background: 'var(--nw-elevated)' }}>
          NEOWAVE
        </div>
      )}
      after={(
        <div style={{ ...BIG, background: 'var(--nw-primary)', color: 'var(--nw-primary-content)' }}>
          NEOWAVE
        </div>
      )}
    />
  ),
};

/** 사진처럼 보이는 판 — 원본은 흐린 회색, 보정본은 분류색 노을 */
const SCENE = (tint: boolean): CSSProperties => ({
  background: tint
    ? 'linear-gradient(180deg, var(--nw-cat-5) 0%, var(--nw-cat-3) 48%, var(--nw-cat-1) 100%)'
    : 'linear-gradient(180deg, var(--nw-elevated) 0%, var(--nw-surface) 48%, var(--nw-line-strong) 100%)',
});

/** 모서리 표시 — 손잡이가 지나가면 그 판과 함께 가려진다 */
export const Labels: Story = {
  render: () => (
    <Diff
      className="ex-max-xl"
      style={{ aspectRatio: '16 / 9', borderRadius: 'var(--nw-radius-lg)' }}
      label="보정 전후 사진"
      beforeLabel="원본"
      afterLabel="보정"
      before={<div style={SCENE(false)} />}
      after={<div style={SCENE(true)} />}
    />
  ),
};

/** 처음 위치 — 바뀐 쪽을 더 넓게 보여 주고 시작한다(defaultPosition 30) */
export const StartPosition: Story = {
  render: () => (
    <Diff
      className="ex-max-xl"
      style={{ aspectRatio: '16 / 9', borderRadius: 'var(--nw-radius-lg)' }}
      defaultPosition={30}
      beforeLabel="지난 버전"
      afterLabel="새 버전"
      before={<Panel align="start" style={{ background: 'var(--nw-surface)', color: 'var(--nw-ink)' }} label="v2" />}
      after={<Panel align="end" style={{ background: 'var(--nw-primary)', color: 'var(--nw-primary-content)' }} label="v3" />}
    />
  ),
};

/** 동그란 화살표 손잡이 — 사진 보정 · 부동산 전후 비교처럼 사진을 견줄 때 */
export const ArrowsHandle: Story = {
  render: () => (
    <Diff
      className="ex-max-xl"
      style={{ aspectRatio: '4 / 3', borderRadius: 'var(--nw-radius-lg)' }}
      handle="arrows"
      label="리모델링 전후"
      beforeLabel="전"
      afterLabel="후"
      before={<div style={SCENE(false)} />}
      after={<div style={SCENE(true)} />}
    />
  ),
};
