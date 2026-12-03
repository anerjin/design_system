import './command-palette.css';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AutoHeight, Button, Highlight, Icon, Input, Kbd, KbdGroup, Modal, type IconName } from '@neowave/core';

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

/** 검색어와 맞는 부분을 굵게 */
function Match({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="command-palette-match">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

const minutesAgo = (time: number) => {
  const minutes = Math.round((Date.now() - time) / 60000);
  return minutes < 1 ? '방금 전' : `${minutes}분 전`;
};

export function CommandPaletteModule() {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<{ id: string; at: number }[]>([
    { id: 'billing', at: Date.now() - 12 * 60000 },
  ]);
  const [status, setStatus] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // 검색어가 없으면 최근 실행을 맨 위에, 있으면 페이지·작업에서만 찾는다
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (command: Command) =>
      !q || `${command.label} ${command.hint} ${command.keywords ?? ''}`.toLowerCase().includes(q);
    const recentCommands = q
      ? []
      : recent
          .map((entry) => COMMANDS.find((command) => command.id === entry.id))
          .filter((command): command is Command => !!command)
          .slice(0, 3);
    const list: { id: GroupId; items: Command[] }[] = [
      { id: 'recent', items: recentCommands },
      { id: 'page', items: COMMANDS.filter((command) => command.group === 'page' && matches(command)) },
      { id: 'action', items: COMMANDS.filter((command) => command.group === 'action' && matches(command)) },
    ];
    return list.filter((group) => group.items.length > 0);
  }, [query, recent]);
  const flat = groups.flatMap((group) => group.items.map((command) => ({ command, group: group.id })));
  const current = flat[Math.min(active, flat.length - 1)];
  const optionId = (group: GroupId, command: Command) => `${id}-${group}-${command.id}`;

  // 하이라이트가 화면 밖으로 나가지 않게
  useEffect(() => {
    if (!open || !current) return;
    document.getElementById(optionId(current.group, current.command))?.scrollIntoView({ block: 'nearest' });
  }, [open, current?.group, current?.command.id]);

  const show = () => {
    setQuery('');
    setActive(0);
    setOpen(true);
  };

  const run = (command: Command) => {
    setOpen(false);
    setRecent((list) => [{ id: command.id, at: Date.now() }, ...list.filter((entry) => entry.id !== command.id)].slice(0, 5));
    setStatus(`${command.done}.`);
  };

  // 입력에 포커스를 둔 채 화살표로 고르고 Enter로 실행한다 (aria-activedescendant)
  const onListKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!flat.length) return;
    const last = flat.length - 1;
    const at = Math.min(active, last);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(event.key === 'ArrowDown' ? (at >= last ? 0 : at + 1) : at <= 0 ? last : at - 1);
    } else if (event.key === 'Enter' && current) {
      event.preventDefault();
      run(current.command);
    }
  };

  let index = -1;
  const renderOption = (group: GroupId, command: Command): ReactNode => {
    index += 1;
    const position = index;
    const selected = position === Math.min(active, flat.length - 1);
    return (
      <div
        key={`${group}-${command.id}`}
        id={optionId(group, command)}
        role="option"
        aria-selected={selected}
        className="command-palette-option"
        onPointerMove={() => position !== active && setActive(position)}
        onClick={() => run(command)}
      >
        <Icon name={group === 'recent' ? 'clock' : command.icon} size={16} className="command-palette-option-icon" />
        <span className="command-palette-option-text">
          <span className="command-palette-option-label">
            <Match text={command.label} query={query.trim()} />
          </span>
          <span className="command-palette-option-hint">{command.hint}</span>
        </span>
        {command.shortcut && <KbdGroup keys={command.shortcut} size="xs" separator="" />}
      </div>
    );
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
                  <span className="module-small">{minutesAgo(entry.at)}</span>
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

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        header={false}
        placement="top"
        size="sm"
        aria-label="명령 찾기"
        boxClassName="command-palette-box"
        onOpen={() => requestAnimationFrame(() => inputRef.current?.focus())}
      >
        <div className="command-palette-search">
          <Input
            ref={inputRef}
            leftIcon={<Icon name="search" size={16} />}
            placeholder="명령 또는 페이지 검색"
            aria-label="명령 검색"
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls={listId}
            aria-activedescendant={current ? optionId(current.group, current.command) : undefined}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onListKey}
          />
        </div>
        <AutoHeight>
          {flat.length ? (
            <Highlight
              mode="active"
              id={listId}
              role="listbox"
              aria-label="검색 결과"
              className="command-palette-list"
            >
              {groups.map((group) => (
                <div key={group.id} role="group" aria-labelledby={`${id}-${group.id}`} className="command-palette-group">
                  <div id={`${id}-${group.id}`} className="command-palette-group-label">
                    {GROUP_LABEL[group.id]}
                  </div>
                  {group.items.map((command) => renderOption(group.id, command))}
                </div>
              ))}
            </Highlight>
          ) : (
            <div className="command-palette-empty" role="status">
              <Icon name="search" size={24} />
              <strong>‘{query.trim()}’에 맞는 결과가 없습니다</strong>
              <span className="module-small">다른 검색어를 쓰거나 도움말 센터에서 찾아보세요.</span>
              <Button size="xs" variant="surface" onClick={() => setQuery('')}>
                검색어 지우기
              </Button>
            </div>
          )}
        </AutoHeight>
        <div className="command-palette-keys" aria-hidden="true">
          <span>
            <KbdGroup keys={['↑', '↓']} size="xs" separator="" /> 이동
          </span>
          <span>
            <Kbd size="xs">Enter</Kbd> 실행
          </span>
          <span>
            <Kbd size="xs">Esc</Kbd> 닫기
          </span>
        </div>
      </Modal>
    </div>
  );
}
