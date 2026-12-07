import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumb } from './Breadcrumb';
import type { Size } from './utils';

const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Breadcrumb> = {
  title: 'Navigation/Breadcrumb',
  component: Breadcrumb,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '현재 위치를 나타내는 경로. 구분자는 CSS가 그리고, 넘치면 가로로 스크롤된다.',
      cssClass: 'nw-breadcrumb',
      props: [
        { name: 'items', type: 'BreadcrumbItem[]', description: 'id · label · href · icon' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'sm' },
        { name: 'separator', type: "'chevron' | 'slash' | 'dot'", defaultValue: "'chevron'", description: '구분자 모양' },
        {
          name: 'maxItems / itemsBeforeCollapse',
          type: 'number / number',
          defaultValue: '— / 1',
          description: "넘으면 가운데를 '…' 버튼으로 접는다. 누르면 그 자리에서 펼치고 포커스는 펼친 첫 항목으로",
        },
        { name: 'expandLabel', type: '(count) => string', defaultValue: '`경로 ${count}개 더 보기`' },
        {
          name: 'overflow',
          type: "'scroll' | 'wrap' | 'truncate'",
          defaultValue: "'scroll'",
          description: '길 때 — 가로 스크롤 · 다음 줄로 · 줄여 자르기(위 항목부터 줄고 현재 페이지는 …)',
        },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: SIZES },
    separator: { control: 'inline-radio', options: ['chevron', 'slash', 'dot'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const items = [
  { id: 'home', label: '홈', href: '/' },
  { id: 'products', label: '상품', href: '/products' },
  { id: 'laptop', label: '노트북' },
];

export const Default: Story = {
  args: { items },
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-stack ex-gap-2">
      {SIZES.map((size) => (
        <Breadcrumb key={size} items={items} size={size} />
      ))}
    </div>
  ),
};

export const WithIcons: Story = {
  render: () => (
    <Breadcrumb
      items={[
        { id: 'home', label: '홈', href: '/', icon: <Icon name="house" size="1em" /> },
        {
          id: 'docs',
          label: '문서',
          href: '/docs',
          icon: <Icon name="folder" size="1em" />,
        },
        { id: 'add', label: '문서 추가', icon: <Icon name="file" size="1em" /> },
      ]}
    />
  ),
};

const LONG_TRAIL = [
  { id: '1', label: '아주 긴 최상위 경로', href: '/' },
  { id: '2', label: '두 번째 단계', href: '/2' },
  { id: '3', label: '세 번째 단계', href: '/3' },
  { id: '4', label: '네 번째 단계', href: '/4' },
  { id: '5', label: '현재 페이지 제목이 아주 긴 문서' },
];

/** 넘칠 때 — 기본은 가로 스크롤, `overflow="wrap"`은 다음 줄로, `"truncate"`는 위 항목부터 줄이고 현재 페이지는 …로 */
export const Overflow: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-xs">
      <Breadcrumb items={LONG_TRAIL} />
      <Breadcrumb items={LONG_TRAIL} overflow="wrap" />
      <Breadcrumb items={LONG_TRAIL} overflow="truncate" />
    </div>
  ),
};

export const SingleItem: Story = {
  args: { items: [{ id: 'home', label: '홈' }] },
};

/** `separator` — 꺾쇠(기본) · 빗금(파일 경로 · 저장소) · 가운데 점 */
export const Separators: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Breadcrumb items={items} />
      <Breadcrumb
        separator="slash"
        aria-label="파일 경로"
        items={[
          { id: 'repo', label: 'neowave', href: '#', icon: <Icon name="git-branch" size={14} /> },
          { id: 'src', label: 'src', href: '#' },
          { id: 'react', label: 'react', href: '#' },
          { id: 'file', label: 'Breadcrumb.tsx' },
        ]}
      />
      <Breadcrumb separator="dot" items={items} />
    </div>
  ),
};

const deep = [
  { id: 'home', label: '홈', href: '#' },
  { id: 'drive', label: '내 드라이브', href: '#' },
  { id: 'team', label: '디자인팀', href: '#' },
  { id: '2026', label: '2026', href: '#' },
  { id: 'q4', label: '4분기', href: '#' },
  { id: 'review', label: '리뷰 자료', href: '#' },
  { id: 'file', label: '최종안.fig' },
];

/** `maxItems` — 깊은 경로는 가운데를 '…'로 접는다. 누르면 그 자리에서 펼친다 */
export const Collapsed: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Breadcrumb maxItems={4} items={deep} />
      <Breadcrumb maxItems={5} itemsBeforeCollapse={2} separator="slash" items={deep} />
    </div>
  ),
};

