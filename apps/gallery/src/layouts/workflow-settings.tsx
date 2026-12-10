/* 자동화 워크플로 — 오른쪽 칸: 고른 단계의 설정 폼 · 여러 개 골랐을 때 · 아무것도 안 골랐을 때(개요). 상태는 WorkflowLayout이 쥔다. */
import type { ReactNode } from 'react';
import { Badge, Button, DescriptionList, Dropdown, EmptyState, FieldsetHint, Icon, Input, Label, List, NumberInput, Select, SettingRow, Textarea, Toggle } from '@neowave/core';
import { josa } from '../shared/josa';
import { edgesFrom, nodeOf, startsWhen, variablesAt, type Flow, type FlowEdge, type FlowNode, type Problem, type Variable } from './workflow-model';
import { nodeName } from './workflow-canvas';
import { StatusMark, StepIcon } from './workflow-parts';
import type { StepRun } from './workflow-run';
import { FUNCTIONS, show } from './workflow-script';
import { CATEGORIES, fillVars, isTrigger, portsOf, shownFields, stepDef, varsIn, type Field, type Payload, type Port } from './workflow-steps';

/** 값 넣기 — 커서 자리에 {{이름}}(수식 칸은 이름만) */
function VariableMenu({ variables, preview, label, onPick }: { variables: Variable[]; preview: Payload; label: string; onPick: (name: string) => void }) {
  if (!variables.length) return null;
  return (
    <Dropdown
      size="sm"
      align="end"
      items={variables.map((item) => ({
        key: item.name,
        label: (
          <span className="workflow-variable">
            <span>{item.name}</span>
            <span className="workflow-variable-value">{show(preview[item.name]) || nodeName(item.from)}</span>
          </span>
        ),
        onClick: () => onPick(item.name),
      }))}
      trigger={
        <Button as="div" role="button" tabIndex={0} size="xs" variant="ghost" quiet leftIcon={<Icon name="braces" size={13} />} aria-label={`${label}에 앞 단계 값 넣기`}>
          값 넣기
        </Button>
      }
    />
  );
}

interface FieldRowProps {
  id: string;
  field: Field;
  value: string;
  problem: string | undefined;
  variables: Variable[];
  preview: Payload;
  onChange: (value: string) => void;
  onSeal: () => void;
}

