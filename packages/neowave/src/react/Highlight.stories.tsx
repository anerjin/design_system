import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Highlight } from './Highlight';

/** 예제용 항목 모양 — Highlight는 항목을 꾸미지 않고 뒤에 배경만 그린다 */
const item: CSSProperties = {
  padding: '8px 14px',
  borderRadius: 'var(--nw-radius-sm)',
  color: 'var(--nw-ink)',
  fontSize: 'var(--nw-text-sm)',
  lineHeight: 'var(--nw-text-sm-leading)',
  textAlign: 'start',
  cursor: 'pointer',
};

const NAV = ['개요', '컴포넌트', '토큰', '모션', '접근성'];

const meta: Meta<typeof Highlight> = {
  title: 'Effects/Highlight',
  component: Highlight,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '직접 만든 목록·메뉴·세그먼트에 하나의 배경이 항목 사이를 미끄러지는 하이라이트를 붙인다. 활성 표시(aria-selected·aria-current·class …)가 바뀌면 알아서 다시 잰다.',
      cssClass: 'nw-highlight',
      props: [
        { name: 'mode', type: "'hover' | 'active'", defaultValue: "'hover'", description: 'hover는 포인터·포커스를 따라가고 떠나면 활성 항목으로 돌아간다' },
        { name: 'itemSelector', type: 'string', defaultValue: "'[data-highlight-item]'", description: 'hover 모드에서 따라갈 항목' },
        { name: 'activeSelector', type: 'string', defaultValue: "'[aria-selected=\"true\"], [aria-current], [data-active]'", description: '활성 항목' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'inline-radio', options: ['hover', 'active'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 포인터·키보드 포커스를 따라가고, 목록을 떠나면 현재 페이지로 돌아간다 */
export const Default: Story = {
  render: function DefaultStory(args) {
    const [current, setCurrent] = useState('컴포넌트');
    return (
      <nav aria-label="문서">
        <Highlight {...args} className="ex-row ex-gap-1 ex-p-2 ex-outline" style={{ borderRadius: 'var(--nw-radius-md)' }}>
          {NAV.map((label) => (
            <a
              key={label}
              href={`#${label}`}
              data-highlight-item=""
              aria-current={label === current ? 'page' : undefined}
              style={{ ...item, fontWeight: label === current ? 600 : undefined }}
              onClick={(event) => {
                event.preventDefault();
                setCurrent(label);
              }}
            >
              {label}
            </a>
          ))}
        </Highlight>
      </nav>
    );
  },
};

/** mode="active" — 선택된 항목만 따라가는 세그먼트 컨트롤 */
export const Segmented: Story = {
  render: function SegmentedStory() {
    const [view, setView] = useState('주');
    return (
      <Highlight
        mode="active"
        role="tablist"
        aria-label="기간"
        className="ex-row ex-gap-1"
        style={{ padding: '4px', background: 'var(--nw-surface)', borderRadius: 'var(--nw-radius-pill)', '--_bg': 'var(--nw-card)', '--_radius': 'var(--nw-radius-pill)' } as CSSProperties}
      >
        {['일', '주', '월', '년'].map((label) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={label === view}
            style={{ ...item, minWidth: '3.5rem', textAlign: 'center', borderRadius: 'var(--nw-radius-pill)' }}
            onClick={() => setView(label)}
          >
            {label}
          </button>
        ))}
      </Highlight>
    );
  },
};

/** 세로 목록 — 활성 항목이 없으면 떠날 때 사라진다 */
export const VerticalList: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Highlight className="ex-stack ex-gap-0 ex-p-2 ex-card ex-max-xs">
      {['새 문서', '복제', '이름 바꾸기', '공유', '휴지통으로 이동'].map((label) => (
        <button key={label} type="button" data-highlight-item="" style={item}>
          {label}
        </button>
      ))}
    </Highlight>
  ),
};
