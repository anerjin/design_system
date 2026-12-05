import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Alert,
  AutoHeight,
  Badge,
  Button,
  Card,
  CopyButton,
  DescriptionList,
  FieldsetHint,
  Icon,
  Input,
  Join,
  Label,
  Modal,
  SectionHeading,
  Select,
  SettingRow,
  Table,
  Toggle,
  type TableColumn,
} from '@neowave/core';
import { AppearanceModule } from '../modules/AppearanceModule';
import { ApiKeysModule } from '../modules/ApiKeysModule';
import { DangerZoneModule } from '../modules/DangerZoneModule';
import { NOTIFICATION_DEFAULTS, NotificationsModule } from '../modules/NotificationsModule';
import { PasswordChangeModule } from '../modules/PasswordChangeModule';
import { ProfileModule } from '../modules/ProfileModule';
import { RolesMatrixModule } from '../modules/RolesMatrixModule';
import { SessionsModule } from '../modules/SessionsModule';
import { TwoFactorModule } from '../modules/TwoFactorModule';
import { UsageQuotaModule } from '../modules/UsageQuotaModule';
import { UsersAdminModule } from '../modules/UsersAdminModule';
import { downloadFile } from '../shared/download';
import { won } from '../shared/format';
import { longDate, relativeTime } from '../shared/time';
import { notify } from '../shared/toast';
import type { SettingsKey, SettingsSectionId, SettingsValues } from './settings-data';

/* 설정 섹션 본문 — 섹션마다 카드 몇 장, 카드 안은 기존 모듈 또는 라벨이 위에 붙은 두 칸 폼.
 * 저장 바가 다루는 값(values)은 화면이 들고, 즉시 일어나는 동작(로그아웃, 키 발급, 2단계 인증)은 모듈이 들고 있다. */

export interface SettingsSectionProps {
  /** 요소 id 앞부분 — 검색이 `<base>-<target>`으로 찾아간다 */
  base: string;
  values: SettingsValues;
  set: <K extends SettingsKey>(key: K, value: SettingsValues[K]) => void;
  /** 저장을 눌렀을 때 걸린 칸 → 문구 */
  errors: Partial<Record<SettingsKey, string>>;
}

/** 카드 한 장 — 제목·설명(SectionHeading sm)과 본문. 검색은 카드 id(`<base>-card-<name>`)로도 찾아온다 */
function Panel({
  base,
  name,
  title,
  description,
  actions,
  children,
}: {
  base: string;
  name: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const id = `${base}-card-${name}`;
  return (
    <Card variant="border" id={id} role="group" aria-labelledby={`${id}-title`} className="settings-card">
      <Card.Body className="settings-card-body">
        <SectionHeading size="sm" titleAs="h3" title={title} description={description} actions={actions} titleProps={{ id: `${id}-title` }} />
        {children}
      </Card.Body>
    </Card>
  );
}

/** 라벨이 위에 붙은 칸 하나(설정 폼의 두 칸 그리드 안) */
function Field({
  id,
  label,
  hint,
  error,
  wide,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? 'module-field settings-field-wide' : 'module-field'}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <FieldsetHint id={`${id}-hint`} key="error" color="error" icon>
          {error}
        </FieldsetHint>
      ) : (
        hint && <FieldsetHint id={`${id}-hint`}>{hint}</FieldsetHint>
      )}
    </div>
  );
}

const fieldProps = (id: string, error?: string, hint?: ReactNode) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error || hint ? `${id}-hint` : undefined,
});

const HOURS = Array.from({ length: 24 }, (_, hour) => {
  const value = String(hour).padStart(2, '0');
  return { value, label: `${value}:00` };
});

/* ---- 개인 ---------------------------------------------------------------- */

