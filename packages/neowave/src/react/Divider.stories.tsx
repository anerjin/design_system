import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider } from './Divider';
import type { Color } from './utils';

const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];

const meta: Meta<typeof Divider> = {
  title: 'Layout/Divider',
  component: Divider,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '영역을 가르는 선. 가운데에 글자를 넣을 수 있다.',
      cssClass: 'nw-divider',
      props: [
        { name: 'direction', type: 'vertical | horizontal', defaultValue: 'vertical', description: 'horizontal은 좌우 사이의 세로선' },
        { name: 'placement', type: 'start | center | end', defaultValue: 'center', description: '글자 위치' },
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'variant', type: "'solid' | 'dashed' | 'dotted'", defaultValue: "'solid'", description: '실선 · 짧은 줄 · 점' },
        { name: 'size', type: "'sm' | 'md'", defaultValue: "'md'", description: 'sm: 12px 글자와 옅은 선 — 대화의 날짜 줄' },
        { name: 'spacing', type: "'none' | 'xs' | 'sm' | 'md' | 'lg'", defaultValue: "'md'", description: '선 앞뒤 여백 0 · 4 · 8 · 16 · 24px. none이고 글자가 없으면 선 두께만큼' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'select', options: ['vertical', 'horizontal'] },
    placement: { control: 'select', options: ['start', 'center', 'end'] },
    color: { control: 'select', options: COLORS },
    variant: { control: 'inline-radio', options: ['solid', 'dashed', 'dotted'] },
    spacing: { control: 'inline-radio', options: ['none', 'xs', 'sm', 'md', 'lg'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: '또는' },
  render: (args) => (
    <div className="ex-max-sm">
      <div className="ex-box">위쪽</div>
      <Divider {...args} />
      <div className="ex-box">아래쪽</div>
    </div>
  ),
};

export const WithoutText: Story = {
  render: () => (
    <div className="ex-max-sm">
      <div className="ex-box">위쪽</div>
      <Divider />
      <div className="ex-box">아래쪽</div>
    </div>
  ),
};

/** `horizontal`은 좌우로 놓인 요소 사이의 **세로선**이다 */
export const Horizontal: Story = {
  render: () => (
    <div className="ex-max-sm ex-row ex-nowrap ex-items-stretch ex-gap-0">
      <div className="ex-box ex-center ex-grow">왼쪽</div>
      <Divider direction="horizontal">또는</Divider>
      <div className="ex-box ex-center ex-grow">오른쪽</div>
    </div>
  ),
};

export const Placement: Story = {
  render: () => (
    <div className="ex-max-sm ex-stack ex-gap-0">
      {(['start', 'center', 'end'] as const).map((placement) => (
        <Divider key={placement} placement={placement}>{placement}</Divider>
      ))}
    </div>
  ),
};

export const Colors: Story = {
  render: () => (
    <div className="ex-max-sm ex-stack ex-gap-0">
      {COLORS.map((color) => (
        <Divider key={color} color={color}>{color}</Divider>
      ))}
    </div>
  ),
};

/** variant — 실선 · 짧은 줄(영수증 · 자르는 선) · 점 */
export const Variants: Story = {
  render: () => (
    <div className="ex-max-sm ex-stack ex-gap-0">
      <Divider>solid</Divider>
      <Divider variant="dashed">dashed</Divider>
      <Divider variant="dotted">dotted</Divider>
      <div className="ex-row" style={{ height: '3rem', justifyContent: 'center' }}>
        <span className="ex-note">왼쪽</span>
        <Divider direction="horizontal" variant="dashed" />
        <span className="ex-note">가운데</span>
        <Divider direction="horizontal" variant="dotted" />
        <span className="ex-note">오른쪽</span>
      </div>
    </div>
  ),
};

/** `size="sm"` — 대화 · 기록을 날짜로 나눌 때 */
export const Small: Story = {
  render: () => (
    <div className="ex-max-sm ex-stack">
      <Divider size="sm" spacing="xs" role="separator" aria-label="어제">
        어제
      </Divider>
      <p className="ex-note" style={{ margin: 0 }}>메일함을 하나 더 연결할 수 있나요?</p>
      <Divider size="sm" spacing="xs" role="separator" aria-label="오늘">
        오늘
      </Divider>
      <p className="ex-note" style={{ margin: 0 }}>네, 설정에서 바로 더할 수 있어요.</p>
    </div>
  ),
};

/** spacing — 촘촘한 목록 · 카드 안에서는 여백을 줄인다(none이면 선 두께만) */
export const Spacing: Story = {
  render: () => (
    <div className="ex-max-sm ex-grid ex-grid--2">
      {(['none', 'xs', 'sm', 'lg'] as const).map((spacing) => (
        <div key={spacing} className="ex-card">
          <span className="ex-caption">spacing="{spacing}"</span>
          <p className="ex-note" style={{ margin: 0 }}>위 문단</p>
          <Divider spacing={spacing} />
          <p className="ex-note" style={{ margin: 0 }}>아래 문단</p>
        </div>
      ))}
    </div>
  ),
};
