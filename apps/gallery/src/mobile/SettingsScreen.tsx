import { useId, useState, type ReactNode } from 'react';
import {
  AppBar,
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Icon,
  List,
  Range,
  Toggle,
  applyAppearance,
  readAppearance,
  type IconName,
  type ListItem,
} from '@neowave/core';
import { NotificationsModule } from '../modules/NotificationsModule';
import { PasswordChangeModule } from '../modules/PasswordChangeModule';
import { ProfileModule, type ProfileValue } from '../modules/ProfileModule';
import { SessionsModule } from '../modules/SessionsModule';
import { LiveRegion } from '../shared/announce';
import { notify } from '../shared/toast';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';
import './mb-settings.css';

/**
 * NW-MB-SETTINGS — 앱 설정. 큰 제목 목록(core List 누르는 행 · Toggle 행) → 하위 화면(프로필 · 알림 종류 ·
 * 화면 · 언어 · 비밀번호 · 로그인 기기)은 오른쪽에서 밀려 들어오고 뒤로(또는 Escape)로 돌아온다.
 * 화면 모드는 이 휴대폰 화면에만 적용한다(갤러리 저장소는 건드리지 않는다). 로그아웃은 아래 시트로 묻는다.
 */
type Sub = 'profile' | 'alerts' | 'display' | 'language' | 'password' | 'sessions';
type Page = { kind: 'root' } | { kind: Sub };
type Mode = 'system' | 'light' | 'dark';

const TITLE: Record<Sub, string> = {
  profile: '프로필',
  alerts: '알림 종류',
  display: '화면',
  language: '언어',
  password: '비밀번호 변경',
  sessions: '로그인 기기',
};
const MODES: { id: Mode; label: string; icon: IconName }[] = [
  { id: 'system', label: '기기 설정 따르기', icon: 'smartphone' },
  { id: 'light', label: '라이트', icon: 'sun' },
  { id: 'dark', label: '다크', icon: 'moon' },
];
const LANGUAGES = ['한국어', 'English', '日本語'];
const TEXT_SIZES = ['아주 작게', '작게', '보통', '크게', '아주 크게'];

/** 행 앞 아이콘 — 회색 칸 안의 아이콘 */
function Lead({ icon }: { icon: IconName }) {
  return (
    <span className="mb-settings-lead" aria-hidden="true">
      <Icon name={icon} size={18} />
    </span>
  );
}

/** 고르는 목록(화면 모드 · 언어): 행을 누르면 고르고, 고른 행에 체크 */
function choiceItems<T extends string>(options: { id: T; label: string; icon?: IconName }[], value: T, pick: (id: T) => void): ListItem[] {
  return options.map((option) => ({
    id: option.id,
    leading: option.icon ? <Lead icon={option.icon} /> : undefined,
    content: option.label,
    label: `${option.label}${option.id === value ? ', 선택됨' : ''}`,
    trailing: option.id === value ? <Icon name="check" size={18} className="mb-settings-check" /> : undefined,
    onClick: () => pick(option.id),
  }));
}

