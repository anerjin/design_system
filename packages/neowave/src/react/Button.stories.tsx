import { useState } from 'react';
import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Join } from './Join';
import type { ButtonColor, ButtonSize, ButtonVariant } from './Button';

const COLORS: ButtonColor[] = [
  'neutral',
  'primary',
  'secondary',
  'accent',
  'info',
  'success',
  'warning',
  'error',
];
const VARIANTS: ButtonVariant[] = ['solid', 'surface', 'outline', 'dash', 'soft', 'ghost', 'link'];
const SIZES: ButtonSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Button> = {
  title: 'Actions/Button',
  component: Button,
  parameters: {
    layout: 'centered',
    // 갤러리가 읽어 가는 메타데이터. 설명은 여기 한 곳에만 둔다.
    gallery: {
      description:
        '알약 형태의 공통 버튼. 8가지 색상과 7가지 스타일을 제공하며, surface는 무채색 보조 동작에 사용한다. 아이콘 전용 버튼은 square와 circle 형태를 선택할 수 있다.',
      cssClass: 'nw-button',
      props: [
        {
          name: 'color',
          type: 'neutral | primary | secondary | accent | info | success | warning | error',
          description: '시맨틱 색상',
        },
        {
          name: 'variant',
          type: 'solid | surface | outline | dash | soft | ghost | link',
          defaultValue: 'solid',
        },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'shape', type: 'square | circle', description: '아이콘 전용 버튼' },
        {
          name: 'as',
          type: 'ElementType',
          defaultValue: "'button'",
          description: '링크에 버튼 모양을 입힐 때 "a"',
        },
        { name: 'loading', type: 'boolean', defaultValue: 'false', description: '스피너 표시 + 비활성' },
        { name: 'block', type: 'boolean', defaultValue: 'false', description: '부모 너비를 채운다' },
        { name: 'align', type: "'center' | 'start'", defaultValue: "'center'", description: '내용을 시작 쪽에 — 사이드바 · 목록 끝의 줄 전체 버튼' },
        { name: 'stacked', type: 'boolean', defaultValue: 'false', description: '아이콘 위, 짧은 글 아래 — 세로 도구 막대 · 공유 시트 · 추천 수' },
        { name: 'quiet', type: 'boolean', defaultValue: 'false', description: '보조 동작 — 흐린 글자, hover에서 진하게(투명 모양에서)' },
        {
          name: 'pressed',
          type: 'boolean',
          description: '켜고 끄는 버튼(좋아요·별표·북마크). aria-pressed + 켜지면 아이콘 채움·color 톤, 누를 때만 튄다',
        },
        { name: 'inline', type: 'boolean', defaultValue: 'false', description: '글 줄 안의 버튼 — 높이·여백 없음, 글자 크기를 둘레에서 받음' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    color: { control: 'select', options: COLORS },
    variant: { control: 'select', options: VARIANTS },
    size: { control: 'select', options: SIZES },
    shape: { control: 'select', options: [undefined, 'square', 'circle'] },
    wide: { control: 'boolean' },
    block: { control: 'boolean' },
    active: { control: 'boolean' },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
    pressed: { control: 'boolean' },
    inline: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'Button',
  },
};

export const Primary: Story = {
  args: {
    color: 'primary',
    children: 'Primary',
  },
};

/** 8가지 시맨틱 색상 */
export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2 ex-items-stretch">
      <Button>default</Button>
      {COLORS.map((color) => (
        <Button key={color} color={color}>
          {color}
        </Button>
      ))}
    </div>
  ),
};

/** 7가지 스타일. surface는 color와 무관하게 무채색 표면을 사용한다. */
export const Variants: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3">
      {VARIANTS.map((variant) => (
        <div key={variant} className="ex-row ex-gap-2 ex-items-center">
          <span className="ex-shrink-0 ex-caption" style={{ width: '64px' }}>{variant}</span>
          {variant === 'surface' ? (
            <>
              <Button variant="surface">취소</Button>
              <Button variant="surface" disabled>
                비활성
              </Button>
            </>
          ) : (
            COLORS.map((color) => (
              <Button key={color} variant={variant} color={color}>
                {color}
              </Button>
            ))
          )}
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2 ex-items-center">
      {SIZES.map((size) => (
        <Button key={size} color="primary" size={size}>
          {size}
        </Button>
      ))}
    </div>
  ),
};

/** 아이콘 전용 버튼 */
export const Shapes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2 ex-items-center">
      <Button shape="square" color="primary" aria-label="검색">
        <Icon name="search" size="1em" />
      </Button>
      <Button shape="circle" color="primary" aria-label="검색">
        <Icon name="search" size="1em" />
      </Button>
      <Button shape="square" variant="outline" aria-label="닫기">
        <Icon name="x" size="1em" />
      </Button>
      <Button shape="circle" variant="ghost" aria-label="더보기">
        <Icon name="ellipsis" size="1em" />
      </Button>
    </div>
  ),
};

