import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Collapse } from './Collapse';
import type { CollapseIcon, CollapseVariant } from './Collapse';
import { Badge } from './Badge';
import { Button } from './Button';
import { Checkbox } from './Checkbox';

const ICONS: CollapseIcon[] = ['arrow', 'plus', 'none'];
const VARIANTS: CollapseVariant[] = ['bordered', 'ghost', 'filled'];

const meta: Meta<typeof Collapse> = {
  title: 'Data Display/Collapse',
  component: Collapse,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '하나만 접었다 펴는 영역. 여러 항목을 묶으려면 Accordion을 쓴다. 설정 묶음은 설명(description) · 줄 끝 상태(extra), 좁은 패널은 작게(size sm), 글 속 접기는 아이콘을 앞에(iconPosition start).',
      cssClass: 'nw-collapse',
      props: [
        { name: 'title', type: 'ReactNode', description: '제목 줄' },
        { name: 'icon', type: 'arrow | plus | none', defaultValue: 'arrow' },
        { name: 'variant', type: 'bordered | ghost | filled', defaultValue: 'bordered' },
        { name: 'defaultOpen', type: 'boolean', defaultValue: 'false' },
        { name: 'open', type: 'boolean', description: '제어 컴포넌트로 쓸 때' },
        { name: 'size', type: 'sm | md', defaultValue: 'md', description: 'sm = 좁은 패널 · 필터 사이드바' },
        { name: 'iconPosition', type: 'end | start', defaultValue: 'end', description: 'start = 제목 앞(▸ → ▾), 글 속 접기' },
        { name: 'description', type: 'ReactNode', description: '제목 아래 한 줄 설명' },
        { name: 'extra', type: 'ReactNode', description: '제목 줄 끝 개수 · Badge · 요약(버튼은 넣지 않는다)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    icon: { control: 'select', options: ICONS },
    variant: { control: 'select', options: VARIANTS },
    defaultOpen: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: '자세히 보기',
    children: '접혀 있던 내용입니다. 여러 항목을 묶어 관리하려면 Accordion을 쓰세요.',
    defaultOpen: true,
  },
  render: (args) => (
    <div className="ex-max-sm">
      <Collapse {...args} />
    </div>
  ),
};

export const Icons: Story = {
  render: () => (
    <div className="ex-max-sm ex-stack">
      {ICONS.map((icon) => (
        <Collapse key={icon} icon={icon} title={`icon="${icon}"`} defaultOpen>
          펼침 표시가 달라집니다.
        </Collapse>
      ))}
    </div>
  ),
};

export const Variants: Story = {
  render: () => (
    <div className="ex-max-sm ex-stack">
      {VARIANTS.map((variant) => (
        <Collapse key={variant} variant={variant} title={variant} defaultOpen>
          배경과 테두리가 달라집니다.
        </Collapse>
      ))}
    </div>
  ),
};

export const Controlled: Story = {
  render: function ControlledStory() {
    const [open, setOpen] = useState(false);

    return (
      <div className="ex-max-sm ex-stack">
        <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
          바깥에서 {open ? '닫기' : '열기'}
        </Button>
        <Collapse title="제어되는 항목" open={open} onOpenChange={setOpen}>
          바깥 버튼으로도, 제목을 눌러서도 열고 닫을 수 있습니다.
        </Collapse>
      </div>
    );
  },
};

/** 설정 묶음 — 제목 아래 설명, 줄 끝에 지금 상태 */
export const Settings: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3 ex-max-lg">
      <Collapse
        title="알림"
        description="새 댓글 · 멘션 · 주간 요약을 어디로 받을지"
        extra={
          <Badge size="sm" variant="soft">
            2개 켜짐
          </Badge>
        }
        defaultOpen
      >
        <div className="ex-stack ex-gap-2">
          <Checkbox label="새 댓글" defaultChecked />
          <Checkbox label="나를 멘션" defaultChecked />
          <Checkbox label="주간 요약 메일" />
        </div>
      </Collapse>
      <Collapse title="고급" description="실험 기능과 개발자 옵션" extra="꺼짐">
        실험 기능은 예고 없이 바뀔 수 있습니다.
      </Collapse>
    </div>
  ),
};

/** 작게 · 아이콘 앞 — 필터 사이드바와 글 속 "▸ 자세히" */
export const Compact: Story = {
  render: () => (
    <div className="ex-row ex-gap-6 ex-items-start">
      <div className="ex-stack ex-gap-1" style={{ width: 220 }}>
        {[
          { title: '가격', count: 2, body: ['5만 원 이하', '5–10만 원', '10만 원 이상'] },
          { title: '평점', count: 0, body: ['4.5 이상', '4.0 이상'] },
          { title: '편의 시설', count: 1, body: ['주차', '조식', '수영장'] },
        ].map((group, index) => (
          <Collapse
            key={group.title}
            size="sm"
            variant="ghost"
            title={group.title}
            extra={group.count ? `${group.count}개` : undefined}
            defaultOpen={index === 0}
          >
            <div className="ex-stack ex-gap-1">
              {group.body.map((label, i) => (
                <Checkbox key={label} size="sm" label={label} defaultChecked={i < group.count} />
              ))}
            </div>
          </Collapse>
        ))}
      </div>
      <div className="ex-max-sm">
        <p className="ex-text-sm">요금은 매달 1일에 결제됩니다.</p>
        <Collapse size="sm" variant="ghost" iconPosition="start" title="환불 규정 자세히">
          결제 후 7일 안에 쓰지 않은 기간만큼 돌려 드립니다. 연간 요금제는 남은 달 수로 계산합니다.
        </Collapse>
      </div>
    </div>
  ),
};
