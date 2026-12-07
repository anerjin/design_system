import { useRef } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Icon } from './Icon';
import { ScrollProgress } from './ScrollProgress';

const PARAGRAPHS = Array.from({ length: 12 }, (_, i) => i + 1);

const meta: Meta<typeof ScrollProgress> = {
  title: 'Effects/ScrollProgress',
  component: ScrollProgress,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '스크롤한 만큼 채워지는 가는 막대. 페이지 스크롤은 순수 CSS(scroll-driven animation)로, 그 밖에는 scroll 이벤트 + rAF로 그린다. 장식이라 aria-hidden이다.',
      cssClass: 'nw-scroll-progress',
      props: [
        { name: 'position', type: "'fixed' | 'inline'", defaultValue: "'fixed'", description: 'fixed는 화면 맨 위, inline은 놓인 자리' },
        { name: 'container', type: 'RefObject<HTMLElement>', description: '이 요소의 스크롤을 따른다. 없으면 페이지 스크롤' },
        { name: 'variant', type: "'bar' | 'ring'", defaultValue: "'bar'", description: '가는 막대 · 둥근 고리(fixed면 오른쪽 아래)' },
        { name: 'size', type: "'xs' | 'sm' | 'md'", defaultValue: "'sm'", description: '막대 2 · 3 · 5px, 고리 32 · 44 · 56px' },
        { name: 'children', type: 'ReactNode', description: 'ring 가운데(맨 위로 버튼 · 퍼센트) — 주면 고리 그림만 숨기고 이것은 읽힌다' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 스크롤 상자 안 — sticky 머리글에 붙인 막대가 상자 스크롤을 따른다 */
export const Container: Story = {
  render: function ContainerStory() {
    const box = useRef<HTMLDivElement>(null);
    return (
      <div ref={box} className="ex-card ex-max-lg" style={{ height: '18rem', overflowY: 'auto', padding: 0 }}>
        <div style={{ position: 'sticky', top: 0, background: 'var(--nw-card)', borderBottom: '1px solid var(--nw-line)' }}>
          <p className="ex-text-sm ex-strong ex-p-3">모션 작성 규칙</p>
          <ScrollProgress position="inline" container={box} style={{ position: 'absolute', insetInline: 0, bottom: '-1px' }} />
        </div>
        <div className="ex-stack ex-gap-3 ex-p-4">
          {PARAGRAPHS.map((n) => (
            <p key={n} className="ex-note">
              {n}. 진입은 ease-out, 퇴장은 더 빠르게. 스프링은 transform에만 쓰고, 모든 이동 거리에 --nw-motion을 곱합니다.
            </p>
          ))}
        </div>
      </div>
    );
  },
};

/** 페이지 스크롤 — 화면 맨 위에 고정된다(이 예제 화면을 스크롤해 보세요) */
export const Page: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3 ex-max-2xl">
      <ScrollProgress />
      {PARAGRAPHS.concat(PARAGRAPHS).map((n, i) => (
        <p key={i} className="ex-note">
          {n}. 지원하는 브라우저에서는 animation-timeline: scroll()로 그리므로 스크립트가 스크롤마다 일하지 않습니다.
        </p>
      ))}
    </div>
  ),
};

/** variant="ring" — 둥근 고리 가운데에 맨 위로 버튼. 상자를 스크롤하면 고리가 찬다 */
export const Ring: Story = {
  render: function RingStory() {
    const box = useRef<HTMLDivElement>(null);
    return (
      <div className="ex-max-lg" style={{ position: 'relative' }}>
        <div ref={box} className="ex-card" style={{ height: '18rem', overflowY: 'auto' }}>
          <div className="ex-stack ex-gap-3">
            {PARAGRAPHS.map((n) => (
              <p key={n} className="ex-note">
                {n}. 높이는 --nw-transition-height로, 하이라이트는 duration-base × --nw-motion으로 움직입니다.
              </p>
            ))}
          </div>
        </div>
        <ScrollProgress
          variant="ring"
          size="md"
          position="inline"
          container={box}
          style={{ position: 'absolute', insetBlockEnd: '16px', insetInlineEnd: '16px' }}
        >
          <Button
            size="sm"
            variant="surface"
            shape="circle"
            aria-label="맨 위로"
            onClick={() => box.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <Icon name="chevron-up" />
          </Button>
        </ScrollProgress>
      </div>
    );
  },
};

/** size — 막대 두께 xs 2px · sm 3px(기본) · md 5px */
export const Sizes: Story = {
  render: function SizesStory() {
    const box = useRef<HTMLDivElement>(null);
    return (
      <div ref={box} className="ex-card ex-max-lg" style={{ height: '14rem', overflowY: 'auto', padding: 0 }}>
        <div className="ex-stack ex-gap-2 ex-p-3" style={{ position: 'sticky', top: 0, background: 'var(--nw-card)' }}>
          {(['xs', 'sm', 'md'] as const).map((size) => (
            <div key={size} className="ex-row ex-gap-2">
              <span className="ex-caption" style={{ width: '1.5rem' }}>{size}</span>
              <ScrollProgress size={size} position="inline" container={box} />
            </div>
          ))}
        </div>
        <div className="ex-stack ex-gap-3 ex-p-4">
          {PARAGRAPHS.map((n) => (
            <p key={n} className="ex-note">
              {n}. 이 상자를 스크롤하면 세 막대가 함께 찬다.
            </p>
          ))}
        </div>
      </div>
    );
  },
};
