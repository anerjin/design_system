import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Command, CommandDialog, CommandTrigger, type CommandGroup } from './Command';
import { Button } from './Button';
import { Icon } from './Icon';
import { KbdGroup } from './Kbd';

const GROUPS: CommandGroup[] = [
  {
    id: 'pages',
    heading: '페이지',
    items: [
      { id: 'dashboard', label: '대시보드', description: '홈 › 대시보드', icon: <Icon name="house" size={16} />, keywords: 'dashboard home', shortcut: ['G', 'D'] },
      { id: 'projects', label: '프로젝트', description: '작업 › 프로젝트', icon: <Icon name="folder" size={16} />, keywords: 'projects', shortcut: ['G', 'P'] },
      { id: 'billing', label: '결제 내역', description: '설정 › 결제', icon: <Icon name="receipt" size={16} />, keywords: 'billing invoice 청구' },
      { id: 'team', label: '팀 설정', description: '설정 › 팀', icon: <Icon name="users" size={16} />, keywords: 'team members 멤버' },
    ],
  },
  {
    id: 'actions',
    heading: '작업',
    items: [
      { id: 'new', label: '새 프로젝트 만들기', description: '빈 프로젝트에서 시작', icon: <Icon name="plus" size={16} />, keywords: 'new create', shortcut: ['N'] },
      { id: 'invite', label: '팀원 초대', description: '이메일로 초대 보내기', icon: <Icon name="user-round-plus" size={16} />, keywords: 'invite member' },
      { id: 'export', label: '보고서 내보내기', description: '관리자만', icon: <Icon name="download" size={16} />, keywords: 'export csv', disabled: true },
      { id: 'mute', label: '알림 1시간 끄기', description: '방해 금지', icon: <Icon name="bell" size={16} />, keywords: 'mute dnd' },
    ],
  },
];

