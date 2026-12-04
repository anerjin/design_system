import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AutoHeight, Highlight, Icon, Input, Kbd, KbdGroup, Modal } from '@neowave/core';
import { basename, dirname, fuzzyMatch } from './code-editor-model';
import { FileIcon, MatchText } from './code-editor-parts';

export interface PaletteCommand {
  id: string;
  label: string;
  category: string;
  keys?: string[];
  run: () => void;
  disabled?: boolean;
}

type Item =
  | { type: 'file'; id: string; path: string; indices: number[]; group: string }
  | { type: 'command'; id: string; command: PaletteCommand; indices: number[]; group: string }
  | { type: 'line'; id: string; line: number; col: number; group: string }
  | { type: 'hint'; id: string; text: string; group: string };

/**
 * Quick open (Ctrl+P) and the command palette (Ctrl+Shift+P, F1) in one Modal, like VS Code:
 * the query prefix picks the mode — none: files (fuzzy), `>`: commands, `:`: go to line.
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
  const baseId = useId();
  const listId = `${baseId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setActive(0);
  }, [open, initialQuery]);

  const mode = query.startsWith('>') ? 'commands' : query.startsWith(':') ? 'line' : 'files';
  const needle = mode === 'files' ? query.trim() : query.slice(1).trim();

  const items = useMemo((): Item[] => {
    if (mode === 'line') {
      if (!activePath) return [{ type: 'hint', id: 'no-file', text: '줄로 이동하려면 먼저 파일을 여세요.', group: '줄 이동' }];
      const found = /^(\d+)(?:[:,](\d+))?$/.exec(needle);
      if (!found) return [{ type: 'hint', id: 'line-hint', text: `줄 번호를 입력하세요 (1–${lineCount}). 열은 :줄:열`, group: '줄 이동' }];
      const line = Math.min(Math.max(1, Number(found[1])), lineCount);
      const col = Math.max(1, Number(found[2] ?? 1));
      return [{ type: 'line', id: 'line', line, col, group: '줄 이동' }];
    }
    if (mode === 'commands') {
      const scored = commands
        .map((command) => ({ command, match: fuzzyMatch(needle, `${command.category}: ${command.label}`) }))
        .filter((entry): entry is { command: PaletteCommand; match: NonNullable<typeof entry.match> } => entry.match !== null);
      if (needle) scored.sort((a, b) => b.match.score - a.match.score);
      return scored.map(({ command, match }) => ({ type: 'command', id: command.id, command, indices: match.indices, group: '명령' }));
    }
    if (!needle) {
      const recents = recent.filter((path) => files.includes(path));
      const rest = files.filter((path) => !recents.includes(path)).sort();
      return [
        ...recents.map((path): Item => ({ type: 'file', id: path, path, indices: [], group: '최근 연 파일' })),
        ...rest.map((path): Item => ({ type: 'file', id: path, path, indices: [], group: '파일' })),
      ];
    }
    return files
      .map((path) => ({ path, match: fuzzyMatch(needle, path) }))
      .filter((entry): entry is { path: string; match: NonNullable<typeof entry.match> } => entry.match !== null)
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 50)
      .map(({ path, match }) => ({ type: 'file', id: path, path, indices: match.indices, group: '파일' }));
  }, [mode, needle, commands, files, recent, activePath, lineCount]);

  const selectable = items.filter((item) => item.type !== 'hint' && !(item.type === 'command' && item.command.disabled));
  const current = selectable[Math.min(active, selectable.length - 1)];
  const optionId = (item: Item) => `${baseId}-${item.type}-${item.id}`;

  useEffect(() => {
    if (!open || !current) return;
    document.getElementById(optionId(current))?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, current?.id]);

  const run = (item: Item | undefined) => {
    if (!item) return;
    if (item.type === 'file') {
      onClose();
      onOpenFile(item.path);
    } else if (item.type === 'command') {
      if (item.command.disabled) return;
      onClose();
      // let the Modal close first (focus returns), then run — commands may open another dialog
      requestAnimationFrame(() => item.command.run());
    } else if (item.type === 'line') {
      onClose();
      onGoToLine(item.line, item.col);
    }
  };

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const mod = event.ctrlKey || event.metaKey;
    const last = selectable.length - 1;
    const at = Math.min(active, last);
    if (mod && event.key.toLowerCase() === 'p') {
      // the shortcuts switch modes instead of printing the page
      event.preventDefault();
      if (event.shiftKey) setQuery((value) => (value.startsWith('>') ? value : `>${value}`));
      else if (mode !== 'files') setQuery('');
      else setActive(at >= last ? 0 : at + 1);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!selectable.length) return;
      event.preventDefault();
      setActive(event.key === 'ArrowDown' ? (at >= last ? 0 : at + 1) : at <= 0 ? last : at - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(current);
    }
  };

  const groups: { name: string; items: Item[] }[] = [];
  items.forEach((item) => {
    const group = groups[groups.length - 1];
    if (group && group.name === item.group) group.items.push(item);
    else groups.push({ name: item.group, items: [item] });
  });

  const placeholder =
    mode === 'commands' ? '명령 이름' : mode === 'line' ? `줄 번호 (1–${lineCount || 1})` : '파일 이름으로 찾기 · > 명령 · : 줄 이동';

  return (
    <Modal
      open={open}
      onClose={onClose}
      header={false}
      placement="top"
      size="md"
      aria-label={mode === 'commands' ? '명령 팔레트' : mode === 'line' ? '줄로 이동' : '파일 빠르게 열기'}
      boxClassName="code-editor-palette-box"
      onOpen={() => requestAnimationFrame(() => inputRef.current?.focus())}
    >
      <Input
        ref={inputRef}
        size="md"
        leftIcon={<Icon name={mode === 'commands' ? 'command' : mode === 'line' ? 'hash' : 'search'} size={16} />}
        placeholder={placeholder}
        aria-label={placeholder}
        role="combobox"
        aria-expanded={selectable.length > 0}
        aria-controls={listId}
        aria-activedescendant={current ? optionId(current) : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKey}
      />
      <AutoHeight>
        {items.length ? (
          <Highlight mode="active" id={listId} role="listbox" aria-label="결과" className="code-editor-palette-list">
            {groups.map((group, groupIndex) => (
              <div key={group.name} role="group" aria-labelledby={`${baseId}-group-${groupIndex}`} className="code-editor-palette-group">
                <div id={`${baseId}-group-${groupIndex}`} className="code-editor-palette-label">
                  {group.name}
                </div>
                {group.items.map((item) => {
                  if (item.type === 'hint') {
                    return (
                      <p key={item.id} className="code-editor-palette-hint" role="status">
                        {item.text}
                      </p>
                    );
                  }
                  const index = selectable.indexOf(item);
                  const selected = item === current;
                  const disabled = item.type === 'command' && item.command.disabled;
                  return (
                    <div
                      key={item.id}
                      id={optionId(item)}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={disabled || undefined}
                      className="code-editor-palette-option"
                      onPointerMove={() => index >= 0 && index !== active && setActive(index)}
                      onClick={() => run(item)}
                    >
                      {item.type === 'file' && (
                        <>
                          <FileIcon path={item.path} />
                          <span className="code-editor-palette-text">
                            <span className="code-editor-palette-name">
                              <MatchText text={basename(item.path)} indices={item.indices} offset={item.path.length - basename(item.path).length} />
                            </span>
                            <span className="code-editor-palette-detail">
                              <MatchText text={dirname(item.path)} indices={item.indices} />
                            </span>
                          </span>
                          {item.path === activePath && <span className="code-editor-palette-tag">열려 있음</span>}
                        </>
                      )}
                      {item.type === 'command' && (
                        <>
                          <span className="code-editor-palette-text">
                            <span className="code-editor-palette-name">
                              <MatchText text={`${item.command.category}: ${item.command.label}`} indices={item.indices} />
                            </span>
                          </span>
                          {item.command.keys && <KbdGroup keys={item.command.keys} size="xs" />}
                        </>
                      )}
                      {item.type === 'line' && (
                        <>
                          <Icon name="arrow-right" size={16} />
                          <span className="code-editor-palette-text">
                            <span className="code-editor-palette-name">
                              {item.line}번째 줄{item.col > 1 ? `, ${item.col}번째 열` : ''}로 이동
                            </span>
                            <span className="code-editor-palette-detail">{activePath}</span>
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </Highlight>
        ) : (
          <p className="code-editor-palette-hint" role="status">
            ‘{needle}’과(와) 일치하는 {mode === 'commands' ? '명령' : '파일'}이 없습니다.
          </p>
        )}
      </AutoHeight>
      <div className="code-editor-palette-keys" aria-hidden="true">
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
      </div>
    </Modal>
  );
}
