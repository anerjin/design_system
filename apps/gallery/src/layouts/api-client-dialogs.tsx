/** API 테스트 — 대화상자: 이름과 폴더 정하기, 저장하지 않고 닫기, 코드로 복사, 환경 변수, 단축키 */
import { useId, useRef, useState, type FormEvent } from 'react';
import { Button, Checkbox, FieldsetHint, Icon, Input, Join, Label, Modal, Select, ShortcutList, type ShortcutGroup } from '@neowave/core';
import { CodeBlock } from '../components/CodeBlock';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { VariableRows } from './api-client-fields';
import { environmentProblem, nodeFamily, nodePath, prepare, toCurl, toFetch, type ApiNode, type ApiRequest, type Environment, type Variables } from './api-client-model';

/** 닫히는 동안에도 내용이 남아 있게 마지막 값을 들고 있는다 */
function useLast<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}

/* ---- 이름과 폴더 -------------------------------------------------------------------- */

export interface NodeNaming {
  title: string;
  submit: string;
  name: string;
  parent: string;
  /** 바꾸는 폴더 — 자기 안으로는 옮길 수 없다 */
  self?: string;
  onSubmit: (name: string, parent: string) => void;
}

export function ApiNodeDialog({ naming, nodes, onClose }: { naming: NodeNaming | null; nodes: readonly ApiNode[]; onClose: () => void }) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const shown = useLast(naming);
  const [draft, setDraft] = useState({ naming, name: '', parent: '', error: '' });
  if (naming && naming !== draft.naming) setDraft({ naming, name: naming.name, parent: naming.parent, error: '' });

  const own = new Set(shown?.self ? nodeFamily(nodes, shown.self).map((node) => node.id) : []);
  const folders = nodes
    .filter((node) => !node.request && !own.has(node.id))
    .map((node) => ({
      value: node.id,
      label: nodePath(nodes, node.id)
        .map((item) => item.name)
        .join(' / '),
    }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setDraft({ ...draft, error: '이름을 적어 주세요.' });
      field.current?.focus();
      return;
    }
    onClose();
    naming?.onSubmit(name, draft.parent);
  };

  return (
    <Modal
      open={naming !== null}
      size="sm"
      title={shown?.title}
      onClose={onClose}
      onOpen={() => field.current?.select()}
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="primary" type="submit" form={`${id}-form`}>
            {shown?.submit}
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} className="api-client-form" noValidate onSubmit={submit}>
        <div className="api-client-form-field">
          <Label htmlFor={`${id}-name`}>이름</Label>
          <Input
            ref={field}
            id={`${id}-name`}
            block
            autoFocus
            maxLength={40}
            autoComplete="off"
            color={draft.error ? 'error' : undefined}
            aria-invalid={draft.error ? true : undefined}
            aria-describedby={draft.error ? `${id}-error` : undefined}
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value, error: '' })}
          />
          {draft.error && (
            <FieldsetHint id={`${id}-error`} color="error" role="alert">
              {draft.error}
            </FieldsetHint>
          )}
        </div>
        <div className="api-client-form-field">
          <Label htmlFor={`${id}-parent`}>폴더</Label>
          <Select
            id={`${id}-parent`}
            block
            value={draft.parent}
            onChange={(event) => setDraft({ ...draft, parent: event.target.value })}
            options={[{ value: '', label: '맨 위' }, ...folders]}
          />
        </div>
      </form>
    </Modal>
  );
}

/* ---- 저장하지 않고 닫기 ---------------------------------------------------------------- */

export interface ApiUnsavedDialogProps {
  /** 닫으려는 탭의 이름. null이면 닫힘 */
  name: string | null;
  onClose: () => void;
  onDiscard: () => void;
  onSave: () => void;
}

export function ApiUnsavedDialog({ name, onClose, onDiscard, onSave }: ApiUnsavedDialogProps) {
  const shown = useLast(name) ?? '';
  return (
    <Modal
      open={name !== null}
      size="sm"
      title="저장하지 않은 내용이 있어요"
      onClose={onClose}
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button variant="surface" onClick={onDiscard}>
            저장 안 함
          </Button>
          <Button color="primary" onClick={onSave}>
            저장
          </Button>
        </>
      }
    >
      <p className="api-client-text">{josa(`‘${shown}’`, '을/를')} 닫기 전에 저장할까요? 저장하지 않으면 바꾼 내용이 사라져요.</p>
    </Modal>
  );
}

