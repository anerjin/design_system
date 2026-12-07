import { useState, type CSSProperties, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppBar, AppBarAction } from './AppBar';
import { Icon } from './Icon';
import { Button } from './Button';

const meta: Meta<typeof AppBar> = {
  title: 'Navigation/AppBar',
  component: AppBar,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '모바일 화면 위의 머리. 뒤로 버튼 · 제목과 작은 글 · 오른쪽 버튼을 두고, 화면 위에 붙어 있다가 본문이 스크롤되면 아래선이 생깁니다. large면 큰 제목이 스크롤과 함께 머리 밑으로 들어가며 작은 제목으로 바뀝니다. 오른쪽 버튼은 AppBarAction(48px, 개수 · 점 표시).',
      cssClass: 'nw-app-bar',
      props: [
        { name: 'title', type: 'ReactNode' },
        { name: 'subtitle', type: 'ReactNode' },
        {
          name: 'onBack',
          type: '() => void',
          description: '주면 뒤로 버튼(이름 backLabel, 기본 "뒤로")',
        },
        {
          name: 'leading',
          type: 'ReactNode',
          description: '제목 앞 — 닫기 · 메뉴 버튼',
        },
        {
          name: 'actions',
          type: 'ReactNode',
          description: '오른쪽 — 보통 AppBarAction',
        },
        {
          name: 'large',
          type: 'boolean',
          defaultValue: 'false',
          description: '큰 제목, 스크롤하면 접힘',
        },
        { name: 'sticky', type: 'boolean', defaultValue: 'true' },
        {
          name: 'divider',
          type: 'scroll | always | none',
          defaultValue: 'scroll',
        },
        { name: 'align', type: 'start | center', defaultValue: 'start' },
        { name: 'titleAs', type: 'h1 | h2 | h3 | div', defaultValue: 'h1' },
        { name: 'bottom', type: 'ReactNode', description: '머리 아래에 붙어 따라오는 줄 — 탭 · 묶음 칩 · 검색칸' },
        { name: 'progress / progressLabel', type: "number(0–100) / string", defaultValue: "— / '진행'", description: '아래 가장자리 진행 선' },
        { name: 'transparent', type: 'boolean', defaultValue: 'false', description: '스크롤 전엔 투명 — 큰 사진 위 상세 화면' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 휴대폰 크기의 스크롤 상자 — 머리는 이 상자 위에 붙는다 */
const FRAME: CSSProperties = {
  width: 360,
  maxWidth: '100%',
  height: 480,
  overflowY: 'auto',
  border: 'var(--nw-border-width) solid var(--nw-line)',
  borderRadius: 'var(--nw-radius-box)',
  background: 'var(--nw-canvas)',
};

function Phone({ children }: { children: ReactNode }) {
  return <div style={FRAME}>{children}</div>;
}

const ROWS = [
  '봄맞이 린넨 셔츠',
  '데님 와이드 팬츠',
  '캔버스 토트백',
  '울 블렌드 니트',
  '러닝 스니커즈',
  '버킷 햇',
  '코튼 양말 3켤레',
  '가죽 카드지갑',
  '스트라이프 티셔츠',
  '경량 패딩 조끼',
];

function Body() {
  return (
    <div className="ex-stack ex-gap-2 ex-p-4">
      {ROWS.map((name, i) => (
        <div key={name} className="ex-card ex-p-4 ex-row ex-justify-between">
          <span className="ex-text-sm">{name}</span>
          <span className="ex-note">{(19800 + i * 4300).toLocaleString('ko-KR')}원</span>
        </div>
      ))}
    </div>
  );
}

/** 뒤로 · 제목 · 작은 글 · 오른쪽 버튼. 상자를 스크롤하면 아래선이 생깁니다 */
export const Default: Story = {
  render: function DefaultStory() {
    const [cart, setCart] = useState(3);
    return (
      <Phone>
        <AppBar
          title="여름 신상품"
          subtitle="상품 128개"
          onBack={() => setCart(0)}
          actions={
            <>
              <AppBarAction icon={<Icon name="search" size={22} />} label="검색" />
              <AppBarAction
                icon={<Icon name="shopping-cart" size={22} />}
                label="장바구니"
                badge={cart}
                onClick={() => setCart((n) => n + 1)}
              />
            </>
          }
        />
        <Body />
      </Phone>
    );
  },
};

/** 큰 제목 — 스크롤하면 머리 밑으로 들어가고 머리에 작은 제목이 나타납니다 */
export const Large: Story = {
  render: () => (
    <Phone>
      <AppBar
        large
        title="알림"
        actions={
          <>
            <AppBarAction icon={<Icon name="settings" size={22} />} label="알림 설정" />
            <AppBarAction icon={<Icon name="bell" size={22} />} label="새 알림" badge />
          </>
        }
      />
      <Body />
    </Phone>
  ),
};

/** 가운데 제목 — 양쪽 버튼 수가 달라도 제목은 가운데 */
export const Center: Story = {
  render: () => (
    <Phone>
      <AppBar
        align="center"
        title="상품 상세"
        onBack={() => undefined}
        actions={
          <>
            <AppBarAction icon={<Icon name="share-2" size={22} />} label="공유" />
            <AppBarAction icon={<Icon name="heart" size={22} />} label="찜" />
          </>
        }
      />
      <Body />
    </Phone>
  ),
};

/** 닫기 버튼을 앞에 두고 아래선을 늘 보이게 — 전체 화면 작성 · 편집 */
export const LeadingAndDivider: Story = {
  render: () => (
    <Phone>
      <AppBar
        divider="always"
        align="center"
        title="리뷰 쓰기"
        leading={<AppBarAction icon={<Icon name="x" size={22} />} label="닫기" />}
        actions={<AppBarAction icon={<Icon name="check" size={22} />} label="등록" />}
      />
      <Body />
    </Phone>
  ),
};

const GROUPS = ['추천', '셔츠', '팬츠', '가방', '신발'];

/** `bottom` — 머리 아래에 붙어 따라오는 묶음 칩 */
export const WithBottom: Story = {
  render: function WithBottomStory() {
    const [group, setGroup] = useState('추천');
    return (
      <Phone>
        <AppBar
          title="카테고리"
          onBack={() => undefined}
          bottom={
            <div className="ex-row ex-gap-2 ex-nowrap" role="group" aria-label="묶음" style={{ overflowX: 'auto' }}>
              {GROUPS.map((name) => (
                <Button key={name} size="sm" variant={group === name ? 'solid' : 'surface'} aria-pressed={group === name} onClick={() => setGroup(name)}>
                  {name}
                </Button>
              ))}
            </div>
          }
        />
        <Body />
      </Phone>
    );
  },
};

/** `progress` — 단계가 있는 흐름. 머리 아래 가장자리 선이 차오른다 */
export const WithProgress: Story = {
  render: function WithProgressStory() {
    const [step, setStep] = useState(1);
    return (
      <Phone>
        <AppBar title="가입하기" subtitle={`${step} / 4 단계`} align="center" onBack={() => setStep((value) => Math.max(1, value - 1))} progress={(step / 4) * 100} progressLabel="가입 진행" />
        <div className="ex-stack ex-gap-3 ex-p-4">
          <p className="ex-note">다음을 누르면 선이 차오릅니다.</p>
          <Button color="primary" onClick={() => setStep((value) => Math.min(4, value + 1))}>
            다음
          </Button>
        </div>
      </Phone>
    );
  },
};

/** `transparent` — 큰 사진 위에서는 바탕 없이, 스크롤하면 바탕이 생긴다 */
export const Transparent: Story = {
  render: () => (
    <Phone>
      <AppBar
        transparent
        onBack={() => undefined}
        actions={<AppBarAction icon={<Icon name="heart" size={22} />} label="찜하기" />}
      />
      <div
        aria-hidden="true"
        style={{
          height: 240,
          marginTop: 'calc(var(--nw-app-bar-height) * -1)',
          background: 'linear-gradient(160deg, color-mix(in srgb, var(--nw-cat-2) 55%, var(--nw-canvas)), color-mix(in srgb, var(--nw-cat-5) 45%, var(--nw-canvas)))',
        }}
      />
      <div className="ex-stack ex-gap-2 ex-p-4">
        <strong>오션뷰 스위트</strong>
        <span className="ex-note">부산 · 해운대</span>
      </div>
      <Body />
    </Phone>
  ),
};

