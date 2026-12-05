import './command-palette.css';
import { useId, useMemo, useRef, useState } from 'react';
import { Button, CommandDialog, EmptyState, Icon, KbdGroup, type CommandGroup, type CommandItem, type IconName } from '@neowave/core';
import { relativeTime } from '../shared/time';

type GroupId = 'recent' | 'page' | 'action';

interface Command {
  id: string;
  group: Exclude<GroupId, 'recent'>;
  label: string;
  hint: string;
  icon: IconName;
  /** 검색에만 쓰는 다른 이름 */
  keywords?: string;
  shortcut?: string[];
  /** 실행했을 때 남기는 문장 */
  done: string;
}

const COMMANDS: Command[] = [
  { id: 'dashboard', group: 'page', label: '대시보드', hint: '홈 › 대시보드', icon: 'house', keywords: 'dashboard home', shortcut: ['G', 'D'], done: '대시보드로 이동했습니다' },
  { id: 'projects', group: 'page', label: '프로젝트', hint: '작업 › 프로젝트', icon: 'folder', keywords: 'projects', shortcut: ['G', 'P'], done: '프로젝트로 이동했습니다' },
  { id: 'billing', group: 'page', label: '결제 내역', hint: '설정 › 결제', icon: 'receipt', keywords: 'billing invoice 청구', done: '결제 내역을 열었습니다' },
  { id: 'team', group: 'page', label: '팀 설정', hint: '설정 › 팀', icon: 'users', keywords: 'team members 멤버', done: '팀 설정을 열었습니다' },
  { id: 'help', group: 'page', label: '도움말 센터', hint: '지원 › 도움말', icon: 'circle-help', keywords: 'help docs 문서', done: '도움말 센터를 열었습니다' },
  { id: 'new-project', group: 'action', label: '새 프로젝트 만들기', hint: '빈 프로젝트에서 시작', icon: 'plus', keywords: 'new create project', shortcut: ['N'], done: '‘제목 없는 프로젝트’를 만들었습니다' },
  { id: 'invite', group: 'action', label: '팀원 초대', hint: '이메일로 초대 보내기', icon: 'user-round-plus', keywords: 'invite member', done: '초대 창을 열었습니다' },
  { id: 'export', group: 'action', label: '보고서 내보내기', hint: '이번 달 · CSV', icon: 'download', keywords: 'export csv report', done: '보고서를 내보내기 시작했습니다' },
  { id: 'mute', group: 'action', label: '알림 1시간 끄기', hint: '방해 금지', icon: 'bell', keywords: 'mute notifications dnd', done: '알림을 1시간 동안 껐습니다' },
];

const GROUP_LABEL: Record<GroupId, string> = { recent: '최근', page: '페이지', action: '작업' };

/** 최근 그룹의 항목은 같은 명령을 다시 담으므로 id 앞에 붙여 구분한다 */
const RECENT = 'recent:';

export function CommandPaletteModule() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<{ id: string; at: number }[]>([
    { id: 'billing', at: Date.now() - 12 * 60000 },
  ]);
  const [status, setStatus] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // 검색어가 없으면 최근 실행을 맨 위에, 있으면 페이지·작업에서만 찾는다 (거르기·강조는 core Command)
  const groups = useMemo((): CommandGroup[] => {
    const toItem = (command: Command, recentItem = false): CommandItem => ({
      id: (recentItem ? RECENT : '') + command.id,
      label: command.label,
      description: command.hint,
      icon: <Icon name={recentItem ? 'clock' : command.icon} size={16} />,
      keywords: command.keywords,
      shortcut: command.shortcut,
    });
    const recentCommands = query.trim()
      ? []
      : recent
          .map((entry) => COMMANDS.find((command) => command.id === entry.id))
          .filter((command): command is Command => !!command)
          .slice(0, 3);
    return [
      { id: 'recent', heading: GROUP_LABEL.recent, items: recentCommands.map((command) => toItem(command, true)) },
      { id: 'page', heading: GROUP_LABEL.page, items: COMMANDS.filter((command) => command.group === 'page').map((command) => toItem(command)) },
      { id: 'action', heading: GROUP_LABEL.action, items: COMMANDS.filter((command) => command.group === 'action').map((command) => toItem(command)) },
    ];
  }, [query, recent]);

  const show = () => {
    setQuery('');
    setOpen(true);
  };

  const run = (commandId: string) => {
    const command = COMMANDS.find((item) => item.id === commandId.replace(RECENT, ''));
    if (!command) return;
    setRecent((list) => [{ id: command.id, at: Date.now() }, ...list.filter((entry) => entry.id !== command.id)].slice(0, 5));
    setStatus(`${command.done}.`);
  };

  return (
    <div
      className="command-palette"
      // 모듈 안에 포커스가 있을 때만 Ctrl K를 받는다 — 갤러리 전체 검색(Ctrl K)에는 닿지 않게 멈춘다
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          event.stopPropagation();
          if (open) setOpen(false);
          else show();
        }
      }}
    >
      <button type="button" className="command-palette-trigger" onClick={show} aria-haspopup="dialog">
        <Icon name="search" size={16} />
        <span className="command-palette-trigger-text">페이지나 작업 찾기…</span>
        <KbdGroup keys={['Ctrl', 'K']} size="xs" />
      </button>
      <p className="module-small">버튼에 포커스가 있을 때 Ctrl K로도 열 수 있습니다.</p>

      <section className="module-stack" aria-labelledby={`${id}-recent`}>
        <h3 id={`${id}-recent`} className="command-palette-heading">
          최근 실행
        </h3>
        {recent.length ? (
          <ol className="command-palette-recent">
            {recent.slice(0, 3).map((entry) => {
              const command = COMMANDS.find((item) => item.id === entry.id);
              if (!command) return null;
              return (
                <li key={`${entry.id}-${entry.at}`} className="command-palette-recent-item">
                  <Icon name={command.icon} size={14} />
                  <span>{command.label}</span>
                  <span className="module-small">{relativeTime(entry.at)}</span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="module-small">아직 실행한 명령이 없습니다.</p>
        )}
      </section>
      <p className="module-small command-palette-status" role="status">
        {status}
      </p>

      <CommandDialog
        open={open}
        onClose={() => setOpen(false)}
        label="명령 찾기"
        query={query}
        onQueryChange={setQuery}
        inputRef={inputRef}
        placeholder="명령 또는 페이지 검색"
        inputLabel="명령 검색"
        listLabel="검색 결과"
        groups={groups}
        onSelect={run}
        empty={(text) => (
          <EmptyState
            size="sm"
            className="command-palette-empty"
            icon={<Icon name="search" size={18} />}
            title={`‘${text}’에 맞는 결과가 없습니다`}
            description="다른 검색어를 쓰거나 도움말 센터에서 찾아보세요."
            actions={
              <Button
                size="xs"
                variant="surface"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
              >
                검색어 지우기
              </Button>
            }
          />
        )}
      />
    </div>
  );
}
