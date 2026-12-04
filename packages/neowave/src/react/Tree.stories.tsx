import { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tree, type TreeNode } from './Tree';
import { Icon, type IconName } from './Icon';
import { Button } from './Button';
import { ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut } from './ContextMenu';

interface FileSpec {
  id: string;
  label: string;
  children?: FileSpec[];
  disabled?: boolean;
}

const FILES: FileSpec[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'src/components',
        label: 'components',
        children: [
          { id: 'src/components/Button.tsx', label: 'Button.tsx' },
          { id: 'src/components/Card.tsx', label: 'Card.tsx' },
          { id: 'src/components/Tree.tsx', label: 'Tree.tsx' },
        ],
      },
      { id: 'src/styles', label: 'styles', children: [{ id: 'src/styles/tokens.css', label: 'tokens.css' }] },
      { id: 'src/App.tsx', label: 'App.tsx' },
      { id: 'src/main.tsx', label: 'main.tsx' },
    ],
  },
  { id: 'public', label: 'public', children: [{ id: 'public/logo.svg', label: 'logo.svg' }] },
  { id: 'legacy', label: 'legacy (보관됨)', disabled: true, children: [{ id: 'legacy/old.js', label: 'old.js' }] },
  { id: 'package.json', label: 'package.json' },
  { id: 'README.md', label: 'README.md' },
];

function fileIcon(name: string): IconName {
  return /\.(svg|png)$/.test(name) ? 'image' : 'file';
}

/** 펼침 상태에 따라 폴더 아이콘이 바뀌는 파일 트리 */
function toNodes(specs: FileSpec[], expanded: ReadonlySet<string>, size = 16): TreeNode[] {
  return specs.map((spec) => ({
    ...spec,
    icon: spec.children ? (
      <Icon name={expanded.has(spec.id) ? 'folder-open' : 'folder'} size={size} />
    ) : (
      <Icon name={fileIcon(spec.label)} size={size} />
    ),
    children: spec.children && toNodes(spec.children, expanded, size),
  }));
}