const meta: Meta<typeof Command> = {
  title: 'Navigation/Command',
  component: Command,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '검색 입력과 결과 목록으로 된 명령 팔레트. 포커스는 입력에 둔 채 ↑↓ Home End로 고르고 Enter로 실행합니다. 끝에서 처음으로 돌아가고, 고를 수 없는 항목은 건너뜁니다. 내장 거르기는 이름·설명·keywords의 부분 일치이고, 이름에서 맞은 글자를 강조합니다. CommandDialog는 Modal 안에 띄웁니다.',
      cssClass: 'nw-command',
      props: [
        { name: 'groups', type: 'CommandGroup[]', description: '{ id, heading?, items: { id, label, description?, icon?, shortcut?, keywords?, disabled? }[] }' },
        { name: 'onSelect', type: '(id, item) => void', description: 'Enter·클릭으로 고를 때' },
        { name: 'query / defaultQuery', type: 'string', description: '검색어 (제어 / 비제어)' },
        { name: 'onQueryChange', type: '(query) => void' },
        { name: 'filter', type: 'boolean', defaultValue: 'true', description: 'false면 groups를 그대로 그린다(직접 거를 때)' },
        { name: 'empty', type: 'ReactNode | (query) => ReactNode', description: '맞는 항목이 없을 때' },
        { name: 'footer', type: 'ReactNode', description: '아래 키 안내 등' },
        { name: 'CommandDialog open / onClose', type: 'boolean / () => void', description: 'Modal이 Escape·포커스를 맡는다' },
        { name: 'CommandItem.detail', type: 'ReactNode', description: '이름 뒤 같은 줄의 흐린 글 — 파일의 폴더 · 현재 위치' },
        { name: 'loading / loadingLabel', type: "boolean / ReactNode", defaultValue: "false / '찾는 중…'", description: '서버 검색 중 — 입력 아이콘이 돌고 aria-busy' },
        {
          name: 'CommandTrigger',
          type: "children · shortcut(['Ctrl','K'] | null) · icon · size('sm' | 'md')",
          description: '검색칸처럼 보이는 버튼 — CommandDialog를 연다. 단축키는 aria-keyshortcuts로',
        },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 페이지 안에 바로 둔 팔레트 */
export const Default: Story = {
  render: function DefaultStory() {
    const [picked, setPicked] = useState('');
    return (
      <div className="ex-stack ex-gap-4" style={{ maxWidth: 480 }}>
        <Command groups={GROUPS} placeholder="명령 또는 페이지 검색" onSelect={(id) => setPicked(id)} />
        <p className="ex-note">고른 항목: {picked || '없음'}</p>
      </div>
    );
  },
};

/** 대화상자로 띄운다. Ctrl K로도 열린다 */
export const Dialog: Story = {
  render: function DialogStory() {
    const [open, setOpen] = useState(false);
    const [picked, setPicked] = useState('');
    useEffect(() => {
      const onKey = (event: KeyboardEvent) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          setOpen((value) => !value);
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, []);
    return (
      <div className="ex-stack ex-gap-4">
        <div className="ex-row">
          <Button variant="outline" onClick={() => setOpen(true)} aria-haspopup="dialog">
            <Icon name="search" size={16} /> 명령 찾기 <KbdGroup keys={['Ctrl', 'K']} size="xs" />
          </Button>
        </div>
        <p className="ex-note">고른 항목: {picked || '없음'}</p>
        <CommandDialog
          open={open}
          onClose={() => setOpen(false)}
          label="명령 찾기"
          placeholder="명령 또는 페이지 검색"
          groups={GROUPS}
          onSelect={(id) => setPicked(id)}
        />
      </div>
    );
  },
};

/** filter={false}: 직접 거른다. 여기서는 앞글자 일치만, 맞은 글자는 content로 그린다 */
export const CustomFilter: Story = {
  render: function CustomFilterStory() {
    const [query, setQuery] = useState('');
    const q = query.trim().toLowerCase();
    const files = ['index.ts', 'Command.tsx', 'command.css', 'Modal.tsx', 'README.md'];
    const items = files
      .filter((file) => file.toLowerCase().startsWith(q))
      .map((file) => ({
        id: file,
        label: file,
        content: (
          <>
            <mark className="nw-command__match">{file.slice(0, q.length)}</mark>
            {file.slice(q.length)}
          </>
        ),
        icon: <Icon name="file" size={16} />,
      }));
    return (
      <div style={{ maxWidth: 480 }}>
        <Command
          filter={false}
          query={query}
          onQueryChange={setQuery}
          placeholder="파일 이름 앞글자로 찾기"
          groups={[{ id: 'files', heading: '파일', items }]}
          empty={(text) => `‘${text}’(으)로 시작하는 파일이 없습니다`}
        />
      </div>
    );
  },
};

/** 맞는 항목이 없을 때 */
export const Empty: Story = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <Command groups={GROUPS} defaultQuery="없는 명령" />
    </div>
  ),
};

const FILES = ['src/react/Button.tsx', 'src/react/Command.tsx', 'src/styles/components/command.css', 'apps/gallery/src/App.tsx', 'README.md'];

/** `CommandItem.detail` — 파일 이름 뒤 같은 줄에 흐린 폴더(빠르게 열기) */
export const Detail: Story = {
  render: () => (
    <div style={{ maxWidth: 520 }}>
      <Command
        placeholder="파일 이름으로 찾기"
        groups={[
          {
            id: 'files',
            heading: '최근 연 파일',
            items: FILES.map((path) => {
              const at = path.lastIndexOf('/');
              return {
                id: path,
                label: path.slice(at + 1),
                detail: at > 0 ? path.slice(0, at) : undefined,
                icon: <Icon name="file" size={16} />,
                trailing: path.endsWith('Command.tsx') ? '열려 있음' : undefined,
              };
            }),
          },
        ]}
      />
    </div>
  ),
};

const PEOPLE = ['김하늘', '김도윤', '이서연', '박지호', '최유나', '정민준'];

/** `loading` — 서버에서 찾는 동안. 결과가 오기 전엔 '찾는 중…', 온 뒤엔 결과를 둔 채 아이콘만 돈다 */
export const Loading: Story = {
  render: function LoadingStory() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
      const needle = query.trim();
      if (!needle) {
        setResults([]);
        setLoading(false);
        return undefined;
      }
      setLoading(true);
      const timer = window.setTimeout(() => {
        setResults(PEOPLE.filter((name) => name.includes(needle)));
        setLoading(false);
      }, 700);
      return () => window.clearTimeout(timer);
    }, [query]);
    return (
      <div style={{ maxWidth: 480 }}>
        <Command
          placeholder="이름으로 사람 찾기 (예: 김)"
          filter={false}
          query={query}
          onQueryChange={setQuery}
          loading={loading}
          empty={query.trim() ? '맞는 사람이 없습니다' : '이름을 입력하세요'}
          groups={[{ id: 'people', items: results.map((name) => ({ id: name, label: name, icon: <Icon name="user-round" size={16} /> })) }]}
        />
      </div>
    );
  },
};

/** `CommandTrigger` — 검색칸처럼 보이는 버튼이 팔레트를 연다 */
export const Trigger: Story = {
  render: function TriggerStory() {
    const [open, setOpen] = useState(false);
    const [picked, setPicked] = useState('');
    return (
      <div className="ex-stack ex-gap-3" style={{ maxWidth: 360 }}>
        <CommandTrigger onClick={() => setOpen(true)} aria-expanded={open}>
          페이지나 작업 찾기…
        </CommandTrigger>
        <CommandTrigger size="sm" shortcut={['⌘', 'K']} onClick={() => setOpen(true)}>
          빠르게 이동
        </CommandTrigger>
        <p className="ex-note">고른 항목: {picked || '없음'}</p>
        <CommandDialog open={open} onClose={() => setOpen(false)} groups={GROUPS} onSelect={(id) => setPicked(id)} />
      </div>
    );
  },
};

