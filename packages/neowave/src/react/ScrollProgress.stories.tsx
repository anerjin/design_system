import { useRef } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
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
