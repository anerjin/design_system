import './api-keys.css';
import { useId, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  CheckboxGroup,
  Fieldset,
  Icon,
  Input,
  Label,
  Modal,
  Select,
  Table,
  toast,
  type TableColumn,
} from '@neowave/core';

type Scope = 'read' | 'write' | 'admin';

interface ApiKey {
  id: string;
  name: string;
  /** 앞부분과 끝 네 자리만 남긴다 — 전체 키는 발급할 때 한 번만 보여 준다 */
  prefix: string;
  last4: string;
  scopes: Scope[];
  createdAt: number;
  /** null이면 만료 없음 */
  expiresAt: number | null;
  lastUsedAt: number | null;
}

const DAY = 86_400_000;
const now = Date.now();

const SCOPES: { value: Scope; label: string; description: string }[] = [
  { value: 'read', label: '읽기', description: '프로젝트·주문 데이터 조회' },
  { value: 'write', label: '쓰기', description: '데이터 만들기·고치기' },
  { value: 'admin', label: '관리', description: '팀원·결제 설정까지 변경' },
];

const EXPIRY = [
  { value: '30', label: '30일' },
  { value: '90', label: '90일' },
  { value: '365', label: '1년' },
  { value: 'never', label: '만료 없음' },
];

const initialKeys: ApiKey[] = [
  { id: 'k1', name: '운영 서버', prefix: 'nw_live_', last4: '3f9a', scopes: ['read', 'write'], createdAt: now - 120 * DAY, expiresAt: now + 245 * DAY, lastUsedAt: now - 3 * 3_600_000 },
  { id: 'k2', name: '데이터 분석 파이프라인', prefix: 'nw_live_', last4: 'b71c', scopes: ['read'], createdAt: now - 80 * DAY, expiresAt: now + 9 * DAY, lastUsedAt: now - 26 * 3_600_000 },
  { id: 'k3', name: '스테이징 테스트', prefix: 'nw_test_', last4: '04e2', scopes: ['read', 'write', 'admin'], createdAt: now - 15 * DAY, expiresAt: null, lastUsedAt: null },
];

const dateLabel = (time: number) =>
  new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' }).format(time);

