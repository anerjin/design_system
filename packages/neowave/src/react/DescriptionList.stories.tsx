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
        { name: 'items', type: '{ key?, label, value }[]', description: 'value에는 글자·배지·작은 버튼도 들어간다' },
        { name: 'layout', type: "'side' | 'row' | 'stack'", defaultValue: "'side'" },
        { name: 'divided', type: 'boolean', defaultValue: 'false', description: '줄 사이 구분선' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    layout: { control: 'select', options: ['side', 'row', 'stack'] },
    divided: { control: 'boolean' },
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
      { label: <strong>결제 금액</strong>, value: <strong>₩108,000</strong> },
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
