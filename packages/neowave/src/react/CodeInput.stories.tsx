import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CodeInput } from './CodeInput';
import { Button } from './Button';
import { FieldsetHint, Label } from './Fieldset';

const meta: Meta<typeof CodeInput> = {
  title: 'Data Input/CodeInput',
  component: CodeInput,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '인증 코드(OTP) 입력. 한 칸에 한 글자, 입력하면 다음 칸으로 가고 붙여넣기·문자 자동 완성은 여러 칸을 한 번에 채운다. 빈 칸에서 Backspace는 앞 칸을 지우고, ←→·Home·End로 칸을 옮긴다. 비밀번호는 ●로 가리고(mask), 123–456처럼 끊어 보이고(groupSize), 밑줄 칸(variant underline)도 있다.',
      cssClass: 'nw-code-input',
      props: [
        { name: 'length', type: 'number', defaultValue: '6' },
        { name: 'value', type: 'string', description: '제어 값' },
        { name: 'defaultValue', type: 'string', description: '비제어 처음 값' },
        { name: 'onChange', type: '(value: string) => void' },
        { name: 'onComplete', type: '(value: string) => void', description: '모든 자리가 찼을 때' },
        { name: 'type', type: "'numeric' | 'alphanumeric'", defaultValue: "'numeric'" },
        { name: 'invalid', type: 'boolean', defaultValue: 'false', description: '빨간 테두리 + 한 번 흔들림' },
        { name: 'size', type: 'sm | md | lg', defaultValue: "'md'" },
        { name: 'digitLabel', type: '(index: number) => string', defaultValue: '`${index + 1}번째 자리`' },
        { name: 'id', type: 'string', description: '첫 칸의 id — Label htmlFor' },
        { name: 'name', type: 'string', description: '폼으로 보낼 숨은 값의 이름' },
        { name: 'mask', type: 'boolean', defaultValue: 'false', description: '친 글자를 ●로(송금 · 결제 비밀번호)' },
        { name: 'groupSize', type: 'number', description: '몇 자리마다 끊을지 — 3이면 123–456' },
        { name: 'variant', type: "'boxes' | 'underline'", defaultValue: "'boxes'", description: 'underline = 칸마다 밑줄만' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 다 차면 확인 — 데모 코드 246810 */
export const Default: Story = {
  render: function Verify() {
    const [code, setCode] = useState('');
    const [state, setState] = useState<'idle' | 'ok' | 'bad'>('idle');
    return (
      <div className="ex-stack ex-gap-2">
        <Label htmlFor="story-otp">인증 코드</Label>
        <CodeInput
          id="story-otp"
          value={code}
          onChange={(next) => {
            setCode(next);
            setState('idle');
          }}
          onComplete={(next) => setState(next === '246810' ? 'ok' : 'bad')}
          invalid={state === 'bad'}
          aria-describedby="story-otp-hint"
        />
        <div id="story-otp-hint" role="status">
          {state === 'ok' && (
            <FieldsetHint color="success" icon>
              확인했습니다
            </FieldsetHint>
          )}
          {state === 'bad' && (
            <FieldsetHint color="error" icon>
              코드가 올바르지 않습니다. 데모 코드는 246810입니다.
            </FieldsetHint>
          )}
        </div>
        <Button size="sm" variant="ghost" onClick={() => setCode('')}>
          지우기
        </Button>
      </div>
    );
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <CodeInput key={size} size={size} length={4} defaultValue="12" aria-label={`${size} 코드`} />
      ))}
    </div>
  ),
};

/** 영문·숫자 코드(대문자로 받는다) */
export const Alphanumeric: Story = {
  render: () => <CodeInput type="alphanumeric" length={8} size="sm" aria-label="복구 코드" />,
};

export const States: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      <CodeInput length={4} defaultValue="1234" invalid aria-label="틀린 코드" />
      <CodeInput length={4} defaultValue="12" disabled aria-label="잠긴 코드" />
    </div>
  ),
};

/** 비밀번호 — 친 글자를 ●로 가린다. 송금 · 결제 확인 */
export const Masked: Story = {
  render: function MaskedStory() {
    const [pin, setPin] = useState('');
    return (
      <div className="ex-stack ex-gap-2">
        <Label htmlFor="story-pin">송금 비밀번호 6자리</Label>
        <CodeInput id="story-pin" mask value={pin} onChange={setPin} digitLabel={(index) => `비밀번호 ${index + 1}번째 자리`} />
        <p className="ex-caption">{pin.length}/6자리</p>
      </div>
    );
  },
};

/** 끊어 보기 — 3자리마다 – . 문자로 받은 123 456을 옮겨 적기 쉽게 */
export const Grouped: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4">
      <CodeInput aria-label="인증 코드" groupSize={3} defaultValue="482" />
      <CodeInput aria-label="쿠폰 번호" type="alphanumeric" length={8} groupSize={4} size="sm" defaultValue="NW2026" />
    </div>
  ),
};

/** 밑줄 — 상자 대신 밑줄만. 넓은 화면 · 조용한 폼 */
export const Underline: Story = {
  render: () => <CodeInput aria-label="인증 코드" variant="underline" length={4} defaultValue="27" size="lg" />,
};
