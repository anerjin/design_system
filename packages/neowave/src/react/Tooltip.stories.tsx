import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tooltip, TooltipShortcut } from './Tooltip';
import type { TooltipAlign, TooltipPlacement } from './Tooltip';
import { Button } from './Button';
import { Icon } from './Icon';
import type { Color } from './utils';

const PLACEMENTS: TooltipPlacement[] = ['top', 'bottom', 'left', 'right'];
const ALIGNS: TooltipAlign[] = ['start', 'center', 'end'];
const COLORS: Color[] = [
  'neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error',
];

const meta: Meta<typeof Tooltip> = {
  title: 'Feedback/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '순수 CSS 툴팁. 위치를 재는 JS가 없는 대신 delay·interactive는 없다.',
      cssClass: 'nw-tooltip',
      props: [
        { name: 'content', type: 'ReactNode', description: '문자열이면 data-tip, 아니면 nw-tooltip__content' },
        { name: 'placement', type: 'top | bottom | left | right', defaultValue: 'top' },
        { name: 'align', type: 'center | start | end', defaultValue: 'center', description: '말풍선을 트리거 가운데 또는 한쪽 끝에 맞춘다' },
        { name: 'color', type: 'neutral | primary | … | error' },
        { name: 'open', type: 'boolean', defaultValue: 'false', description: '항상 열어 둔다' },
        {
          name: 'manual',
          type: 'boolean',
          defaultValue: 'false',
          description: 'hover · 포커스로 열지 않고 open일 때만 — 커서를 따라가는 막대 · 차트 안내. 닫히면 상자 없음',
        },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    placement: { control: 'select', options: PLACEMENTS },
    align: { control: 'select', options: ALIGNS },
    color: { control: 'select', options: COLORS },
    open: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { content: '저장합니다' },
  render: (args) => (
    <Tooltip {...args}>
      <Button>마우스를 올려보세요</Button>
    </Tooltip>
  ),
};

/** `open`으로 강제로 열어 둘 수 있다 */
export const Placements: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-justify-center" style={{ gap: 64, paddingBlock: 80 }}>
      {PLACEMENTS.map((placement) => (
        <Tooltip key={placement} content={placement} placement={placement} open>
          <Button variant="outline">{placement}</Button>
        </Tooltip>
      ))}
    </div>
  ),
};

/**
 * `align`으로 말풍선을 트리거의 한쪽 끝에 맞춘다. 화살표는 트리거 가운데에 남는다.
 * 줄 양 끝의 좁은 칸처럼 말풍선이 바깥 쪽으로 나가지 않아야 할 때 쓴다.
 */
export const Align: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack" style={{ gap: 72, paddingBlock: 48, paddingInline: 96 }}>
      <div className="ex-row" style={{ gap: 120 }}>
        {ALIGNS.map((align) => (
          <Tooltip key={align} content={`align="${align}"`} align={align} open>
            <Button variant="outline" size="sm">{align}</Button>
          </Tooltip>
        ))}
      </div>
      <div className="ex-row" style={{ gap: 200 }}>
        {ALIGNS.map((align) => (
          <Tooltip key={align} content={<span style={{ display: 'block', textAlign: 'start' }}>{`align="${align}"`}<br />오른쪽 툴팁은 위·아래 끝에 맞춘다</span>} placement="right" align={align} open>
            <Button variant="outline" size="sm">{align}</Button>
          </Tooltip>
        ))}
      </div>
    </div>
  ),
};

export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-6" style={{ paddingBlock: 64 }}>
      {COLORS.map((color) => (
        <Tooltip key={color} content={color} color={color} open>
          <Button variant="outline" size="sm">{color}</Button>
        </Tooltip>
      ))}
    </div>
  ),
};

/** 문자열이 아니면 `nw-tooltip__content` 영역으로 렌더된다 */
export const RichContent: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-8" style={{ paddingBlock: 96 }}>
      <Tooltip
        open
        color="primary"
        content={<TooltipShortcut label="저장" keys={['⌘', 'S']} />}
      >
        <Button color="primary">저장</Button>
      </Tooltip>

      <Tooltip
        open
        placement="bottom"
        content={(
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontWeight: 700 }}>배포 상태</div>
            <div className="ex-text-xs" style={{ opacity: 0.8 }}>3분 전 · main 브랜치</div>
          </div>
        )}
      >
        <Button variant="outline">배포</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * 좁은 패널 가장자리. 말풍선은 트리거에 붙은 채 화면 기준으로 떠서
 * `overflow: hidden`인 패널에 잘리지 않고 가로 스크롤도 만들지 않는다.
 * 화면 가장자리에 닿으면 같은 쪽에서 안으로 밀려 들어오고, 화살표는 트리거를 가리킨다.
 */
export const PanelEdge: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row" style={{ alignItems: 'flex-start', gap: 96, paddingBlock: 8 }}>
      <div style={{ width: 200, height: 120, overflow: 'hidden', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)' }}>
        <div className="ex-row" style={{ justifyContent: 'space-between', padding: 4 }}>
          <span className="ex-caption" style={{ paddingInline: 8 }}>탐색기</span>
          <Tooltip content="모두 접기" placement="bottom" open>
            <Button size="xs" variant="ghost" shape="square" aria-label="모두 접기">
              <Icon name="chevrons-left" size={14} />
            </Button>
          </Tooltip>
        </div>
      </div>
      <div style={{ width: 200, height: 120, overflow: 'auto', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)' }}>
        <div className="ex-row" style={{ justifyContent: 'flex-end', padding: 4 }}>
          <Tooltip content={<TooltipShortcut label="찾기" keys={['Ctrl', 'F']} />} placement="bottom" open>
            <Button size="xs" variant="ghost" shape="square" aria-label="찾기">
              <Icon name="search" size={14} />
            </Button>
          </Tooltip>
        </div>
      </div>
    </div>
  ),
};

/** `disabled`면 자식만 그대로 렌더된다 */
export const Disabled: Story = {
  render: () => (
    <Tooltip content="보이지 않습니다" disabled>
      <Button variant="ghost">툴팁 없음</Button>
    </Tooltip>
  ),
};

const WEEK = [62, 80, 45, 91, 70, 38, 84];
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** `manual` — 막대가 포인터 · ←→를 받고, 지금 칸의 안내만 `open`으로 연다 */
export const Manual: Story = {
  render: function ManualStory() {
    const [at, setAt] = useState<number | null>(null);
    return (
      <div
        role="slider"
        tabIndex={0}
        aria-label="요일별 사용량"
        aria-valuemin={0}
        aria-valuemax={DAYS.length - 1}
        aria-valuenow={at ?? 0}
        aria-valuetext={at === null ? undefined : `${DAYS[at]}요일 ${WEEK[at]}%`}
        style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 96, marginTop: 56, touchAction: 'pan-y' }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setAt(Math.min(DAYS.length - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * DAYS.length))));
        }}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') setAt((value) => Math.min(DAYS.length - 1, (value ?? -1) + 1));
          if (event.key === 'ArrowLeft') setAt((value) => Math.max(0, (value ?? 1) - 1));
        }}
      >
        {WEEK.map((value, index) => (
          <Tooltip key={DAYS[index]} manual open={at === index} content={`${DAYS[index]} · ${value}%`} style={{ display: 'block', width: 28 }}>
            <span
              style={{
                display: 'block',
                height: `${value}%`,
                minHeight: 4,
                borderRadius: 4,
                background: at === index ? 'var(--nw-primary)' : 'var(--nw-track)',
              }}
            />
          </Tooltip>
        ))}
      </div>
    );
  },
};

