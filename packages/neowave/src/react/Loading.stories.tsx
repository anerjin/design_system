import type { Meta, StoryObj } from '@storybook/react-vite';
import { Loading, LoadingOverlay } from './Loading';
import type { LoadingVariant } from './Loading';
import type { Color, Size } from './utils';

const VARIANTS: LoadingVariant[] = ['spinner', 'dots', 'ring', 'ball', 'bars', 'infinity'];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];

const meta: Meta<typeof Loading> = {
  title: 'Feedback/Loading',
  component: Loading,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '불러오는 중임을 나타낸다. 여섯 가지 형태를 제공한다.',
      cssClass: 'nw-loading',
      props: [
        { name: 'variant', type: 'spinner | dots | ring | ball | bars | infinity', defaultValue: 'spinner' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'label', type: 'ReactNode', description: '함께 보여줄 문구' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: VARIANTS },
    size: { control: 'select', options: SIZES },
    color: { control: 'select', options: COLORS },
    labelPosition: { control: 'select', options: ['top', 'right', 'bottom', 'left'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {},
};

export const Variants: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-6 ex-items-center">
      {VARIANTS.map((variant) => (
        <div key={variant} className="ex-stack ex-gap-2 ex-items-center">
          <Loading variant={variant} size="lg" color="primary" />
          <span className="ex-caption">{variant}</span>
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-4 ex-items-end">
      {SIZES.map((size) => (
        <Loading key={size} size={size} color="primary" />
      ))}
    </div>
  ),
};

export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-4 ex-items-center">
      <Loading />
      {COLORS.map((color) => <Loading key={color} color={color} />)}
    </div>
  ),
};

export const WithLabel: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-8 ex-items-center">
      {(['top', 'right', 'bottom', 'left'] as const).map((pos) => (
        <Loading key={pos} label={pos} labelPosition={pos} color="primary" />
      ))}
    </div>
  ),
};

/** 부모 영역을 덮는 오버레이 */
export const Overlay: StoryObj<typeof LoadingOverlay> = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-w-full ex-max-sm ex-p-4 ex-relative" style={{ border: '1px solid var(--nw-line)', height: '224px', overflow: 'hidden', borderRadius: 'var(--nw-radius-lg)' }}>
      <h3 className="ex-strong" style={{ marginBottom: '8px' }}>주문 내역</h3>
      <p className="ex-text-sm" style={{ opacity: 0.7 }}>
        아래 내용은 오버레이에 가려집니다. 부모에 `relative`가 있어야 합니다.
      </p>
      <LoadingOverlay label="불러오는 중" />
    </div>
  ),
};