function FieldRow({ id, field, value, problem, variables, preview, onChange, onSeal }: FieldRowProps) {
  const filled = field.vars && varsIn(value).length ? fillVars(value, preview).trim() : '';
  const described = [problem && `${id}-problem`, field.hint && `${id}-hint`, filled && `${id}-filled`].filter(Boolean).join(' ') || undefined;
  const common = {
    id,
    size: 'sm' as const,
    block: true,
    color: problem ? ('error' as const) : undefined,
    'aria-invalid': !!problem || undefined,
    'aria-describedby': described,
    placeholder: field.placeholder,
    onBlur: onSeal,
  };

  const insert = (name: string) => {
    const box = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
    const text = field.kind === 'code' ? name : `{{${name}}}`;
    const from = box?.selectionStart ?? value.length;
    const to = box?.selectionEnd ?? value.length;
    onChange(value.slice(0, from) + text + value.slice(to));
    requestAnimationFrame(() => {
      box?.focus();
      box?.setSelectionRange(from + text.length, from + text.length);
    });
  };

  let control: ReactNode;
  switch (field.kind) {
    case 'select':
      control = <Select {...common} placeholder="골라 주세요" value={value} options={[...field.options!]} onChange={(event) => onChange(event.target.value)} />;
      break;
    case 'name':
      control = (
        <Select
          {...common}
          placeholder={variables.length ? '앞 단계 값 고르기' : '앞 단계를 먼저 이어 주세요'}
          value={variables.some((item) => item.name === value) ? value : ''}
          options={variables.map((item) => ({ value: item.name, label: `${item.name} — ${nodeName(item.from)}` }))}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    case 'number':
      control = (
        <span className="workflow-number">
          <NumberInput
            id={id}
            size="sm"
            min={field.min}
            max={field.max}
            value={Number(value) || 0}
            aria-describedby={described}
            onBlur={onSeal}
            onChange={(next) => onChange(String(next))}
          />
          {field.unit}
        </span>
      );
      break;
    case 'textarea':
    case 'code':
      control = (
        <Textarea
          {...common}
          rows={field.kind === 'code' ? 6 : 4}
          value={value}
          spellCheck={field.kind === 'code' ? false : undefined}
          className={field.kind === 'code' ? 'workflow-code' : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    default:
      control = <Input {...common} type={field.kind === 'time' ? 'time' : 'text'} inputMode={field.kind === 'email' || field.kind === 'url' ? field.kind : undefined} value={value} onChange={(event) => onChange(event.target.value)} />;
  }

  return (
    <div className="workflow-field" data-field={field.key}>
      <Label
        htmlFor={id}
        size="sm"
        optional={!field.required}
        extra={field.vars || field.kind === 'code' ? <VariableMenu variables={variables} preview={preview} label={field.label} onPick={insert} /> : undefined}
      >
        {field.label}
      </Label>
      {control}
      {problem && (
        <FieldsetHint key={problem} id={`${id}-problem`} color="error" icon>
          {problem}
        </FieldsetHint>
      )}
      {filled && !problem && (
        <p id={`${id}-filled`} className="workflow-filled">
          <span>예시</span> {filled}
        </p>
      )}
      {field.hint && <FieldsetHint id={`${id}-hint`}>{field.hint}</FieldsetHint>}
      {field.kind === 'code' && <FieldsetHint>쓸 수 있는 함수: {Object.values(FUNCTIONS).map((fn) => fn.hint).join(' · ')}</FieldsetHint>}
    </div>
  );
}

/* ---- 고른 단계 ------------------------------------------------------------------------ */

export interface WorkflowSettingsProps {
  uid: string;
  flow: Flow;
  node: FlowNode;
  problems: readonly Problem[];
  /** 시험 데이터로 미리 돌려 본, 이 단계에 들어오는 값 */
  preview: Payload;
  /** 보고 있는 실행에서 이 단계의 결과 */
  step: StepRun | undefined;
  /** merge를 주면 이어지는 타자가 되돌리기 한 번 */
  onChange: (patch: Partial<Omit<FlowNode, 'id'>>, label: string, merge?: string) => void;
  onSeal: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onLink: (port: Port) => void;
  onAddAfter: (port: Port) => void;
  onDisconnect: (edge: FlowEdge) => void;
  onGo: (id: string) => void;
  onShowStep: () => void;
}

export function WorkflowSettings({ uid, flow, node, problems, preview, step, onChange, onSeal, onDuplicate, onDelete, onLink, onAddAfter, onDisconnect, onGo, onShowStep }: WorkflowSettingsProps) {
  const def = stepDef(node.type);
  const variables = variablesAt(flow, node.id);
  const id = (key: string) => `${uid}-${node.id}-${key}`;
  const linkProblem = problems.find((item) => item.field === 'link');

  return (
    <div className="workflow-settings" key={node.id}>
      <header className="workflow-settings-head">
        <StepIcon type={node.type} />
        <div className="workflow-settings-name">
          <h2>{def.label}</h2>
          <p>{def.hint}</p>
        </div>
        <Button size="xs" variant="ghost" shape="square" aria-label="이 단계 복제" onClick={onDuplicate}>
          <Icon name="copy" size={15} />
        </Button>
        <Button size="xs" variant="ghost" shape="square" color="error" aria-label="이 단계 지우기" onClick={onDelete}>
          <Icon name="trash-2" size={15} />
        </Button>
      </header>

      {step && step.status !== 'pending' && (
        <button type="button" className="workflow-result" data-status={step.status} onClick={onShowStep}>
          <StatusMark status={step.status} size={16} />
          <span>{step.note || '진행하고 있어요.'}</span>
          <Icon name="chevron-right" size={14} />
        </button>
      )}

      <div className="workflow-field" data-field="title">
        <Label htmlFor={id('title')} size="sm">
          단계 이름
        </Label>
        <Input id={id('title')} size="sm" block maxLength={30} placeholder={def.label} value={node.title} onBlur={onSeal} onChange={(event) => onChange({ title: event.target.value }, '이름 바꾸기', `title:${node.id}`)} />
      </div>

      {shownFields(node.type, node.config).map((field) => (
        <FieldRow
          key={field.key}
          id={id(field.key)}
          field={field}
          value={node.config[field.key] ?? ''}
          problem={problems.find((item) => item.field === field.key)?.message}
          variables={variables}
          preview={preview}
          onSeal={onSeal}
          onChange={(value) => onChange({ config: { ...node.config, [field.key]: value } }, `${field.label} 바꾸기`, `${field.key}:${node.id}`)}
        />
      ))}

      <section className="workflow-section" data-field="link" aria-labelledby={id('next')}>
        <h3 id={id('next')}>다음 단계</h3>
        {linkProblem && (
          <FieldsetHint color="error" icon>
            {linkProblem.message}
          </FieldsetHint>
        )}
        {portsOf(node.type).map((port) => {
          const edges = edgesFrom(flow, node.id).filter((edge) => edge.port === port.id);
          const where = port.label ? `‘${port.label}’ 갈래` : '이 단계';
          return (
            <div key={port.id} className="workflow-next">
              {port.label && (
                <Badge size="sm" variant="soft">
                  {port.label}
                </Badge>
              )}
              <ul>
                {edges.map((edge) => {
                  const target = nodeOf(flow, edge.to)!;
                  return (
                    <li key={edge.id}>
                      <Button size="sm" variant="ghost" align="start" leftIcon={<StepIcon type={target.type} size="xs" />} onClick={() => onGo(target.id)}>
                        {nodeName(target)}
                      </Button>
                      <Button size="xs" variant="ghost" shape="square" aria-label={`${nodeName(target)} 연결 끊기`} onClick={() => onDisconnect(edge)}>
                        <Icon name="x" size={14} />
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <div className="workflow-next-actions">
                <Button size="xs" variant="surface" leftIcon={<Icon name="plus" size={13} />} aria-label={`${where} 다음에 새 단계`} onClick={() => onAddAfter(port.id)}>
                  새 단계
                </Button>
                <Button size="xs" variant="surface" leftIcon={<Icon name="link" size={13} />} aria-label={`${where}에서 있는 단계로 잇기`} onClick={() => onLink(port.id)}>
                  있는 단계로 잇기
                </Button>
              </div>
            </div>
          );
        })}
      </section>

      {!isTrigger(node.type) && portsOf(node.type).length === 1 && (
        <section className="workflow-section" aria-labelledby={id('run')}>
          <h3 id={id('run')}>실행</h3>
          <SettingRow label="실패해도 계속" description="오류가 나도 다음 단계로 넘어가요.">
            <Toggle size="sm" checked={!!node.keepGoing} onChange={(event) => onChange({ keepGoing: event.target.checked }, '실패해도 계속')} />
          </SettingRow>
          <SettingRow label="잠시 끄기" description="이 단계를 건너뛰고 값만 넘겨요.">
            <Toggle size="sm" checked={!!node.off} onChange={(event) => onChange({ off: event.target.checked }, event.target.checked ? '단계 끄기' : '단계 켜기')} />
          </SettingRow>
        </section>
      )}
    </div>
  );
}

/* ---- 여러 개 · 개요 --------------------------------------------------------------------- */

export function WorkflowMulti({ count, onDuplicate, onDelete }: { count: number; onDuplicate: () => void; onDelete: () => void }) {
  return (
    <EmptyState
      size="sm"
      icon={<Icon name="layers" />}
      title={`단계 ${count}개를 골랐어요`}
      description="끌어서 함께 옮길 수 있어요."
      actions={
        <>
          <Button size="sm" variant="surface" leftIcon={<Icon name="copy" size={15} />} onClick={onDuplicate}>
            복제
          </Button>
          <Button size="sm" variant="surface" color="error" leftIcon={<Icon name="trash-2" size={15} />} onClick={onDelete}>
            지우기
          </Button>
        </>
      }
    />
  );
}

export interface WorkflowOverviewProps {
  flow: Flow;
  on: boolean;
  problems: readonly Problem[];
  lastRun: string;
  onProblem: (problem: Problem) => void;
}

export function WorkflowOverview({ flow, on, problems, lastRun, onProblem }: WorkflowOverviewProps) {
  const kinds = (Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[])
    .map((category) => ({ category, count: flow.nodes.filter((node) => stepDef(node.type).category === category).length }))
    .filter((item) => item.count);
  return (
    <div className="workflow-settings">
      <header className="workflow-settings-head">
        <div className="workflow-settings-name">
          <h2>워크플로 개요</h2>
          <p>단계를 누르면 여기서 설정해요.</p>
        </div>
      </header>
      <DescriptionList
        size="sm"
        layout="stack"
        items={[
          { label: '시작', value: problems.some((item) => item.field === 'trigger') || !flow.nodes.length ? '트리거를 놓아 주세요.' : `${on ? '' : '켜면 '}${startsWhen(flow)}` },
          { label: '마지막 실행', value: lastRun },
          {
            label: `단계 ${flow.nodes.length}개`,
            value: (
              <span className="workflow-kinds">
                {kinds.map((item) => (
                  <Badge key={item.category} size="sm" variant="soft" category={CATEGORIES[item.category].cat}>
                    {CATEGORIES[item.category].label} {item.count}
                  </Badge>
                ))}
              </span>
            ),
          },
        ]}
      />
      <section className="workflow-section">
        <h3>고칠 곳 {problems.length || ''}</h3>
        {problems.length ? (
          <List
            variant="plain"
            size="sm"
            items={problems.map((problem, index) => {
              const node = nodeOf(flow, problem.node);
              return {
                id: `${problem.node}-${problem.field}-${index}`,
                leading: <Icon name="triangle-alert" size={16} className="workflow-node-warn" />,
                content: <span>{node ? nodeName(node) : '워크플로'}</span>,
                description: problem.message,
                chevron: true,
                onClick: () => onProblem(problem),
              };
            })}
          />
        ) : (
          <p className="workflow-muted">{flow.nodes.length ? `모두 채웠어요. ${josa('시험 실행', '으로/로')} 확인해 보세요.` : '아직 단계가 없어요.'}</p>
        )}
      </section>
    </div>
  );
}
