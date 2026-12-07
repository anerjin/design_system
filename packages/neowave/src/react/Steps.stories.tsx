import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Steps } from './Steps';
import { Button } from './Button';
import { Icon } from './Icon';
import type { Color } from './utils';

const COLORS: Color[] = ['neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error'];

const checkout = ['장바구니', '배송지', '결제', '완료'];

const meta: Meta<typeof Steps> = {
  title: 'Navigation/Steps',
  component: Steps,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '진행 단계를 나타낸다. 현재 단계까지 색이 채워진다.',
      cssClass: 'nw-steps',
      props: [
        { name: 'steps', type: '(string | StepItem)[]', description: '문자열만 주면 라벨로 쓴다' },
        { name: 'currentStep', type: 'number', defaultValue: '0', description: '0부터 시작' },
        { name: 'color', type: 'neutral | primary | … | error', description: '완료 단계 색. 없으면 테마의 선택 색(selected)' },
        { name: 'direction', type: 'horizontal | vertical', defaultValue: 'horizontal' },
        {
          name: 'size',
          type: "'xs' | 'sm' | 'md' | 'auto'",
          defaultValue: "'md'",
          description: 'sm 원 1.5rem(카드 · 옆 칸) · xs 원 1.125rem(답변 안 체크리스트) · auto는 줄 폭을 채우고 26rem보다 좁으면 sm',
        },
        { name: 'StepItem.description', type: 'ReactNode', description: '라벨 아래 작은 줄(날짜 · 걸린 시간)' },
        {
          name: 'StepItem.status / statusLabel',
          type: "'error' | 'warning' | 'loading' / string",
          description: "실패(빨강 '!') · 확인 필요(노랑 '!') · 하는 중(도는 표시). 상태는 화면 읽기에 덧붙는다",
        },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    currentStep: { control: { type: 'number', min: 0, max: 3 } },
    color: { control: 'select', options: COLORS },
    direction: { control: 'select', options: ['horizontal', 'vertical'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { steps: checkout, currentStep: 1 },
};

export const Colors: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4">
      {COLORS.map((color) => (
        <Steps key={color} steps={checkout} currentStep={2} color={color} />
      ))}
    </div>
  ),
};

export const Vertical: Story = {
  args: { steps: checkout, currentStep: 2, direction: 'vertical' },
};

/** `content`로 원 안의 표시를 바꾼다 */
export const CustomContent: Story = {
  render: () => (
    <Steps
      currentStep={2}
      color="success"
      steps={[
        { label: '가입', content: <Icon name="check" size={16} /> },
        { label: '이메일 인증', content: <Icon name="mail-check" size={16} /> },
        { label: '프로필 작성', content: <Icon name="user-round" size={16} /> },
        { label: '완료', content: <Icon name="flag" size={16} /> },
      ]}
    />
  ),
};

/**
 * 다음 단계로 가면 연결선이 시작 쪽에서 채워진 뒤 마커가 튀어 오른다.
 * 가로 · 오른쪽에서 왼쪽(RTL) · 세로를 함께 본다.
 */
export const Interactive: Story = {
  render: function InteractiveStory() {
    const [step, setStep] = useState(0);

    return (
      <div className="ex-stack ex-gap-4">
        <Steps steps={checkout} currentStep={step} />
        <Steps steps={checkout} currentStep={step} dir="rtl" />
        <Steps steps={checkout} currentStep={step} direction="vertical" />
        <div className="ex-row ex-gap-2 ex-nowrap ex-items-stretch">
          <Button variant="outline" size="sm" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            이전
          </Button>
          <Button
            color="primary"
            size="sm"
            disabled={step === checkout.length - 1}
            onClick={() => setStep((s) => s + 1)}
          >
            다음
          </Button>
        </div>
      </div>
    );
  },
};

/** `description` · `size="sm"` — 배송 조회처럼 카드 안의 세로 진행 */
export const Tracking: Story = {
  render: () => (
    <div className="ex-max-xs">
      <Steps
        direction="vertical"
        size="sm"
        currentStep={2}
        steps={[
          { label: '주문 접수', description: '12월 5일 09:12', content: <Icon name="check" size={12} /> },
          { label: '결제 확인', description: '12월 5일 09:13', content: <Icon name="check" size={12} /> },
          { label: '출고 준비', description: '물류 센터에서 포장하는 중', status: 'loading' },
          { label: '배송 중' },
          { label: '배송 완료' },
        ]}
      />
    </div>
  ),
};

/** `status` — 한 단계가 실패하거나 확인을 기다릴 때 */
export const Status: Story = {
  render: () => (
    <div className="ex-stack ex-gap-6">
      <Steps
        currentStep={2}
        steps={[
          '파일 올리기',
          '형식 확인',
          { label: '가져오기', status: 'error', description: '3행: 날짜 형식이 달라요' },
          '완료',
        ]}
      />
      <Steps
        currentStep={1}
        steps={['계정 만들기', { label: '본인 확인', status: 'warning', description: '서류를 기다리는 중' }, '결제 수단', '완료']}
      />
    </div>
  ),
};

/** `size="xs"` — 답변 안의 작은 체크리스트 · `size="auto"` — 좁은 카드에서 저절로 sm */
export const Compact: Story = {
  render: () => (
    <div className="ex-stack ex-gap-6">
      <Steps
        direction="vertical"
        size="xs"
        currentStep={2}
        aria-label="진행 단계"
        steps={[
          { label: '요청 읽기', content: <Icon name="check" size={11} /> },
          { label: '파일 구조 정하기', content: <Icon name="check" size={11} /> },
          { label: '코드 쓰기', status: 'loading' },
          '미리보기 만들기',
        ]}
      />
      <div style={{ width: 300, padding: 12, border: '1px dashed var(--nw-line-strong)', borderRadius: 8 }}>
        <Steps size="auto" currentStep={2} steps={['주문', '결제', '출고', '배송 중', '도착']} />
      </div>
    </div>
  ),
};