function ProfileSection({ base, values, set }: SettingsSectionProps) {
  const weekLabel = `${base}-weekStart-label`;
  return (
    <>
      <Panel base={base} name="profile" title="기본 정보" description="이름과 이메일은 멘션, 초대, 알림에 쓰입니다.">
        <ProfileModule value={values.profile} onChange={(next) => set('profile', next)} columns={2} idPrefix={`${base}-profile`} />
      </Panel>

      <Panel base={base} name="region" title="언어와 지역" description="날짜와 시간을 이 기준으로 보여 줍니다.">
        <div className="settings-form">
          <Field id={`${base}-language`} label="언어">
            <Select
              id={`${base}-language`}
              className="module-fill"
              value={values.language}
              onChange={(event) => set('language', event.target.value)}
              options={[
                { value: 'ko', label: '한국어' },
                { value: 'en', label: 'English' },
                { value: 'ja', label: '日本語' },
              ]}
            />
          </Field>
          <Field id={`${base}-timezone`} label="시간대">
            <Select
              id={`${base}-timezone`}
              className="module-fill"
              value={values.timezone}
              onChange={(event) => set('timezone', event.target.value)}
              options={[
                { value: 'Asia/Seoul', label: '서울 (GMT+9)' },
                { value: 'Asia/Tokyo', label: '도쿄 (GMT+9)' },
                { value: 'Europe/London', label: '런던 (GMT+0)' },
                { value: 'America/Los_Angeles', label: '로스앤젤레스 (GMT−8)' },
              ]}
            />
          </Field>
          <Field id={`${base}-dateFormat`} label="날짜 형식">
            <Select
              id={`${base}-dateFormat`}
              className="module-fill"
              value={values.dateFormat}
              onChange={(event) => set('dateFormat', event.target.value)}
              options={[
                { value: 'ymd', label: '2026. 12. 5.' },
                { value: 'long', label: '2026년 12월 5일' },
                { value: 'mdy', label: '12/05/2026' },
              ]}
            />
          </Field>
          <div className="module-field">
            <Label id={weekLabel}>한 주의 시작</Label>
            <Join segmented role="group" aria-labelledby={weekLabel} className="settings-segmented">
              {(
                [
                  ['sun', '일요일'],
                  ['mon', '월요일'],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  id={value === 'sun' ? `${base}-weekStart` : undefined}
                  size="sm"
                  aria-pressed={values.weekStart === value}
                  onClick={() => set('weekStart', value)}
                >
                  {label}
                </Button>
              ))}
            </Join>
          </div>
        </div>
      </Panel>

      <Panel base={base} name="privacy" title="공개 범위">
        <div className="settings-rows">
          <SettingRow label="프로필 공개" description="워크스페이스 밖의 사람도 이름과 사진을 볼 수 있습니다." htmlFor={`${base}-publicProfile`}>
            <Toggle id={`${base}-publicProfile`} color="primary" checked={values.publicProfile} onChange={(event) => set('publicProfile', event.target.checked)} />
          </SettingRow>
          <SettingRow label="활동 상태 표시" description="접속해 있으면 사진 옆에 초록 점이 보입니다." htmlFor={`${base}-showStatus`}>
            <Toggle id={`${base}-showStatus`} color="primary" checked={values.showStatus} onChange={(event) => set('showStatus', event.target.checked)} />
          </SettingRow>
        </div>
      </Panel>
    </>
  );
}

function AppearanceSection({ base }: SettingsSectionProps) {
  return (
    <Panel base={base} name="appearance" title="모양" description="이 데모에서는 아래 미리보기에만 적용됩니다.">
      <AppearanceModule styles />
    </Panel>
  );
}

function NotificationsSection({ base, values, set }: SettingsSectionProps) {
  const quietLabel = `${base}-quiet-label`;
  const isDefault = JSON.stringify(values.notices) === JSON.stringify(NOTIFICATION_DEFAULTS);
  return (
    <>
      <Panel
        base={base}
        name="notices"
        title="알림 받을 곳"
        description="칸을 눌러 켜고 끕니다. 보안 알림의 이메일은 끌 수 없습니다."
        actions={
          <Button size="sm" variant="ghost" disabled={isDefault} onClick={() => set('notices', NOTIFICATION_DEFAULTS)}>
            기본값으로
          </Button>
        }
      >
        <NotificationsModule variant="matrix" value={values.notices} onChange={(next) => set('notices', next)} idPrefix={`${base}-notice`} />
      </Panel>

      <Panel base={base} name="delivery" title="보내는 때">
        <div className="settings-form">
          <Field id={`${base}-digest`} label="이메일 요약" hint="바로 보내지 않는 알림을 모아 한 통으로 보냅니다.">
            <Select
              {...fieldProps(`${base}-digest`, undefined, true)}
              className="module-fill"
              value={values.digest}
              onChange={(event) => set('digest', event.target.value)}
              options={[
                { value: 'instant', label: '모으지 않고 바로' },
                { value: 'daily', label: '하루 한 번, 오전 9시' },
                { value: 'weekly', label: '일주일에 한 번, 월요일' },
              ]}
            />
          </Field>
          <div className="module-field">
            <Label id={quietLabel} htmlFor={`${base}-quietFrom`}>
              방해 금지 시간
            </Label>
            <div className="settings-range" role="group" aria-labelledby={quietLabel}>
              <Select
                id={`${base}-quietFrom`}
                aria-label="시작"
                value={values.quietFrom}
                onChange={(event) => set('quietFrom', event.target.value)}
                options={HOURS}
              />
              <span aria-hidden="true">–</span>
              <Select aria-label="끝" value={values.quietTo} onChange={(event) => set('quietTo', event.target.value)} options={HOURS} />
            </div>
            <FieldsetHint>이 시간에는 푸시를 보내지 않고 앱 안에만 쌓아 둡니다.</FieldsetHint>
          </div>
        </div>
        <div className="settings-rows">
          <SettingRow label="주말에는 푸시 끄기" description="토요일과 일요일에는 멘션도 앱 안에만 쌓아 둡니다." htmlFor={`${base}-quietWeekend`}>
            <Toggle id={`${base}-quietWeekend`} color="primary" checked={values.quietWeekend} onChange={(event) => set('quietWeekend', event.target.checked)} />
          </SettingRow>
        </div>
      </Panel>
    </>
  );
}

