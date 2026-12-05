import './shortcuts-editor.css';
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Badge, Button, EmptyState, FieldsetHint, FilterBar, Icon, Input, Join, KbdGroup, Modal } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';

/* 조합은 "Ctrl+Shift+K"처럼 저장한다 — 수식키 순서 Ctrl · Alt · Shift · Meta, 마지막이 키. 빈 문자열은 '없음'. */

export interface ShortcutAction {
  id: string;
  label: string;
  group: string;
  /** 기본 조합 */
  combo: string;
}

export interface ShortcutsEditorModuleProps {
  /** 동작 목록과 기본 조합 (기본: 문서 편집 앱 데모) */
  actions?: ShortcutAction[];
  /** 처음 바뀌어 있는 조합 — 동작 id → 조합('' = 없음) */
  initialOverrides?: Record<string, string>;
  /** 바뀔 때마다 — 기본과 다른 것만 */
  onChange?: (overrides: Record<string, string>) => void;
}

const DEMO_ACTIONS: ShortcutAction[] = [
  { id: 'palette', label: '명령 팔레트', group: '일반', combo: 'Ctrl+K' },
  { id: 'search', label: '빠른 찾기', group: '일반', combo: 'Ctrl+P' },
  { id: 'settings', label: '설정 열기', group: '일반', combo: 'Ctrl+,' },
  { id: 'help', label: '단축키 도움말', group: '일반', combo: '?' },
  { id: 'bold', label: '굵게', group: '편집', combo: 'Ctrl+B' },
  { id: 'italic', label: '기울임', group: '편집', combo: 'Ctrl+I' },
  { id: 'link', label: '링크 넣기', group: '편집', combo: 'Ctrl+L' },
  { id: 'duplicate', label: '줄 복제', group: '편집', combo: 'Ctrl+D' },
  { id: 'undo', label: '되돌리기', group: '편집', combo: 'Ctrl+Z' },
  { id: 'redo', label: '다시 하기', group: '편집', combo: 'Ctrl+Shift+Z' },
  { id: 'sidebar', label: '사이드바 접기', group: '보기', combo: 'Ctrl+\\' },
  { id: 'focus', label: '집중 모드', group: '보기', combo: 'Ctrl+Shift+F' },
  { id: 'zoom-in', label: '확대', group: '보기', combo: 'Ctrl+=' },
  { id: 'zoom-out', label: '축소', group: '보기', combo: 'Ctrl+-' },
  { id: 'next-doc', label: '다음 문서', group: '이동', combo: 'Alt+↓' },
  { id: 'prev-doc', label: '이전 문서', group: '이동', combo: 'Alt+↑' },
  { id: 'inbox', label: '받은 알림', group: '이동', combo: 'Alt+N' },
];
const DEMO_OVERRIDES: Record<string, string> = { focus: 'Ctrl+Shift+M' };

/** 브라우저 · 운영체제가 먼저 가져가는 조합 */
const RESERVED = new Set(['Ctrl+W', 'Ctrl+T', 'Ctrl+N', 'Ctrl+Shift+T', 'Ctrl+Shift+N', 'Ctrl+Shift+W', 'Ctrl+Tab', 'Ctrl+Shift+Tab', 'Alt+F4', 'Ctrl+Q', 'Ctrl+R', 'F5', 'F11', 'F12']);
const MODIFIERS = ['Ctrl', 'Alt', 'Shift', 'Meta'] as const;
const KEY_NAMES: Record<string, string> = {
  ' ': 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Escape: 'Esc',
  Enter: 'Enter',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Tab: 'Tab',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
};
const MAC: Record<string, string> = { Ctrl: '⌘', Alt: '⌥', Shift: '⇧', Meta: '⌃' };

type Platform = 'windows' | 'mac';

