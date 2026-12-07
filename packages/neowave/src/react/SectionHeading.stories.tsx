import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Button } from './Button';
import { Icon } from './Icon';
import { SectionHeading } from './SectionHeading';

const meta: Meta<typeof SectionHeading> = {
  title: 'Layout/SectionHeading',
  component: SectionHeading,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '섹션 머리 — 머리글(오버라인) → 제목 → 설명 → 버튼. 랜딩 섹션(lg)·카드 크기 섹션(md)·설정 구역(sm) 세 크기와 왼쪽·가운데 정렬. 머리글이 요소(Badge 등)면 그대로 놓는다. 줄마다 차례로 떠오른다.',
      cssClass: 'nw-section-heading',
      props: [
        { name: 'title', type: 'ReactNode' },
        { name: 'eyebrow', type: 'ReactNode' },
        { name: 'eyebrowIcon', type: 'ReactNode' },
        { name: 'description', type: 'ReactNode' },
        { name: 'actions', type: 'ReactNode' },
        { name: 'size', type: 'sm | md | lg', defaultValue: 'md' },
        { name: 'variant', type: 'display | page', defaultValue: 'display', description: 'page: 앱 화면 머리(고정 크기, strong 굵기)' },
        { name: 'align', type: 'start | center', defaultValue: 'start' },
        { name: 'titleAs', type: "'h1' | 'h2' | 'h3' | 'h4'", defaultValue: 'h2' },
        { name: 'titleProps', type: 'HTMLAttributes<HTMLHeadingElement>' },
        { name: 'as', type: "'header' | 'div'", defaultValue: 'header' },
        { name: 'count', type: 'ReactNode', description: '제목 옆 개수 — 제목 안이라 함께 읽힌다' },
        { name: 'icon', type: 'ReactNode', description: '제목 앞 아이콘 타일(start 정렬)' },
        { name: 'divider', type: 'boolean', defaultValue: 'false', description: '아래 구분선' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 카드 크기 섹션 — 오른쪽 끝에 전체 보기 링크 */
export const Default: Story = {
  render: () => (
    <SectionHeading
      eyebrow="기능"
      eyebrowIcon={<Icon name="sparkles" size={14} />}
      title="제품을 만드는 데 필요한 모든 것"
      description="컴포넌트부터 모션·테마·접근성까지 기본으로 들어 있어요. 처음부터 다시 만들지 말고 조립해서 출시하세요."
      actions={
        <Button variant="link" rightIcon={<Icon name="arrow-right" size={14} />}>
          전체 보기
        </Button>
      }
    />
  ),
};

/** 랜딩 섹션 — 가운데, 큰 제목 */
export const Landing: Story = {
  render: () => (
    <SectionHeading
      size="lg"
      align="center"
      eyebrow="요금제"
      title="팀 규모에 맞게, 투명하게"
      description="모든 유료 요금제는 14일 무료 체험으로 시작해요. 연간 결제를 고르면 20% 할인됩니다."
      actions={
        <>
          <Button color="primary">무료로 시작하기</Button>
          <Button variant="surface">영업팀에 문의</Button>
        </>
      }
    />
  ),
};

/** 설정·대시보드 구역 머리 — 작은 제목 + 설명 + 버튼 */
export const Small: Story = {
  render: () => (
    <div className="ex-stack">
      <SectionHeading size="sm" title="알림" description="받을 알림과 받는 방법을 고릅니다." actions={<Button size="sm" variant="surface">모두 끄기</Button>} />
      <SectionHeading size="sm" titleAs="h3" title="최근 활동" />
    </div>
  ),
};

/** 머리글 자리에 Badge — 모양을 입히지 않고 그대로 놓는다 */
export const BadgeEyebrow: Story = {
  render: () => (
    <SectionHeading
      eyebrow={
        <Badge variant="outline" size="sm">
          <Icon name="chart-line" size={14} />
          숫자로 보는 성과
        </Badge>
      }
      title="팀이 커질수록, 숫자가 증명해요"
    />
  ),
};

/** 앱 화면 머리 — 대시보드·관리 화면. 크기가 폭 따라 커지지 않는다 */
export const Page: Story = {
  render: () => (
    <SectionHeading
      variant="page"
      eyebrow="12월 둘째 주"
      title="매출 대시보드"
      description="지난주보다 주문이 12% 늘었습니다."
      actions={<Button size="sm" variant="surface">내보내기</Button>}
    />
  ),
};

/** icon · divider — 설정 화면의 구역 머리: 아이콘 타일 + 제목 + 설명, 아래 구분선 */
export const WithIcon: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-max-xl">
      <SectionHeading
        size="sm"
        variant="page"
        icon={<Icon name="bell" />}
        title="알림"
        description="어떤 소식을 어디로 받을지 정합니다."
        actions={
          <Button size="sm" variant="surface">
            기본값으로
          </Button>
        }
        divider
      />
    </div>
  ),
};

/** count — 목록 머리의 개수 */
export const Count: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-max-xl ex-stack ex-gap-6">
      <SectionHeading
        size="sm"
        variant="page"
        title="팀원"
        count={12}
        actions={
          <Button size="sm" color="primary">
            초대하기
          </Button>
        }
      />
      <SectionHeading variant="page" title="열린 이슈" count="1,284" description="지난 7일 동안 새로 열린 이슈는 38개예요." divider />
    </div>
  ),
};