const SETUP_KEY = 'JBSWY3DPEHPK3PXP';

function SecuritySection({ base, values, set }: SettingsSectionProps) {
  const [twoFactor, setTwoFactor] = useState<{ on: boolean; since: number }>({ on: false, since: 0 });
  const [setupOpen, setSetupOpen] = useState(false);
  const [offOpen, setOffOpen] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <Panel base={base} name="password" title="비밀번호" description="바꾸면 이 기기를 뺀 모든 기기에서 다시 로그인해야 합니다.">
        <PasswordChangeModule columns={2} idPrefix={`${base}-password`} />
      </Panel>

      <Panel base={base} name="two-factor" title="2단계 인증" description="로그인할 때 비밀번호에 더해 인증 앱의 코드를 한 번 더 확인합니다.">
        <div className="settings-status" data-on={twoFactor.on || undefined}>
          <span className="settings-status-icon" aria-hidden="true">
            <Icon name={twoFactor.on ? 'check' : 'smartphone'} size={18} />
          </span>
          <span className="settings-status-text">
            <strong>
              인증 앱{' '}
              <Badge size="sm" variant="soft" color={twoFactor.on ? 'success' : 'warning'}>
                {twoFactor.on ? '켜짐' : '꺼짐'}
              </Badge>
            </strong>
            <span className="module-small">
              {twoFactor.on ? `${relativeTime(twoFactor.since)} 켰습니다 · 복구 코드 10개 남음` : '지금은 비밀번호만으로 로그인할 수 있습니다.'}
            </span>
          </span>
          <Button
            id={`${base}-two-factor`}
            size="sm"
            color={twoFactor.on ? undefined : 'primary'}
            variant={twoFactor.on ? 'outline' : undefined}
            onClick={() => (twoFactor.on ? setOffOpen(true) : setSetupOpen(true))}
          >
            {twoFactor.on ? '끄기…' : '켜기'}
          </Button>
        </div>
      </Panel>

      <Panel base={base} name="sessions" title="로그인한 기기" description="모르는 기기가 있으면 로그아웃시키고 비밀번호를 바꾸세요.">
        <SessionsModule />
      </Panel>

      <Panel base={base} name="login" title="로그인 보호">
        <div className="settings-rows">
          <SettingRow label="새 기기 로그인 알림" description="처음 보는 기기에서 로그인하면 이메일과 푸시로 알립니다." htmlFor={`${base}-loginAlert`}>
            <Toggle id={`${base}-loginAlert`} color="primary" checked={values.loginAlert} onChange={(event) => set('loginAlert', event.target.checked)} />
          </SettingRow>
          <SettingRow label="자동 로그아웃" description="이 기간 동안 활동이 없으면 로그아웃합니다." htmlFor={`${base}-sessionTimeout`}>
            <Select
              id={`${base}-sessionTimeout`}
              size="sm"
              className="settings-row-select"
              value={values.sessionTimeout}
              onChange={(event) => set('sessionTimeout', event.target.value)}
              options={[
                { value: '1d', label: '1일' },
                { value: '7d', label: '7일' },
                { value: '30d', label: '30일' },
                { value: 'never', label: '안 함' },
              ]}
            />
          </SettingRow>
        </div>
      </Panel>

      <Modal open={setupOpen} onClose={() => setSetupOpen(false)} size="sm" title="2단계 인증 켜기">
        <div className="module-form">
          <p className="settings-setup">
            인증 앱(Google Authenticator, 1Password 등)에서 계정을 추가하고 이 키를 입력하세요. 그다음 앱에 보이는 코드를 아래에 넣습니다.
            <span className="settings-secret">
              <code>{SETUP_KEY.replace(/(.{4})/g, '$1 ').trim()}</code>
              <CopyButton value={SETUP_KEY} iconOnly label="설정 키 복사" size="xs" variant="ghost" />
            </span>
          </p>
          {setupOpen && (
            <TwoFactorModule
              method="app"
              rememberDays={0}
              onVerified={() => {
                timer.current = window.setTimeout(() => {
                  setSetupOpen(false);
                  setTwoFactor({ on: true, since: Date.now() });
                  notify.success('2단계 인증을 켰습니다.', { autoClose: 2500 });
                }, 900);
              }}
            />
          )}
        </div>
      </Modal>

      <Modal
        open={offOpen}
        onClose={() => setOffOpen(false)}
        size="sm"
        title="2단계 인증을 끌까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setOffOpen(false)}>
              취소
            </Button>
            <Button
              color="error"
              onClick={() => {
                setOffOpen(false);
                setTwoFactor({ on: false, since: 0 });
                notify.info('2단계 인증을 껐습니다.', { autoClose: 2500 });
              }}
            >
              끄기
            </Button>
          </>
        }
      >
        <p className="module-muted">끄면 비밀번호만 알면 누구든 로그인할 수 있습니다. 복구 코드도 함께 지워집니다.</p>
      </Modal>
    </>
  );
}

