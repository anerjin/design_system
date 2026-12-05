import './notifications.css';
import { useState } from 'react';
import { Alert, Button, Checkbox, Fieldset, Icon, Label, Select, SettingRow, Table, Toggle, type IconName, type TableColumn } from '@neowave/core';

export type NotificationChannel = 'email' | 'push' | 'app';

export interface NotificationEvent {
  id: string;
  label: string;
  description?: string;
  /** 표를 나누는 묶음 이름 — 같은 이름끼리 표 하나 */
  group: string;
  /** 끌 수 없는 채널(보안 알림의 이메일 등). 켜진 채로 잠긴다 */
  required?: NotificationChannel[];
}

/** 알림 id → 켜진 채널 */
export type NotificationMatrix = Record<string, NotificationChannel[]>;

export interface NotificationsModuleProps {
  /** list: 켜고 끄는 줄 몇 개(기본) · matrix: 알림 × 채널(이메일·푸시·앱) 표 */
  variant?: 'list' | 'matrix';
  /** matrix의 줄 — 기본은 데모 알림 8개(활동·프로젝트·계정) */
  events?: NotificationEvent[];
  /**
   * matrix 값. `onChange`와 함께 주면 제어 모드 — 저장·취소 줄을 그리지 않고 바뀔 때마다 `onChange`를 부른다
   * (설정 페이지처럼 화면의 저장 바가 저장할 때)
   */
  value?: NotificationMatrix;
  onChange?: (value: NotificationMatrix) => void;
  /** 체크박스 id 앞부분 — `<prefix>-<알림 id>-<채널>` */
  idPrefix?: string;
}

const CHANNELS: { id: NotificationChannel; label: string; icon: IconName }[] = [
  { id: 'email', label: '이메일', icon: 'mail' },
  { id: 'push', label: '푸시', icon: 'smartphone' },
  { id: 'app', label: '앱', icon: 'bell' },
];

export const NOTIFICATION_EVENTS: NotificationEvent[] = [
  { id: 'mention', group: '활동', label: '멘션', description: '누군가 나를 언급했을 때' },
  { id: 'comment', group: '활동', label: '댓글', description: '내 작업에 댓글이 달렸을 때' },
  { id: 'assign', group: '활동', label: '할당', description: '작업이 나에게 배정됐을 때' },
  { id: 'status', group: '프로젝트', label: '상태 변경', description: '지켜보는 작업의 상태가 바뀔 때' },
  { id: 'due', group: '프로젝트', label: '마감 임박', description: '마감 하루 전' },
  { id: 'weekly', group: '프로젝트', label: '주간 리포트', description: '매주 월요일 오전, 지난주 요약' },
  { id: 'security', group: '계정', label: '보안 알림', description: '새 기기 로그인, 비밀번호 변경', required: ['email'] },
  { id: 'product', group: '계정', label: '제품 소식', description: '새 기능과 개선 안내' },
];

export const NOTIFICATION_DEFAULTS: NotificationMatrix = {
  mention: ['email', 'push', 'app'],
  comment: ['email', 'app'],
  assign: ['push', 'app'],
  status: ['app'],
  due: ['email', 'push'],
  weekly: ['email'],
  security: ['email', 'push'],
  product: [],
};

const sameMatrix = (a: NotificationMatrix, b: NotificationMatrix) =>
  Object.keys({ ...a, ...b }).every((key) => [...(a[key] ?? [])].sort().join() === [...(b[key] ?? [])].sort().join());

export function NotificationsModule({ variant = 'list', ...props }: NotificationsModuleProps = {}) {
  return variant === 'matrix' ? <NotificationsMatrix {...props} /> : <NotificationsList />;
}

