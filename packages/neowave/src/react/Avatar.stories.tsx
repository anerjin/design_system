import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, AvatarGroup, AvatarLabel } from './Avatar';
import type { AvatarShape, AvatarSize } from './Avatar';
import type { Color } from './utils';

const SIZES: AvatarSize[] = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl'];
const SHAPES: AvatarShape[] = ['circle', 'rounded', 'square', 'squircle'];
const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];

/**
 * 사진 자리표시자.
 *
 * 사진은 테마 색을 따르지 않는 것이 정상이라 중립 회색으로 둔다.
 * 색이 필요한 데모는 이미지 대신 `initials` + `color`를 써서 테마를 따르게 한다.
 */
const PHOTO = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
  + '<rect width="64" height="64" fill="#a3a3a3"/>'
  + '<circle cx="32" cy="25" r="11" fill="#e5e5e5"/>'
  + '<path d="M9 64c0-13 10-21 23-21s23 8 23 21z" fill="#e5e5e5"/></svg>',
);

/** 데모용 이름 — 이니셜 아바타의 시드로 쓴다 */
const NAMES = ['서준', '하윤', '도윤', '지우', '민서', '예린'];

const meta: Meta<typeof Avatar> = {
  title: 'Data Display/Avatar',
  component: Avatar,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '사용자를 나타내는 이미지 또는 이니셜. 그룹으로 겹쳐 놓을 수 있다.',
      cssClass: 'nw-avatar',
      props: [
        { name: 'src', type: 'string', description: '이미지 주소' },
        { name: 'initials', type: 'string', description: '이미지가 없을 때 표시할 글자 (name보다 우선)' },
        { name: 'name', type: 'string', description: '사람 이름 — 이니셜을 만든다(한글 끝 두 글자, 라틴 단어 첫 글자)' },
        { name: 'size', type: '2xs | xs | sm | md | lg | xl', defaultValue: 'md', description: '2xs = 24px, 글 한 줄 옆' },
        { name: 'shape', type: 'circle | rounded | square | squircle', defaultValue: 'circle' },
        { name: 'status', type: 'online | away | busy | offline', description: '오른쪽 위 접속 상태 점(자리 비움 노랑 · 다른 용무 빨강)' },
        { name: 'ring', type: 'boolean | 1 – 6', defaultValue: 'false', description: '바깥 고리 — true 선택색, 숫자는 분류색(함께 보는 사람)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: SIZES },
    shape: { control: 'select', options: SHAPES },
    color: { control: 'select', options: COLORS },
    status: { control: 'select', options: [undefined, 'online', 'offline'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { initials: '서준', color: 'primary', alt: '김서준' },
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-items-end">
      {SIZES.map((size) => (
        <div key={size} className="ex-stack ex-gap-1 ex-items-center">
          <Avatar initials="서준" color="primary" size={size} />
          <span className="ex-caption">{size}</span>
        </div>
      ))}
    </div>
  ),
};

export const Shapes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-items-end">
      {SHAPES.map((shape) => (
        <div key={shape} className="ex-stack ex-gap-1 ex-items-center">
          <Avatar initials="서준" color="accent" shape={shape} />
          <span className="ex-caption">{shape}</span>
        </div>
      ))}
    </div>
  ),
};

/** `src`를 주면 이미지가 들어간다. 사진은 테마 색을 따르지 않는다 */
export const WithImage: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row">
      {SHAPES.map((shape) => (
        <Avatar key={shape} src={PHOTO} shape={shape} alt="사용자" />
      ))}
    </div>
  ),
};

/** 이미지가 없을 때 이니셜로 대체된다 */
export const Placeholder: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2">
      {COLORS.map((color) => (
        <Avatar key={color} initials={color.slice(0, 2)} color={color} />
      ))}
    </div>
  ),
};

/** 접속 상태 — online · away(자리 비움) · busy(다른 용무) · offline */
export const Status: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-4">
      <Avatar initials="서준" color="primary" status="online" alt="접속 중" />
      <Avatar initials="민지" color="neutral" status="away" alt="자리 비움" />
      <Avatar initials="도윤" color="neutral" status="busy" alt="다른 용무 중" />
      <Avatar initials="하윤" color="neutral" status="offline" alt="오프라인" />
      <Avatar src={PHOTO} status="online" alt="접속 중" />
    </div>
  ),
};

export const Group: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-6">
      <AvatarGroup>
        {NAMES.slice(0, 3).map((name, i) => (
          <Avatar key={name} initials={name} color={COLORS[i + 1]} />
        ))}
      </AvatarGroup>

      <AvatarGroup max={3} size="sm">
        {NAMES.map((name, i) => (
          <Avatar key={name} initials={name} color={COLORS[i + 1]} />
        ))}
      </AvatarGroup>

      <AvatarGroup max={2} size="lg">
        {NAMES.slice(0, 4).map((name, i) => (
          <Avatar key={name} initials={name} color={COLORS[i + 1]} />
        ))}
      </AvatarGroup>
    </div>
  ),
};

/** `name`을 주면 이니셜을 만든다 — 한글은 끝 두 글자, 라틴은 두 단어의 첫 글자(한 단어면 첫 두 글자) */
export const Names: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-items-center">
      {['김서준', '남궁민수', '이안', 'Jane Doe', 'Neowave'].map((name, i) => (
        <div key={name} className="ex-stack ex-gap-1 ex-items-center">
          <Avatar name={name} color={COLORS[i + 1]} size="sm" />
          <span className="ex-caption">{name}</span>
        </div>
      ))}
    </div>
  ),
};

/** AvatarLabel — 아바타 + 이름 + 한 줄. 목록 행·표 셀·작성자 표시 */
export const Label: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-4" style={{ maxWidth: 320 }}>
      <AvatarLabel avatar={<Avatar size="xs" name="김서준" color="primary" />} title="김서준" description="프로덕트 매니저" />
      <AvatarLabel avatar={<Avatar size="2xs" name="이하윤" />} title="이하윤" description="12월 4일 · 5분 읽기" />
      <AvatarLabel
        align="start"
        avatar={<Avatar size="xs" name="박도윤" status="online" />}
        title="박도윤"
        description="디자인 시스템 v3 문서에 댓글을 남겼습니다 — 토큰 이름을 한 번 더 확인해 주세요."
      />
    </div>
  ),
};

/** ring — 바깥 고리. true는 선택색(말하는 중), 숫자는 분류색(문서를 함께 보는 사람마다 정한 색) */
export const Ring: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-4">
      <div className="ex-row ex-gap-4 ex-items-center">
        <Avatar size="sm" initials="서준" color="primary" ring />
        <Avatar size="sm" src={PHOTO} alt="하윤" ring status="online" />
        <Avatar size="sm" shape="rounded" initials="민지" ring />
        <span className="ex-caption">ring — 선택색</span>
      </div>
      <div className="ex-row ex-gap-4 ex-items-center">
        {([1, 2, 3, 4, 5, 6] as const).map((n) => (
          <Avatar key={n} size="xs" initials={['서준', '하윤', '민지', '도윤', '지우', '시아'][n - 1]} ring={n} />
        ))}
        <span className="ex-caption">ring={'{1–6}'} — 분류색</span>
      </div>
    </div>
  ),
};
