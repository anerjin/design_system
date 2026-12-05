import { useEffect, useRef, useState, type Ref } from 'react';
import { Button, Composer, Dropdown, FileInput, Icon, Tooltip, type DropdownItem } from '@neowave/core';
import { fileSize } from '../shared/format';
import { EFFORTS, MODELS, MODES, NEW_PROJECT } from './code-start-data';
import type { CodeAttachment, CodeEffort, CodeMode } from './code-start-model';

/** 음성 입력 데모 — 실제 마이크는 쓰지 않고 잠시 뒤 이 문장을 받아 적는다 */
const VOICE_TEXT = '목록은 최근에 추가한 순서로 보여 주세요.';
const VOICE_MS = 2200;

export interface CodeStartPromptProps {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  /** 입력칸 접근 이름 */
  label: string;
  placeholder: string;
  /** 주면 입력 상자 위에 프로젝트 고르기 줄이 생긴다 */
  project?: string;
  projects?: string[];
  onProjectChange?: (project: string) => void;
  mode: CodeMode;
  onModeChange: (mode: CodeMode) => void;
  model: string;
  onModelChange: (model: string) => void;
  effort: CodeEffort;
  onEffortChange: (effort: CodeEffort) => void;
  attachments: CodeAttachment[];
  onAttach: (files: File[]) => void;
  onRemoveAttachment: (id: string) => void;
  /** 진행 중 — 보내기 버튼이 중지 버튼이 되고 Esc로도 멈춘다 */
  busy?: boolean;
  onStop?: () => void;
  /** false면 글이 있어도 보내지 못한다(승인 대기 등) */
  canSubmit?: boolean;
  announce: (message: string) => void;
  textareaRef: Ref<HTMLTextAreaElement>;
  /** 메뉴가 열리는 방향 — 화면 아래에 붙은 입력창은 위로 */
  menuPlacement?: 'top' | 'bottom';
  compact?: boolean;
}

/** 고른 항목 표시: 체크 아이콘 + 스크린리더용 "선택됨" */
function choice(label: string, active: boolean, hint?: string) {
  return {
    icon: <Icon name={active ? 'check' : 'square'} size={14} className={active ? undefined : 'code-start-menu-blank'} />,
    label: (
      <span className="code-start-menu-option">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
        {active && <span className="nw-sr-only">, 선택됨</span>}
      </span>
    ),
    active,
  };
}

/**
 * 프롬프트 카드 — (프로젝트 줄) + core Composer.
 * Composer 도구 막대: 첨부 · 진행 방식 | 모델·추론 수준 · 음성 입력. 보내기·중지·Enter·한글 조합은 Composer가 맡는다.
 */