export const States: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2 ex-items-center">
      <Button color="primary">기본</Button>
      <Button color="primary" active>
        active
      </Button>
      <Button color="primary" disabled>
        disabled
      </Button>
      <Button color="primary" loading>
        로딩 중
      </Button>
      <Button loading />
    </div>
  ),
};

export const WithIcons: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2 ex-items-center">
      <Button color="primary" leftIcon={<Icon name="save" size="1em" />}>
        저장
      </Button>
      <Button variant="outline" rightIcon={<Icon name="arrow-right" size="1em" />}>
        다음
      </Button>
      <Button color="primary" leftIcon={<Icon name="trash-2" size="1em" />}>
        삭제
      </Button>
    </div>
  ),
};

/** 너비 조절 */
export const Widths: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2 ex-w-full ex-max-sm">
      <Button color="primary">기본</Button>
      <Button color="primary" wide>
        wide
      </Button>
      <Button color="primary" block>
        block
      </Button>
    </div>
  ),
};

/**
 * `nw-button`은 `<a>`에도 쓸 수 있다.
 * `as`를 주면 버튼 모양의 링크가 되고, 비활성은 `aria-disabled`와 `is-disabled`로 처리된다.
 */
export const AsLink: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2 ex-items-center">
      <Button as="a" href="#" color="primary">
        링크 버튼
      </Button>
      <Button as="a" href="#" variant="outline" leftIcon={<Icon name="external-link" size="1em" />}>
        새 탭에서 열기
      </Button>
      <Button as="a" href="#" variant="ghost" disabled>
        비활성 링크
      </Button>
    </div>
  ),
};

/**
 * 켜고 끄는 버튼 — `pressed`. 켜지면 아이콘이 채워지고 `color`의 톤이 된다(꺼져 있으면 무채색).
 * `color`가 없으면 선택 색. 처음 그릴 때는 가만히 있고, 눌러서 켤 때만 아이콘이 튄다.
 */
export const Toggle: Story = {
  parameters: { layout: 'padded' },
  render: () => {
    const [liked, setLiked] = useState(true);
    const [starred, setStarred] = useState(false);
    const [saved, setSaved] = useState(false);
    const [vote, setVote] = useState<'up' | 'down' | null>(null);
    return (
      <div className="ex-row ex-gap-2 ex-items-center">
        <Button variant="ghost" shape="circle" color="error" pressed={liked} aria-label="좋아요" onClick={() => setLiked((v) => !v)}>
          <Icon name="heart" size={18} />
        </Button>
        <Button variant="ghost" shape="circle" color="warning" pressed={starred} aria-label="별표" onClick={() => setStarred((v) => !v)}>
          <Icon name="star" size={18} />
        </Button>
        <Button
          variant="surface"
          size="sm"
          pressed={saved}
          leftIcon={<Icon name="bookmark" size={14} />}
          onClick={() => setSaved((v) => !v)}
        >
          {saved ? '저장됨' : '저장'}
        </Button>
        <Button variant="ghost" size="sm" shape="square" pressed={vote === 'up'} aria-label="좋은 답변" onClick={() => setVote((v) => (v === 'up' ? null : 'up'))}>
          <Icon name="thumbs-up" size={14} />
        </Button>
        <Button variant="ghost" size="sm" shape="square" pressed={vote === 'down'} aria-label="아쉬운 답변" onClick={() => setVote((v) => (v === 'down' ? null : 'down'))}>
          <Icon name="thumbs-down" size={14} />
        </Button>
      </div>
    );
  },
};