/* ---- 코드로 복사 --------------------------------------------------------------------- */

const LANGUAGES = [
  { key: 'curl', label: 'curl', title: 'curl (macOS · Linux · Git Bash)', make: toCurl },
  { key: 'fetch', label: 'fetch', title: 'JavaScript fetch', make: toFetch },
] as const;

export function ApiCodeDialog({ request, variables, onClose }: { request: ApiRequest | null; variables: Variables; onClose: () => void }) {
  const shown = useLast(request);
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]['key']>('curl');
  const [secrets, setSecrets] = useState(false);
  const { title, make } = LANGUAGES.find((item) => item.key === language) ?? LANGUAGES[0];
  const prepared = shown && prepare(shown, variables, { keepSecrets: !secrets });
  const close = () => {
    setSecrets(false);
    onClose();
  };
  return (
    <Modal
      open={request !== null}
      size="lg"
      title="코드로 복사"
      onClose={close}
      footer={
        <Button variant="surface" onClick={close}>
          닫기
        </Button>
      }
    >
      <div className="api-client-form">
        <div className="api-client-dialog-bar">
          <Join segmented role="group" aria-label="코드 종류">
            {LANGUAGES.map((item) => (
              <Button key={item.key} size="sm" active={item.key === language} aria-pressed={item.key === language} onClick={() => setLanguage(item.key)}>
                {item.label}
              </Button>
            ))}
          </Join>
          <Checkbox size="sm" label="가린 값도 넣기" checked={secrets} onChange={(event) => setSecrets(event.target.checked)} />
        </div>
        {prepared?.error ? <FieldsetHint color="warning">{prepared.error}</FieldsetHint> : null}
        {prepared && prepared.url && <CodeBlock title={title} code={make(prepared)} />}
        <FieldsetHint>{secrets ? '토큰과 비밀번호가 그대로 들어 있어요. 나눌 때 조심하세요.' : '가린 값은 {{이름}}으로 남겨 두었어요. 쓰기 전에 값으로 바꿔 주세요.'}</FieldsetHint>
      </div>
    </Modal>
  );
}

/* ---- 환경 변수 ---------------------------------------------------------------------- */

export interface ApiEnvironmentDialogProps {
  open: boolean;
  environments: readonly Environment[];
  /** 처음 보일 환경 */
  current: string;
  onClose: () => void;
  onSave: (environments: Environment[], shown: string) => void;
}

