import { useRef, useState } from 'react';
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
        { name: 'waitText', type: 'string', defaultValue: "'초 뒤에 다시 보낼 수 있습니다'", description: 'clock이면 기본 앞 글자 “초”가 빠진다' },
        { name: 'onResend', type: '() => void | Promise<unknown>', description: 'Promise면 끝날 때까지 기다리고(아이콘이 돈다), 실패하면 버튼으로 남는다' },
        {
          name: 'display',
          type: "'text' | 'button'",
          defaultValue: "'text'",
          description: '세는 동안 — 흐린 글자 줄로 바뀜 · 버튼이 남아(누를 수 없음) 남은 시간을 담음',
        },
        { name: 'format', type: "'seconds' | 'clock'", defaultValue: "'seconds'", description: '남은 시간 — 27초 · 2:59(1분이 넘는 대기)' },
        { name: 'maxAttempts', type: 'number', description: '다시 보낼 수 있는 횟수. 다 쓰면 버튼 대신 limitText' },
        { name: 'limitText', type: 'ReactNode', defaultValue: "'보낼 수 있는 횟수를 모두 썼습니다. …'" },
        { name: 'block', type: 'boolean', defaultValue: 'false', description: '버튼이 줄 폭을 채운다(display="button")' },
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

/** `display="button"` — 버튼이 남아 남은 시간을 담는다. 모바일 폼 아래처럼 버튼이 사라지면 안 되는 곳 */
export const ButtonDisplay: Story = {
  render: () => (
    <div style={{ width: 320 }}>
      <ResendButton display="button" block size="lg" variant="outline" seconds={9}>
        인증번호 다시 받기
      </ResendButton>
    </div>
  ),
};

/** `format="clock"` — 1분이 넘는 대기는 분:초로(문자 인증 3분) */
export const Clock: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <ResendButton format="clock" seconds={180}>
        인증번호 다시 받기
      </ResendButton>
      <ResendButton format="clock" display="button" variant="outline" seconds={95}>
        인증번호 다시 받기
      </ResendButton>
    </div>
  ),
};

/** `maxAttempts` — 두 번까지. 다 쓰고 대기가 끝나면 버튼 대신 안내 */
export const Limit: Story = {
  render: function Demo() {
    const [sent, setSent] = useState(0);
    return (
      <div className="ex-stack ex-gap-2" style={{ maxWidth: 320 }}>
        <ResendButton seconds={3} waiting={false} maxAttempts={2} onResend={() => setSent((value) => value + 1)}>
          메일 다시 보내기
        </ResendButton>
        <span className="ex-caption">다시 보낸 횟수 {sent} / 2</span>
      </div>
    );
  },
};

/** `onResend`가 Promise — 보내는 동안 아이콘이 돌고, 실패하면(두 번째마다) 버튼으로 남는다 */
export const Async: Story = {
  render: function Demo() {
    const [log, setLog] = useState('');
    const tries = useRef(0);
    return (
      <div className="ex-stack ex-gap-2">
        <ResendButton
          seconds={5}
          waiting={false}
          variant="outline"
          onResend={() =>
            new Promise<void>((resolve, reject) => {
              tries.current += 1;
              const fail = tries.current % 2 === 0;
              setLog('보내는 중…');
              window.setTimeout(() => {
                setLog(fail ? '보내지 못했습니다. 다시 눌러 주세요.' : '보냈습니다.');
                (fail ? reject : resolve)();
              }, 1200);
            })
          }
        >
          코드 다시 보내기
        </ResendButton>
        <span className="ex-caption" aria-live="polite">
          {log}
        </span>
      </div>
    );
  },
};