/** 글 줄 안의 버튼 — `inline`. 높이·여백 없이 둘레 글자 크기를 따른다. 링크는 밑줄이 옅게 늘 보인다. */
export const Inline: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2" style={{ maxWidth: 420 }}>
      <p style={{ margin: 0, fontSize: 'var(--nw-text-sm)' }}>
        아직 계정이 없으신가요? <Button variant="link" inline>회원가입</Button>
      </p>
      <p style={{ margin: 0, fontSize: 'var(--nw-text-xs)', color: 'var(--nw-error-strong)' }}>
        보내지 못했습니다. <Button variant="link" inline color="error">다시 보내기</Button>
      </p>
      <p style={{ margin: 0, fontSize: 'var(--nw-text-base)' }}>
        이 글은 길어서 일부만 보입니다… <Button variant="link" inline>더 보기</Button>
      </p>
    </div>
  ),
};

/** NEOWAVE 표면(card · elevated · surface) 위에서의 대비 — 툴바의 Theme으로 다크도 확인 */
export const OnSurfaces: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3">
      {(['canvas', 'card', 'elevated', 'surface'] as const).map((surface) => (
        <div
          key={surface}
          className="ex-row ex-gap-2 ex-p-4"
          style={{ background: `var(--nw-${surface})`, borderRadius: 'var(--nw-radius-lg)' }}
        >
          <span className="ex-shrink-0 ex-caption" style={{ alignSelf: 'center', width: '96px' }}>{surface}</span>
          <Button color="primary">primary</Button>
          <Button color="secondary">secondary</Button>
          <Button variant="outline">outline</Button>
          <Button variant="ghost">ghost</Button>
        </div>
      ))}
    </div>
  ),
};

/** `quiet` — 보조 동작은 흐리게, hover에서 진하게. `align="start"` — 줄 전체 버튼의 내용을 시작 쪽에 */
export const QuietAndStart: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4" style={{ width: 'min(18rem, 90vw)' }}>
      <div className="ex-row ex-gap-1">
        <Button variant="ghost" size="sm" quiet leftIcon={<Icon name="copy" size={14} />}>
          복사
        </Button>
        <Button variant="ghost" size="sm" quiet leftIcon={<Icon name="refresh-cw" size={14} />}>
          다시 생성
        </Button>
        <Button variant="link" size="sm" quiet leftIcon={<Icon name="arrow-left" size={14} />}>
          돌아가기
        </Button>
      </div>
      <Button variant="ghost" size="sm" block align="start" leftIcon={<Icon name="plus" size={16} />}>
        새 페이지
      </Button>
      <Button variant="ghost" size="sm" block align="start" quiet leftIcon={<Icon name="plus" size={14} />}>
        카드 추가
      </Button>
    </div>
  ),
};

/** `stacked` — 아이콘 위, 짧은 글 아래. 공유 시트 · 세로 도구 막대 · 추천 수, 그리고 `Join segmented`의 칸 */
export const Stacked: Story = {
  render: function StackedStory() {
    const modes = [
      { id: 'off', label: '끔', icon: 'power' as const },
      { id: 'ambient', label: '주변음', icon: 'ear' as const },
      { id: 'anc', label: '소음 차단', icon: 'headphones' as const },
    ];
    const [mode, setMode] = useState('anc');
    const [voted, setVoted] = useState(false);
    return (
      <div className="ex-stack ex-gap-4" style={{ width: 'min(18rem, 90vw)' }}>
        <div className="ex-row ex-gap-1">
          <Button variant="ghost" stacked leftIcon={<Icon name="link" size={20} />}>
            링크 복사
          </Button>
          <Button variant="ghost" stacked leftIcon={<Icon name="mail" size={20} />}>
            메일
          </Button>
          <Button variant="ghost" stacked leftIcon={<Icon name="download" size={20} />}>
            저장
          </Button>
          <Button
            variant="surface"
            stacked
            pressed={voted}
            aria-label={`추천 ${voted ? 25 : 24}개`}
            leftIcon={<Icon name="thumbs-up" size={16} />}
            onClick={() => setVoted((on) => !on)}
          >
            {voted ? 25 : 24}
          </Button>
        </div>
        <Join segmented fill aria-label="소음 제어">
          {modes.map((item) => (
            <Button key={item.id} stacked leftIcon={<Icon name={item.icon} size={16} />} aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>
              {item.label}
            </Button>
          ))}
        </Join>
      </div>
    );
  },
};