export function ApiEnvironmentDialog({ open, environments, current, onClose, onSave }: ApiEnvironmentDialogProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [wasOpen, setWasOpen] = useState(false);
  const [draft, setDraft] = useState<readonly Environment[]>(environments);
  const [shownId, setShownId] = useState(current);
  const [checked, setChecked] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(environments);
      setShownId(current || environments[0]?.id || '');
      setChecked(false);
    }
  }
  const shown = draft.find((environment) => environment.id === shownId);
  const problem = checked ? environmentProblem(draft) : null;
  const here = problem?.environment === shownId ? problem : null;
  const patch = (change: Partial<Environment>) => setDraft(draft.map((environment) => (environment.id === shownId ? { ...environment, ...change } : environment)));

  const focusName = () => requestAnimationFrame(() => document.getElementById(`${id}-name`)?.focus());
  const add = () => {
    const created: Environment = { id: newId('env'), name: '새 환경', variables: (shown?.variables ?? []).map((variable) => ({ ...variable, id: newId('var'), value: variable.secret ? '' : variable.value })) };
    setDraft([...draft, created]);
    setShownId(created.id);
    focusName();
  };
  const remove = () => {
    const left = draft.filter((environment) => environment.id !== shownId);
    setDraft(left);
    setShownId(left[0]?.id ?? '');
    requestAnimationFrame(() => document.getElementById(`${id}-pick`)?.focus());
  };
  const save = () => {
    const found = environmentProblem(draft);
    setChecked(true);
    if (found) {
      setShownId(found.environment);
      requestAnimationFrame(() =>
        (found.variable ? box.current?.querySelector<HTMLElement>(`[data-variable="${CSS.escape(found.variable)}"]`) : document.getElementById(`${id}-name`))?.focus(),
      );
      return;
    }
    onSave(
      draft.map((environment) => ({
        ...environment,
        name: environment.name.trim(),
        variables: environment.variables.filter((variable) => variable.name.trim()).map((variable) => ({ ...variable, name: variable.name.trim() })),
      })),
      shownId,
    );
  };

  return (
    <Modal
      open={open}
      size="lg"
      title="환경 변수"
      onClose={onClose}
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="primary" onClick={save}>
            저장
          </Button>
        </>
      }
    >
      <div ref={box} className="api-client-form">
        <div className="api-client-dialog-bar">
          <Select
            id={`${id}-pick`}
            size="sm"
            fit
            aria-label="고칠 환경"
            value={shownId}
            onChange={(event) => setShownId(event.target.value)}
            options={draft.length ? draft.map((environment) => ({ value: environment.id, label: environment.name || '이름 없음' })) : [{ value: '', label: '환경 없음' }]}
          />
          <Button size="sm" variant="surface" leftIcon={<Icon name="plus" size={14} />} onClick={add}>
            새 환경
          </Button>
          {shown && (
            <Button size="sm" variant="ghost" color="error" className="api-client-dialog-end" onClick={remove}>
              이 환경 지우기
            </Button>
          )}
        </div>
        {shown && (
          <>
            <div className="api-client-form-field">
              <Label htmlFor={`${id}-name`}>환경 이름</Label>
              <Input
                id={`${id}-name`}
                size="sm"
                block
                maxLength={20}
                autoComplete="off"
                color={here && !here.variable ? 'error' : undefined}
                aria-invalid={here && !here.variable ? true : undefined}
                aria-describedby={here && !here.variable ? `${id}-error` : undefined}
                value={shown.name}
                onChange={(event) => patch({ name: event.target.value })}
              />
            </div>
            <VariableRows key={shown.id} variables={shown.variables} onChange={(variables) => patch({ variables })} invalid={here?.variable ?? null} errorId={`${id}-error`} />
          </>
        )}
        {here && (
          <FieldsetHint id={`${id}-error`} color="error" role="alert">
            {here.message}
          </FieldsetHint>
        )}
        <FieldsetHint>
          주소 · 헤더 · 인증 · 본문에 {'{{이름}}'}으로 적으면 보낼 때 값으로 바뀌어요. 자물쇠를 켠 값은 화면에서 가리고, 코드로 복사할 때 넣지 않아요.
        </FieldsetHint>
      </div>
    </Modal>
  );
}

/* ---- 단축키 ------------------------------------------------------------------------- */

const SHORTCUTS: readonly ShortcutGroup[] = [
  {
    title: '요청',
    items: [
      { label: '보내기', keys: [['Ctrl', 'Enter']] },
      { label: '보내는 중에 취소', keys: ['Esc'] },
      { label: '저장', keys: [['Ctrl', 'S']] },
      { label: '새 요청', keys: [['Alt', 'N']] },
      { label: '탭 닫기', keys: [['Alt', 'W']] },
      { label: '주소 칸으로', keys: ['U'] },
    ],
  },
  {
    title: '모음과 응답',
    items: [
      { label: '모음에서 찾기', keys: ['/'] },
      { label: '모음: 이름 · 폴더 바꾸기, 지우기', keys: ['F2', 'Delete'], between: '·' },
      { label: '모음: 메뉴', keys: [['Shift', 'F10']] },
      { label: '응답에서 찾기(응답에 포커스)', keys: [['Ctrl', 'F']] },
      { label: '다음 · 이전 찾은 곳', keys: ['Enter', ['Shift', 'Enter']], between: '·' },
      { label: '변수 넣기(입력칸)', keys: ['{{'] },
      { label: '단축키 목록', keys: ['?'] },
    ],
  },
];

export function ApiHelpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      size="lg"
      title="키보드 단축키"
      onClose={onClose}
      footer={
        <Button variant="surface" onClick={onClose}>
          닫기
        </Button>
      }
    >
      <ShortcutList groups={SHORTCUTS} />
    </Modal>
  );
}