const meta: Meta<typeof Tree> = {
  title: 'Navigation/Tree',
  component: Tree,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '파일·페이지처럼 계층이 있는 목록. 데이터(items)로 그리고, 화살표 키·Home·End·글자 입력으로 움직인다. 펼침과 선택은 제어/비제어 모두 된다. 이름 자리(renderLabel), 행 오른쪽 버튼(actions), 우클릭 메뉴(contextMenu)는 슬롯으로 받는다.',
      cssClass: 'nw-tree',
      props: [
        { name: 'items', type: 'TreeNode[]' },
        { name: 'expanded / defaultExpanded', type: 'string[]' },
        { name: 'onExpandedChange', type: '(expanded, { ids, expanded }) => void' },
        { name: 'selected / defaultSelected', type: 'string | null' },
        { name: 'onSelect', type: '(id, node, event) => void' },
        { name: 'onActivate', type: '(id, node, event) => void' },
        { name: 'selectable', type: 'all | leaves', defaultValue: 'all' },
        { name: 'renderLabel', type: '(node, state) => ReactNode' },
        { name: 'actions', type: '(node, state) => ReactNode' },
        { name: 'contextMenu', type: '(node, state) => ReactNode' },
        { name: 'guides', type: 'boolean', defaultValue: 'false' },
        { name: 'size', type: 'sm | md', defaultValue: 'md' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    selectable: { control: 'inline-radio', options: ['all', 'leaves'] },
    guides: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    'aria-label': '파일',
    items: toNodes(FILES, new Set()),
    defaultExpanded: ['src', 'src/components'],
    defaultSelected: 'src/components/Tree.tsx',
  },
  render: (args) => (
    <div style={{ width: 280 }}>
      <Tree {...args} />
    </div>
  ),
};

/** 펼침·선택을 바깥 상태로 — 폴더 아이콘이 펼침을 따라 바뀌고, 고른 값이 아래에 보인다 */
export const Controlled: Story = {
  render: () => {
    const [expanded, setExpanded] = useState<string[]>(['src']);
    const [selected, setSelected] = useState<string | null>('src/App.tsx');
    const items = useMemo(() => toNodes(FILES, new Set(expanded)), [expanded]);
    return (
      <div className="ex-stack" style={{ width: 280 }}>
        <Tree
          aria-label="파일"
          items={items}
          expanded={expanded}
          onExpandedChange={setExpanded}
          selected={selected}
          onSelect={setSelected}
          selectable="leaves"
        />
        <p className="ex-caption">
          고른 파일: <code>{selected ?? '없음'}</code> · 펼친 폴더 {expanded.length}개
        </p>
      </div>
    );
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="ex-row" style={{ alignItems: 'flex-start' }}>
      {(['sm', 'md'] as const).map((size) => (
        <div key={size} className="ex-stack" style={{ width: 260 }}>
          <span className="ex-caption">{size}</span>
          <Tree
            aria-label={`파일 (${size})`}
            size={size}
            items={toNodes(FILES, new Set(['src', 'src/components']), size === 'sm' ? 14 : 16)}
            defaultExpanded={['src', 'src/components']}
            defaultSelected="src/App.tsx"
          />
        </div>
      ))}
    </div>
  ),
};

/** 들여쓰기 안내선 — 깊은 트리에서 형제를 눈으로 따라가기 쉽다 */
export const Guides: Story = {
  args: {
    'aria-label': '파일',
    items: toNodes(FILES, new Set(['src', 'src/components', 'src/styles'])),
    defaultExpanded: ['src', 'src/components', 'src/styles'],
    guides: true,
    size: 'sm',
  },
  render: (args) => (
    <div style={{ width: 260 }}>
      <Tree {...args} />
    </div>
  ),
};

/**
 * 탐색기 — 슬롯을 함께 쓴다. renderLabel에 저장 안 됨 점과 변경 상태 글자, actions에 새 파일 버튼(마우스 지름길),
 * contextMenu에 같은 명령(키보드는 Shift+F10). 폴더는 누르면 펼치고(`selectable="leaves"`), Enter·더블클릭은 onActivate.
 */
export const Explorer: Story = {
  render: () => {
    const [expanded, setExpanded] = useState<string[]>(['src', 'src/components']);
    const [selected, setSelected] = useState<string | null>('src/components/Tree.tsx');
    const [log, setLog] = useState('');
    const dirty = new Set(['src/components/Tree.tsx']);
    const changes: Record<string, string> = { 'src/components/Tree.tsx': 'M', 'src/App.tsx': 'A' };
    const items = useMemo(() => toNodes(FILES, new Set(expanded)), [expanded]);
    return (
      <div className="ex-stack" style={{ width: 300 }}>
        <Tree
          aria-label="파일"
          size="sm"
          guides
          selectable="leaves"
          items={items}
          expanded={expanded}
          onExpandedChange={setExpanded}
          selected={selected}
          onSelect={setSelected}
          onActivate={(id) => setLog(`열기: ${id}`)}
          renderLabel={(node) => (
            <>
              <span className="nw-tree__text">{node.label}</span>
              {dirty.has(node.id) && (
                <span
                  role="img"
                  aria-label="저장 안 됨"
                  style={{ width: 8, height: 8, borderRadius: '50%', background: 'currentColor', opacity: 0.7 }}
                />
              )}
              {changes[node.id] && (
                <span style={{ color: 'var(--nw-warning-strong)', fontFamily: 'var(--nw-font-mono)', fontSize: 'var(--nw-text-xs)' }}>
                  {changes[node.id]}
                </span>
              )}
            </>
          )}
          actions={(node, state) =>
            state.hasChildren ? (
              <Button
                size="xs"
                variant="ghost"
                shape="square"
                tabIndex={-1}
                aria-label={`${node.label}에 새 파일`}
                onClick={() => setLog(`새 파일: ${node.id}/`)}
              >
                <Icon name="plus" size={14} />
              </Button>
            ) : null
          }
          contextMenu={(node) => (
            <ContextMenuContent>
              <ContextMenuItem onClick={() => setLog(`열기: ${node.id}`)}>
                <Icon name="external-link" size={16} />
                열기
              </ContextMenuItem>
              <ContextMenuItem onClick={() => setLog(`이름 바꾸기: ${node.id}`)}>
                <Icon name="pencil" size={16} />
                이름 바꾸기
                <ContextMenuShortcut>F2</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem variant="destructive" onClick={() => setLog(`삭제: ${node.id}`)}>
                <Icon name="trash-2" size={16} />
                삭제
              </ContextMenuItem>
            </ContextMenuContent>
          )}
        />
        <p className="ex-caption" aria-live="polite">
          {log || '파일을 Enter나 더블클릭으로 열어 보세요. 행에서 우클릭하거나 Shift+F10으로 메뉴를 엽니다.'}
        </p>
      </div>
    );
  },
};

/** 페이지 트리 — 하위가 있는 노드도 고르고, 펼침은 화살표(→·←, 또는 왼쪽 꺾쇠)로 */
export const Pages: Story = {
  render: () => {
    const pages: TreeNode[] = [
      { id: 'home', label: '홈', icon: <Icon name="house" size={16} /> },
      {
        id: 'guide',
        label: '가이드',
        icon: <Icon name="book-open" size={16} />,
        children: [
          { id: 'guide/start', label: '시작하기', icon: <Icon name="file" size={16} /> },
          { id: 'guide/theme', label: '테마', icon: <Icon name="file" size={16} /> },
        ],
      },
      { id: 'settings', label: '설정', icon: <Icon name="settings" size={16} /> },
    ];
    return (
      <div style={{ width: 260 }}>
        <Tree aria-label="페이지" items={pages} defaultExpanded={['guide']} defaultSelected="guide/theme" />
      </div>
    );
  },
};
