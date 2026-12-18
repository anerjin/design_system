import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tabs } from './Tabs';
import type { TabsVariant } from './Tabs';
import { Badge } from './Badge';
import { Button } from './Button';
import type { Size } from './utils';

const VARIANTS: TabsVariant[] = ['plain', 'box', 'border', 'lift'];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const items = [
  { key: 'overview', label: '개요', content: <p>서비스 전반을 요약해 보여줍니다.</p> },
  { key: 'settings', label: '설정', content: <p>알림·테마·언어를 바꿀 수 있습니다.</p> },
  { key: 'billing', label: '결제', content: <p>구독 상태와 결제 수단을 관리합니다.</p> },
];

const meta: Meta<typeof Tabs> = {
  title: 'Navigation/Tabs',
  component: Tabs,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '내용을 나눠 보여주는 탭. 선택한 탭은 짙은 회색 밑줄·알약으로 표시되며, 활성 표시가 CSS라 위치를 재는 JS가 없다.',
      cssClass: 'nw-tabs',
      props: [
        { name: 'items', type: 'TabItem[]', description: 'key · label · content · icon · badge · count' },
        { name: 'panelSpacing', type: 'none | sm | md | lg', defaultValue: 'md' },
        { name: 'fill', type: 'boolean', defaultValue: 'false', description: '높이가 정해진 칸을 채운다 — 탭 줄은 그대로, 내용 칸만 스크롤(옆 · 아래 패널)' },
        { name: 'countLabel', type: '(count) => string', defaultValue: '(n) => `${n}개`' },
        { name: 'iconOnly', type: 'boolean', defaultValue: 'false', description: '아이콘만 — 라벨은 화면 낭독기와 툴팁으로. 탭이 늘어날 수 있는 좁은 옆 패널에' },
        { name: 'actions', type: 'ReactNode', description: '탭 줄 끝(오른쪽)의 버튼 — 접기 · 닫기 · 메뉴. 탭 목록 밖이라 화살표 키 이동에 끼지 않는다' },
        { name: 'variant', type: 'plain | box | border | lift', defaultValue: 'border' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'placement', type: 'top | bottom', defaultValue: 'top' },
        { name: 'activeKey', type: 'string', description: '제어 컴포넌트로 쓸 때' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: VARIANTS },
    size: { control: 'select', options: SIZES },
    placement: { control: 'select', options: ['top', 'bottom'] },
    justified: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { items },
};

export const Variants: Story = {
  render: () => (
    <div className="ex-stack ex-gap-6">
      {VARIANTS.map((variant) => (
        <div key={variant} className="ex-stack ex-gap-1">
          <span className="ex-caption">{variant}</span>
          <Tabs variant={variant} items={items} />
        </div>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4">
      {SIZES.map((size) => (
        <Tabs key={size} variant="box" size={size} items={items} />
      ))}
    </div>
  ),
};

export const WithIconsAndBadges: Story = {
  render: () => (
    <Tabs
      variant="box"
      items={[
        {
          key: 'inbox',
          label: '받은편지함',
          icon: <Icon name="mail" size="1em" />,
          badge: (
            <Badge color="error" size="sm">
              12
            </Badge>
          ),
          content: <p>읽지 않은 메일 12통</p>,
        },
        {
          key: 'sent',
          label: '보낸편지함',
          icon: <Icon name="send" size="1em" />,
          content: <p>보낸 메일 목록</p>,
        },
        {
          key: 'trash',
          label: '휴지통',
          icon: <Icon name="trash-2" size="1em" />,
          content: <p>비어 있습니다</p>,
        },
      ]}
    />
  ),
};

/** 개수 알약(count) — 숫자만이면 badge 대신. 선택한 탭의 알약은 선택 색, 0이면 숨김 */
export const WithCounts: Story = {
  render: () => (
    <Tabs
      panelSpacing="sm"
      items={[
        { key: 'open', label: '열림', count: 12, content: <p>열린 댓글 12개</p> },
        { key: 'resolved', label: '해결됨', count: 3, content: <p>해결한 댓글 3개</p> },
        { key: 'mine', label: '내 댓글', count: 0, content: <p>아직 없습니다</p> },
      ]}
    />
  ),
};

export const Justified: Story = {
  args: { items, variant: 'box', justified: true },
};

export const BottomPlacement: Story = {
  args: { items, variant: 'lift', placement: 'bottom' },
};

export const Disabled: Story = {
  args: {
    items: [
      ...items.slice(0, 2),
      { key: 'admin', label: '관리자', content: <p>권한이 없습니다</p>, disabled: true },
    ],
  },
};

export const Controlled: Story = {
  render: function ControlledStory() {
    const [key, setKey] = useState('settings');

    return (
      <div className="ex-stack ex-gap-3">
        <Tabs variant="border" items={items} activeKey={key} onChange={setKey} />
        <p className="ex-note">활성 탭: {key}</p>
      </div>
    );
  },
};

/**
 * 편집기 탭 줄: ×·가운데 클릭·Delete로 닫고, 끌거나 Alt+Shift+←/→로 순서를 바꾼다.
 * `dirty` 탭은 × 자리에 점이 있다. 내용은 바깥 패널 하나(`panels={false}` + `controls`)다.
 */
export const Closable: Story = {
  parameters: { layout: 'padded' },
  render: function ClosableStory() {
    const initial = ['App.tsx', 'index.ts', 'styles.css', 'README.md', 'package.json'];
    const [files, setFiles] = useState(initial);
    const [active, setActive] = useState('App.tsx');
    const dirty = new Set(['index.ts', 'styles.css']);
    const close = (key: string) => {
      const index = files.indexOf(key);
      const next = files.filter((file) => file !== key);
      setFiles(next);
      if (key === active) setActive(next[Math.min(index, next.length - 1)] ?? '');
    };
    const reorder = (key: string, to: number) => {
      const next = files.filter((file) => file !== key);
      next.splice(to, 0, key);
      setFiles(next);
    };
    return (
      <div className="ex-stack ex-gap-2" style={{ maxWidth: 560 }}>
        <Tabs
          id="story-editor"
          variant="lift"
          size="sm"
          panels={false}
          controls="story-editor-panel"
          activeKey={active}
          onChange={setActive}
          onClose={close}
          onReorder={reorder}
          items={files.map((file) => ({
            key: file,
            label: file,
            icon: <Icon name="file" size={14} />,
            closable: true,
            dirty: dirty.has(file),
            title: `src/${file}`,
          }))}
        />
        <div
          id="story-editor-panel"
          role="tabpanel"
          aria-labelledby={active ? `story-editor-tab-${active}` : undefined}
          className="ex-card ex-p-4 ex-text-sm"
        >
          {active ? `${active} 편집 중` : '열린 파일이 없습니다'}
        </div>
        {files.length < initial.length && (
          <button type="button" className="ex-caption" onClick={() => setFiles(initial)}>
            다시 열기
          </button>
        )}
      </div>
    );
  },
};

const LOG = Array.from({ length: 24 }, (_, index) => `12:0${index % 10} 빌드 ${index + 1}단계 완료`);

/** `fill` — 높이가 정해진 아래 패널을 채운다. 탭 줄은 남고 내용 칸만 스크롤 */
export const Fill: Story = {
  render: () => (
    <div
      className="ex-stack"
      style={{ height: '14rem', width: 'min(28rem, 90vw)', border: 'var(--nw-border-width) solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)', padding: '0 0.75rem' }}
    >
      <Tabs
        fill
        size="sm"
        panelSpacing="sm"
        items={[
          {
            key: 'output',
            label: '출력',
            content: (
              <ol className="ex-text-sm" style={{ margin: 0, paddingInlineStart: '1.25rem' }}>
                {LOG.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            ),
          },
          { key: 'problems', label: '문제', count: 0, content: <p className="ex-caption">문제가 없습니다.</p> },
        ]}
      />
    </div>
  ),
};

const PANEL_TABS = [
  { key: 'list', label: '보기 목록', icon: <Icon name="list" size={16} />, content: <p className="ex-caption">내 담당 · 멘션 · 미배정</p> },
  { key: 'chat', label: '채팅', icon: <Icon name="messages-square" size={16} />, count: 3, content: <p className="ex-caption">안 읽은 대화 3건</p> },
  { key: 'files', label: '파일', icon: <Icon name="folder" size={16} />, content: <p className="ex-caption">받은 파일이 없습니다.</p> },
];

/** `iconOnly` + `actions` — 탭이 늘어날 옆 패널. 아이콘 탭은 왼쪽에, 접기 버튼은 탭 줄 끝에. 접으면 같은 아이콘이 세로로 남는다 */
export const IconOnlyWithActions: Story = {
  render: function Render() {
    const [tab, setTab] = useState('chat');
    const [open, setOpen] = useState(true);
    const frame = { height: '12rem', border: 'var(--nw-border-width) solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)', padding: '0.5rem' };
    if (!open)
      return (
        <div className="ex-stack" style={{ ...frame, width: 'fit-content', gap: '0.25rem' }}>
          <Button size="sm" variant="ghost" shape="square" aria-label="패널 펴기" aria-expanded={false} onClick={() => setOpen(true)}>
            <Icon name="panel-left-open" size={16} />
          </Button>
          {PANEL_TABS.map((item) => (
            <Button
              key={item.key}
              size="sm"
              variant="ghost"
              shape="square"
              aria-label={item.label}
              title={item.label}
              pressed={item.key === tab}
              onClick={() => {
                setTab(item.key);
                setOpen(true);
              }}
            >
              {item.icon}
            </Button>
          ))}
        </div>
      );
    return (
      <div style={{ ...frame, width: 'min(20rem, 90vw)' }}>
        <Tabs
          iconOnly
          fill
          variant="box"
          size="sm"
          panelSpacing="sm"
          listLabel="옆 패널"
          activeKey={tab}
          onChange={setTab}
          items={PANEL_TABS}
          actions={
            <Button size="sm" variant="ghost" shape="square" aria-label="패널 접기" aria-expanded onClick={() => setOpen(false)}>
              <Icon name="panel-left-close" size={16} />
            </Button>
          }
        />
      </div>
    );
  },
};