export function SettingsScreen() {
  const stack = useMobileStack<Page>({ kind: 'root' });
  const id = useId();
  const [push, setPush] = useState(true);
  const [sound, setSound] = useState(true);
  // 처음 값은 지금 화면(갤러리가 넘겨준 모드)
  const [mode, setMode] = useState<Mode>(() => readAppearance().mode);
  const [textSize, setTextSize] = useState(2);
  const [language, setLanguage] = useState('한국어');
  const [profile, setProfile] = useState<ProfileValue>({ name: '김서준', email: 'seojun@neowave.example', photo: null });
  const name = profile.name;
  const [loggingOut, setLoggingOut] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [message, setMessage] = useState('');


  const page = stack.top;
  const toggleRow = (key: string, icon: IconName, label: string, checked: boolean, change: (on: boolean) => void, hint?: string): ListItem => ({
    id: key,
    leading: <Lead icon={icon} />,
    content: (
      <label htmlFor={`${id}-${key}`} className="mb-settings-toggle-label">
        {label}
        {hint && <span className="mb-settings-hint">{hint}</span>}
      </label>
    ),
    trailing: (
      <Toggle
        id={`${id}-${key}`}
        checked={checked}
        onChange={(event) => {
          change(event.target.checked);
          setMessage(`${label} ${event.target.checked ? '켬' : '끔'}`);
        }}
      />
    ),
  });
  const open = (sub: Sub, icon: IconName, trailing?: ReactNode): ListItem => ({
    id: sub,
    leading: <Lead icon={icon} />,
    content: TITLE[sub],
    trailing: trailing && <span className="mb-settings-value">{trailing}</span>,
    chevron: true,
    onClick: () => stack.push({ kind: sub }),
  });

  if (signedOut) {
    return (
      <MobileApp className="mb-settings" appBar={<AppBar title="설정" large />}>
        <div className="mb-settings-signed-out">
          <p>로그아웃했습니다.</p>
          <Button
            color="primary"
            onClick={() => {
              setSignedOut(false);
              setMessage('다시 로그인했습니다.');
            }}
          >
            다시 로그인
          </Button>
        </div>
        <LiveRegion message={message} />
      </MobileApp>
    );
  }

  if (page.kind !== 'root') {
    return (
      <MobileApp className="mb-settings" appBar={<AppBar title={TITLE[page.kind]} onBack={stack.pop} />}>
        <MobilePage stack={stack}>
          <MobileBody>
          {page.kind === 'profile' && (
            <MobileSection description="바꾸면 바로 저장돼요.">
              <ProfileModule idPrefix={`${id}-profile`} value={profile} onChange={setProfile} />
            </MobileSection>
          )}
          {page.kind === 'alerts' && (
            <MobileSection description={push ? undefined : '알림 받기가 꺼져 있어 아래 설정은 쓰이지 않습니다.'}>
              <NotificationsModule />
            </MobileSection>
          )}
          {page.kind === 'display' && (
            <>
              <MobileSection title="화면 모드" description="이 휴대폰 화면에만 적용돼요" box="flush">
                <List variant="plain" items={choiceItems(MODES, mode, (next) => {
                  setMode(next);
                  // 이 문서(휴대폰 화면)에만 — 저장하지 않는다
                  applyAppearance({ mode: next }, { storageKey: null });
                  setMessage(`화면 모드: ${MODES.find((item) => item.id === next)?.label}`);
                })} />
              </MobileSection>
              <MobileSection title={`글자 크기 · ${TEXT_SIZES[textSize]}`}>
                <Range
                  min={0}
                  max={4}
                  step={1}
                  value={textSize}
                  aria-label="글자 크기"
                  aria-valuetext={TEXT_SIZES[textSize]}
                  onChange={(event) => setTextSize(Number(event.target.value))}
                />
                <p className="mb-settings-sample" style={{ fontSize: `${0.8125 + textSize * 0.125}rem` }}>
                  오늘 할 일 3개 중 2개를 끝냈어요.
                </p>
              </MobileSection>
            </>
          )}
          {page.kind === 'language' && (
            <MobileSection box="flush">
            <List
              variant="plain"
              items={choiceItems(
                LANGUAGES.map((label) => ({ id: label, label })),
                language,
                (next) => {
                  setLanguage(next);
                  notify.info(`언어를 ${next}(으)로 바꿨습니다. 데모라 글자는 그대로예요.`);
                  stack.pop();
                },
              )}
            />
            </MobileSection>
          )}
          {page.kind === 'password' && (
            <MobileSection>
            <PasswordChangeModule
              idPrefix={`${id}-password`}
              columns={1}
              onChanged={() => {
                notify.success('비밀번호를 바꿨습니다.');
                stack.pop();
              }}
            />
            </MobileSection>
          )}
          {page.kind === 'sessions' && (
            <MobileSection>
              <SessionsModule />
            </MobileSection>
          )}
          </MobileBody>
        </MobilePage>
        <LiveRegion message={message} />
      </MobileApp>
    );
  }

  return (
    <MobileApp className="mb-settings" appBar={<AppBar title="설정" large />}>
      <MobilePage stack={stack}>
        <MobileBody>
        <MobileSection box="flush">
        <List
          variant="plain"
          className="mb-settings-profile"
          items={[
            {
              id: 'profile',
              leading: <Avatar name={name} src={profile.photo ?? undefined} size="md" />,
              content: (
                <span className="mb-settings-profile-text">
                  <strong>{name}</strong>
                  <span className="mb-settings-hint">{profile.email}</span>
                </span>
              ),
              label: `${name}, 프로필 보기`,
              chevron: true,
              onClick: () => stack.push({ kind: 'profile' }),
            },
          ]}
        />
        </MobileSection>
        <MobileSection title="알림" box="flush">
        <List
          variant="plain"
          items={[
            toggleRow('push', 'bell', '알림 받기', push, setPush),
            toggleRow('sound', 'volume-2', '소리', sound, setSound, '알림이 올 때 소리를 냅니다'),
            open('alerts', 'sliders-horizontal', push ? undefined : <Badge size="sm">꺼짐</Badge>),
          ]}
        />
        </MobileSection>
        <MobileSection title="화면과 언어" box="flush">
        <List
          variant="plain"
          items={[
            open('display', 'sun', MODES.find((item) => item.id === mode)?.label),
            open('language', 'globe', language),
          ]}
        />
        </MobileSection>
        <MobileSection title="계정 보안" box="flush">
          <List variant="plain" items={[open('password', 'lock'), open('sessions', 'smartphone', '3대')]} />
        </MobileSection>
        <MobileSection title="정보" box="flush">
        <List
          variant="plain"
          items={[
            { id: 'version', leading: <Lead icon="info" />, content: '버전', trailing: <span className="mb-settings-value">1.4.2 · 최신</span> },
            {
              id: 'help',
              leading: <Lead icon="circle-help" />,
              content: '고객센터',
              chevron: true,
              onClick: () => notify.info('고객센터는 데모라 열리지 않습니다.'),
            },
          ]}
        />
        </MobileSection>
        <MobileSection box="flush">
          <List
            variant="plain"
            items={[{ id: 'logout', leading: <Lead icon="log-out" />, content: '로그아웃', tone: 'error', onClick: () => setLoggingOut(true) }]}
          />
        </MobileSection>
        </MobileBody>
      </MobilePage>
      <BottomSheet
        open={loggingOut}
        onClose={() => setLoggingOut(false)}
        title="로그아웃할까요?"
        footer={
          <div className="mb-settings-sheet-actions">
            <Button
              color="error"
              block
              size="lg"
              onClick={() => {
                setLoggingOut(false);
                setSignedOut(true);
                setMessage('로그아웃했습니다.');
              }}
            >
              로그아웃
            </Button>
            <Button variant="surface" block size="lg" onClick={() => setLoggingOut(false)}>
              취소
            </Button>
          </div>
        }
      >
        <p className="mb-settings-sheet-text">이 기기에서만 로그아웃됩니다. 저장한 설정은 계정에 남아 있어요.</p>
      </BottomSheet>
      <LiveRegion message={message} />
    </MobileApp>
  );
}
