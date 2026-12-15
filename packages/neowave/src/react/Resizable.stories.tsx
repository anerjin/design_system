import type { CSSProperties } from 'react';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle, usePanelRef } from './Resizable';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';

/** 예제 틀과 칸 (스토리 전용) */
const DEMO = 'ex-card';
const DEMO_STYLE: CSSProperties = { padding: 0 };
const CELL = 'ex-grid ex-gap-2 ex-p-4 ex-center-text ex-text-sm';
const CELL_STYLE: CSSProperties = { height: '100%', alignContent: 'center', justifyItems: 'center', overflow: 'auto' };

const meta: Meta<typeof ResizablePanelGroup> = {
  title: 'Layout/Resizable',
  component: ResizablePanelGroup,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        'react-resizable-panels 기반 패널 레이아웃. 구분선을 드래그하거나 방향키로 가로·세로 크기를 조절하며, 조절 중인 구분선은 짙은 회색 강조색으로 표시됩니다. 최소 크기, 중첩 분할, 접기를 지원하고, 카드 사이에서는 빈 간격이 손잡이가 됩니다.',
      cssClass: 'nw-resizable',
      props: [
        { name: 'orientation', type: 'horizontal | vertical', defaultValue: 'horizontal' },
        {
          name: 'onLayoutChanged',
          type: '(layout, meta) => void',
          description: '조절 완료 후 패널 ID별 비율 반환',
        },
        {
          name: 'defaultSize / minSize / maxSize',
          type: 'number | string',
          description: '숫자는 px, 비율은 "30%"처럼 명시',
        },
        { name: 'collapsible', type: 'boolean', defaultValue: 'false' },
        {
          name: 'panelRef',
          type: 'Ref<PanelImperativeHandle>',
          description: 'collapse() / expand() / resize()',
        },
        { name: 'withHandle', type: 'boolean', defaultValue: 'false', description: '구분선에 손잡이 표시' },
        {
          name: 'variant (ResizableHandle)',
          type: 'line | gap',
          defaultValue: 'line',
          description: 'gap은 따로 떨어진 카드 사이의 간격 — 짧은 막대가 손잡이',
        },
        {
          name: 'collapsed (ResizableHandle)',
          type: 'boolean',
          defaultValue: 'false',
          description: '옆 패널이 0까지 접혔을 때 손잡이와 간격을 감춘다',
        },
      ],
    },
  },
};
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  name: '가로 분할',
  render: () => (
    <ResizablePanelGroup className={DEMO} style={{ ...DEMO_STYLE, height: 300 }}>
      <ResizablePanel defaultSize="30%" minSize="20%">
        <div className={CELL} style={CELL_STYLE}>
          <Icon name="folder" size={24} />
          <strong>사이드바</strong>
          <span className="ex-caption">최소 20%</span>
        </div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel minSize="30%">
        <div className={CELL} style={CELL_STYLE}>
          <strong>작업 영역</strong>
          <span className="ex-muted">구분선을 드래그해 보세요.</span>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
};
export const Vertical: Story = {
  name: '세로 분할',
  render: () => (
    <ResizablePanelGroup orientation="vertical" className={DEMO} style={{ ...DEMO_STYLE, height: 300 }}>
      <ResizablePanel defaultSize="60%" minSize="25%">
        <div className={CELL} style={CELL_STYLE}>편집기</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel minSize="20%">
        <div className={CELL} style={CELL_STYLE}>실행 결과</div>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
};
export const Nested: Story = {
  name: '중첩 레이아웃',
  render: () => (
    <ResizablePanelGroup className={DEMO} style={{ ...DEMO_STYLE, height: 360 }}>
      <ResizablePanel defaultSize="30%" minSize="20%">
        <div className={CELL} style={CELL_STYLE}>파일</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel minSize="40%">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="60%" minSize="25%">
            <div className={CELL} style={CELL_STYLE}>코드 편집기</div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel minSize="20%">
            <div className={CELL} style={CELL_STYLE}>터미널</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
};
export const Collapsible: Story = {
  name: '패널 접기',
  render: function Collapse() {
    const panelRef = usePanelRef();
    return (
      <div className="ex-grid ex-gap-4">
        <div className="ex-row ex-gap-2 ex-nowrap ex-items-stretch">
          <Button variant="surface" size="sm" onClick={() => panelRef.current?.collapse()}>
            사이드바 접기
          </Button>
          <Button variant="surface" size="sm" onClick={() => panelRef.current?.expand()}>
            사이드바 펼치기
          </Button>
        </div>
        <ResizablePanelGroup className={DEMO} style={{ ...DEMO_STYLE, height: 300 }}>
          <ResizablePanel panelRef={panelRef} defaultSize="30%" minSize="20%" collapsible collapsedSize="0%">
            <div className={CELL} style={CELL_STYLE}>사이드바</div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel minSize="30%">
            <div className={CELL} style={CELL_STYLE}>본문</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    );
  },
};
/** 칸마다 카드 하나. 간격이 곧 손잡이고, 접으면 간격도 함께 사라진다 */
export const Cards: Story = {
  name: '카드 사이 (gap)',
  render: function CardColumns() {
    const [open, setOpen] = useState(true);
    const column: CSSProperties = { height: '100%' };
    return (
      <div className="ex-grid ex-gap-4">
        <div>
          <Button variant="surface" size="sm" aria-pressed={open} onClick={() => setOpen((now) => !now)}>
            {open ? '사이드바 접기' : '사이드바 펼치기'}
          </Button>
        </div>
        <ResizablePanelGroup style={{ height: 300, overflow: 'visible' }}>
          <ResizablePanel
            defaultSize="30%"
            minSize="20%"
            collapsible
            collapsed={!open}
            onCollapsedChange={(collapsed) => setOpen(!collapsed)}
            style={{ overflow: open ? 'visible' : 'hidden' }}
          >
            <Card style={{ ...column, visibility: open ? undefined : 'hidden' }}>
              <div className={CELL} style={CELL_STYLE}>사이드바</div>
            </Card>
          </ResizablePanel>
          <ResizableHandle variant="gap" collapsed={!open} aria-label="사이드바 폭 조절" />
          <ResizablePanel minSize="30%" style={{ overflow: 'visible' }}>
            <Card style={column}>
              <div className={CELL} style={CELL_STYLE}>본문</div>
            </Card>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    );
  },
};

/** 접힘 상태를 state로 쥔다. 버튼으로 바꾸거나, 손잡이를 끝까지 끌어 접어도 같은 state가 따라간다 */
export const ControlledCollapse: Story = {
  name: '패널 접기 (제어)',
  render: function ControlledCollapseStory() {
    const [collapsed, setCollapsed] = useState(false);
    return (
      <div className="ex-grid ex-gap-4">
        <div className="ex-row ex-gap-2 ex-items-center">
          <Button variant="surface" size="sm" aria-pressed={!collapsed} onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          </Button>
          <span className="ex-caption">collapsed: {String(collapsed)}</span>
        </div>
        <ResizablePanelGroup className={DEMO} style={{ ...DEMO_STYLE, height: 300 }}>
          <ResizablePanel
            defaultSize="30%"
            minSize="20%"
            collapsible
            collapsedSize="0%"
            collapsed={collapsed}
            onCollapsedChange={setCollapsed}
          >
            <div className={CELL} style={CELL_STYLE}>사이드바</div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel minSize="30%">
            <div className={CELL} style={CELL_STYLE}>본문</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    );
  },
};

export const LayoutChange: Story = {
  name: '비율 확인',
  render: function Layout() {
    const [ratio, setRatio] = useState(50);
    return (
      <div className="ex-grid ex-gap-4">
        <ResizablePanelGroup
          className={DEMO}
          style={{ ...DEMO_STYLE, height: 300 }}
          onLayoutChanged={(layout) => setRatio(Math.round(layout.left))}
        >
          <ResizablePanel id="left" defaultSize="50%" minSize="20%" maxSize="80%">
            <div className={CELL} style={CELL_STYLE}>왼쪽</div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel id="right" minSize="20%">
            <div className={CELL} style={CELL_STYLE}>오른쪽</div>
          </ResizablePanel>
        </ResizablePanelGroup>
        <p role="status" className="ex-text-sm">
          왼쪽 {ratio}% · 오른쪽 {100 - ratio}%
        </p>
      </div>
    );
  },
};