/** 알림 × 채널 표 — 묶음마다 core Table 하나, 칸마다 체크박스 */
function NotificationsMatrix({ events = NOTIFICATION_EVENTS, value, onChange, idPrefix = 'module-notice' }: Omit<NotificationsModuleProps, 'variant'>) {
  const controlled = value !== undefined && onChange !== undefined;
  const [saved, setSaved] = useState(NOTIFICATION_DEFAULTS);
  const [own, setOwn] = useState(NOTIFICATION_DEFAULTS);
  const [message, setMessage] = useState('');
  const matrix = controlled ? value : own;
  const dirty = !sameMatrix(matrix, saved);
  const groups = [...new Set(events.map((event) => event.group))];

  const toggle = (event: NotificationEvent, channel: NotificationChannel, on: boolean) => {
    const current = matrix[event.id] ?? [];
    const nextList = on ? [...current.filter((item) => item !== channel), channel] : current.filter((item) => item !== channel);
    const next = { ...matrix, [event.id]: CHANNELS.map((item) => item.id).filter((id) => nextList.includes(id)) };
    setMessage('');
    if (controlled) onChange(next);
    else setOwn(next);
  };

  const columns = (group: string): TableColumn<NotificationEvent>[] => [
    {
      key: 'label',
      label: group,
      render: (_, event) => (
        <span className="notifications-matrix-event">
          <span className="notifications-matrix-label">{event.label}</span>
          {event.description && <span className="module-small">{event.description}</span>}
        </span>
      ),
    },
    ...CHANNELS.map(
      (channel): TableColumn<NotificationEvent> => ({
        key: channel.id,
        width: '4.5rem',
        align: 'center',
        label: (
          <span className="notifications-matrix-channel">
            <Icon name={channel.icon} size={14} />
            {channel.label}
          </span>
        ),
        render: (_, event) => {
          const locked = event.required?.includes(channel.id) ?? false;
          return (
            <Checkbox
              id={`${idPrefix}-${event.id}-${channel.id}`}
              size="sm"
              color="primary"
              checked={locked || (matrix[event.id] ?? []).includes(channel.id)}
              disabled={locked}
              title={locked ? '항상 보냅니다' : undefined}
              aria-label={`${event.label} — ${channel.label}${locked ? ' (항상 켜짐)' : ''}`}
              onChange={(change) => toggle(event, channel.id, change.target.checked)}
            />
          );
        },
      }),
    ),
  ];

  return (
    <div className="notifications-matrix">
      {groups.map((group) => (
        <Table
          key={group}
          size="sm"
          className="notifications-matrix-table"
          aria-label={`${group} 알림 채널`}
          columns={columns(group)}
          data={events.filter((event) => event.group === group)}
          rowKey={(event) => event.id}
        />
      ))}
      {!controlled && (
        <>
          {message && <Alert icon={<Icon name="check" size={20} />} description={message} />}
          <div className="module-row">
            <Button
              variant="surface"
              size="sm"
              disabled={!dirty}
              onClick={() => {
                setOwn(saved);
                setMessage('');
              }}
            >
              취소
            </Button>
            <Button
              color="primary"
              size="sm"
              disabled={!dirty}
              onClick={() => {
                setSaved(own);
                setMessage('알림 설정을 저장했습니다.');
              }}
            >
              설정 저장
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

const defaults = { email: true, mentions: true, updates: false, frequency: 'daily' };

function NotificationsList() {
  const [saved, setSaved] = useState(defaults);
  const [settings, setSettings] = useState(defaults);
  const [message, setMessage] = useState('');
  const dirty = JSON.stringify(saved) !== JSON.stringify(settings);
  return (
    <>
      {(
        [
          { key: 'email', title: '이메일 알림', hint: '작업과 프로젝트의 주요 변경 사항' },
          { key: 'mentions', title: '멘션 알림', hint: '나를 언급한 댓글과 메시지' },
          { key: 'updates', title: '제품 소식', hint: '새로운 기능과 개선 안내' },
        ] as const
      ).map((item) => (
        <SettingRow key={item.key} label={item.title} description={item.hint}>
          <Toggle
            id={`module-notice-${item.key}`}
            size="sm"
            color="primary"
            checked={settings[item.key]}
            onChange={(event) => {
              setSettings({ ...settings, [item.key]: event.target.checked });
              setMessage('');
            }}
          />
        </SettingRow>
      ))}
      <Fieldset
        hint={
          settings.email
            ? '이메일 알림을 모아 보내는 주기입니다.'
            : '이메일 알림을 켜면 주기를 선택할 수 있습니다.'
        }
      >
        <Label htmlFor="module-notice-frequency">이메일 발송 주기</Label>
        <Select
          id="module-notice-frequency"
          disabled={!settings.email}
          value={settings.frequency}
          onChange={(event) => {
            setSettings({ ...settings, frequency: event.target.value });
            setMessage('');
          }}
          options={[
            { value: 'instant', label: '변경될 때마다' },
            { value: 'daily', label: '하루에 한 번' },
            { value: 'weekly', label: '일주일에 한 번' },
          ]}
        />
      </Fieldset>
      {message && <Alert icon={<Icon name="check" size={20} />} description={message} />}
      <div className="module-row">
        <Button
          variant="surface"
          size="sm"
          disabled={!dirty}
          onClick={() => {
            setSettings(saved);
            setMessage('');
          }}
        >
          취소
        </Button>
        <Button
          color="primary"
          size="sm"
          disabled={!dirty}
          onClick={() => {
            setSaved(settings);
            setMessage('알림 설정을 저장했습니다.');
          }}
        >
          설정 저장
        </Button>
      </div>
    </>
  );
}
