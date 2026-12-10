/** API 테스트 — 요청: 주소 막대(메서드 · 주소 · 보내기 · 저장 · 코드)와 파라미터 · 헤더 · 인증 · 본문 */
import { Suspense, lazy, useId } from 'react';
import { Button, Checkbox, FieldsetHint, Icon, Input, Join, Label, Select, Tabs, Tooltip, TooltipShortcut } from '@neowave/core';
import { HEADER_NAMES } from './api-client-data';
import { FieldRows, VariableInput } from './api-client-fields';
import {
  AUTH_LABEL,
  BODY_LABEL,
  METHODS,
  activeFields,
  jsonProblem,
  prepare,
  prettyJson,
  setParams,
  type ApiRequest,
  type AuthType,
  type BodyType,
  type Method,
  type Variables,
} from './api-client-model';

const ApiCode = lazy(() => import('./api-client-code'));

export type RequestSection = 'params' | 'headers' | 'auth' | 'body';

/** 처음 보일 탭 — 본문을 보내는 요청이면 본문 */
export const sectionOf = (request: ApiRequest): RequestSection => (request.method !== 'GET' && request.body.type !== 'none' ? 'body' : 'params');

/* ---- 주소 막대 -------------------------------------------------------------------- */

export interface ApiAddressProps {
  /** 주소 칸의 id — 단축키가 포커스를 옮긴다 */
  urlId: string;
  request: ApiRequest;
  onMethod: (method: Method) => void;
  onUrl: (url: string) => void;
  variables: Variables;
  sending: boolean;
  dirty: boolean;
  onSend: () => void;
  onCancel: () => void;
  onSave: () => void;
  onCode: () => void;
}

export function ApiAddress({ urlId, request, onMethod, onUrl, variables, sending, dirty, onSend, onCancel, onSave, onCode }: ApiAddressProps) {
  const hintId = useId();
  // 비밀 값은 화면에도 이름으로 남긴다
  const { url, error } = prepare(request, variables, { keepSecrets: true });
  const problem = request.url.trim() ? error : '';
  return (
    <div className="api-client-address">
      <div className="api-client-address-row">
        <Select
          className="api-client-address-method"
          aria-label="메서드"
          value={request.method}
          onChange={(event) => onMethod(event.target.value as Method)}
          options={METHODS.map((method) => ({ value: method, label: method }))}
        />
        <VariableInput
          id={urlId}
          type="text"
          inputMode="url"
          aria-label="주소"
          aria-describedby={hintId}
          placeholder="{{baseUrl}}/users"
          value={request.url}
          onValue={onUrl}
          variables={variables}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            onSend();
          }}
        />
        {/* 보내는 동안 같은 단추가 취소가 된다 — 포커스가 그대로 남는다 */}
        <Button
          className="api-client-address-send"
          color={sending ? undefined : 'primary'}
          variant={sending ? 'surface' : undefined}
          leftIcon={<Icon name={sending ? 'x' : 'send'} size={16} />}
          onClick={sending ? onCancel : onSend}
        >
          {sending ? '취소' : '보내기'}
        </Button>
        <Tooltip content={<TooltipShortcut label="저장" keys={['Ctrl', 'S']} />}>
          <Button variant="ghost" shape="square" aria-label={dirty ? '저장(바뀐 내용 있음)' : '저장'} disabled={!dirty} onClick={onSave}>
            <Icon name="save" size={18} />
          </Button>
        </Tooltip>
        <Tooltip content="코드로 복사">
          <Button variant="ghost" shape="square" aria-label="코드로 복사" onClick={onCode}>
            <Icon name="code-xml" size={18} />
          </Button>
        </Tooltip>
      </div>
      <p id={hintId} className="api-client-address-hint" data-problem={problem ? '' : undefined}>
        {problem || (request.url.trim() ? url : '주소를 적고 Enter를 누르면 보내요.')}
      </p>
    </div>
  );
}

/* ---- 파라미터 · 헤더 · 인증 · 본문 --------------------------------------------------------- */

export interface ApiRequestPanelProps {
  request: ApiRequest;
  onChange: (request: ApiRequest) => void;
  section: RequestSection;
  onSection: (section: RequestSection) => void;
  variables: Variables;
}

export function ApiRequestPanel({ request, onChange, section, onSection, variables }: ApiRequestPanelProps) {
  const content = () => {
    switch (section) {
      case 'params':
        return <FieldRows label="파라미터" fields={request.params} onChange={(params) => onChange(setParams(request, params))} variables={variables} />;
      case 'headers':
        return <FieldRows label="헤더" fields={request.headers} onChange={(headers) => onChange({ ...request, headers })} variables={variables} nameOptions={HEADER_NAMES} />;
      case 'auth':
        return <AuthForm request={request} onChange={onChange} variables={variables} />;
      case 'body':
        return <BodyForm request={request} onChange={onChange} variables={variables} />;
    }
  };
  const hasBody = request.method !== 'GET' && request.body.type !== 'none';
  return (
    <Tabs
      fill
      size="sm"
      panelSpacing="none"
      className="api-client-sections"
      listLabel="요청 내용"
      activeKey={section}
      onChange={(key) => onSection(key as RequestSection)}
      items={[
        { key: 'params' as const, label: '파라미터', count: activeFields(request.params).length },
        { key: 'headers' as const, label: '헤더', count: activeFields(request.headers).length },
        { key: 'auth' as const, label: '인증', hint: request.auth.type === 'none' ? undefined : '켬' },
        { key: 'body' as const, label: '본문', hint: hasBody ? BODY_LABEL[request.body.type] : undefined },
      ].map((item) => ({ ...item, content: item.key === section ? <div className="api-client-section">{content()}</div> : null }))}
    />
  );
}

