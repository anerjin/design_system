import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Button } from './Button';
import { DescriptionList } from './DescriptionList';

const meta: Meta<typeof DescriptionList> = {
  title: 'Data Display/DescriptionList',
  component: DescriptionList,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '이름–값 목록(<dl>). 상세 정보는 이름 열을 맞추고(side), 요약·합계는 값을 끝에 붙이고(row), 좁은 칸은 위아래로 쌓는다(stack). 통계는 작은 이름 위 굵은 값을 나란히(grid, 칸 tiles), 머리 줄 요약은 한 줄로(inline). 줄이 차례로 떠오른다.',
      cssClass: 'nw-description-list',
      props: [
        {
          name: 'items',
          type: '{ key?, label, value, emphasis?, tone? }[]',
          description: 'value에는 글자·배지·작은 버튼도 들어간다. emphasis = 합계 줄, tone = 값 색(success · warning · error · info)',
        },
        {
          name: 'layout',
          type: "'side' | 'row' | 'stack' | 'grid' | 'inline'",
          defaultValue: "'side'",
          description: 'grid = 작은 이름 위 굵은 값을 나란히(통계), inline = 한 줄 요약',
        },
        { name: 'columns', type: 'number', description: 'grid의 칸 수. 없으면 글자 폭대로 흐른다' },
        { name: 'variant', type: "'plain' | 'tiles'", defaultValue: "'plain'", description: 'tiles = 항목마다 옅은 바탕 칸' },
        { name: 'divided', type: 'boolean', defaultValue: 'false', description: '줄 사이 구분선(side · row · stack)' },
        { name: 'size', type: "'sm' | 'md'", defaultValue: "'md'", description: 'sm = 캡션 글자(12px) — 사이드바·인스펙터' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    layout: { control: 'select', options: ['side', 'row', 'stack'] },
    divided: { control: 'boolean' },
    size: { control: 'select', options: ['sm', 'md'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 상세 정보 — 이름 열이 가장 긴 이름에 맞춰진다 */
export const Default: Story = {
  args: {
    style: { maxWidth: 420 },
    items: [
      { label: '팀', value: '플랫폼' },
      { label: '가입일', value: '2024년 3월 2일' },
      { label: '마지막 접속', value: '4분 전' },
      {
        label: '2단계 인증',
        value: (
          <>
            <Badge size="sm" variant="soft" color="warning">
              꺼짐
            </Badge>
            <Button size="xs" variant="ghost">
              설정 안내 보내기
            </Button>
          </>
        ),
      },
    ],
  },
};

/** 요약·합계 — 값이 끝에 붙고 숫자 자리가 맞는다 */
export const Row: Story = {
  args: {
    layout: 'row',
    divided: true,
    style: { maxWidth: 360 },
    items: [
      { label: '상품 금액', value: '₩118,000' },
      { label: '배송비', value: '무료' },
      { label: '쿠폰 할인', value: '−₩10,000' },
      { label: '결제 금액', value: '₩108,000', emphasis: true },
    ],
  },
};

/** 좁은 칸 — 이름 위, 값 아래 */
export const Stack: Story = {
  args: {
    layout: 'stack',
    style: { maxWidth: 240 },
    items: [
      { label: '배송지', value: '서울특별시 성동구 성수이로 113, 4층' },
      { label: '연락처', value: '010-2481-0937' },
    ],
  },
};

/** 작게 — 사이드바의 페이지 정보처럼 좁은 곳(12px). 합계 줄은 구분선 없이도 위에 선이 생긴다 */
export const Small: Story = {
  args: {
    size: 'sm',
    layout: 'row',
    style: { maxWidth: 240 },
    items: [
      { label: '만든 날', value: '2026년 11월 2일' },
      { label: '수정 시간', value: '3분 전' },
      { label: '단어 수', value: '1,284' },
      { label: '읽는 시간', value: '약 5분', emphasis: true },
    ],
  },
};

/** 통계 — 작은 이름 위 굵은 값을 나란히. 칸 수를 정하면 고르게, 값에 뜻이 있으면 tone */
export const Stats: Story = {
  render: () => (
    <div className="ex-stack ex-gap-6 ex-max-md">
      <DescriptionList
        layout="grid"
        items={[
          { label: '수강생', value: '12,480명' },
          { label: '강의', value: '8개' },
          { label: '평점', value: '4.8' },
          { label: '수강평', value: '1,024개' },
        ]}
      />
      <DescriptionList
        layout="grid"
        columns={2}
        items={[
          { label: '12월 들어온 돈', value: '+3,240,000원', tone: 'success' },
          { label: '나간 돈', value: '1,812,300원' },
        ]}
      />
    </div>
  ),
};

/** 칸 — 대화상자 · 카드 안 숫자 묶음. 작게 + 세 칸 */
export const Tiles: Story = {
  render: () => (
    <div className="ex-max-md">
      <DescriptionList
        layout="grid"
        columns={3}
        variant="tiles"
        size="sm"
        items={[
          { label: '단계', value: '프레임 렌더링' },
          { label: '프레임', value: '1,204 / 3,600' },
          { label: '남은 시간', value: '약 2분', tone: 'info' },
        ]}
      />
    </div>
  ),
};

/** 한 줄 요약 — 머리 줄에 이름 · 값을 이어서. 좁으면 줄을 바꾼다 */
export const Inline: Story = {
  render: () => (
    <div className="ex-max-md">
      <DescriptionList
        layout="inline"
        items={[
          { label: '진행 중', value: '12건' },
          { label: '이번 달 성사', value: '3건', tone: 'success' },
          { label: '놓침', value: '1건', tone: 'error' },
          { label: '예상 금액', value: '4,800만 원' },
        ]}
      />
    </div>
  ),
};
