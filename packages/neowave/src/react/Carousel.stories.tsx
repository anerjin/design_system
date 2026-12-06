import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type CSSProperties } from 'react';
import { Button } from './Button';
import { Carousel, CarouselDots } from './Carousel';

/**
 * 데모용 슬라이드.
 *
 * 색을 직접 박지 않고 테마 색으로 칠한다 — 툴바에서 테마를 바꾸면 함께 바뀐다.
 * 이미지 대신 요소를 넣어도 캐러셀은 그대로 동작한다.
 */
const SLIDE_COLORS: CSSProperties[] = [
  { background: 'var(--nw-primary)', color: 'var(--nw-primary-content)' },
  { background: 'var(--nw-secondary)', color: 'var(--nw-secondary-content)' },
  { background: 'var(--nw-elevated)', color: 'var(--nw-ink)' },
  { background: 'var(--nw-surface)', color: 'var(--nw-ink)' },
];

const slides = SLIDE_COLORS.map((color, index) => ({
  id: `slide-${index + 1}`,
  color,
  label: String(index + 1),
}));

/** 슬라이드 한 장 */
const Slide = ({ color, label }: { color: CSSProperties; label: string }) => (
  <div
    style={{
      display: 'grid',
      placeContent: 'center',
      minHeight: '12rem',
      height: '100%',
      width: '100%',
      fontSize: 'var(--nw-text-4xl)',
      lineHeight: 'var(--nw-text-4xl-leading)',
      fontWeight: 600,
      ...color,
    }}
  >
    {label}
  </div>
);

const meta: Meta<typeof Carousel> = {
  title: 'Data Display/Carousel',
  component: Carousel,
  parameters: {
    layout: 'padded',
    gallery: {
      description: 'CSS 스크롤 스냅으로 넘기는 슬라이드. 화살표는 페이지 이동 없이 슬라이드만 전환한다.',
      cssClass: 'nw-carousel',
      props: [
        { name: 'items', type: 'CarouselItem[]', description: 'id와 content' },
        { name: 'direction', type: 'horizontal | vertical', defaultValue: 'horizontal' },
        { name: 'snap', type: 'start | center | end', defaultValue: 'start' },
        { name: 'showControls', type: 'boolean', defaultValue: 'false', description: '앞뒤 화살표' },
        {
          name: 'effect',
          type: 'none | focus',
          defaultValue: 'none',
          description: 'focus: 가운데에서 멀어지는 슬라이드를 줄이고 흐리게 한다',
        },
        { name: 'itemClassName', type: 'string', description: '각 슬라이드의 폭 지정' },
        { name: 'index', type: 'number', description: '보여 줄 슬라이드 — 바뀌면 그리로 스크롤' },
        { name: 'onIndexChange', type: '(index) => void', description: '넘겨서 멈춘 슬라이드가 바뀔 때' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'select', options: ['horizontal', 'vertical'] },
    snap: { control: 'select', options: ['start', 'center', 'end'] },
    showControls: { control: 'boolean' },
    effect: { control: 'select', options: ['none', 'focus'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 좌우로 스크롤한다 */
export const Default: Story = {
  render: () => (
    <Carousel
      className="ex-max-xl" style={{ borderRadius: 'var(--nw-radius-lg)' }}
      itemClassName="ex-w-full"
      items={slides.map((s) => ({
        id: s.id,
        content: <Slide color={s.color} label={s.label} />,
      }))}
    />
  ),
};

/** 화살표로 이전·다음 슬라이드로 이동한다 */
export const WithControls: Story = {
  render: () => (
    <Carousel
      showControls
      className="ex-max-xl" style={{ borderRadius: 'var(--nw-radius-lg)' }}
      itemClassName="ex-w-full"
      items={slides.map((s) => ({
        id: `ctl-${s.id}`,
        content: <Slide color={s.color} label={s.label} />,
      }))}
    />
  ),
};

/** 위치 점(CarouselDots)과 "다음" 버튼 — 손으로 넘겨도, 점이나 버튼을 눌러도 같은 번호를 따라간다(온보딩 · 상품 사진) */
export const WithDots: Story = {
  render: function WithDotsStory() {
    const [index, setIndex] = useState(0);
    const last = index === slides.length - 1;
    return (
      <div className="ex-stack ex-gap-3 ex-max-xl">
        <Carousel
          style={{ borderRadius: 'var(--nw-radius-lg)' }}
          itemClassName="ex-w-full"
          index={index}
          onIndexChange={setIndex}
          items={slides.map((s) => ({ id: `dots-${s.id}`, content: <Slide color={s.color} label={s.label} /> }))}
        />
        <div className="ex-row ex-items-center ex-justify-between">
          <CarouselDots count={slides.length} index={index} onSelect={setIndex} />
          <Button color="primary" size="sm" onClick={() => setIndex(last ? 0 : index + 1)}>
            {last ? '처음으로' : '다음'}
          </Button>
        </div>
      </div>
    );
  },
};

/** 여러 장을 한 화면에 늘어놓는다 */
export const MultipleVisible: Story = {
  render: () => (
    <Carousel
      className="ex-max-xl ex-gap-4" style={{ borderRadius: 'var(--nw-radius-lg)' }}

      itemClassName="ex-w-64"
      items={slides.map((s) => ({
        id: `multi-${s.id}`,
        content: <Slide color={{ ...s.color, borderRadius: 'var(--nw-radius-lg)' }} label={s.label} />,
      }))}
    />
  ),
};

export const Vertical: Story = {
  render: () => (
    <Carousel
      direction="vertical"
      className="ex-max-md" style={{ height: '18rem', borderRadius: 'var(--nw-radius-lg)' }}
      itemClassName="ex-h-full"
      items={slides.map((s) => ({
        id: `vert-${s.id}`,
        content: <Slide color={s.color} label={s.label} />,
      }))}
    />
  ),
};

export const SnapCenter: Story = {
  render: () => (
    <Carousel
      snap="center"
      className="ex-max-xl ex-gap-4" style={{ borderRadius: 'var(--nw-radius-lg)' }}

      itemClassName="ex-w-64"
      items={slides.map((s) => ({
        id: `center-${s.id}`,
        content: <Slide color={{ ...s.color, borderRadius: 'var(--nw-radius-lg)' }} label={s.label} />,
      }))}
    />
  ),
};

/**
 * `effect="focus"` — 가운데에서 멀어지는 슬라이드가 0.8배로 줄고 흐려진다(스크롤에 연동).
 * 양 끝 슬라이드도 가운데에 올 수 있게 좌우 여백(슬라이드 폭의 절반만큼)을 둔다.
 * Chromium · Safari 26+에서 움직이며, 동작 줄이기 설정이나 Firefox에서는 평범한 슬라이드로 보인다.
 */
export const FocusEffect: Story = {
  render: () => (
    <Carousel
      effect="focus"
      snap="center"
      className="ex-max-xl ex-gap-4"
      style={{ paddingInline: 'calc(50% - 8rem)', borderRadius: 'var(--nw-radius-lg)' }}
      itemClassName="ex-w-64"
      items={slides.map((s) => ({
        id: `focus-${s.id}`,
        content: <Slide color={{ ...s.color, borderRadius: 'var(--nw-radius-lg)' }} label={s.label} />,
      }))}
    />
  ),
};
