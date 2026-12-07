import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton, SkeletonText } from './Skeleton';

const meta: Meta<typeof Skeleton> = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '내용이 오기 전 자리를 표시한다. 크기는 직접 지정하고, 모양(원 · 글 줄 · 입력칸)과 움직임을 고른다.',
      cssClass: 'nw-skeleton',
      props: [
        {
          name: 'shape',
          type: "'rect' | 'circle' | 'text' | 'field'",
          defaultValue: "'rect'",
          description: '원은 정사각형, text는 1em 높이 · 작은 라운드, field는 입력칸 높이 · 라운드',
        },
        { name: 'size / width / height', type: 'number | string', description: '숫자는 px. size는 너비 · 높이를 한 번에' },
        {
          name: 'animation',
          type: "'sheen' | 'pulse' | 'none'",
          defaultValue: "'sheen'",
          description: '빛이 지나감 · 깜빡임 · 멈춤(아주 많을 때)',
        },
        { name: 'as', type: 'ElementType', defaultValue: "'div'" },
        { name: 'lines', type: 'number', defaultValue: '3', description: 'SkeletonText의 줄 수' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 크기는 스스로 정하지 않는다. `width` · `height`(숫자는 px)나 className으로 준다 */
export const Default: Story = {
  render: () => <Skeleton className="ex-max-sm" width="100%" height={128} />,
};

/** `shape` — 상자 · 원 · 글 한 줄 · 입력칸 */
export const Shapes: Story = {
  render: () => (
    <div className="ex-row ex-gap-4 ex-items-center">
      <Skeleton shape="circle" size={64} />
      <Skeleton size={64} />
      <Skeleton shape="text" width={160} />
      <Skeleton shape="field" width={200} />
    </div>
  ),
};

/** `animation` — 빛이 지나감(기본) · 깜빡임 · 멈춤 */
export const Animations: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3 ex-max-sm">
      <Skeleton height={40} width="100%" />
      <Skeleton height={40} width="100%" animation="pulse" />
      <Skeleton height={40} width="100%" animation="none" />
    </div>
  ),
};

/** 폼이 불러와지는 동안 — 라벨은 text, 칸은 field */
export const FormPlaceholder: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-sm">
      {[72, 96, 56].map((label) => (
        <div key={label} className="ex-stack ex-gap-2">
          <Skeleton shape="text" width={label} />
          <Skeleton shape="field" width="100%" />
        </div>
      ))}
    </div>
  ),
};

export const Text: StoryObj<typeof SkeletonText> = {
  render: () => (
    <div className="ex-stack ex-gap-6 ex-w-full ex-max-sm">
      <SkeletonText lines={3} />
      <SkeletonText lines={5} shortLastLine={false} />
    </div>
  ),
};

/** 카드 하나가 불러와지는 동안의 모습 */
export const CardPlaceholder: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-p-4" style={{ background: 'var(--nw-card)', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-lg)', width: '288px' }}>
      <Skeleton className="ex-w-full ex-h-40" style={{ borderRadius: 'var(--nw-radius-lg)' }} />
      <div className="ex-row ex-gap-3 ex-nowrap ex-items-center">
        <Skeleton shape="circle" size={40} />
        <div className="ex-stack ex-gap-2 ex-w-full">
          <Skeleton shape="text" width={112} />
          <Skeleton shape="text" width={80} height={12} />
        </div>
      </div>
      <SkeletonText lines={2} />
    </div>
  ),
};

/** 목록이 불러와지는 동안의 모습 */
export const ListPlaceholder: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-w-full ex-max-sm">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="ex-row ex-gap-3 ex-nowrap ex-items-center">
          <Skeleton shape="circle" size={48} />
          <div className="ex-stack ex-gap-2 ex-w-full">
            <Skeleton shape="text" width="50%" />
            <Skeleton shape="text" width="33.3333%" height={12} />
          </div>
        </div>
      ))}
    </div>
  ),
};
