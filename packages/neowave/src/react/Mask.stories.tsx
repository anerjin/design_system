import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mask } from './Mask';
import type { MaskShape } from './Mask';

const SHAPES: MaskShape[] = [
  'squircle', 'heart', 'hexagon', 'hexagon-2', 'decagon', 'pentagon',
  'diamond', 'circle', 'star', 'star-2',
  'triangle', 'triangle-2', 'triangle-3', 'triangle-4',
];

/**
 * 데모용 채움.
 *
 * 색을 직접 박지 않고 테마 색으로 칠한다 — 툴바에서 테마를 바꾸면 함께 바뀐다.
 * Mask는 이미지뿐 아니라 배경을 준 요소도 잘라내므로 div로 충분하다.
 */
const FILL = { background: 'var(--nw-primary)' };

/**
 * 사진 자리표시자.
 *
 * 사진은 테마 색을 따르지 않는 것이 정상이므로 중립 회색으로 둔다.
 * 외부 이미지를 받아오지 않도록 데이터 URI로 만든다.
 */
const PHOTO = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
  + '<rect width="100" height="100" fill="#a3a3a3"/>'
  + '<circle cx="50" cy="38" r="16" fill="#d4d4d4"/>'
  + '<path d="M14 100c0-20 16-32 36-32s36 12 36 32z" fill="#d4d4d4"/></svg>',
);

const meta: Meta<typeof Mask> = {
  title: 'Layout/Mask',
  component: Mask,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '요소를 지정한 모양으로 잘라낸다. 이미지에 가장 많이 쓴다.',
      cssClass: 'nw-mask',
      props: [
        { name: 'shape', type: 'squircle | heart | hexagon | star | triangle | …', description: '14가지' },
        { name: 'half', type: '1 | 2', description: '모양의 절반만 보여준다' },
        { name: 'as', type: 'ElementType', defaultValue: "'div'", description: 'img 등으로 바꿀 수 있다' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    shape: { control: 'select', options: SHAPES },
    half: { control: 'select', options: [undefined, 1, 2] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { shape: 'squircle' },
  render: (args) => <Mask {...args} style={{ width: '6rem', height: '6rem', ...FILL }} />,
};

export const Shapes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-grid ex-grid--4 ex-sm-grid-7 ex-gap-6">
      {SHAPES.map((shape) => (
        <div key={shape} className="ex-stack ex-items-center ex-gap-1">
          <Mask shape={shape} style={{ width: '4rem', height: '4rem', ...FILL }} />
          <span className="ex-caption ex-center-text">{shape}</span>
        </div>
      ))}
    </div>
  ),
};

/** 모양의 절반만 잘라낸다 */
export const Halves: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-6">
      <Mask shape="heart" style={{ width: '5rem', height: '5rem', ...FILL }} />
      <Mask shape="heart" half={1} style={{ width: '5rem', height: '5rem', ...FILL }} />
      <Mask shape="heart" half={2} style={{ width: '5rem', height: '5rem', ...FILL }} />
    </div>
  ),
};

/** 단색 채움과 글자 */
export const OnColorBlock: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-4">
      <Mask shape="star" style={{ width: '5rem', height: '5rem', background: 'var(--nw-warning)' }} />
      <Mask shape="hexagon" style={{ width: '5rem', height: '5rem', background: 'var(--nw-primary)' }} />
      <Mask shape="squircle" className="ex-center" style={{ width: '5rem', height: '5rem', background: 'var(--nw-accent)', color: 'var(--nw-accent-content)' }}>
        BR
      </Mask>
    </div>
  ),
};

/** 이미지에 씌울 때는 `as="img"`로 렌더한다 */
export const OnImage: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-4">
      <Mask shape="squircle" as="img" src={PHOTO} alt="" style={{ width: '5rem' }} />
      <Mask shape="circle" as="img" src={PHOTO} alt="" style={{ width: '5rem' }} />
      <Mask shape="hexagon" as="img" src={PHOTO} alt="" style={{ width: '5rem' }} />
    </div>
  ),
};

/** fade="x" — 흐르는 띠의 양옆을 흐린다(로고 · 후기 띠) */
export const FadeEdges: Story = {
  render: () => (
    <Mask fade="x" className="ex-max-lg" style={{ display: 'block', overflow: 'hidden' }}>
      <div className="ex-row ex-gap-2 ex-nowrap" style={{ width: 'max-content' }}>
        {['토큰', '모션', '테마', '접근성', '컴포넌트', '모듈', '레이아웃', '모바일', '갤러리', '스토리'].map((label) => (
          <span key={label} className="ex-card ex-p-3 ex-text-sm">
            {label}
          </span>
        ))}
      </div>
    </Mask>
  ),
};

/** fade="bottom" — 그림 아래쪽이 바탕으로 번진다(fadeSize lg · full) */
export const FadeBottom: Story = {
  render: () => (
    <div className="ex-row ex-gap-4">
      {(['md', 'lg', 'full'] as const).map((size) => (
        <figure key={size} className="ex-stack ex-gap-2" style={{ margin: 0 }}>
          <Mask
            fade="bottom"
            fadeSize={size}
            style={{ display: 'block', width: '10rem', height: '8rem', borderRadius: 'var(--nw-radius-lg)', background: 'var(--nw-primary)' }}
          />
          <figcaption className="ex-caption">fadeSize="{size}"</figcaption>
        </figure>
      ))}
    </div>
  ),
};
