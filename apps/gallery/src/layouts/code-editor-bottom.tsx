import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { EmptyState, Badge, Button, Icon, Input, Tabs, Tooltip, type IconName } from '@neowave/core';
import { basename, dirname, severityOrder, type Problem, type ProblemSeverity } from './code-editor-model';
import { FileIcon } from './code-editor-parts';
import type { Terminal } from './code-editor-terminal';

export type PanelTab = 'problems' | 'output' | 'terminal';

export interface OutputLine {
  id: number;
  at: number;
  level: 'info' | 'success' | 'error';
  text: string;
}

const SEVERITY_ICON: Record<ProblemSeverity, IconName> = { error: 'circle-x', warning: 'triangle-alert', info: 'info' };
const SEVERITY_LABEL: Record<ProblemSeverity, string> = { error: '오류', warning: '경고', info: '정보' };

export function BottomPanel({
  tab,
  onTab,
  problems,
  onRevealProblem,
  output,
  onClearOutput,
  terminal,
  terminalInput,
  onClose,
}: {
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  problems: Problem[];
  onRevealProblem: (problem: Problem) => void;
  output: OutputLine[];
  onClearOutput: () => void;
  terminal: Terminal;
  terminalInput: RefObject<HTMLInputElement>;
  onClose: () => void;
}) {
  const counts = useMemo(() => {
    const result: Record<ProblemSeverity, number> = { error: 0, warning: 0, info: 0 };
    problems.forEach((problem) => (result[problem.severity] += 1));
    return result;
  }, [problems]);

  return (
    <section className="code-editor-panel" aria-label="하단 패널">
      <Tabs
        size="sm"
        variant="border"
        className="code-editor-panel-tabs"
        navClassName="code-editor-panel-nav"
        contentClassName="code-editor-panel-body"
        activeKey={tab}
        onChange={(key) => onTab(key as PanelTab)}
        items={[
          {
            key: 'problems',
            label: '문제',
            badge: problems.length ? (
              <Badge size="xs" variant="soft" color={counts.error ? 'error' : undefined}>
                {problems.length}
              </Badge>
            ) : undefined,
            content: <ProblemsList problems={problems} onReveal={onRevealProblem} />,
          },
          { key: 'output', label: '출력', content: <OutputList lines={output} /> },
          {
            key: 'terminal',
            label: '터미널',
            badge: terminal.task ? (
              <>
                <span className="code-editor-panel-live" aria-hidden="true" />
                <span className="nw-sr-only">, 실행 중</span>
              </>
            ) : undefined,
            content: <TerminalView terminal={terminal} inputRef={terminalInput} />,
          },
        ]}
      />
      <span className="code-editor-panel-actions">
        {tab === 'terminal' && terminal.task && (
          <Tooltip content="작업 멈추기 (Ctrl+C)" placement="top">
            <Button size="xs" variant="ghost" shape="square" aria-label="실행 중인 작업 멈추기" onClick={terminal.interrupt}>
              <Icon name="square" size={12} />
            </Button>
          </Tooltip>
        )}
        {(tab === 'terminal' || tab === 'output') && (
          <Tooltip content="지우기" placement="top">
            <Button
              size="xs"
              variant="ghost"
              shape="square"
              aria-label={tab === 'terminal' ? '터미널 지우기' : '출력 지우기'}
              onClick={tab === 'terminal' ? terminal.clear : onClearOutput}
            >
              <Icon name="trash-2" size={14} />
            </Button>
          </Tooltip>
        )}
        <Tooltip content="패널 닫기 (Ctrl+J)" placement="top">
          <Button size="xs" variant="ghost" shape="square" aria-label="패널 닫기" onClick={onClose}>
            <Icon name="x" size={14} />
          </Button>
        </Tooltip>
      </span>
    </section>
  );
}