/* ---- 워크스페이스 -------------------------------------------------------- */

function GeneralSection({ base, values, set, errors }: SettingsSectionProps) {
  const slugHint = `https://neowave.app/${values.workspaceSlug || '…'}`;
  return (
    <>
      <Panel base={base} name="workspace" title="워크스페이스">
        <div className="settings-form">
          <Field id={`${base}-workspaceName`} label="이름" error={errors.workspaceName}>
            <Input
              {...fieldProps(`${base}-workspaceName`, errors.workspaceName)}
              className="module-fill"
              maxLength={40}
              value={values.workspaceName}
              onChange={(event) => set('workspaceName', event.target.value)}
            />
          </Field>
          <Field id={`${base}-workspaceSlug`} label="주소" hint={slugHint} error={errors.workspaceSlug}>
            <Input
              {...fieldProps(`${base}-workspaceSlug`, errors.workspaceSlug, slugHint)}
              className="module-fill"
              autoComplete="off"
              spellCheck={false}
              value={values.workspaceSlug}
              onChange={(event) => set('workspaceSlug', event.target.value.toLowerCase())}
            />
          </Field>
        </div>
      </Panel>

      <Panel base={base} name="join" title="가입과 초대" description="새 멤버가 들어오는 길과 처음 받는 역할입니다.">
        <div className="settings-rows">
          <SettingRow label="기본 역할" description="초대받아 들어온 사람의 첫 역할입니다." htmlFor={`${base}-defaultRole`}>
            <Select
              id={`${base}-defaultRole`}
              size="sm"
              className="settings-row-select"
              value={values.defaultRole}
              onChange={(event) => set('defaultRole', event.target.value)}
              options={[
                { value: 'admin', label: '관리자' },
                { value: 'member', label: '멤버' },
                { value: 'viewer', label: '뷰어' },
              ]}
            />
          </SettingRow>
          <div>
            <SettingRow label="초대 링크" description="링크를 가진 누구나 참여를 요청할 수 있습니다." htmlFor={`${base}-inviteLinks`}>
              <Toggle id={`${base}-inviteLinks`} color="primary" checked={values.inviteLinks} onChange={(event) => set('inviteLinks', event.target.checked)} />
            </SettingRow>
            <AutoHeight>
              {values.inviteLinks && (
                <div className="settings-subrow">
                  <code className="settings-code">neowave.app/join/{values.workspaceSlug}</code>
                  <CopyButton value={`https://neowave.app/join/${values.workspaceSlug}`} label="링크 복사" size="xs" variant="surface" />
                </div>
              )}
            </AutoHeight>
          </div>
          <div>
            <SettingRow label="도메인 자동 가입" description="이 도메인 이메일로 가입하면 승인 없이 들어옵니다." htmlFor={`${base}-domainJoin`}>
              <Toggle id={`${base}-domainJoin`} color="primary" checked={values.domainJoin} onChange={(event) => set('domainJoin', event.target.checked)} />
            </SettingRow>
            <AutoHeight>
              {values.domainJoin && (
                <div className="settings-subrow settings-form">
                  <Field id={`${base}-domain`} label="도메인" error={errors.domain}>
                    <Input
                      {...fieldProps(`${base}-domain`, errors.domain)}
                      className="module-fill"
                      leftIcon={<Icon name="at-sign" size={14} />}
                      autoComplete="off"
                      spellCheck={false}
                      value={values.domain}
                      onChange={(event) => set('domain', event.target.value)}
                    />
                  </Field>
                </div>
              )}
            </AutoHeight>
          </div>
        </div>
      </Panel>
    </>
  );
}