/** 누른 키 → 조합. 수식키만 눌렀으면 그 수식키들과 key: null */
export function comboFromEvent(event: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>): { mods: string[]; key: string | null } {
  const mods = MODIFIERS.filter((mod) => ({ Ctrl: event.ctrlKey, Alt: event.altKey, Shift: event.shiftKey, Meta: event.metaKey })[mod]);
  if (['Control', 'Alt', 'Shift', 'Meta', 'OS', 'AltGraph', 'CapsLock', 'HangulMode', 'Process'].includes(event.key) && !/^(Key|Digit)/.test(event.code))
    return { mods, key: null };
  let key: string;
  // 한글 자판 · 조합 중에도 글자는 자리(code)로 — Shift+ㄱ이 아니라 Shift+R
  if (/^Key[A-Z]$/.test(event.code)) key = event.code.slice(3);
  else if (/^Digit\d$/.test(event.code) && !event.shiftKey) key = event.code.slice(5);
  else if (KEY_NAMES[event.key]) key = KEY_NAMES[event.key];
  else if (/^F\d{1,2}$/.test(event.key)) key = event.key;
  else if (event.key.length === 1) {
    // Shift로 바뀐 기호(? ! +)는 기호 자체가 키 — Shift는 뺀다
    key = event.key;
    if (event.shiftKey) return { mods: mods.filter((mod) => mod !== 'Shift'), key };
  } else return { mods, key: null };
  return { mods, key };
}

const join = (mods: readonly string[], key: string) => [...mods, key].join('+');
/** "Ctrl+Shift+K" → ["Ctrl", "Shift", "K"] — 키가 "+"면 끝의 "+" */
const parts = (combo: string) => (combo.endsWith('++') ? [...combo.slice(0, -2).split('+'), '+'] : combo === '+' ? ['+'] : combo.split('+'));
const shown = (combo: string, platform: Platform) => parts(combo).map((part) => (platform === 'mac' ? MAC[part] ?? part : part));
const spoken = (combo: string) => (combo ? parts(combo).join(' + ') : '없음');

interface Recording {
  id: string;
  mods: string[];
  error: string | null;
  /** 이미 쓰는 동작이 있을 때 — 바꿔 쓸지 묻는다 */
  conflict: { combo: string; with: string } | null;
}

/**
 * NW-M-SHORTCUTS-EDITOR — 단축키 설정.
 * 동작마다 '바꾸기'를 누르고 새 조합을 누르면 기록된다(Esc 취소 · Backspace 없음). 브라우저가 쓰는 조합은 막고,
 * 다른 동작이 쓰는 조합이면 경고 후 바꿔 쓰기. 바뀐 것만 '기본값'으로 하나씩 · 모두 되돌리기, 이름 · 키로 찾기,
 * Windows/Mac 표시 바꾸기.
 */
