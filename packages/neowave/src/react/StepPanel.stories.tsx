import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { StepPanel } from './StepPanel';
import { Steps } from './Steps';
import { Button } from './Button';
import { Input } from './Input';
import { Label } from './Fieldset';
import { Checkbox } from './Checkbox';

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
        { name: 'focusOnChange', type: 'boolean', defaultValue: 'true', description: '바뀐 뒤 [data-step-focus] 또는 첫 제목으로 포커스' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const STEPS = ['계정', '프로필', '약관'];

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