export function CodeStartPrompt({
  value,
  onValueChange,
  onSubmit,
  label,
  placeholder,
  project,
  projects = [],
  onProjectChange,
  mode,
  onModeChange,
  model,
  onModelChange,
  effort,
  onEffortChange,
  attachments,
  onAttach,
  onRemoveAttachment,
  busy = false,
  onStop,
  canSubmit,
  announce,
  textareaRef,
  menuPlacement = 'bottom',
  compact = false,
}: CodeStartPromptProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [listening, setListening] = useState(false);
  const latest = useRef({ value, onValueChange, announce });
  latest.current = { value, onValueChange, announce };

  // 음성 입력 데모: 잠시 듣고 받아 적은 문장을 덧붙인다
  useEffect(() => {
    if (!listening) return undefined;
    const timer = window.setTimeout(() => {
      const { value: now, onValueChange: set, announce: say } = latest.current;
      set(now.trim() ? `${now.trimEnd()} ${VOICE_TEXT}` : VOICE_TEXT);
      setListening(false);
      say('받아 적은 문장을 입력칸에 넣었습니다.');
    }, VOICE_MS);
    return () => window.clearTimeout(timer);
  }, [listening]);

  const modeLabel = MODES.find((option) => option.value === mode)?.label ?? '';
  const modelLabel = MODELS.find((option) => option.value === model)?.label ?? '';
  const effortLabel = EFFORTS.find((option) => option.value === effort)?.label ?? '';

  const projectItems: DropdownItem[] = [
    { key: 'title', type: 'title', label: '프로젝트' },
    { key: NEW_PROJECT, ...choice(NEW_PROJECT, project === NEW_PROJECT), onClick: () => onProjectChange?.(NEW_PROJECT) },
    ...(projects.length ? [{ key: 'divider', type: 'divider' as const }] : []),
    ...projects.map((name) => ({ key: name, ...choice(name, project === name), onClick: () => onProjectChange?.(name) })),
  ];
  const modeItems: DropdownItem[] = MODES.map((option) => ({
    key: option.value,
    ...choice(option.label, option.value === mode, option.hint),
    onClick: () => onModeChange(option.value),
  }));
  const modelItems: DropdownItem[] = [
    { key: 'models', type: 'title', label: '모델' },
    ...MODELS.map((option) => ({
      key: option.value,
      ...choice(option.label, option.value === model, option.hint),
      onClick: () => onModelChange(option.value),
    })),
    { key: 'divider', type: 'divider' },
    { key: 'efforts', type: 'title', label: '추론 수준' },
    ...EFFORTS.map((option) => ({
      key: `effort-${option.value}`,
      ...choice(option.label, option.value === effort),
      onClick: () => onEffortChange(option.value),
    })),
  ];

  const tools = (
    <>
      <FileInput
        ref={fileInput}
        hidden
        multiple
        tabIndex={-1}
        aria-label="파일 첨부"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length) onAttach(files);
          event.target.value = '';
        }}
      />
      <Tooltip content="파일 첨부">
        <Button
          type="button"
          size="sm"
          shape="circle"
          variant="ghost"
          aria-label="파일 첨부"
          onClick={() => fileInput.current?.click()}
        >
          <Icon name="plus" size={18} />
        </Button>
      </Tooltip>
      <Dropdown
        size="sm"
        placement={menuPlacement}
        menuClassName="code-start-menu"
        items={modeItems}
        trigger={
          <Button type="button" size="sm" variant="ghost" aria-label={`진행 방식: ${modeLabel}`}>
            {modeLabel}
            <Icon name="chevron-down" size={14} />
          </Button>
        }
      />
      <Dropdown
        size="sm"
        placement={menuPlacement}
        align="end"
        className="code-start-prompt-model"
        menuClassName="code-start-menu"
        items={modelItems}
        trigger={
          <Button type="button" size="sm" variant="ghost" aria-label={`모델: ${modelLabel}, 추론 수준: ${effortLabel}`}>
            <span>{modelLabel}</span>
            <span className="code-start-prompt-effort">{effortLabel}</span>
            <Icon name="chevron-down" size={14} />
          </Button>
        }
      />
      <Tooltip content={listening ? '듣기 멈추기' : '음성으로 입력'}>
        <Button
          type="button"
          size="sm"
          shape="circle"
          variant={listening ? 'soft' : 'ghost'}
          className="code-start-prompt-mic"
          aria-label="음성으로 입력"
          aria-pressed={listening}
          data-listening={listening || undefined}
          onClick={() => {
            setListening((now) => !now);
            announce(listening ? '음성 입력을 멈췄습니다.' : '듣는 중입니다. 말씀해 주세요.');
          }}
        >
          <Icon name="mic" size={17} />
        </Button>
      </Tooltip>
    </>
  );

  const files =
    attachments.length > 0 ? (
      <ul className="code-start-prompt-files" aria-label="첨부한 파일">
        {attachments.map((file) => (
          <li key={file.id}>
            <Icon name="file" size={14} />
            <span title={file.name}>{file.name}</span>
            <small>{fileSize(file.size)}</small>
            <Button
              type="button"
              size="xs"
              shape="circle"
              variant="ghost"
              aria-label={`${file.name} 첨부 취소`}
              onClick={() => {
                onRemoveAttachment(file.id);
                announce(`${file.name} 첨부를 취소했습니다.`);
              }}
            >
              <Icon name="x" size={12} />
            </Button>
          </li>
        ))}
      </ul>
    ) : null;

  return (
    <div className="code-start-prompt" data-compact={compact || undefined}>
      {project !== undefined && onProjectChange && (
        <Dropdown
          size="sm"
          placement="bottom"
          className="code-start-prompt-project"
          menuClassName="code-start-menu"
          items={projectItems}
          trigger={
            <Button type="button" size="sm" variant="ghost" aria-label={`프로젝트: ${project}`}>
              <Icon name="folder" size={15} />
              <span className="code-start-prompt-project-name">{project}</span>
              <Icon name="chevron-down" size={14} />
            </Button>
          }
        />
      )}
      <Composer
        ref={textareaRef}
        aria-label={label}
        placeholder={placeholder}
        maxLength={2000}
        rows={compact ? 1 : 2}
        maxRows={compact ? 6 : 10}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onSubmit={() => {
          setListening(false);
          onSubmit();
        }}
        canSubmit={canSubmit === false ? false : undefined}
        busy={busy}
        onStop={onStop}
        tools={tools}
        attachments={files}
      />
    </div>
  );
}
