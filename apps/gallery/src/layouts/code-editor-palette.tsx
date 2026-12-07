import { useEffect, useMemo, useState } from 'react';
import { CommandDialog, HighlightText, Icon, Kbd, KbdGroup, type CommandItem } from '@neowave/core';
import { basename, dirname, fuzzyMatch } from './code-editor-model';
import { FileIcon } from './code-editor-parts';

export interface PaletteCommand {
  id: string;
  label: string;
  category: string;
  keys?: string[];
  run: () => void;
  disabled?: boolean;
}

type Target =
  | { type: 'file'; path: string }
  | { type: 'command'; command: PaletteCommand }
  | { type: 'line'; line: number; col: number };

interface Group {
  id: string;
  heading: string;
  items: CommandItem[];
}

/**
 * Quick open (Ctrl+P) and the command palette (Ctrl+Shift+P, F1) in one core CommandDialog, like VS Code:
 * the query prefix picks the mode — none: files (fuzzy), `>`: commands, `:`: go to line.
 * Filtering is ours (fuzzy + prefix modes), so Command runs with filter={false} and draws the matched
 * characters through `content`.
 */
export function CommandPalette({
  open,
  initialQuery,
  files,
  recent,
  commands,
  activePath,
  lineCount,
  onOpenFile,
  onGoToLine,
  onClose,
}: {
  open: boolean;
  initialQuery: string;
  files: string[];
  recent: string[];
  commands: PaletteCommand[];
  activePath: string | null;
  lineCount: number;
  onOpenFile: (path: string) => void;
  onGoToLine: (line: number, col: number) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  // highlighted item id; null = the first one (and back to it whenever the query changes)
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setActive(null);
  }, [open, initialQuery]);

  const changeQuery = (next: string) => {
    setQuery(next);
    setActive(null);
  };

  const mode = query.startsWith('>') ? 'commands' : query.startsWith(':') ? 'line' : 'files';
  const needle = mode === 'files' ? query.trim() : query.slice(1).trim();

  // groups to draw, what each item id runs, and a hint shown instead of results
  const { groups, targets, hint } = useMemo(() => {
    const groups: Group[] = [];
    const targets = new Map<string, Target>();
    const add = (group: string, item: CommandItem, target: Target) => {
      targets.set(item.id, target);
      const last = groups[groups.length - 1];
      if (last && last.id === group) last.items.push(item);
      else groups.push({ id: group, heading: group, items: [item] });
    };
    const addFile = (group: string, path: string, indices: number[]) => {
      const name = basename(path);
      add(
        group,
        {
          id: `file:${path}`,
          label: path,
          icon: <FileIcon path={path} />,
          content: (
            <>
              <span className="code-editor-palette-name">
                <HighlightText variant="underline" text={name} indices={indices.map((index) => index - (path.length - name.length))} />
              </span>
              <span className="code-editor-palette-detail">
                <HighlightText variant="underline" text={dirname(path)} indices={indices} />
              </span>
            </>
          ),
          trailing: path === activePath ? '열려 있음' : undefined,
        },
        { type: 'file', path },
      );
    };

    if (mode === 'line') {
      if (!activePath) return { groups, targets, hint: '줄로 이동하려면 먼저 파일을 여세요.' };
      const found = /^(\d+)(?:[:,](\d+))?$/.exec(needle);
      if (!found) return { groups, targets, hint: `줄 번호를 입력하세요 (1–${lineCount}). 열은 :줄:열` };
      const line = Math.min(Math.max(1, Number(found[1])), lineCount);
      const col = Math.max(1, Number(found[2] ?? 1));
      const text = `${line}번째 줄${col > 1 ? `, ${col}번째 열` : ''}로 이동`;
      add(
        '줄 이동',
        {
          id: 'line',
          label: text,
          icon: <Icon name="arrow-right" size={16} />,
          content: (
            <>
              <span className="code-editor-palette-name">{text}</span>
              <span className="code-editor-palette-detail">{activePath}</span>
            </>
          ),
        },
        { type: 'line', line, col },
      );
    } else if (mode === 'commands') {
      const scored = commands
        .map((command) => ({ command, match: fuzzyMatch(needle, `${command.category}: ${command.label}`) }))
        .filter((entry): entry is { command: PaletteCommand; match: NonNullable<typeof entry.match> } => entry.match !== null);
      if (needle) scored.sort((a, b) => b.match.score - a.match.score);
      scored.forEach(({ command, match }) => {
        const text = `${command.category}: ${command.label}`;
        add(
          '명령',
          {
            id: `command:${command.id}`,
            label: text,
            content: <HighlightText variant="underline" text={text} indices={match.indices} />,
            shortcut: command.keys,
            disabled: command.disabled,
          },
          { type: 'command', command },
        );
      });
    } else if (!needle) {
      const recents = recent.filter((path) => files.includes(path));
      recents.forEach((path) => addFile('최근 연 파일', path, []));
      files
        .filter((path) => !recents.includes(path))
        .sort()
        .forEach((path) => addFile('파일', path, []));
    } else {
      files
        .map((path) => ({ path, match: fuzzyMatch(needle, path) }))
        .filter((entry): entry is { path: string; match: NonNullable<typeof entry.match> } => entry.match !== null)
        .sort((a, b) => b.match.score - a.match.score)
        .slice(0, 50)
        .forEach(({ path, match }) => addFile('파일', path, match.indices));
    }
    return { groups, targets, hint: null as string | null };
  }, [mode, needle, commands, files, recent, activePath, lineCount]);

  const selectable = groups.flatMap((group) => group.items).filter((item) => !item.disabled);
  const current = selectable.find((item) => item.id === active) ?? selectable[0];

  const placeholder =
    mode === 'commands' ? '명령 이름' : mode === 'line' ? `줄 번호 (1–${lineCount || 1})` : '파일 이름으로 찾기 · > 명령 · : 줄 이동';

  return (
    <CommandDialog
      open={open}
      onClose={onClose}
      label={mode === 'commands' ? '명령 팔레트' : mode === 'line' ? '줄로 이동' : '파일 빠르게 열기'}
      size="md"
      boxClassName="code-editor-palette-box"
      filter={false}
      query={query}
      onQueryChange={changeQuery}
      active={active}
      onActiveChange={setActive}
      icon={<Icon name={mode === 'commands' ? 'command' : mode === 'line' ? 'hash' : 'search'} size={16} />}
      placeholder={placeholder}
      groups={groups}
      empty={hint ?? `‘${needle}’과(와) 일치하는 ${mode === 'commands' ? '명령' : '파일'}이 없습니다.`}
      onInputKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p') {
          // the shortcuts switch modes instead of printing the page
          event.preventDefault();
          if (event.shiftKey) changeQuery(query.startsWith('>') ? query : `>${query}`);
          else if (mode !== 'files') changeQuery('');
          else if (selectable.length) {
            const at = current ? selectable.indexOf(current) : -1;
            setActive(selectable[at >= selectable.length - 1 ? 0 : at + 1].id);
          }
        }
      }}
      onSelect={(id) => {
        // CommandDialog has already asked to close (focus returns) before this runs
        const target = targets.get(id);
        if (!target) return;
        if (target.type === 'file') onOpenFile(target.path);
        else if (target.type === 'line') onGoToLine(target.line, target.col);
        // commands may open another dialog: let the Modal finish closing first
        else requestAnimationFrame(() => target.command.run());
      }}
      footer={
        <>
          <span>
            <KbdGroup keys={['↑', '↓']} size="xs" separator="" /> 이동
          </span>
          <span>
            <Kbd size="xs">Enter</Kbd> {mode === 'commands' ? '실행' : '열기'}
          </span>
          <span>
            <Kbd size="xs">&gt;</Kbd> 명령
          </span>
          <span>
            <Kbd size="xs">:</Kbd> 줄 이동
          </span>
          <span>
            <Kbd size="xs">Esc</Kbd> 닫기
          </span>
        </>
      }
    />
  );
}