function relative(time: number | null) {
  if (time === null) return '사용 안 함';
  const hours = Math.round((Date.now() - time) / 3_600_000);
  if (hours < 1) return '방금 전';
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.round(hours / 24)}일 전`;
}

/** 실제 서비스라면 서버가 만든다. 데모에서는 브라우저 난수로 만든다 */
function generateSecret() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => chars[byte % chars.length]).join('');
}

export function ApiKeysModule() {
  const id = useId();
  const formId = `${id}-form`;
  const [keys, setKeys] = useState(initialKeys);
  const [fresh, setFresh] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [revealed, setRevealed] = useState<{ name: string; secret: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<Scope[]>(['read']);
  const [expiry, setExpiry] = useState('90');
  const [error, setError] = useState('');
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const openIssue = () => {
    setName('');
    setScopes(['read']);
    setExpiry('90');
    setError('');
    setRevealed(null);
    setCopied(false);
    setIssueOpen(true);
  };

  const issue = () => {
    const trimmed = name.trim();
    if (!trimmed) return setError('키 이름을 입력해 주세요.');
    if (keys.some((key) => key.name === trimmed)) return setError('같은 이름의 키가 이미 있습니다.');
    if (!scopes.length) return setError('권한을 하나 이상 골라 주세요.');
    const secret = generateSecret();
    const key: ApiKey = {
      id: crypto.randomUUID(),
      name: trimmed,
      prefix: 'nw_live_',
      last4: secret.slice(-4),
      scopes: SCOPES.map((scope) => scope.value).filter((scope) => scopes.includes(scope)),
      createdAt: Date.now(),
      expiresAt: expiry === 'never' ? null : Date.now() + Number(expiry) * DAY,
      lastUsedAt: null,
    };
    setKeys((list) => [key, ...list]);
    setFresh(key.id);
    setRevealed({ name: trimmed, secret: `${key.prefix}${secret}` });
  };

  const copy = async () => {
    if (!revealed) return;
    try {
      await navigator.clipboard.writeText(revealed.secret);
      setCopied(true);
      toast.success('API 키를 클립보드에 복사했습니다.', { placement: 'bottom-end', autoClose: 2500 });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('복사하지 못했습니다. 키를 직접 선택해 복사해 주세요.', { placement: 'bottom-end' });
    }
  };

  const revoke = (key: ApiKey) => {
    setRevoking(null);
    setLeaving(key.id);
    // 행이 흐려진 뒤에 목록에서 뺀다
    window.setTimeout(() => {
      setKeys((list) => list.filter((item) => item.id !== key.id));
      setLeaving(null);
      toast.info(`‘${key.name}’ 키를 폐기했습니다.`, { placement: 'bottom-end', autoClose: 3000 });
    }, 220);
  };

  const columns: TableColumn<ApiKey>[] = [
    {
      key: 'name',
      label: '이름',
      render: (_, key) => (
        <span className="api-keys-name">
          <strong>{key.name}</strong>
          <span className="module-small">{dateLabel(key.createdAt)} 발급</span>
        </span>
      ),
    },
    {
      key: 'key',
      label: '키',
      render: (_, key) => (
        <code className="api-keys-secret" aria-label={`${key.prefix} 끝자리 ${key.last4}`}>
          {key.prefix}••••••••{key.last4}
        </code>
      ),
    },
    {
      key: 'scopes',
      label: '권한',
      render: (_, key) => (
        <span className="api-keys-scopes">
          {key.scopes.map((scope) => (
            <Badge key={scope} size="sm" variant={scope === 'admin' ? 'solid' : 'soft'} color={scope === 'admin' ? 'neutral' : undefined}>
              {SCOPES.find((item) => item.value === scope)?.label}
            </Badge>
          ))}
        </span>
      ),
    },
    {
      key: 'expiresAt',
      label: '만료',
      render: (_, key) => {
        if (key.expiresAt === null) return <span className="module-small">만료 없음</span>;
        const days = Math.ceil((key.expiresAt - Date.now()) / DAY);
        return (
          <span className="api-keys-expiry">
            {dateLabel(key.expiresAt)}
            {days <= 14 && (
              <Badge size="sm" variant="soft" color="warning">
                {days}일 남음
              </Badge>
            )}
          </span>
        );
      },
    },
    {
      key: 'lastUsedAt',
      label: '마지막 사용',
      render: (_, key) => <span className="module-small">{relative(key.lastUsedAt)}</span>,
    },
    {
      key: 'actions',
      label: <span className="api-keys-sr">작업</span>,
      align: 'right',
      render: (_, key) => (
        <Button
          size="xs"
          variant="ghost"
          aria-label={`${key.name} 키 폐기`}
          leftIcon={<Icon name="trash-2" size={14} />}
          onClick={() => setRevoking(key)}
        >
          폐기
        </Button>
      ),
    },
  ];

  return (
    <div className="api-keys">
      <div className="module-row">
        <Badge variant="outline">키 {keys.length}개</Badge>
        <Button size="sm" color="primary" leftIcon={<Icon name="plus" size={16} />} onClick={openIssue}>
          새 키 발급
        </Button>
      </div>

      <Table
        className="api-keys-table"
        size="sm"
        hoverable
        columns={columns}
        data={keys}
        rowKey={(key) => key.id}
        rowClassName={(key) => (key.id === leaving ? 'api-keys-row-leaving' : key.id === fresh ? 'api-keys-row-fresh' : '')}
        emptyText={
          <span className="api-keys-empty">
            <Icon name="lock" size={20} />
            발급한 키가 없습니다. 연동을 시작하려면 새 키를 발급하세요.
          </span>
        }
      />

      {/* 발급 — 폼을 보내면 같은 창에서 한 번만 보이는 키로 바뀐다 */}
      <Modal
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        // 열리면 닫기 버튼 대신 이름 칸에서 시작한다 (showModal이 첫 버튼에 포커스를 준 뒤)
        onOpen={() => requestAnimationFrame(() => nameRef.current?.focus())}
        size="sm"
        title={revealed ? '키를 발급했습니다' : '새 API 키 발급'}
        footer={
          revealed ? (
            <Button color="primary" onClick={() => setIssueOpen(false)}>
              저장했습니다
            </Button>
          ) : (
            <>
              <Button variant="surface" onClick={() => setIssueOpen(false)}>
                취소
              </Button>
              <Button color="primary" type="submit" form={formId}>
                발급
              </Button>
            </>
          )
        }
      >
        {revealed ? (
          <div className="api-keys-reveal">
            <Alert
              color="warning"
              icon={<Icon name="triangle-alert" size={18} />}
              description="이 키는 지금 한 번만 보입니다. 창을 닫기 전에 안전한 곳에 복사해 두세요."
            />
            <span className="module-small">{revealed.name}</span>
            <div className="api-keys-reveal-row">
              <code className="api-keys-reveal-secret" tabIndex={0} aria-label="발급된 API 키">
                {revealed.secret}
              </code>
              {/* 아이콘만 copy ↔ check로 바뀐다 (api-keys.css). 결과는 Toast가 알린다 */}
              <Button
                className="api-keys-copy"
                variant="ghost"
                shape="circle"
                size="sm"
                data-copied={copied || undefined}
                aria-label={copied ? '복사됨' : 'API 키 복사'}
                onClick={() => void copy()}
              >
                <span className="api-keys-copy-icons" aria-hidden="true">
                  <Icon name="copy" size={16} className="api-keys-copy-off" />
                  <Icon name="check" size={16} className="api-keys-copy-on" />
                </span>
              </Button>
            </div>
          </div>
        ) : (
          <form
            id={formId}
            className="module-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              issue();
            }}
          >
            <Fieldset>
              <Label htmlFor={`${id}-name`} required>
                키 이름
              </Label>
              <Input
                ref={nameRef}
                id={`${id}-name`}
                value={name}
                placeholder="예: 운영 서버"
                maxLength={40}
                onChange={(event) => {
                  setName(event.target.value);
                  setError('');
                }}
              />
            </Fieldset>
            <CheckboxGroup label="권한" required>
              {SCOPES.map((scope) => (
                <Checkbox
                  key={scope.value}
                  label={scope.label}
                  description={scope.description}
                  checked={scopes.includes(scope.value)}
                  onChange={(event) => {
                    setError('');
                    setScopes((list) =>
                      event.target.checked ? [...list, scope.value] : list.filter((item) => item !== scope.value),
                    );
                  }}
                />
              ))}
            </CheckboxGroup>
            <Fieldset>
              <Label htmlFor={`${id}-expiry`}>만료</Label>
              <Select id={`${id}-expiry`} value={expiry} onChange={(event) => setExpiry(event.target.value)} options={EXPIRY} />
            </Fieldset>
            {error && <Alert color="error" description={error} />}
          </form>
        )}
      </Modal>

      {/* 폐기 확인 */}
      <Modal
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        size="sm"
        title="키를 폐기할까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setRevoking(null)}>
              취소
            </Button>
            <Button color="error" onClick={() => revoking && revoke(revoking)}>
              폐기
            </Button>
          </>
        }
      >
        <p className="module-muted">
          ‘{revoking?.name}’ 키를 쓰는 연동은 바로 멈춥니다. 폐기한 키는 되살릴 수 없습니다.
        </p>
      </Modal>
    </div>
  );
}
