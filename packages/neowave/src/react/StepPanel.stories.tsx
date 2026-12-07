import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { StepPanel } from './StepPanel';
import { Steps } from './Steps';
import { Button } from './Button';
import { Input } from './Input';
import { Label } from './Fieldset';
import { Checkbox } from './Checkbox';
import { Progress } from './Progress';
import { Radio, RadioGroup } from './Radio';

const meta: Meta<typeof StepPanel> = {
  title: 'Navigation/StepPanel',
  component: StepPanel,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '여러 단계로 나뉜 폼의 본문. 단계가 바뀌면 새 패널이 온 쪽에서 미끄러져 들어오고 높이는 부드럽게 따라간다. 누른 버튼이 사라지므로 포커스는 새 패널의 제목으로 옮긴다.',
      cssClass: 'nw-step-panel',
      props: [
        { name: 'step', type: 'string | number', description: '지금 단계 — 바뀌면 새 패널이 들어온다' },
        { name: 'direction', type: "'next' | 'back'", description: '들어오는 쪽. 없으면 숫자 step을 이전 값과 비교' },
        {
          name: 'transition',
          type: "'slide' | 'rise' | 'fade'",
          defaultValue: "'slide'",
          description: '들어오는 모양 — 옆에서 · 아래에서 떠오름(back은 위에서) · 제자리에서 흐려졌다 나타남',
        },
        { name: 'focusOnChange', type: 'boolean', defaultValue: 'true', description: '바뀐 뒤 [data-step-focus] 또는 첫 제목으로 포커스' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const STEPS = ['계정', '프로필', '약관'];

/** 가입 — 단계 표시 + 옆에서 밀려오는 본문 */
export const Default: Story = {
  render: function Wizard() {
    const [step, setStep] = useState(0);
    return (
      <div className="ex-stack ex-gap-4" style={{ width: 360 }}>
        <Steps steps={STEPS} currentStep={step} />
        <StepPanel step={step}>
          <form
            className="ex-stack ex-gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              setStep((value) => Math.min(value + 1, STEPS.length - 1));
            }}
          >
            <h3 style={{ margin: 0, fontSize: 'var(--nw-text-base)' }}>{STEPS[step]}</h3>
            {step === 0 && (
              <>
                <Label htmlFor="story-step-email">이메일</Label>
                <Input id="story-step-email" type="email" placeholder="you@example.com" />
              </>
            )}
            {step === 1 && (
              <>
                <Label htmlFor="story-step-name">이름</Label>
                <Input id="story-step-name" />
                <span className="ex-caption">높이가 바뀌면 AutoHeight가 따라간다</span>
              </>
            )}
            {step === 2 && <Checkbox label="서비스 이용약관 동의" />}
            <div className="ex-row" style={{ justifyContent: 'space-between' }}>
              <Button type="button" variant="ghost" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
                이전
              </Button>
              <Button type="submit" color="primary" disabled={step === STEPS.length - 1}>
                다음
              </Button>
            </div>
          </form>
        </StepPanel>
      </div>
    );
  },
};

const QUESTIONS = [
  { title: '주로 언제 운동하세요?', options: ['아침', '점심', '저녁', '정해져 있지 않아요'] },
  { title: '일주일에 몇 번 하고 싶으세요?', options: ['1~2번', '3~4번', '5번 이상'] },
  { title: '어떤 운동을 좋아하세요?', options: ['달리기', '근력 운동', '요가 · 스트레칭', '수영'] },
];

/** `transition="rise"` — 한 화면에 질문 하나. 다음은 아래에서 떠오르고, 이전은 위에서 내려온다 */
export const Rise: Story = {
  render: function Survey() {
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState<string[]>([]);
    const question = QUESTIONS[step];
    return (
      <div className="ex-stack ex-gap-4" style={{ width: 340 }}>
        <Progress value={step + 1} max={QUESTIONS.length} segments={QUESTIONS.length} size="sm" aria-label={`질문 ${step + 1} / ${QUESTIONS.length}`} />
        <StepPanel step={step} transition="rise">
          <div className="ex-stack ex-gap-3">
            <h3 style={{ margin: 0, fontSize: 'var(--nw-text-lg)' }}>{question.title}</h3>
            <RadioGroup
              name={`story-survey-${step}`}
              value={answers[step] ?? ''}
              onChange={(event) => setAnswers((list) => Object.assign([...list], { [step]: event.target.value }))}
            >
              {question.options.map((option) => (
                <Radio key={option} value={option} label={option} />
              ))}
            </RadioGroup>
            <div className="ex-row" style={{ justifyContent: 'space-between' }}>
              <Button variant="ghost" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
                이전
              </Button>
              <Button
                color="primary"
                disabled={!answers[step] || step === QUESTIONS.length - 1}
                onClick={() => setStep((value) => value + 1)}
              >
                다음
              </Button>
            </div>
          </div>
        </StepPanel>
      </div>
    );
  },
};

const PAYMENTS = {
  card: { title: '카드', body: '카드 번호와 유효기간을 입력합니다. 할부는 다음 단계에서 고릅니다.' },
  transfer: { title: '계좌이체', body: '주문 후 30분 안에 안내한 계좌로 보내 주세요. 이름이 같아야 확인됩니다.' },
  phone: { title: '휴대폰 결제', body: '휴대폰으로 받은 인증 번호를 넣으면 다음 달 요금에 함께 청구됩니다.' },
} as const;
type Payment = keyof typeof PAYMENTS;

/** `transition="fade"` — 같은 자리에서 내용만 바뀐다(결제 수단에 따라 다른 안내). 고르는 칸이 남으니 포커스는 옮기지 않는다 */
export const Fade: Story = {
  render: function PaymentMethod() {
    const [method, setMethod] = useState<Payment>('card');
    return (
      <div className="ex-stack ex-gap-3" style={{ width: 340 }}>
        <RadioGroup label="결제 수단" name="story-step-payment" inline value={method} onChange={(event) => setMethod(event.target.value as Payment)}>
          {(Object.keys(PAYMENTS) as Payment[]).map((key) => (
            <Radio key={key} value={key} label={PAYMENTS[key].title} />
          ))}
        </RadioGroup>
        <StepPanel step={method} transition="fade" focusOnChange={false}>
          <p className="ex-caption" style={{ margin: 0, fontSize: 'var(--nw-text-sm)' }}>
            {PAYMENTS[method].body}
          </p>
        </StepPanel>
      </div>
    );
  },
};

const CHECKOUT = ['배송지', '결제', '확인'] as const;

/** 문자열 단계 + `direction` — 확인 단계의 '수정'은 앞 단계로 돌아가므로 back(왼쪽에서) */
export const Direction: Story = {
  render: function Checkout() {
    const [step, setStep] = useState<(typeof CHECKOUT)[number]>('배송지');
    const [direction, setDirection] = useState<'next' | 'back'>('next');
    const go = (next: (typeof CHECKOUT)[number]) => {
      setDirection(CHECKOUT.indexOf(next) < CHECKOUT.indexOf(step) ? 'back' : 'next');
      setStep(next);
    };
    return (
      <div className="ex-stack ex-gap-4" style={{ width: 360 }}>
        <Steps steps={[...CHECKOUT]} currentStep={CHECKOUT.indexOf(step)} />
        <StepPanel step={step} direction={direction}>
          <div className="ex-stack ex-gap-3">
            <h3 style={{ margin: 0, fontSize: 'var(--nw-text-base)' }}>{step}</h3>
            {step === '확인' ? (
              <div className="ex-stack ex-gap-2">
                <div className="ex-row" style={{ justifyContent: 'space-between' }}>
                  <span className="ex-caption">배송지 · 서울시 성동구 왕십리로 83</span>
                  <Button size="xs" variant="ghost" onClick={() => go('배송지')}>
                    수정
                  </Button>
                </div>
                <div className="ex-row" style={{ justifyContent: 'space-between' }}>
                  <span className="ex-caption">결제 · 카드 일시불</span>
                  <Button size="xs" variant="ghost" onClick={() => go('결제')}>
                    수정
                  </Button>
                </div>
              </div>
            ) : (
              <span className="ex-caption">{step} 정보를 입력하는 자리</span>
            )}
            <div className="ex-row" style={{ justifyContent: 'flex-end' }}>
              {step !== '확인' ? (
                <Button color="primary" onClick={() => go(CHECKOUT[CHECKOUT.indexOf(step) + 1])}>
                  다음
                </Button>
              ) : (
                <Button color="primary" onClick={() => go('배송지')}>
                  처음부터
                </Button>
              )}
            </div>
          </div>
        </StepPanel>
      </div>
    );
  },
};

const TIPS = [
  { title: '할 일을 끌어서 옮기세요', body: '목록 사이로 끌면 상태가 바뀝니다.' },
  { title: '단축키로 더 빠르게', body: 'C를 누르면 어디서든 새 할 일을 만듭니다.' },
  { title: '팀원을 불러 보세요', body: '@이름으로 부르면 바로 알림이 갑니다.' },
];

/** `focusOnChange={false}` — 다음 버튼이 패널 밖에 남는 안내(코치 마크). 포커스는 버튼에 그대로 */
export const OutsideControls: Story = {
  render: function Tips() {
    const [step, setStep] = useState(0);
    const last = step === TIPS.length - 1;
    return (
      <div
        className="ex-stack ex-gap-3"
        style={{ width: 300, padding: 16, border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)' }}
      >
        <StepPanel step={step} focusOnChange={false} aria-live="polite">
          <div className="ex-stack ex-gap-1">
            <strong>{TIPS[step].title}</strong>
            <span className="ex-caption">{TIPS[step].body}</span>
          </div>
        </StepPanel>
        <div className="ex-row" style={{ justifyContent: 'space-between' }}>
          <span className="ex-caption">
            {step + 1} / {TIPS.length}
          </span>
          <Button size="sm" color="primary" onClick={() => setStep((value) => (last ? 0 : value + 1))}>
            {last ? '처음으로' : '다음'}
          </Button>
        </div>
      </div>
    );
  },
};
