import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { BottomSheet, type BottomSheetHeight } from './BottomSheet';
import { Button } from './Button';
import { Icon } from './Icon';
import type { IconName } from './icon-registry';
import { NumberInput } from './NumberInput';
import { Radio } from './Radio';

const HEIGHTS: BottomSheetHeight[] = ['auto', 'half', 'full'];

const meta: Meta<typeof BottomSheet> = {
  title: 'Actions/BottomSheet',
  component: BottomSheet,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '화면 아래에서 올라오는 시트(Modal의 <dialog> + showModal()). 손잡이 · 제목 줄을 아래로 끌어 닫고, 키보드로는 Escape와 닫기 버튼으로 닫습니다. 높이는 내용만큼 · 절반 · 거의 전체.',
      cssClass: 'nw-bottom-sheet',
      props: [
        { name: 'open', type: 'boolean', description: '열림 여부' },
        { name: 'onClose', type: '() => void', description: '닫기 요청 — 끌어 닫기 · Escape · 배경 · 닫기 버튼' },
        { name: 'title', type: 'ReactNode' },
        { name: 'footer', type: 'ReactNode', description: '아래 버튼 줄' },
        { name: 'height', type: 'auto | half | full', defaultValue: 'auto' },
        { name: 'dragToClose', type: 'boolean', defaultValue: 'true', description: '머리를 아래로 끌어 닫기' },
        { name: 'handle', type: 'boolean', defaultValue: 'dragToClose', description: '위쪽 손잡이' },
        { name: 'closable', type: 'boolean', defaultValue: 'true', description: '제목 줄의 닫기 버튼' },
        { name: 'aria-label', type: 'string', description: '제목이 없을 때의 이름(기본 "시트")' },
        {
          name: 'variant',
          type: "'attached' | 'floating'",
          defaultValue: "'attached'",
          description: '아래 가장자리에 붙음 · 가장자리에서 떨어져 네 모서리가 둥근 카드',
        },
        {
          name: 'footerLayout',
          type: "'end' | 'stack' | 'split'",
          defaultValue: "'end'",
          description: 'footer 버튼 — 끝에 나란히 · 폭을 채워 쌓기(첫 버튼이 위) · 같은 폭으로 나누기',
        },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    height: { control: 'select', options: HEIGHTS },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const SORTS = ['추천순', '판매량순', '낮은 가격순', '높은 가격순', '리뷰 많은순'];

/** 내용만큼 올라오는 선택 시트 — 고르면 닫힙니다 */
export const Default: Story = {
  render: function DefaultStory() {
    const [open, setOpen] = useState(false);
    const [sort, setSort] = useState(SORTS[0]);
    return (
      <>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Icon name="arrow-up-down" size={16} />
          {sort}
        </Button>
        <BottomSheet open={open} onClose={() => setOpen(false)} title="정렬">
          <div className="ex-stack ex-gap-3" role="radiogroup" aria-label="정렬">
            {SORTS.map((label) => (
              <label key={label} className="ex-row ex-justify-between ex-text-sm">
                {label}
                <Radio
                  name="sheet-sort"
                  checked={sort === label}
                  onChange={() => {
                    setSort(label);
                    setOpen(false);
                  }}
                />
              </label>
            ))}
          </div>
        </BottomSheet>
      </>
    );
  },
};

/** 높이 — 절반 · 거의 전체는 본문이 남은 높이를 채우고 그 안에서 스크롤합니다 */
export const Heights: Story = {
  render: function HeightsStory() {
    const [height, setHeight] = useState<BottomSheetHeight | null>(null);
    return (
      <div className="ex-row ex-gap-2">
        {HEIGHTS.map((h) => (
          <Button key={h} variant="surface" onClick={() => setHeight(h)}>
            {h}
          </Button>
        ))}
        <BottomSheet
          open={height !== null}
          onClose={() => setHeight(null)}
          height={height ?? 'auto'}
          title="배송지 선택"
          footer={
            <Button color="primary" block onClick={() => setHeight(null)}>
              이 주소로 받기
            </Button>
          }
        >
          <div className="ex-stack ex-gap-3">
            {['집 · 서울 마포구 월드컵로 12', '회사 · 서울 강남구 테헤란로 231', '부모님 댁 · 경기 성남시 분당구 정자일로 95'].map((line) => (
              <p key={line} className="ex-card ex-p-4 ex-text-sm">
                {line}
              </p>
            ))}
          </div>
        </BottomSheet>
      </div>
    );
  },
};

/** 제목 없이 손잡이만 — 이름은 aria-label로 */
export const HandleOnly: Story = {
  render: function HandleOnlyStory() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="surface" onClick={() => setOpen(true)}>
          공유하기
        </Button>
        <BottomSheet open={open} onClose={() => setOpen(false)} closable={false} aria-label="공유">
          <div className="ex-grid ex-grid--4 ex-gap-3">
            {(
              [
                { icon: 'link', label: '링크 복사' },
                { icon: 'mail', label: '메일' },
                { icon: 'message-circle', label: '메시지' },
                { icon: 'download', label: '저장' },
              ] satisfies { icon: IconName; label: string }[]
            ).map((item) => (
              <Button key={item.label} variant="ghost" className="ex-stack ex-gap-1" onClick={() => setOpen(false)}>
                <Icon name={item.icon} size={22} />
                <span className="ex-caption">{item.label}</span>
              </Button>
            ))}
          </div>
        </BottomSheet>
      </>
    );
  },
};

