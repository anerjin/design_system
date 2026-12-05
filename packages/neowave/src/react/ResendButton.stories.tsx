import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ResendButton } from './ResendButton';

const meta: Meta<typeof ResendButton> = {
  title: 'Actions/ResendButton',
  component: ResendButton,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '인증 메일·코드를 보낸 뒤 N초를 세고 다시 보내기 버튼으로 돌아온다. 버튼↔대기 글자가 바뀌어도 포커스를 따라 옮기고, 숫자는 매초 읽히지 않는다.',
      cssClass: 'nw-resend-button',
      props: [
        { name: 'seconds', type: 'number', defaultValue: '30' },
        { name: 'waiting', type: 'boolean', defaultValue: 'true', description: '처음부터 세며 시작' },
        { name: 'children', type: 'ReactNode', defaultValue: "'다시 보내기'" },
        { name: 'waitText', type: 'string', defaultValue: "'초 뒤에 다시 보낼 수 있습니다'" },
        { name: 'onResend', type: '() => void' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: "'sm'" },
        { name: 'variant', type: 'ButtonVariant', defaultValue: "'ghost'" },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 짧게 5초 — 누르면 다시 센다 */
export const Default: Story = {
  render: function Demo() {
    const [sent, setSent] = useState(1);
    return (
      <div className="ex-stack ex-gap-2">
        <ResendButton seconds={5} onResend={() => setSent((value) => value + 1)}>
          코드 다시 보내기
        </ResendButton>
        <span className="ex-caption">보낸 횟수 {sent}</span>
      </div>
    );
  },
};

/** 버튼부터 — 아직 보내지 않은 화면 */
export const Ready: Story = {
  args: { waiting: false, seconds: 10, children: '인증 메일 보내기', variant: 'outline' },
};
