import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox, CheckboxGroup } from './Checkbox';
import type { Color, Size } from './utils';

const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Checkbox> = {
  title: 'Data Input/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '네이티브 체크박스에 클래스만 얹는다. 부분 선택 상태도 지원한다.',
      cssClass: 'nw-checkbox',
      props: [
        { name: 'label', type: 'ReactNode', description: '주면 클릭 가능한 라벨로 감싼다' },
        { name: 'description', type: 'ReactNode', description: '라벨 아래 보조 설명' },
        { name: 'indeterminate', type: 'boolean', defaultValue: 'false' },
        { name: 'strike', type: 'boolean', defaultValue: 'false', description: '할 일 — 체크하면 이름이 흐려지고 줄이 그어진다' },
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'variant', type: "'default' | 'chip'", defaultValue: "'default'", description: 'chip = 라벨 전체가 알약(여러 개 고르는 주제·태그)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    color: { control: 'select', options: COLORS },
    size: { control: 'select', options: SIZES },
    indeterminate: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { label: '약관에 동의합니다', defaultChecked: true },
};

export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-3 ex-items-center">
      <Checkbox defaultChecked />
      {COLORS.map((color) => (
        <Checkbox key={color} color={color} defaultChecked aria-label={color} />
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-3 ex-items-center">
      {SIZES.map((size) => (
        <Checkbox key={size} size={size} color="primary" defaultChecked aria-label={size} />
      ))}
    </div>
  ),
};

export const States: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-1">
      <Checkbox label="선택 안 함" />
      <Checkbox label="선택함" defaultChecked />
      <Checkbox label="부분 선택" indeterminate />
      <Checkbox label="비활성" disabled />
      <Checkbox label="비활성 + 선택됨" defaultChecked disabled />
    </div>
  ),
};

export const WithDescription: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Checkbox
        color="primary"
        label="마케팅 정보 수신"
        description="신제품 소식과 할인 정보를 이메일로 받아봅니다."
        defaultChecked
      />
      <Checkbox
        label="위치 정보 사용"
        description="가까운 매장을 찾는 데 사용됩니다."
      />
    </div>
  ),
};

export const Group: StoryObj<typeof CheckboxGroup> = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-6">
      <CheckboxGroup label="관심 분야" required>
        <Checkbox label="프론트엔드" value="fe" defaultChecked />
        <Checkbox label="백엔드" value="be" />
        <Checkbox label="디자인" value="design" />
      </CheckboxGroup>

      <CheckboxGroup label="알림 채널" inline>
        <Checkbox label="이메일" value="email" defaultChecked />
        <Checkbox label="SMS" value="sms" />
        <Checkbox label="푸시" value="push" />
      </CheckboxGroup>

      <CheckboxGroup label="약관" error="필수 약관에 동의해야 합니다">
        <Checkbox label="이용약관 (필수)" value="tos" />
        <Checkbox label="개인정보 처리방침 (필수)" value="privacy" />
      </CheckboxGroup>
    </div>
  ),
};

/** `variant="chip"` — 라벨 전체가 알약. 고르면 선택 색으로 차고, 그룹 안에서는 가로로 줄 바꿈한다 */
export const Chip: StoryObj<typeof CheckboxGroup> = {
  parameters: { layout: 'padded' },
  render: () => (
    <CheckboxGroup label="받고 싶은 소식" style={{ maxWidth: 420 }}>
      <Checkbox variant="chip" label="제품 업데이트" value="product" defaultChecked />
      <Checkbox variant="chip" label="디자인 팁" value="tips" defaultChecked />
      <Checkbox variant="chip" label="개발 가이드" value="dev" />
      <Checkbox variant="chip" label="이벤트·웨비나" value="event" />
      <Checkbox variant="chip" label="채용 소식" value="jobs" disabled />
    </CheckboxGroup>
  ),
};

const TASKS = [
  { id: 'brief', text: '요구 사항 정리하기' },
  { id: 'draft', text: '시안 세 가지 만들기' },
  { id: 'share', text: '팀에 공유하고 의견 받기' },
];

/** `strike` — 할 일 목록. 체크하면 이름이 흐려지고 줄이 서서히 그어진다 */
export const Strike: Story = {
  render: function StrikeStory() {
    const [done, setDone] = useState<string[]>(['brief']);
    return (
      <div className="ex-stack ex-gap-2">
        {TASKS.map((task) => (
          <Checkbox
            key={task.id}
            strike
            size="sm"
            label={task.text}
            checked={done.includes(task.id)}
            onChange={(event) =>
              setDone((list) => (event.target.checked ? [...list, task.id] : list.filter((id) => id !== task.id)))
            }
          />
        ))}
        <p className="ex-note">
          {done.length} / {TASKS.length} 완료
        </p>
      </div>
    );
  },
};