/** 확인 시트 — `footerLayout="stack"`: 버튼이 폭을 채워 쌓인다(파괴적 동작이 위, 취소가 아래) */
export const Confirm: Story = {
  render: function ConfirmStory() {
    const [open, setOpen] = useState(false);
    const [done, setDone] = useState('');
    return (
      <div className="ex-stack ex-gap-2" style={{ alignItems: 'center' }}>
        <Button variant="outline" onClick={() => setOpen(true)}>
          로그아웃
        </Button>
        <span className="ex-caption" aria-live="polite">
          {done}
        </span>
        <BottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title="로그아웃할까요?"
          footerLayout="stack"
          footer={
            <>
              <Button
                color="error"
                size="lg"
                onClick={() => {
                  setOpen(false);
                  setDone('로그아웃했습니다.');
                }}
              >
                로그아웃
              </Button>
              <Button variant="surface" size="lg" onClick={() => setOpen(false)}>
                취소
              </Button>
            </>
          }
        >
          <p className="ex-caption" style={{ margin: 0, fontSize: 'var(--nw-text-sm)' }}>
            이 기기에서만 로그아웃됩니다. 저장한 설정은 계정에 남아 있어요.
          </p>
        </BottomSheet>
      </div>
    );
  },
};

/** `footerLayout="split"` — 같은 폭으로 나란히(장바구니 담기 · 바로 구매) */
export const Split: Story = {
  render: function SplitStory() {
    const [open, setOpen] = useState(false);
    const [count, setCount] = useState(1);
    return (
      <>
        <Button color="primary" onClick={() => setOpen(true)}>
          옵션 선택
        </Button>
        <BottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title="린넨 셔츠 · 화이트"
          footerLayout="split"
          footer={
            <>
              <Button variant="outline" size="lg" onClick={() => setOpen(false)}>
                장바구니 담기
              </Button>
              <Button color="primary" size="lg" onClick={() => setOpen(false)}>
                바로 구매
              </Button>
            </>
          }
        >
          <div className="ex-row" style={{ justifyContent: 'space-between' }}>
            <span id="story-sheet-qty">수량</span>
            <NumberInput aria-labelledby="story-sheet-qty" min={1} max={9} value={count} onChange={setCount} />
          </div>
        </BottomSheet>
      </>
    );
  },
};

/** `variant="floating"` — 가장자리에서 떨어져 네 모서리가 둥근 카드로 뜬다(짧은 선택) */
export const Floating: Story = {
  render: function FloatingStory() {
    const [open, setOpen] = useState(false);
    const [sort, setSort] = useState(SORTS[0]);
    return (
      <>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Icon name="arrow-up-down" size={16} />
          {sort}
        </Button>
        <BottomSheet open={open} onClose={() => setOpen(false)} title="정렬" variant="floating">
          <div className="ex-stack ex-gap-3" role="radiogroup" aria-label="정렬">
            {SORTS.map((label) => (
              <label key={label} className="ex-row ex-justify-between ex-text-sm">
                {label}
                <Radio
                  name="sheet-sort-floating"
                  checked={sort === label}
                  onChange={() => {
                    setSort(label);
                    setOpen(false);
                  }}
                />
              </label>
            ))}
          </div>
        </BottomSheet>
      </>
    );
  },
};
