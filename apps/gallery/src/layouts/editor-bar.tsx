import type { ReactNode } from 'react';
import { Button, Icon, Input, Tooltip, TooltipShortcut, type IconName } from '@neowave/core';
import type { History } from '../shared/history';
import './editor-bar.css';

/*
 * 편집기 머리줄 — 화이트보드 · 프레젠테이션 · 자동화 워크플로 · 이미지 편집기가 같이 쓴다.
 * 문서 이름(고칠 수 있음) · 상태 | 되돌리기 · 다시 하기 | 가운데(보기 전환 등) | 동작 버튼.
 * 자기 폭에 반응한다(@container editor-bar): 560px 이하에서 아이콘과 `editor-bar-label`(버튼 글자)이 숨고 이름은 화면 낭독기에 남는다.
 */

export interface EditorBarProps {
  icon: IconName;
  title: string;
  /** 없으면 이름을 고칠 수 없는 글자로 보인다 */
  onTitleChange?: (title: string) => void;
  /** 이름 칸의 접근성 이름 — '보드 이름' */
  titleLabel: string;
  /** 이름 옆 — 저장 상태 · 배지. 560px 이하에서 숨는다 */
  status?: ReactNode;
  /** useHistory의 결과. 주면 되돌리기 · 다시 하기 버튼이 생긴다 */
  history?: Pick<History<unknown>, 'canUndo' | 'canRedo' | 'undoLabel' | 'redoLabel'>;
  onUndo?: () => void;
  onRedo?: () => void;
  /** 오른쪽 끝 버튼들(size="sm"). 좁을 때 아이콘만 남길 글자는 `<span className="editor-bar-label">` */
  actions?: ReactNode;
  /** 가운데 — 보기 전환, 도구 */
  children?: ReactNode;
}

export function EditorBar({ icon, title, onTitleChange, titleLabel, status, history, onUndo, onRedo, actions, children }: EditorBarProps) {
  return (
    <header className="editor-bar">
      <div className="editor-bar-row">
        <div className="editor-bar-name">
          <Icon name={icon} size={18} className="editor-bar-icon" />
          {onTitleChange ? (
            <Input
              size="sm"
              className="editor-bar-input"
              aria-label={titleLabel}
              value={title}
              maxLength={40}
              onChange={(event) => onTitleChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
          ) : (
            <strong className="editor-bar-title">{title}</strong>
          )}
        </div>
        {status && <div className="editor-bar-status">{status}</div>}
        {history && (
          <div className="editor-bar-group">
            <UndoButton label="되돌리기" icon="undo-2" keys={['Ctrl', 'Z']} step={history.undoLabel} enabled={history.canUndo} onClick={onUndo} />
            <UndoButton label="다시 하기" icon="redo-2" keys={['Ctrl', 'Shift', 'Z']} step={history.redoLabel} enabled={history.canRedo} onClick={onRedo} />
          </div>
        )}
        {children && <div className="editor-bar-center">{children}</div>}
        {actions && <div className="editor-bar-end">{actions}</div>}
      </div>
    </header>
  );
}

/** 마지막 단계에서도 포커스를 잃지 않게 disabled가 아니라 aria-disabled */
function UndoButton({
  label,
  icon,
  keys,
  step,
  enabled,
  onClick,
}: {
  label: string;
  icon: IconName;
  keys: string[];
  step: string | null;
  enabled: boolean;
  onClick?: () => void;
}) {
  return (
    <Tooltip placement="bottom" content={<TooltipShortcut label={step ? `${label} — ${step}` : label} keys={keys} />}>
      <Button
        size="sm"
        variant="ghost"
        shape="square"
        aria-label={label}
        aria-keyshortcuts={keys.join('+').replace('Ctrl', 'Control')}
        aria-disabled={!enabled || undefined}
        onClick={() => enabled && onClick?.()}
      >
        <Icon name={icon} size={16} />
      </Button>
    </Tooltip>
  );
}