function MembersSection({ base }: SettingsSectionProps) {
  return (
    <>
      <Panel base={base} name="members" title="멤버" description="이름이나 이메일로 찾고, 역할을 바꾸거나 새 멤버를 초대합니다.">
        <UsersAdminModule />
      </Panel>
      <Panel base={base} name="roles" title="역할별 권한" description="역할마다 할 수 있는 일입니다. 관리자 권한은 바꿀 수 없습니다.">
        <RolesMatrixModule />
      </Panel>
    </>
  );
}

interface Invoice {
  id: string;
  at: number;
  item: string;
  amount: number;
  status: 'paid' | 'refunded';
}

const INVOICES: Invoice[] = [
  { id: 'INV-2612', at: new Date(2026, 11, 1).getTime(), item: 'Team 요금제 · 12월', amount: 39000, status: 'paid' },
  { id: 'INV-2611', at: new Date(2026, 10, 1).getTime(), item: 'Team 요금제 · 11월', amount: 39000, status: 'paid' },
  { id: 'INV-2610', at: new Date(2026, 9, 1).getTime(), item: 'Team 요금제 · 10월 + 좌석 2개', amount: 46800, status: 'paid' },
  { id: 'INV-2609', at: new Date(2026, 8, 14).getTime(), item: '좌석 2개 추가 (일할 계산)', amount: 3900, status: 'refunded' },
];

const invoiceColumns: TableColumn<Invoice>[] = [
  { key: 'at', label: '날짜', render: (_, row) => longDate(row.at) },
  { key: 'item', label: '내역' },
  { key: 'amount', label: '금액', align: 'right', render: (_, row) => <span className="settings-num">{won(row.amount)}</span> },
  {
    key: 'status',
    label: '상태',
    render: (_, row) => (
      <Badge size="sm" variant="soft" color={row.status === 'paid' ? 'success' : undefined}>
        {row.status === 'paid' ? '결제됨' : '환불됨'}
      </Badge>
    ),
  },
  {
    key: 'receipt',
    label: <span className="nw-sr-only">영수증</span>,
    align: 'right',
    render: (_, row) => (
      <Button
        size="xs"
        variant="ghost"
        leftIcon={<Icon name="download" size={14} />}
        aria-label={`${longDate(row.at)} 영수증 받기`}
        onClick={() =>
          downloadFile(
            `neowave-${row.id}.txt`,
            [`네오웨이브 영수증 ${row.id}`, `날짜: ${longDate(row.at)}`, `내역: ${row.item}`, `금액: ${won(row.amount)}`, '(데모 영수증입니다)'].join('\n'),
          )
        }
      >
        영수증
      </Button>
    ),
  },
];