export function ShortcutsEditorModule({ actions = DEMO_ACTIONS, initialOverrides = DEMO_OVERRIDES, onChange }: ShortcutsEditorModuleProps) {
  const id = useId();
  const [overrides, setOverrides] = useState<Record<string, string>>(initialOverrides);
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<Platform>('windows');
  const [recording, setRecording] = useState<Recording | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const rows = useRef(new Map<string, HTMLElement>());
  const searchRef = useRef<HTMLInputElement>(null);

  const comboOf = (action: ShortcutAction) => overrides[action.id] ?? action.combo;
  const changed = actions.filter((action) => action.id in overrides && overrides[action.id] !== action.combo);
  const labelOf = (actionId: string) => actions.find((action) => action.id === actionId)?.label ?? '';

  const q = query.trim().toLowerCase().replace(/\s+/g, '');
  const visible = actions.filter((action) => {
    if (!q) return true;
    const combo = comboOf(action).toLowerCase();
    return action.label.toLowerCase().replace(/\s+/g, '').includes(q) || combo.includes(q) || combo.replace(/\+/g, '').includes(q);
  });
  const groups = [...new Set(visible.map((action) => action.group))];

  const commit = (next: Record<string, string>) => {
    // 기본과 같아지면 덮어쓰기를 지운다
    const clean = Object.fromEntries(Object.entries(next).filter(([key, combo]) => actions.find((action) => action.id === key)?.combo !== combo));
    setOverrides(clean);
    onChange?.(clean);
  };

  const focusButton = (actionId: string, which: 'change' | 'reset' = 'change') =>
    requestAnimationFrame(() => rows.current.get(actionId)?.querySelector<HTMLElement>(`[data-action="${which}"]`)?.focus());

  const assign = (actionId: string, combo: string, takeFrom?: string) => {
    const next = { ...overrides, [actionId]: combo };
    if (takeFrom) next[takeFrom] = '';
    commit(next);
    setRecording(null);
    setFlash(actionId);
    window.setTimeout(() => setFlash((current) => (current === actionId ? null : current)), 900);
    focusButton(actionId);
    announce(
      `‘${labelOf(actionId)}’ 단축키를 ${spoken(combo)}(으)로 바꿨어요.${takeFrom ? ` ‘${labelOf(takeFrom)}’은(는) 단축키가 없어졌어요.` : ''}`,
    );
  };

  const startRecording = (actionId: string) => {
    setRecording({ id: actionId, mods: [], error: null, conflict: null });
    announce(`‘${labelOf(actionId)}’의 새 조합을 누르세요. Esc는 취소, Backspace는 단축키 없음.`);
    requestAnimationFrame(() => rows.current.get(actionId)?.querySelector<HTMLElement>('[data-recorder]')?.focus());
  };
  const cancel = () => {
    if (!recording) return;
    const actionId = recording.id;
    setRecording(null);
    focusButton(actionId);
    announce('바꾸기를 취소했어요.');
  };

  const onRecordKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!recording) return;
    // Tab은 흘려보낸다 — 취소 · 바꿔 쓰기 버튼으로 가고, 줄 밖으로 나가면 blur에서 끝난다
    if (event.key === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    const noMods = !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey;
    if (event.key === 'Escape' && noMods) return cancel();
    if ((event.key === 'Backspace' || event.key === 'Delete') && noMods) return assign(recording.id, '');
    const { mods, key } = comboFromEvent(event);
    if (!key) {
      setRecording({ ...recording, mods, error: null, conflict: null });
      return;
    }
    const combo = join(mods, key);
    if (RESERVED.has(combo)) {
      setRecording({ ...recording, mods: [], error: `${spoken(combo)}은(는) 브라우저가 쓰는 조합이에요. 다른 조합을 눌러 주세요.`, conflict: null });
      announce(`${spoken(combo)}은(는) 쓸 수 없어요.`);
      return;
    }
    const owner = actions.find((action) => action.id !== recording.id && comboOf(action) === combo);
    if (owner) {
      setRecording({ ...recording, mods: [], error: null, conflict: { combo, with: owner.id } });
      announce(`${spoken(combo)}은(는) ‘${owner.label}’에서 쓰고 있어요. 바꿔 쓰거나 다른 조합을 누르세요.`);
      return;
    }
    assign(recording.id, combo);
  };

  const resetOne = (action: ShortcutAction) => {
    const owner = actions.find((other) => other.id !== action.id && comboOf(other) === action.combo);
    const next = { ...overrides };
    delete next[action.id];
    if (owner) next[owner.id] = '';
    commit(next);
    focusButton(action.id);
    announce(`‘${action.label}’을(를) 기본값 ${spoken(action.combo)}(으)로 되돌렸어요.${owner ? ` ‘${owner.label}’은(는) 단축키가 없어졌어요.` : ''}`);
  };
  const resetAll = () => {
    commit({});
    setResetOpen(false);
    setRecording(null);
    announce('모든 단축키를 기본값으로 되돌렸어요.');
  };

  return (
    <div className="shortcuts-editor">
      <FilterBar
        search={
          <Input
            ref={searchRef}
            type="search"
            size="sm"
            aria-label="동작 이름이나 키로 찾기"
            placeholder="이름이나 키로 찾기 (예: ctrl+k)"
            leftIcon={<Icon name="search" size={16} />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        }
        actions={
          <Button size="sm" variant="ghost" disabled={!changed.length} onClick={() => setResetOpen(true)}>
            모두 기본값
          </Button>
        }
      >
        <Join segmented aria-label="키 표시">
          <Button size="sm" aria-pressed={platform === 'windows'} onClick={() => setPlatform('windows')}>
            Windows
          </Button>
          <Button size="sm" aria-pressed={platform === 'mac'} onClick={() => setPlatform('mac')}>
            Mac
          </Button>
        </Join>
      </FilterBar>

      <p className="shortcuts-editor-count module-small module-muted" aria-live="polite">
        {q ? `${visible.length}개 찾음` : `동작 ${actions.length}개`}
        {changed.length > 0 && (
          <Badge size="sm" variant="soft" color="info">
            바꾼 단축키 {changed.length}개
          </Badge>
        )}
      </p>

      {visible.length ? (
        groups.map((group) => (
          <section key={group} className="shortcuts-editor-group" aria-labelledby={`${id}-${group}`}>
            <h3 id={`${id}-${group}`} className="shortcuts-editor-group-title">
              {group}
            </h3>
            <ul className="shortcuts-editor-list">
              {visible
                .filter((action) => action.group === group)
                .map((action, index) => {
                  const combo = comboOf(action);
                  const isChanged = action.id in overrides;
                  const live = recording?.id === action.id ? recording : null;
                  return (
                    <li
                      key={action.id}
                      ref={(element) => {
                        if (element) rows.current.set(action.id, element);
                        else rows.current.delete(action.id);
                      }}
                      className="shortcuts-editor-row"
                      data-recording={live ? '' : undefined}
                      data-flash={flash === action.id ? '' : undefined}
                      style={{ '--i': index } as CSSProperties}
                    >
                      <span className="shortcuts-editor-label">
                        {action.label}
                        {isChanged && (
                          <Badge size="sm" variant="outline">
                            바뀜
                          </Badge>
                        )}
                      </span>
                      {live ? (
                        <span
                          className="shortcuts-editor-recorder"
                          data-recorder=""
                          role="textbox"
                          tabIndex={0}
                          aria-label={`‘${action.label}’ 새 조합 — 키를 누르세요`}
                          aria-describedby={`${id}-${action.id}-help`}
                          aria-invalid={live.error ? true : undefined}
                          onKeyDown={onRecordKey}
                          onBlur={(event) => {
                            // 경고 안의 버튼으로 옮겨 가는 것은 취소가 아니다
                            if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node)) setRecording(null);
                          }}
                        >
                          {live.mods.length ? (
                            <KbdGroup size="sm" keys={[...live.mods.map((mod) => (platform === 'mac' ? MAC[mod] : mod)), '…']} />
                          ) : (
                            <span className="shortcuts-editor-prompt">키를 누르세요</span>
                          )}
                        </span>
                      ) : (
                        <span className="shortcuts-editor-keys">
                          {combo ? (
                            <>
                              <KbdGroup size="sm" keys={shown(combo, platform)} aria-hidden="true" />
                              <span className="nw-sr-only">{spoken(combo)}</span>
                            </>
                          ) : (
                            <span className="module-muted">없음</span>
                          )}
                        </span>
                      )}
                      <span className="shortcuts-editor-tools">
                        {live ? (
                          <Button size="xs" variant="ghost" onMouseDown={(event) => event.preventDefault()} onClick={cancel}>
                            취소
                          </Button>
                        ) : (
                          <Button size="xs" variant="outline" data-action="change" aria-label={`‘${action.label}’ 단축키 바꾸기`} onClick={() => startRecording(action.id)}>
                            바꾸기
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant="ghost"
                          shape="square"
                          data-action="reset"
                          aria-label={`‘${action.label}’ 기본값(${spoken(action.combo)})으로`}
                          disabled={!isChanged || !!live}
                          onClick={() => resetOne(action)}
                        >
                          <Icon name="rotate-ccw" size={14} />
                        </Button>
                      </span>
                      {live && (
                        <div className="shortcuts-editor-help" id={`${id}-${action.id}-help`}>
                          {live.conflict ? (
                            <div className="shortcuts-editor-conflict">
                              <FieldsetHint color="warning" icon>
                                {spoken(live.conflict.combo)}은(는) ‘{labelOf(live.conflict.with)}’에서 쓰고 있어요.
                              </FieldsetHint>
                              <Button size="xs" color="primary" onClick={() => assign(action.id, live.conflict!.combo, live.conflict!.with)}>
                                바꿔 쓰기
                              </Button>
                            </div>
                          ) : live.error ? (
                            <FieldsetHint key={live.error} color="error" icon>
                              {live.error}
                            </FieldsetHint>
                          ) : (
                            <span className="module-small module-muted">Esc 취소 · Backspace 단축키 없음 · 기본값 {combo === action.combo ? '그대로' : spoken(action.combo)}</span>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
            </ul>
          </section>
        ))
      ) : (
        <EmptyState
          size="sm"
          variant="dashed"
          icon={<Icon name="search" />}
          title={`‘${query.trim()}’에 맞는 단축키가 없어요`}
          description="다른 이름이나 키로 찾아보세요."
          actions={
            <Button
              size="sm"
              variant="surface"
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
            >
              검색 지우기
            </Button>
          }
        />
      )}

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="모든 단축키를 기본값으로 되돌릴까요?"
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setResetOpen(false)}>
              취소
            </Button>
            <Button color="error" onClick={resetAll}>
              되돌리기
            </Button>
          </>
        }
      >
        <p className="module-note">바꾼 단축키 {changed.length}개({changed.map((action) => action.label).join(', ')})가 기본 조합으로 돌아가요.</p>
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
