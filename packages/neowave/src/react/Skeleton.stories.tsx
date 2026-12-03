import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton, SkeletonText } from './Skeleton';

const meta: Meta<typeof Skeleton> = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '내용이 오기 전 자리를 표시한다. 크기는 직접 지정한다.',
      cssClass: 'nw-skeleton',
      props: [
        { name: 'className', type: 'string', description: 'h-* / w-* 로 크기를 준다' },
        { name: 'as', type: 'ElementType', defaultValue: "'div'" },
        { name: 'lines', type: 'number', defaultValue: '3', description: 'SkeletonText의 줄 수' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 크기는 스스로 정하지 않는다. `className`으로 준다 */
export const Default: Story = {
  render: () => <Skeleton className="ex-w-full ex-max-sm" style={{ height: '128px' }} />,
};

export const Shapes: Story = {
  render: () => (
    <div className="ex-row ex-gap-4 ex-items-center">
      <Skeleton style={{ borderRadius: '9999px', width: '64px', height: '64px' }} />
      <Skeleton style={{ borderRadius: 'var(--nw-radius-lg)', width: '64px', height: '64px' }} />
      <Skeleton style={{ height: '16px', width: '160px' }} />
      <Skeleton style={{ height: '96px', borderRadius: 'var(--nw-radius-lg)', width: '160px' }} />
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
        <Skeleton className="ex-shrink-0" style={{ borderRadius: '9999px', width: '40px', height: '40px' }} />
        <div className="ex-stack ex-gap-2 ex-w-full">
          <Skeleton style={{ height: '16px', width: '112px' }} />
          <Skeleton style={{ height: '12px', width: '80px' }} />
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
          <Skeleton className="ex-shrink-0" style={{ borderRadius: '9999px', width: '48px', height: '48px' }} />
          <div className="ex-stack ex-gap-2 ex-w-full">
            <Skeleton style={{ height: '16px', width: '50%' }} />
            <Skeleton style={{ height: '12px', width: '33.3333%' }} />
          </div>
        </div>
      ))}
    </div>
  ),
};
