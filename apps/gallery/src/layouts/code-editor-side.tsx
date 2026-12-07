import { useId, useState, type CSSProperties, type RefObject } from 'react';
import { EmptyState, Badge, Button, HighlightText, Icon, Input, Select, Textarea, Toggle, Tooltip } from '@neowave/core';
import {
  basename,
  dirname,
  lineDelta,
  type Change,
  type ChangeStatus,
  type FileHits,
  type SearchOptions,
} from './code-editor-model';
import { FileIcon, SearchToggles } from './code-editor-parts';
import type { CodeEditorSettings, CodeFontSize } from './code-editor-cm';
import { relativeTime } from '../shared/time';

/** Character positions of a search hit inside `before + match` (code points, as HighlightText counts them) */
const matchIndices = (before: string, match: string) => {
  const start = Array.from(before).length;
  return Array.from(match, (_, index) => start + index);
};

/* ---- search across files --------------------------------------------------------- */

export interface SearchState extends SearchOptions {
  replace: string;
  replaceOpen: boolean;
}

export const initialSearch: SearchState = {
  query: '',
  caseSensitive: false,
  wholeWord: false,
  regexp: false,
  replace: '',
  replaceOpen: false,
};

export function SearchView({
  state,
  onState,
  results,
  error,
  inputRef,
  onReveal,
  onReplaceAll,
}: {
  state: SearchState;
  onState: (patch: Partial<SearchState>) => void;
  results: FileHits[];
  error: string;
  inputRef: RefObject<HTMLInputElement>;
  onReveal: (path: string, from: number, to: number) => void;
  onReplaceAll: () => void;
}) {
  const baseId = useId();
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const total = results.reduce((sum, file) => sum + file.hits.length, 0);
  const summary = !state.query
    ? ''
    : error
      ? ''
      : total
        ? `파일 ${results.length}개에서 결과 ${total}개`
        : '결과가 없습니다.';

  return (
    <section className="code-editor-view" aria-labelledby={`${baseId}-title`}>
      <header className="code-editor-view-head">
        <h2 id={`${baseId}-title`} className="code-editor-view-title">
          검색
        </h2>
        <span className="code-editor-view-actions">
          <Tooltip content="결과 모두 접기" placement="bottom">
            <Button
              size="xs"
              variant="ghost"
              shape="square"
              aria-label="결과 모두 접기"
              disabled={!results.length}
              onClick={() => setCollapsed(new Set(results.map((file) => file.path)))}
            >
              <Icon name="chevrons-left" size={14} />
            </Button>
          </Tooltip>
        </span>
      </header>
      <div className="code-editor-search-form">
        <Button
          size="xs"
          variant="ghost"
          shape="square"
          className="code-editor-find-expand"
          aria-expanded={state.replaceOpen}
          aria-label={state.replaceOpen ? '바꾸기 숨기기' : '바꾸기 표시'}
          data-open={state.replaceOpen || undefined}
          onClick={() => onState({ replaceOpen: !state.replaceOpen })}
        >
          <Icon name="chevron-right" size={14} />
        </Button>
        <div className="code-editor-search-fields">
          <Input
            ref={inputRef}
            size="sm"
            block
            type="search"
            value={state.query}
            placeholder="검색"
            aria-label="모든 파일에서 검색"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${baseId}-error` : undefined}
            color={error ? 'error' : undefined}
            rightIcon={
              <SearchToggles
                options={state}
                onChange={(key, value) =>
                  onState(key === 'caseSensitive' ? { caseSensitive: value } : key === 'wholeWord' ? { wholeWord: value } : { regexp: value })
                }
              />
            }
            onChange={(event) => onState({ query: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && state.query) {
                event.stopPropagation();
                onState({ query: '' });
              }
            }}
          />
          {state.replaceOpen && (
            <div className="code-editor-search-replace">
              <Input
                size="sm"
                block
                value={state.replace}
                placeholder="바꾸기"
                aria-label="바꿀 내용"
                onChange={(event) => onState({ replace: event.target.value })}
              />
              <Tooltip content="모두 바꾸기" placement="bottom">
                <Button size="sm" variant="ghost" shape="square" aria-label="모두 바꾸기" disabled={!total} onClick={onReplaceAll}>
                  <Icon name="replace-all" size={16} />
                </Button>
              </Tooltip>
            </div>
          )}
        </div>
      </div>
      {error && (
        <p id={`${baseId}-error`} className="code-editor-view-error" role="alert">
          {error}
        </p>
      )}
      <p className="code-editor-view-meta" role="status">
        {summary}
      </p>
      <div className="code-editor-view-scroll">
        {results.length > 0 && (
          <ul className="code-editor-results" aria-label="검색 결과">
            {results.map((file) => {
              const open = !collapsed.has(file.path);
              return (
                <li key={file.path}>
                  <button
                    type="button"
                    className="code-editor-result-file"
                    aria-expanded={open}
                    onClick={() =>
                      setCollapsed((current) => {
                        const next = new Set(current);
                        if (open) next.add(file.path);
                        else next.delete(file.path);
                        return next;
                      })
                    }
                  >
                    <span className="code-editor-tree-chevron" data-open={open || undefined} aria-hidden="true">
                      <Icon name="chevron-right" size={14} />
                    </span>
                    <FileIcon path={file.path} />
                    <span className="code-editor-result-name">{basename(file.path)}</span>
                    <span className="code-editor-result-dir">{dirname(file.path)}</span>
                    <Badge size="xs" variant="soft" className="code-editor-result-count">
                      {file.hits.length}
                    </Badge>
                  </button>
                  {open && (
                    <ul className="code-editor-result-hits">
                      {file.hits.slice(0, 80).map((hit, index) => (
                        <li key={`${hit.from}-${index}`} style={{ '--i': Math.min(index, 10) } as CSSProperties}>
                          <button
                            type="button"
                            className="code-editor-result-hit"
                            onClick={() => onReveal(file.path, hit.from, hit.to)}
                          >
                            <span className="nw-sr-only">
                              {basename(file.path)} {hit.line}번째 줄:
                            </span>
                            <span className="code-editor-result-line" aria-hidden="true">
                              {hit.line}
                            </span>
                            <HighlightText
                              className="code-editor-result-text"
                              variant="strong"
                              text={hit.before + hit.match + hit.after}
                              indices={matchIndices(hit.before, hit.match)}
                            />
                          </button>
                        </li>
                      ))}
                      {file.hits.length > 80 && <li className="code-editor-view-meta">결과 {file.hits.length - 80}개 더 있음</li>}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {!state.query && (
          <EmptyState
            size="sm"
            icon={<Icon name="search" />}
            description="프로젝트의 모든 파일에서 찾습니다. 편집기에서 단어를 고르고 Ctrl+Shift+F를 누르면 바로 검색합니다."
          />
        )}
      </div>
    </section>
  );
}

/* ---- changes (source control) ---------------------------------------------------- */

export interface Commit {
  id: string;
  message: string;
  at: number;
  files: number;
}

const STATUS_LETTER: Record<ChangeStatus, string> = { modified: 'M', added: 'A', deleted: 'D' };
const STATUS_LABEL: Record<ChangeStatus, string> = { modified: '수정됨', added: '추가됨', deleted: '삭제됨' };

export function ChangesView({
  branch,
  changes,
  unsaved,
  saved,
  head,
  commits,
  now,
  onOpen,
  onRevert,
  onCommit,
  onSaveAll,
}: {
  branch: string;
  changes: Change[];
  unsaved: string[];
  saved: Record<string, string>;
  head: Record<string, string>;
  commits: Commit[];
  now: number;
  onOpen: (path: string) => void;
  onRevert: (change: Change) => void;
  onCommit: (message: string) => void;
  onSaveAll: () => void;
}) {
  const baseId = useId();
  const [message, setMessage] = useState('');
  const canCommit = changes.length > 0 && message.trim().length > 0;
  const commit = () => {
    if (!canCommit) return;
    onCommit(message.trim());
    setMessage('');
  };

  return (
    <section className="code-editor-view" aria-labelledby={`${baseId}-title`}>
      <header className="code-editor-view-head">
        <h2 id={`${baseId}-title`} className="code-editor-view-title">
          변경 사항
        </h2>
        <span className="code-editor-view-branch">
          <Icon name="git-branch" size={14} />
          {branch}
        </span>
      </header>
      <form
        className="code-editor-commit"
        onSubmit={(event) => {
          event.preventDefault();
          commit();
        }}
      >
        <Textarea
          size="sm"
          block
          rows={2}
          value={message}
          aria-label="커밋 메시지"
          placeholder={`커밋 메시지 (Ctrl+Enter로 ${branch}에 커밋)`}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              commit();
            }
          }}
        />
        <Button type="submit" size="sm" color="primary" block disabled={!canCommit} leftIcon={<Icon name="check" size={16} />}>
          커밋{changes.length ? ` (${changes.length})` : ''}
        </Button>
        {unsaved.length > 0 && (
          <p className="code-editor-view-meta">
            저장하지 않은 파일 {unsaved.length}개는 커밋에 들어가지 않습니다.{' '}
            <Button size="xs" variant="link" type="button" onClick={onSaveAll}>
              모두 저장
            </Button>
          </p>
        )}
      </form>
      <div className="code-editor-view-scroll">
        <h3 className="code-editor-view-label">
          변경 <Badge size="xs" variant="soft">{changes.length}</Badge>
        </h3>
        {changes.length ? (
          <ul className="code-editor-changes">
            {changes.map((change) => {
              const delta =
                change.status === 'modified'
                  ? lineDelta(head[change.path] ?? '', saved[change.path] ?? '')
                  : change.status === 'added'
                    ? { added: (saved[change.path] ?? '').split('\n').length, removed: 0 }
                    : { added: 0, removed: (head[change.path] ?? '').split('\n').length };
              return (
                <li key={change.path} className="code-editor-change">
                  <button
                    type="button"
                    className="code-editor-change-open"
                    disabled={change.status === 'deleted'}
                    onClick={() => onOpen(change.path)}
                  >
                    <FileIcon path={change.path} />
                    <span className="code-editor-result-name" data-change={change.status}>
                      {basename(change.path)}
                    </span>
                    <span className="code-editor-result-dir">{dirname(change.path)}</span>
                    <span className="code-editor-change-delta">
                      <span data-sign="add" aria-hidden="true">+{delta.added}</span>
                      <span data-sign="remove" aria-hidden="true">−{delta.removed}</span>
                      <span className="nw-sr-only">
                        , {delta.added}줄 추가, {delta.removed}줄 삭제
                      </span>
                    </span>
                    <span className="code-editor-tree-status" data-change={change.status} title={STATUS_LABEL[change.status]}>
                      {STATUS_LETTER[change.status]}
                      <span className="nw-sr-only"> {STATUS_LABEL[change.status]}</span>
                    </span>
                  </button>
                  <Tooltip content="변경 취소" placement="left">
                    <Button
                      size="xs"
                      variant="ghost"
                      shape="square"
                      aria-label={`${basename(change.path)} 변경 취소`}
                      onClick={() => onRevert(change)}
                    >
                      <Icon name="undo-2" size={14} />
                    </Button>
                  </Tooltip>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState size="sm" icon={<Icon name="circle-check" />} description="마지막 커밋 이후 바뀐 파일이 없습니다." />
        )}
        <h3 className="code-editor-view-label">최근 커밋</h3>
        <ol className="code-editor-commits">
          {commits.slice(0, 5).map((item) => (
            <li key={item.id}>
              <span className="code-editor-commit-hash">{item.id}</span>
              <span className="code-editor-commit-message">{item.message}</span>
              <small>
                {relativeTime(item.at, now)} · 파일 {item.files}개
              </small>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---- settings -------------------------------------------------------------------- */

const FONT_OPTIONS: { value: CodeFontSize; label: string }[] = [
  { value: 'xs', label: '12px' },
  { value: 'sm', label: '13px (기본)' },
  { value: 'md', label: '14px' },
  { value: 'lg', label: '15px' },
  { value: 'xl', label: '16px' },
];

const TOGGLE_SETTINGS: { key: 'wordWrap' | 'whitespace' | 'closeBrackets' | 'autoSave'; label: string; hint: string }[] = [
  { key: 'wordWrap', label: '줄 바꿈', hint: '긴 줄을 편집기 폭에서 접습니다. Alt+Z' },
  { key: 'whitespace', label: '공백 문자 표시', hint: '들여쓰기 공백을 점으로 보여 줍니다.' },
  { key: 'closeBrackets', label: '괄호 자동 닫기', hint: '( [ { 와 따옴표를 짝으로 넣습니다.' },
  { key: 'autoSave', label: '자동 저장', hint: '입력을 멈추고 1초 뒤 저장합니다.' },
];

export function SettingsView({
  settings,
  onSettings,
  onShowShortcuts,
}: {
  settings: CodeEditorSettings;
  onSettings: (patch: Partial<CodeEditorSettings>) => void;
  onShowShortcuts: () => void;
}) {
  const baseId = useId();
  return (
    <section className="code-editor-view" aria-labelledby={`${baseId}-title`}>
      <header className="code-editor-view-head">
        <h2 id={`${baseId}-title`} className="code-editor-view-title">
          설정
        </h2>
      </header>
      <div className="code-editor-view-scroll code-editor-settings">
        <div className="code-editor-setting">
          <label htmlFor={`${baseId}-font`}>글자 크기</label>
          <Select
            id={`${baseId}-font`}
            size="sm"
            block
            value={settings.fontSize}
            options={FONT_OPTIONS}
            onChange={(event) => onSettings({ fontSize: event.target.value as CodeFontSize })}
          />
        </div>
        <div className="code-editor-setting">
          <label htmlFor={`${baseId}-indent`}>새 파일 들여쓰기</label>
          <Select
            id={`${baseId}-indent`}
            size="sm"
            block
            value={String(settings.defaultIndent)}
            options={[
              { value: '2', label: '공백 2칸' },
              { value: '4', label: '공백 4칸' },
            ]}
            onChange={(event) => onSettings({ defaultIndent: event.target.value === '4' ? 4 : 2 })}
          />
        </div>
        {TOGGLE_SETTINGS.map((item) => (
          <div key={item.key} className="code-editor-setting code-editor-setting--toggle">
            <span className="code-editor-setting-text">
              <label htmlFor={`${baseId}-${item.key}`}>{item.label}</label>
              <small id={`${baseId}-${item.key}-hint`}>{item.hint}</small>
            </span>
            <Toggle
              id={`${baseId}-${item.key}`}
              size="sm"
              checked={settings[item.key]}
              aria-describedby={`${baseId}-${item.key}-hint`}
              onChange={(event) => onSettings({ [item.key]: event.target.checked } as Partial<CodeEditorSettings>)}
            />
          </div>
        ))}
        <p className="code-editor-view-meta">
          색은 갤러리의 라이트·다크 모드와 스타일 테마를 그대로 따릅니다.
        </p>
        <Button size="sm" variant="surface" leftIcon={<Icon name="command" size={16} />} onClick={onShowShortcuts}>
          키보드 단축키 보기
        </Button>
      </div>
    </section>
  );
}