interface FormProps {
  request: ApiRequest;
  onChange: (request: ApiRequest) => void;
  variables: Variables;
}

const AUTH_OPTIONS = (Object.keys(AUTH_LABEL) as AuthType[]).map((value) => ({ value, label: AUTH_LABEL[value] }));

function AuthForm({ request, onChange, variables }: FormProps) {
  const id = useId();
  const { auth } = request;
  const patch = (change: Partial<ApiRequest['auth']>) => onChange({ ...request, auth: { ...auth, ...change } });
  const own = activeFields(request.headers).some((field) => field.key.trim().toLowerCase() === 'authorization');
  return (
    <div className="api-client-form">
      <div className="api-client-form-field">
        <Label htmlFor={`${id}-type`}>인증 방식</Label>
        <Select id={`${id}-type`} size="sm" value={auth.type} onChange={(event) => patch({ type: event.target.value as AuthType })} options={AUTH_OPTIONS} />
      </div>
      {auth.type === 'none' && <FieldsetHint>인증 정보를 보내지 않아요.</FieldsetHint>}
      {auth.type === 'bearer' && (
        <div className="api-client-form-field">
          <Label htmlFor={`${id}-token`}>토큰</Label>
          <VariableInput id={`${id}-token`} size="sm" placeholder="{{token}}" value={auth.token} onValue={(token) => patch({ token })} variables={variables} />
          <FieldsetHint>토큰은 환경 변수에 두고 {'{{token}}'}처럼 적으면 요청을 나눠도 값이 새지 않아요.</FieldsetHint>
        </div>
      )}
      {auth.type === 'basic' && (
        <>
          <div className="api-client-form-field">
            <Label htmlFor={`${id}-user`}>아이디</Label>
            <VariableInput id={`${id}-user`} size="sm" value={auth.user} onValue={(user) => patch({ user })} variables={variables} />
          </div>
          <div className="api-client-form-field">
            <Label htmlFor={`${id}-password`}>비밀번호</Label>
            <Input
              id={`${id}-password`}
              size="sm"
              block
              type="password"
              revealable
              autoComplete="off"
              value={auth.password}
              onChange={(event) => patch({ password: event.target.value })}
            />
          </div>
        </>
      )}
      {auth.type === 'key' && (
        <>
          <div className="api-client-form-field">
            <Label htmlFor={`${id}-name`}>이름</Label>
            <VariableInput id={`${id}-name`} size="sm" value={auth.name} onValue={(name) => patch({ name })} variables={variables} />
          </div>
          <div className="api-client-form-field">
            <Label htmlFor={`${id}-value`}>값</Label>
            <VariableInput id={`${id}-value`} size="sm" value={auth.value} onValue={(value) => patch({ value })} variables={variables} />
          </div>
          <Checkbox size="sm" label="헤더 대신 주소에 붙이기" checked={auth.place === 'query'} onChange={(event) => patch({ place: event.target.checked ? 'query' : 'header' })} />
        </>
      )}
      {own && (auth.type === 'bearer' || auth.type === 'basic') && <FieldsetHint color="warning">헤더 탭에 적은 Authorization이 이 값 대신 나가요.</FieldsetHint>}
    </div>
  );
}

const BODY_TYPES = Object.keys(BODY_LABEL) as BodyType[];

function BodyForm({ request, onChange, variables }: FormProps) {
  const { body } = request;
  const patch = (change: Partial<ApiRequest['body']>) => onChange({ ...request, body: { ...body, ...change } });
  const problem = body.type === 'json' && body.json.trim() ? jsonProblem(body.json) : null;
  return (
    <div className="api-client-body">
      <div className="api-client-body-bar">
        <Join segmented role="group" aria-label="본문 종류">
          {BODY_TYPES.map((type) => (
            <Button key={type} size="sm" active={body.type === type} aria-pressed={body.type === type} onClick={() => patch({ type })}>
              {BODY_LABEL[type]}
            </Button>
          ))}
        </Join>
        {body.type === 'json' && (
          <Button size="sm" variant="ghost" disabled={!body.json.trim() || problem !== null} onClick={() => patch({ json: prettyJson(body.json) })}>
            줄 맞춤
          </Button>
        )}
      </div>
      {request.method === 'GET' && body.type !== 'none' && <FieldsetHint color="warning">GET 요청은 본문을 보내지 않아요. 메서드를 바꾸면 나가요.</FieldsetHint>}
      {body.type === 'none' && <FieldsetHint>본문 없이 보내요.</FieldsetHint>}
      {body.type === 'form' && <FieldRows label="폼" fields={body.fields} onChange={(fields) => patch({ fields })} variables={variables} />}
      {(body.type === 'json' || body.type === 'text') && (
        <div className="api-client-body-code">
          <Suspense fallback={<pre className="api-client-code-wait">{body[body.type]}</pre>}>
            <ApiCode
              key={body.type}
              language={body.type}
              label={body.type === 'json' ? 'JSON 본문' : '글 본문'}
              value={body[body.type]}
              onChange={(text) => patch(body.type === 'json' ? { json: text } : { text })}
              variables={variables}
            />
          </Suspense>
        </div>
      )}
      {problem && (
        <FieldsetHint color="error">
          {problem.line}줄 {problem.column}칸: {problem.message}
        </FieldsetHint>
      )}
    </div>
  );
}