function ProblemsList({ problems, onReveal }: { problems: Problem[]; onReveal: (problem: Problem) => void }) {
  const groups = useMemo(() => {
    const map = new Map<string, Problem[]>();
    [...problems]
      .sort((a, b) => a.path.localeCompare(b.path) || severityOrder[a.severity] - severityOrder[b.severity] || a.from - b.from)
      .forEach((problem) => map.set(problem.path, [...(map.get(problem.path) ?? []), problem]));
    return [...map.entries()];
  }, [problems]);

  if (!problems.length) {
    return (
      <EmptyState
        size="sm"
        align="start"
        color="success"
        className="code-editor-panel-empty"
        icon={<Icon name="circle-check" />}
        description="작업 영역에서 문제가 발견되지 않았습니다."
      />
    );
  }
  return (
    <ul className="code-editor-problems" aria-label="문제 목록">
      {groups.map(([path, items]) => (
        <li key={path}>
          <p className="code-editor-problem-file">
            <FileIcon path={path} size={14} />
            <span className="code-editor-result-name">{basename(path)}</span>
            <span className="code-editor-result-dir">{dirname(path)}</span>
            <Badge size="xs" variant="soft">
              {items.length}
            </Badge>
          </p>
          <ul>
            {items.map((problem, index) => (
              <li key={`${problem.from}-${problem.code}-${index}`} style={{ '--i': Math.min(index, 10) } as CSSProperties}>
                <button type="button" className="code-editor-problem" data-severity={problem.severity} onClick={() => onReveal(problem)}>
                  <Icon name={SEVERITY_ICON[problem.severity]} size={14} className="code-editor-problem-icon" aria-label={SEVERITY_LABEL[problem.severity]} />
                  <span className="code-editor-problem-message">{problem.message}</span>
                  <span className="code-editor-problem-code">{problem.code}</span>
                  <span className="code-editor-problem-at">
                    [줄 {problem.line}, 열 {problem.col}]
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

const clockFormat = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

function useStickToBottom(ref: RefObject<HTMLElement>, count: number) {
  const stick = useRef(true);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const onScroll = () => {
      stick.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
    };
    element.addEventListener('scroll', onScroll, { passive: true });
    return () => element.removeEventListener('scroll', onScroll);
  }, [ref]);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element && stick.current) element.scrollTop = element.scrollHeight;
  }, [ref, count]);
}

function OutputList({ lines }: { lines: OutputLine[] }) {
  const log = useRef<HTMLDivElement>(null);
  useStickToBottom(log, lines.length);
  return (
    <div ref={log} className="code-editor-output" role="log" aria-label="출력" tabIndex={0}>
      {lines.length ? (
        lines.map((item) => (
          <p key={item.id} className="code-editor-output-line" data-level={item.level}>
            <time dateTime={new Date(item.at).toISOString()}>[{clockFormat.format(item.at)}]</time> {item.text}
          </p>
        ))
      ) : (
        <EmptyState size="sm" align="start" className="code-editor-panel-empty" description="출력이 없습니다." />
      )}
    </div>
  );
}

const promptOf = (cwd: string | undefined) => `~/neowave-tasks${cwd ? `/${cwd}` : ''} $`;

function TerminalView({ terminal, inputRef }: { terminal: Terminal; inputRef: RefObject<HTMLInputElement> }) {
  const log = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState('');
  const [cursor, setCursor] = useState<number | null>(null);
  useStickToBottom(log, terminal.lines.length);

  return (
    <div
      className="code-editor-terminal"
      onMouseUp={() => {
        // click into the log focuses the prompt unless text was being selected
        if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
      }}
    >
      <div ref={log} className="code-editor-term-scroll">
        <div className="code-editor-term-log" role="log" aria-label="터미널 출력" aria-live="polite">
          {terminal.lines.map((item) => (
            <div key={item.id} className="code-editor-term-line" data-kind={item.kind}>
              {item.kind === 'input' && <span className="code-editor-term-prompt">{promptOf(item.cwd)} </span>}
              {item.text}
            </div>
          ))}
        </div>
        <form
          className="code-editor-term-form"
          onSubmit={(event) => {
            event.preventDefault();
            terminal.run(value);
            setValue('');
            setCursor(null);
          }}
        >
          <span className="code-editor-term-prompt" aria-hidden="true">
            {terminal.task ? '' : promptOf(terminal.cwd)}
          </span>
          <Input
            ref={inputRef}
            size="sm"
            color="ghost"
            className="code-editor-term-field"
            value={value}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={terminal.task ? `터미널: ${terminal.task} 실행 중, Ctrl+C로 멈춤` : `터미널 명령, ${promptOf(terminal.cwd)}`}
            placeholder={terminal.task ? 'Ctrl+C로 멈추기' : ''}
            onChange={(event) => {
              setValue(event.target.value);
              setCursor(null);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              const input = event.currentTarget;
              const mod = event.ctrlKey || event.metaKey;
              if (mod && event.key.toLowerCase() === 'c' && input.selectionStart === input.selectionEnd) {
                event.preventDefault();
                terminal.interrupt();
                setValue('');
              } else if (mod && event.key.toLowerCase() === 'l') {
                event.preventDefault();
                terminal.clear();
              } else if (event.key === 'Tab' && value.trim()) {
                event.preventDefault();
                setValue(terminal.complete(value));
              } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                const list = terminal.history;
                if (!list.length) return;
                event.preventDefault();
                const at = cursor ?? list.length;
                const next = event.key === 'ArrowUp' ? Math.max(0, at - 1) : Math.min(list.length, at + 1);
                setCursor(next);
                setValue(list[next] ?? '');
              }
            }}
          />
        </form>
      </div>
    </div>
  );
}