function BillingSection({ base, values, set, errors }: SettingsSectionProps) {
  return (
    <>
      <Panel base={base} name="usage" title="사용량" description="이번 결제 주기의 사용량입니다. 한도에 가까우면 요금제를 올리세요.">
        <UsageQuotaModule />
      </Panel>

      <Panel
        base={base}
        name="invoices"
        title="결제 수단과 청구서"
        actions={
          <Button size="sm" variant="surface" leftIcon={<Icon name="credit-card" size={14} />} onClick={() => notify.info('결제 수단 변경 창을 엽니다. (데모)', { autoClose: 2500 })}>
            결제 수단 변경
          </Button>
        }
      >
        <DescriptionList
          layout="side"
          divided
          items={[
            { label: '결제 수단', value: '신용카드 •••• 4242 · 만료 08/28' },
            { label: '다음 결제', value: `${longDate(new Date(2027, 0, 1).getTime())} · ${won(39000)}` },
          ]}
        />
        <div className="settings-form">
          <Field id={`${base}-billingEmail`} label="청구서 받을 이메일" error={errors.billingEmail}>
            <Input
              {...fieldProps(`${base}-billingEmail`, errors.billingEmail)}
              type="email"
              className="module-fill"
              value={values.billingEmail}
              onChange={(event) => set('billingEmail', event.target.value)}
            />
          </Field>
        </div>
        <Table size="sm" aria-label="청구서" className="settings-invoices" columns={invoiceColumns} data={INVOICES} rowKey={(row) => row.id} />
      </Panel>
    </>
  );
}

function ApiSection({ base }: SettingsSectionProps) {
  return (
    <Panel base={base} name="api" title="API 키" description="키는 만든 순간에만 전체가 보입니다. 필요한 권한만 주고, 쓰지 않는 키는 폐기하세요.">
      <ApiKeysModule />
    </Panel>
  );
}

const ADMINS = [
  { value: 'hayun', label: '이하윤 · 관리자' },
  { value: 'minseo', label: '정민서 · 관리자' },
];

function DangerSection({ base, values }: SettingsSectionProps) {
  const [owner, setOwner] = useState('김서준(나)');
  const [nextOwner, setNextOwner] = useState(ADMINS[0].value);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const nextName = ADMINS.find((item) => item.value === nextOwner)?.label.split(' · ')[0] ?? '';
  const isMine = owner.endsWith('(나)');

  return (
    <>
      <Panel base={base} name="transfer" title="소유권 이전" description={`지금 소유자: ${owner}. 넘기면 결제와 워크스페이스 삭제는 새 소유자만 할 수 있습니다.`}>
        {isMine ? (
          <div className="settings-inline-form">
            <Select
              id={`${base}-transfer`}
              size="sm"
              aria-label="새 소유자"
              value={nextOwner}
              onChange={(event) => setNextOwner(event.target.value)}
              options={ADMINS}
            />
            <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
              이전…
            </Button>
          </div>
        ) : (
          <Alert color="info" description={`${owner} 님이 소유자입니다. 되돌리려면 새 소유자에게 요청하세요.`} />
        )}
      </Panel>

      <div id={`${base}-card-danger`} className="settings-danger">
        <DangerZoneModule
          subject="워크스페이스"
          title="워크스페이스 삭제"
          confirmName={values.workspaceSlug}
          description="워크스페이스를 지우면 모든 프로젝트와 파일, 멤버의 접근 권한이 함께 사라집니다."
          consequences={['프로젝트 48개와 파일 3,912개가 지워집니다.', '멤버 12명이 더 이상 들어올 수 없습니다.', 'API 키 3개와 연동이 모두 멈춥니다.']}
          exportDescription="모든 프로젝트, 파일, 멤버 목록과 활동 기록을 ZIP 파일 하나로 받습니다."
          exportSteps={['멤버 목록', '프로젝트 48개', '파일 3,912개', '활동 기록']}
          exportSize="1.2 GB"
        />
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        size="sm"
        title={`${nextName} 님에게 넘길까요?`}
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirmOpen(false)}>
              취소
            </Button>
            <Button
              color="error"
              onClick={() => {
                setConfirmOpen(false);
                setOwner(nextName);
                notify.success(`소유권을 ${nextName} 님에게 넘겼습니다.`, { autoClose: 3000 });
              }}
            >
              소유권 넘기기
            </Button>
          </>
        }
      >
        <p className="module-muted">넘긴 뒤에는 관리자로 남고, 결제와 워크스페이스 삭제는 할 수 없습니다.</p>
      </Modal>
    </>
  );
}

export const SETTINGS_SECTION_BODY: Record<SettingsSectionId, (props: SettingsSectionProps) => ReactNode> = {
  profile: ProfileSection,
  appearance: AppearanceSection,
  notifications: NotificationsSection,
  security: SecuritySection,
  general: GeneralSection,
  members: MembersSection,
  billing: BillingSection,
  api: ApiSection,
  danger: DangerSection,
};
