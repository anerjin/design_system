import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AutoHeight } from './AutoHeight';
import { Button } from './Button';

const meta: Meta<typeof AutoHeight> = {
  title: 'Effects/AutoHeight',
  component: AutoHeight,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '내용이 바뀌면 높이가 부드럽게 따라가는 상자. 높이가 움직이는 동안에만 넘치는 부분을 자르고, reduced motion이면 바로 바뀐다.',
      cssClass: 'nw-auto-height',
      props: [
        { name: 'children', type: 'ReactNode', description: '높이를 따라갈 내용' },
        { name: 'axis', type: "'height' | 'width' | 'both'", defaultValue: "'height'", description: '따라갈 크기 — width · both는 내용 폭만큼(줄바꿈 없음)' },
        { name: 'contentKey', type: 'Key', description: '바꾸면 새 내용이 enter 모양으로 나타난다(단계 · 탭 · 결과)' },
        { name: 'enter', type: "'fade' | 'rise'", defaultValue: "'fade'", description: 'contentKey가 바뀔 때 나타나는 모양' },
        { name: '...props', type: 'HTMLAttributes<HTMLDivElement>', description: '바깥 상자에 그대로 전달' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 짧은 내용과 긴 내용을 바꿔 본다 */
export const Default: Story = {
  render: function DefaultStory() {
    const [long, setLong] = useState(false);
    return (
      <div className="ex-stack ex-gap-3 ex-max-md">
        <Button size="sm" variant="surface" onClick={() => setLong((v) => !v)} style={{ alignSelf: 'flex-start' }}>
          {long ? '접기' : '더 보기'}
        </Button>
        <AutoHeight className="ex-card">
          <p className="ex-text-sm">NEOWAVE는 흰색과 검은색 사이의 회색만으로 만든 디자인 시스템입니다.</p>
          {long && (
            <>
              <p className="ex-text-sm" style={{ marginTop: '12px' }}>
                모든 컴포넌트에는 다듬어진 모션이 들어 있습니다. 진입은 ease-out, 퇴장은 더 빠르게, 스프링은 transform에만 씁니다.
              </p>
              <p className="ex-text-sm" style={{ marginTop: '12px' }}>
                reduced motion에서는 이동이 사라지고 투명도와 색 변화만 남습니다.
              </p>
            </>
          )}
        </AutoHeight>
      </div>
    );
  },
};

/** 항목이 늘고 줄 때 목록 높이가 따라간다 */
export const GrowingList: Story = {
  render: function GrowingListStory() {
    const [items, setItems] = useState(['디자인 토큰 정리']);
    return (
      <div className="ex-stack ex-gap-3 ex-max-sm">
        <div className="ex-row">
          <Button size="sm" onClick={() => setItems((list) => [...list, `할 일 ${list.length + 1}`])}>
            추가
          </Button>
          <Button size="sm" variant="surface" onClick={() => setItems((list) => list.slice(0, -1))} disabled={items.length === 0}>
            삭제
          </Button>
        </div>
        <AutoHeight className="ex-box">
          <ul className="ex-stack ex-gap-2">
            {items.map((label) => (
              <li key={label} className="ex-card ex-p-3 ex-text-sm">
                {label}
              </li>
            ))}
            {items.length === 0 && <li className="ex-note">할 일이 없습니다</li>}
          </ul>
        </AutoHeight>
      </div>
    );
  },
};

const STEPS = [
  { title: '1. 계정 만들기', body: '이메일과 비밀번호만 있으면 됩니다.' },
  {
    title: '2. 팀 초대하기',
    body: '함께 일할 사람의 이메일을 적으면 초대장이 갑니다. 초대받은 사람은 링크를 눌러 바로 들어올 수 있고, 나중에 권한을 바꿀 수 있어요.',
  },
  { title: '3. 첫 프로젝트', body: '템플릿을 고르거나 빈 프로젝트로 시작하세요.' },
];

/** contentKey + enter="rise" — 단계를 넘기면 높이가 따라가고 새 내용이 아래에서 올라온다 */
export const Steps: Story = {
  render: function StepsStory() {
    const [step, setStep] = useState(0);
    const current = STEPS[step];
    return (
      <div className="ex-stack ex-gap-3 ex-max-sm">
        <AutoHeight contentKey={step} enter="rise" className="ex-card">
          <strong className="ex-text-sm">{current.title}</strong>
          <p className="ex-note" style={{ marginTop: '6px' }}>{current.body}</p>
        </AutoHeight>
        <div className="ex-row ex-gap-2">
          <Button size="sm" variant="surface" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            이전
          </Button>
          <Button size="sm" color="primary" disabled={step === STEPS.length - 1} onClick={() => setStep((s) => s + 1)}>
            다음
          </Button>
        </div>
      </div>
    );
  },
};

/** axis="width" — 버튼 문구가 바뀌면 폭이 부드럽게 따라간다 */
export const Width: Story = {
  render: function WidthStory() {
    const [copied, setCopied] = useState(false);
    return (
      <Button
        variant="surface"
        onClick={() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
      >
        <AutoHeight axis="width" contentKey={copied ? 'done' : 'idle'}>
          {copied ? '링크를 복사했어요' : '복사'}
        </AutoHeight>
      </Button>
    );
  },
};
