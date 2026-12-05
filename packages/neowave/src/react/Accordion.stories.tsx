import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Accordion } from './Accordion';
import { Button } from './Button';
import type { AccordionIcon, AccordionVariant } from './Accordion';

const VARIANTS: AccordionVariant[] = ['bordered', 'ghost', 'filled', 'flush'];
const ICONS: AccordionIcon[] = ['arrow', 'plus', 'none'];

const faq = [
  { id: 'a', title: '계정은 어떻게 만드나요?', content: '가입 버튼을 누르고 이메일을 입력하면 됩니다.' },
  { id: 'b', title: '비밀번호를 잊었어요', content: '로그인 화면의 "비밀번호 찾기"에서 재설정 링크를 받을 수 있습니다.' },
  { id: 'c', title: '구독을 해지하려면?', content: '설정 → 결제 → 구독 해지에서 언제든 해지할 수 있습니다.' },
];

const meta: Meta<typeof Accordion> = {
  title: 'Data Display/Accordion',
  component: Accordion,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '여러 항목을 접었다 펴는 목록. React가 열림 상태를 온전히 제어한다.',
      cssClass: 'nw-accordion',
      props: [
        { name: 'items', type: 'AccordionItem[]', description: 'id · title · content' },
        { name: 'exclusive', type: 'boolean', defaultValue: 'false', description: '한 번에 하나만 열린다' },
        { name: 'variant', type: 'bordered | ghost | filled | flush', defaultValue: 'bordered', description: 'flush: 구분선 목록, 본문 여백 없음(사이드바 목차)' },
        { name: 'headingLevel', type: '2 | 3 | 4 | 5 | 6', description: '항목 제목을 h2–h6로 감싼다' },
        { name: 'icon', type: 'arrow | plus | none', defaultValue: 'arrow' },
        { name: 'activeIds', type: 'string[]', description: '제어 컴포넌트로 쓸 때' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: VARIANTS },
    icon: { control: 'select', options: ICONS },
    exclusive: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { items: faq, defaultActiveIds: ['a'] },
};

/** 한 번에 하나만 열린다 */
export const Exclusive: Story = {
  args: { items: faq, exclusive: true, defaultActiveIds: ['a'] },
};

export const Variants: Story = {
  render: () => (
    <div className="ex-stack ex-gap-6">
      {VARIANTS.map((variant) => (
        <div key={variant} className="ex-stack ex-gap-2">
          <span className="ex-caption">{variant}</span>
          <Accordion variant={variant} items={faq.slice(0, 2)} defaultActiveIds={['a']} />
        </div>
      ))}
    </div>
  ),
};

export const Icons: Story = {
  render: () => (
    <div className="ex-stack ex-gap-6">
      {ICONS.map((icon) => (
        <div key={icon} className="ex-stack ex-gap-2">
          <span className="ex-caption">{icon}</span>
          <Accordion icon={icon} items={faq.slice(0, 2)} defaultActiveIds={['a']} />
        </div>
      ))}
    </div>
  ),
};

export const Disabled: Story = {
  args: {
    items: [
      ...faq.slice(0, 2),
      { id: 'locked', title: '관리자 전용 (비활성)', content: '보이지 않습니다.', disabled: true },
    ],
    defaultActiveIds: ['a'],
  },
};

export const Controlled: Story = {
  render: function ControlledStory() {
    const [open, setOpen] = useState<string[]>(['b']);

    return (
      <div className="ex-stack ex-gap-3">
        <div className="ex-row ex-gap-2 ex-nowrap ex-items-stretch">
          <Button size="sm" variant="surface" onClick={() => setOpen(faq.map((f) => f.id))}>
            모두 열기
          </Button>
          <Button size="sm" variant="surface" onClick={() => setOpen([])}>
            모두 닫기
          </Button>
        </div>
        <Accordion items={faq} activeIds={open} onChange={setOpen} />
        <p className="ex-note">열린 항목: {open.join(', ') || '없음'}</p>
      </div>
    );
  },
};

/** 사이드바 목차 — flush는 구분선으로 나뉘고 본문 여백이 없어 목록을 그대로 넣는다. 장 제목은 h3 */
export const Flush: Story = {
  render: () => (
    <div style={{ width: 300, border: 'var(--nw-border-width) solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)', overflow: 'hidden' }}>
      <Accordion
        variant="flush"
        headingLevel={3}
        defaultActiveIds={['ch2']}
        items={[
          { id: 'ch1', title: '1장 · 시작하기', content: <ul className="ex-stack ex-gap-2" style={{ margin: 0, padding: '0.5rem 1.25rem 1rem' }}><li>설치</li><li>첫 화면</li></ul> },
          { id: 'ch2', title: '2장 · 디자인 토큰', content: <ul className="ex-stack ex-gap-2" style={{ margin: 0, padding: '0.5rem 1.25rem 1rem' }}><li>색을 역할로 나누기</li><li>간격과 타이포그래피</li><li>토큰 퀴즈</li></ul> },
          { id: 'ch3', title: '3장 · 모션', content: <ul className="ex-stack ex-gap-2" style={{ margin: 0, padding: '0.5rem 1.25rem 1rem' }}><li>지속 시간</li><li>스프링</li></ul> },
        ]}
      />
    </div>
  ),
};
