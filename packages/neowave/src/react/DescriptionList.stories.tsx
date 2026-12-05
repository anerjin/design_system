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
        '이름–값 목록(<dl>). 상세 정보는 이름 열을 맞추고(side), 요약·합계는 값을 끝에 붙이고(row), 좁은 칸은 위아래로 쌓는다(stack). 줄이 차례로 떠오른다.',
      cssClass: 'nw-description-list',
      props: [
        { name: 'items', type: '{ key?, label, value, emphasis? }[]', description: 'value에는 글자·배지·작은 버튼도 들어간다. emphasis = 합계 줄' },
        { name: 'layout', type: "'side' | 'row' | 'stack'", defaultValue: "'side'" },
        { name: 'divided', type: 'boolean', defaultValue: 'false', description: '줄 사이 구분선' },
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
