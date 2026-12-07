import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Mention, MentionText } from './Mention';

const meta: Meta<typeof Mention> = {
  title: 'Data Display/Mention',
  component: Mention,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '글 속의 @이름. 선택 색의 옅은 바탕으로 구분하고, 나를 부른 언급은 경고 톤으로 더 눈에 띄게. #채널 · 아바타 칩 · 바탕 없는 글자 모양이 있고, href · onClick을 주면 링크 · 버튼이 된다. 원문에서 찾아 그리려면 MentionText.',
      cssClass: 'nw-mention',
      props: [
        { name: 'children', type: 'ReactNode', description: '이름(앞의 @는 컴포넌트가 붙인다)' },
        { name: 'self', type: 'boolean', defaultValue: 'false', description: '나를 언급 — 경고 톤' },
        { name: 'prefix', type: 'string', defaultValue: "'@'", description: "이름 앞 글자 — 채널 · 태그는 '#', 아바타만이면 ''" },
        { name: 'avatar', type: 'ReactNode', description: '이름 앞 작은 아바타 · 아이콘 — 알약 칩이 된다' },
        { name: 'variant', type: 'soft | plain', defaultValue: 'soft', description: 'plain = 바탕 없이 진한 글자' },
        { name: 'href / onClick', type: 'string / () => void', description: '링크(a) · 버튼(button)이 된다 — 프로필 · 채널로' },
        { name: 'text', type: 'string', description: 'MentionText 전용. 원문' },
        { name: 'names', type: 'string[]', description: 'MentionText 전용. 언급으로 볼 이름 — 긴 이름부터 앞부분을 맞춘다("@김하린님" → @김하린 + 님)' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 문장 속 언급과 나를 부른 언급 */
export const Default: Story = {
  render: () => (
    <p className="ex-text-sm" style={{ margin: 0 }}>
      <Mention>박서준</Mention> 님, 수정본 올렸어요. <Mention self>김하린</Mention> 님도 한번 봐 주세요.
    </p>
  ),
};

/** 원문에서 아는 이름만 찾아 그린다 — 메일 주소와 모르는 이름은 그대로 */
export const FromText: Story = {
  render: () => (
    <p className="ex-text-sm" style={{ margin: 0, maxWidth: '32rem' }}>
      <MentionText
        text="@박서준님 견적서 보냈어요. @김하린 확인 부탁드려요. 회신은 sales@neowave.example 로, @모르는사람 은 강조하지 않아요."
        names={['박서준', '김하린']}
        self="김하린"
      />
    </p>
  ),
};

/** #채널 · 태그 — prefix만 바꾼다. href를 주면 그 채널로 가는 링크 */
export const Channels: Story = {
  render: () => (
    <p className="ex-text-sm" style={{ margin: 0 }}>
      시안은 <Mention prefix="#" href="#design">디자인</Mention> 채널에, 회의록은 <Mention prefix="#" href="#notes">회의록</Mention>에 올렸어요.
    </p>
  ),
};

/** 아바타 칩 — 문서 · 할 일 속 사람과 페이지. 아바타를 넣으면 알약 모양이 된다 */
export const WithAvatar: Story = {
  render: () => (
    <p className="ex-text-sm" style={{ margin: 0, lineHeight: 2 }}>
      담당 <Mention prefix="" avatar={<Avatar size="2xs" initials="하" />}>김하린</Mention> · 검토{' '}
      <Mention prefix="" avatar={<Avatar size="2xs" initials="서" />}>박서준</Mention> · 참고 문서{' '}
      <Mention prefix="" avatar={<Icon name="file-text" size={14} />}>12월 배포 체크리스트</Mention>
    </p>
  ),
};

/** 누르기 — onClick이면 버튼이 되어 프로필 카드 같은 것을 연다(Tab으로 닿고 Enter로 누른다) */
export const Interactive: Story = {
  render: function InteractiveStory() {
    const [who, setWho] = useState<string | null>(null);
    return (
      <div className="ex-stack ex-gap-2">
        <p className="ex-text-sm" style={{ margin: 0 }}>
          <Mention onClick={() => setWho('박서준 · 프로덕트 디자이너')}>박서준</Mention> 님이 <Mention self onClick={() => setWho('김하린(나) · 프런트엔드')}>김하린</Mention> 님을 불렀어요.
        </p>
        <p className="ex-caption" role="status">
          {who ? `프로필: ${who}` : '이름을 눌러 보세요.'}
        </p>
      </div>
    );
  },
};

/** plain — 바탕 없이 진한 글자만. 코드 리뷰 · 긴 본문처럼 언급이 많을 때 덜 시끄럽게 */
export const Plain: Story = {
  render: () => (
    <p className="ex-text-sm" style={{ margin: 0, maxWidth: '32rem' }}>
      <Mention variant="plain">박서준</Mention> 님 리뷰 반영했어요. 토큰 이름은 <Mention variant="plain" self>김하린</Mention> 님이 정리한 표를 따랐고,
      남은 건 <Mention variant="plain" prefix="#">412</Mention> 이슈에서 이어서 볼게요.
    </p>
  ),
};
