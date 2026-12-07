import type { Meta, StoryObj } from '@storybook/react-vite';
import { Link } from './Link';
import type { Color } from './utils';

const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];

const meta: Meta<typeof Link> = {
  title: 'Navigation/Link',
  component: Link,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '본문 링크. as로 라우터의 Link 컴포넌트를 끼워 넣을 수 있다.',
      cssClass: 'nw-link',
      props: [
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'hoverOnly', type: 'boolean', defaultValue: 'false', description: '올리거나 포커스하면 밑줄을 그린다' },
        {
          name: 'external / externalLabel',
          type: "boolean / string",
          defaultValue: "false / '새 창에서 열림'",
          description: '새 창으로 열고 끝에 ↗, 화면 읽기에는 새 창 안내',
        },
        { name: 'arrow', type: 'boolean', defaultValue: 'false', description: "끝에 → — 올리면 앞으로 조금 나간다('자세히 보기')" },
        { name: 'as', type: 'ElementType', defaultValue: "'a'", description: 'Next.js Link 등' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    color: { control: 'select', options: COLORS },
    hoverOnly: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { href: '#', children: '문서 보기' },
};

export const Colors: Story = {
  render: () => (
    <div className="ex-row ex-gap-4">
      <Link href="#">기본</Link>
      {COLORS.map((color) => (
        <Link key={color} href="#" color={color}>{color}</Link>
      ))}
    </div>
  ),
};

/**
 * 평소엔 밑줄을 감추고, 마우스를 올리거나 Tab으로 포커스하면 글자 시작 쪽부터 밑줄을 그린다.
 * 떠나면 끝 쪽으로 더 빨리 걷힌다. 여러 줄로 넘어간 링크는 줄을 따라 이어서 그린다.
 * 동작 줄이기 설정에서는 그리지 않고 밑줄이 페이드인한다.
 */
export const HoverOnly: Story = {
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Link href="#">항상 밑줄</Link>
      <Link href="#" hoverOnly>마우스를 올려야 밑줄</Link>
      <Link href="#" hoverOnly color="primary">색상 + hoverOnly</Link>
      <p className="ex-max-xs ex-text-sm" style={{ lineHeight: '1.75rem' }}>
        긴 링크도 <Link href="#" hoverOnly color="primary">여러 줄로 넘어가면 줄을 따라 이어서 밑줄을 그립니다</Link>.
      </p>
    </div>
  ),
};

/** 문장 안에 섞어 쓰기 */
export const InText: Story = {
  render: () => (
    <p className="ex-max-md ex-text-sm" style={{ lineHeight: '1.75rem' }}>
      자세한 내용은 <Link href="#" color="primary">설치 안내</Link>를 참고하세요.
      문제가 있으면 <Link href="#" color="error">이슈를 남겨</Link> 주시면 됩니다.
    </p>
  ),
};

/** `as`로 라우터의 Link 컴포넌트를 끼워 넣을 수 있다 */
export const CustomElement: Story = {
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Link as="button" color="primary" onClick={() => {}}>버튼으로 렌더</Link>
      <Link as="span" color="secondary">span으로 렌더</Link>
    </div>
  ),
};

/** `external` — 바깥 사이트. 새 창으로 열고 끝에 ↗, 화면 읽기에는 '새 창에서 열림' */
export const External: Story = {
  render: () => (
    <p className="ex-note" style={{ maxWidth: 420 }}>
      아이콘은 <Link href="https://lucide.dev" external>Lucide</Link>, 글꼴은{' '}
      <Link href="https://github.com/orioncactus/pretendard" external>
        Pretendard
      </Link>
      를 씁니다.
    </p>
  ),
};

/** `arrow` — 따로 선 '자세히 보기' 링크. 올리거나 포커스하면 화살표가 앞으로 나간다 */
export const Arrow: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Link href="#" arrow hoverOnly>
        변경 내역 보기
      </Link>
      <Link href="#" arrow color="primary">
        요금제 비교하기
      </Link>
    </div>
  ),
};

