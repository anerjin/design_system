import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mention, MentionText } from './Mention';

const meta: Meta<typeof Mention> = {
  title: 'Data Display/Mention',
  component: Mention,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '글 속의 @이름. 선택 색의 옅은 바탕으로 구분하고, 나를 부른 언급은 경고 톤으로 더 눈에 띄게. 원문에서 찾아 그리려면 MentionText.',
      cssClass: 'nw-mention',
      props: [
        { name: 'children', type: 'ReactNode', description: '이름(앞의 @는 컴포넌트가 붙인다)' },
        { name: 'self', type: 'boolean', defaultValue: 'false', description: '나를 언급 — 경고 톤' },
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
