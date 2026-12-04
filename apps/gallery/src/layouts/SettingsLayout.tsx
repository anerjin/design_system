import './settings.css';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Highlight,
  Icon,
  Input,
  Modal,
  Radio,
  RadioGroup,
  Select,
  Toggle,
  toast,
  type IconName,
} from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { TOAST_PLACEMENT } from '../shared/clipboard';
import { prefersReducedMotion, scrollBehavior } from '../shared/motion';

type SectionId = 'account' | 'notifications' | 'security' | 'billing' | 'integrations' | 'team' | 'danger';

const SECTIONS: { id: SectionId; label: string; icon: IconName; description: string }[] = [
  { id: 'account', label: '계정', icon: 'user-round', description: '이름, 언어, 시간대처럼 나를 나타내는 정보입니다.' },
  { id: 'notifications', label: '알림', icon: 'bell', description: '언제, 어떤 방법으로 알림을 받을지 정합니다.' },
  { id: 'security', label: '보안', icon: 'lock', description: '로그인 보호와 세션 설정입니다.' },
  { id: 'billing', label: '결제', icon: 'credit-card', description: '요금제와 결제 수단, 청구서 받는 곳입니다.' },
  { id: 'integrations', label: '통합', icon: 'puzzle', description: '함께 쓰는 서비스와 연결합니다.' },
  { id: 'team', label: '팀', icon: 'users', description: '새 멤버의 기본 권한과 가입 방식입니다.' },
  { id: 'danger', label: '위험 구역', icon: 'triangle-alert', description: '되돌릴 수 없는 작업입니다.' },
];

const INITIAL = {
  name: '김서준',
  email: 'seojun@neowave.example',
  language: 'ko',
  timezone: 'Asia/Seoul',
  publicProfile: true,
  mentionMail: true,
  commentMail: false,
  weeklyReport: true,
  push: 'mentions',
  quietFrom: '22',
  quietTo: '08',
  twoFactor: true,
  loginAlert: true,
  sessionTimeout: '7d',
  billingEmail: 'billing@neowave.example',
  yearly: false,
  slack: true,
  github: true,
  figma: false,
  calendar: false,
  defaultRole: 'member',
  inviteLinks: true,
  domain: 'neowave.example',
};
type Values = typeof INITIAL;
type Key = keyof Values;

/** 검색으로 찾을 수 있는 설정 — 라벨과 다른 이름 */
const INDEX: { key: Key; label: string; section: SectionId; keywords?: string }[] = [
  { key: 'name', label: '이름', section: 'account' },
  { key: 'email', label: '이메일 주소', section: 'account', keywords: 'email' },
  { key: 'language', label: '언어', section: 'account', keywords: 'language 한국어 english' },
  { key: 'timezone', label: '시간대', section: 'account', keywords: 'timezone' },
  { key: 'publicProfile', label: '프로필 공개', section: 'account' },
  { key: 'mentionMail', label: '멘션 이메일', section: 'notifications', keywords: 'mention 알림' },
  { key: 'commentMail', label: '댓글 이메일', section: 'notifications', keywords: 'comment' },
  { key: 'weeklyReport', label: '주간 리포트', section: 'notifications', keywords: 'weekly' },
  { key: 'push', label: '푸시 알림', section: 'notifications', keywords: 'push 모바일' },
  { key: 'quietFrom', label: '방해 금지 시간', section: 'notifications', keywords: 'dnd 조용' },
  { key: 'twoFactor', label: '2단계 인증', section: 'security', keywords: '2fa otp mfa' },
  { key: 'loginAlert', label: '새 기기 로그인 알림', section: 'security' },
  { key: 'sessionTimeout', label: '자동 로그아웃', section: 'security', keywords: 'session timeout 세션' },
  { key: 'billingEmail', label: '청구서 받을 이메일', section: 'billing', keywords: 'invoice 영수증' },
  { key: 'yearly', label: '연간 결제', section: 'billing', keywords: 'yearly annual' },
  { key: 'slack', label: 'Slack', section: 'integrations' },
  { key: 'github', label: 'GitHub', section: 'integrations' },
  { key: 'figma', label: 'Figma', section: 'integrations' },
  { key: 'calendar', label: 'Google Calendar', section: 'integrations', keywords: '캘린더 일정' },
  { key: 'defaultRole', label: '기본 역할', section: 'team', keywords: 'role 권한' },
  { key: 'inviteLinks', label: '초대 링크', section: 'team', keywords: 'invite' },
  { key: 'domain', label: '도메인 자동 가입', section: 'team', keywords: 'domain' },
];

/** 한 줄에 컨트롤이 둘인 설정 — 둘째 값은 첫째 값의 줄(변경 표시)과 섹션(내비 점)을 따른다 */
const ROW_OF: Partial<Record<Key, Key>> = { quietTo: 'quietFrom' };

/** React 18·19 어느 쪽에서도 inert가 걸리도록 속성 문자열 대신 DOM 프로퍼티로 건다 */
const inertWhen = (on: boolean) => (node: HTMLElement | null) => {
  if (node) node.inert = on;
};

const HOURS = Array.from({ length: 24 }, (_, h) => ({ value: String(h).padStart(2, '0'), label: `${String(h).padStart(2, '0')}:00` }));
const WORKSPACE = 'neowave-design';

export function SettingsLayout() {
  const id = useId();
  const [saved, setSaved] = useState<Values>(INITIAL);
  const [values, setValues] = useState<Values>(INITIAL);
  const [active, setActive] = useState<SectionId>('account');
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState<'idle' | 'saving' | 'done'>('idle');
  const [flash, setFlash] = useState<Key | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const jumping = useRef(0);

  const dirty = (Object.keys(values) as Key[]).filter((key) => values[key] !== saved[key]);
  const showBar = dirty.length > 0 || saving !== 'idle';

  const set = <K extends Key>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (saving === 'done') setSaving('idle');
  };

  // 스크롤하면 지금 읽는 섹션을 내비에서 표시한다 (본문 위쪽 1/3 지점에 걸친 섹션)
  useEffect(() => {
    const root = mainRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < jumping.current) return; // 내비로 이동하는 동안은 따라가지 않는다
        const hit = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id.replace(`${id}-`, '') as SectionId);
      },
      { root, rootMargin: '0px 0px -66% 0px', threshold: 0 },
    );
    SECTIONS.forEach((section) => {
      const element = document.getElementById(`${id}-${section.id}`);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [id]);


  /** 섹션이나 설정 한 줄로 이동한다. moveFocus가 false면(좁은 화면의 섹션 Select) 포커스는 그 자리에 둔다 */
  const goTo = (section: SectionId, focusKey?: Key, moveFocus = true) => {
    setActive(section);
    jumping.current = Date.now() + 700;
    const target = focusKey ? document.getElementById(`${id}-field-${focusKey}`) : document.getElementById(`${id}-${section}`);
    const root = mainRef.current;
    // 설정 본문만 스크롤한다 — scrollIntoView는 갤러리 창까지 움직인다
    if (target && root) {
      const offset = target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
      const top = focusKey
        ? offset - (root.clientHeight - target.offsetHeight) / 2
        : offset - (parseFloat(getComputedStyle(target).scrollMarginTop) || 16);
      root.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
    }
    if (!moveFocus) return;
    if (focusKey) {
      setFlash(focusKey);
      // 그사이 다른 설정으로 옮겨 갔으면 그 깜빡임은 지우지 않는다
      window.setTimeout(() => setFlash((current) => (current === focusKey ? null : current)), 1400);
      window.setTimeout(() => target?.querySelector<HTMLElement>('input, select, button')?.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 400);
    } else {
      document.getElementById(`${id}-${section}-title`)?.focus({ preventScroll: true });
    }
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return INDEX.filter((item) => `${item.label} ${item.keywords ?? ''} ${SECTIONS.find((s) => s.id === item.section)?.label}`.toLowerCase().includes(q));
  }, [query]);

  /** 설정 한 줄의 컨트롤에 포커스 — 저장 바가 사라질 때 포커스가 빠지지 않게 쓴다 */
  const focusField = (key: Key | undefined) => {
    if (!key) return;
    const field = document.getElementById(`${id}-field-${ROW_OF[key] ?? key}`);
    field?.querySelector<HTMLElement>('input, select, textarea, button')?.focus({ preventScroll: true });
  };

  const revert = () => {
    const first = dirty[0];
    setValues(saved);
    requestAnimationFrame(() => focusField(first));
  };

  const save = () => {
    // 저장 중에는 버튼이 비활성이 되고, 끝나면 바가 사라진다 — 마지막으로 바꾼 설정으로 포커스를 옮기고 진행은 바의 aria-live로 알린다
    focusField(dirty[dirty.length - 1]);
    setSaving('saving');
    window.setTimeout(() => {
      setSaved(values);
      setSaving('done');
      window.setTimeout(() => setSaving((state) => (state === 'done' ? 'idle' : state)), 1600);
    }, 900);
  };

  /** 라벨·설명과 컨트롤 한 줄 */
  const row = (key: Key, label: string, description: string | null, control: ReactNode, labelFor = true, icon?: IconName) => (
    <div key={key} id={`${id}-field-${key}`} className="settings-row" data-flash={flash === key || undefined} data-dirty={dirty.some((changed) => (ROW_OF[changed] ?? changed) === key) || undefined}>
      {icon && (
        <span className="settings-row-icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
      )}
      <div className="settings-row-text">
        {labelFor ? (
          <label htmlFor={`${id}-${key}`} className="settings-row-label">
            {label}
          </label>
        ) : (
          <span className="settings-row-label" id={`${id}-${key}-label`}>
            {label}
          </span>
        )}
        {description && <span className="settings-row-desc">{description}</span>}
      </div>
      <div className="settings-row-control">{control}</div>
    </div>
  );

  const toggle = (key: Key, label: string, description: string | null) =>
    row(
      key,
      label,
      description,
      <Toggle id={`${id}-${key}`} checked={values[key] as boolean} onChange={(event) => set(key, event.target.checked as never)} />,
    );

  const section = (sectionId: SectionId, children: ReactNode) => {
    const meta = SECTIONS.find((s) => s.id === sectionId)!;
    return (
      <section id={`${id}-${sectionId}`} className="settings-section" data-danger={sectionId === 'danger' || undefined} aria-labelledby={`${id}-${sectionId}-title`}>
        <header className="settings-section-head">
          <h2 id={`${id}-${sectionId}-title`} tabIndex={-1} className="settings-section-title">
            {meta.label}
          </h2>
          <p className="settings-section-desc">{meta.description}</p>
        </header>
        <div className="settings-card">{children}</div>
      </section>
    );
  };

  return (
    <div className="settings-layout">
      <aside className="settings-nav" aria-label="설정 메뉴">
        <Input
          size="sm"
          type="search"
          className="module-fill"
          leftIcon={<Icon name="search" size={14} />}
          placeholder="설정 검색"
          aria-label="설정 검색"
          aria-controls={`${id}-results`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {/* 결과 목록 전체 대신 개수만 알린다 */}
        <LiveRegion message={query.trim() ? (results.length ? `설정 ${results.length}개` : '맞는 설정이 없습니다') : ''} />
        {query.trim() ? (
          <div id={`${id}-results`} className="settings-results" role="region" aria-label="검색 결과">
            {results.length ? (
              <ul>
                {results.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      className="settings-result"
                      onClick={() => {
                        goTo(item.section, item.key);
                        setQuery('');
                      }}
                    >
                      <span>{item.label}</span>
                      <span className="settings-result-section">{SECTIONS.find((s) => s.id === item.section)?.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="settings-results-empty">‘{query.trim()}’에 맞는 설정이 없습니다.</p>
            )}
          </div>
        ) : (
          <nav aria-label="설정 섹션">
            <Highlight mode="active" activeSelector='[aria-current="true"]' className="settings-nav-list">
              {SECTIONS.map((item) => (
                <a
                  key={item.id}
                  href={`#${id}-${item.id}`}
                  className="settings-nav-item"
                  data-danger={item.id === 'danger' || undefined}
                  aria-current={active === item.id ? 'true' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    goTo(item.id);
                  }}
                >
                  <Icon name={item.icon} size={16} />
                  {item.label}
                  {dirty.some((key) => INDEX.find((i) => i.key === (ROW_OF[key] ?? key))?.section === item.id) && (
                    <span className="settings-nav-dot" aria-label="저장하지 않은 변경" />
                  )}
                </a>
              ))}
            </Highlight>
          </nav>
        )}
      </aside>

      <main ref={mainRef} className="settings-main" aria-label="설정">
        <div className="settings-mobile-nav">
          <Select
            size="sm"
            aria-label="설정 섹션 이동"
            value={active}
            onChange={(event) => goTo(event.target.value as SectionId, undefined, false)}
            options={SECTIONS.map((item) => ({ value: item.id, label: item.label }))}
          />
        </div>

        <div className="settings-content">
          {section(
            'account',
            <>
              <div className="settings-profile">
                <Avatar size="lg" initials={values.name.slice(-2) || '?'} color="primary" />
                <div>
                  <strong>{values.name || '이름 없음'}</strong>
                  <span className="settings-row-desc">{values.email}</span>
                </div>
              </div>
              {row('name', '이름', '팀원에게 보이는 이름입니다.', <Input id={`${id}-name`} size="sm" value={values.name} onChange={(e) => set('name', e.target.value)} />)}
              {row('email', '이메일 주소', '로그인과 알림에 씁니다.', <Input id={`${id}-email`} size="sm" type="email" value={values.email} onChange={(e) => set('email', e.target.value)} />)}
              {row(
                'language',
                '언어',
                null,
                <Select id={`${id}-language`} size="sm" value={values.language} onChange={(e) => set('language', e.target.value)} options={[{ value: 'ko', label: '한국어' }, { value: 'en', label: 'English' }, { value: 'ja', label: '日本語' }]} />,
              )}
              {row(
                'timezone',
                '시간대',
                '일정과 알림 시간의 기준입니다.',
                <Select id={`${id}-timezone`} size="sm" value={values.timezone} onChange={(e) => set('timezone', e.target.value)} options={[{ value: 'Asia/Seoul', label: '서울 (GMT+9)' }, { value: 'Asia/Tokyo', label: '도쿄 (GMT+9)' }, { value: 'Europe/London', label: '런던 (GMT+0)' }, { value: 'America/Los_Angeles', label: 'LA (GMT−8)' }]} />,
              )}
              {toggle('publicProfile', '프로필 공개', '워크스페이스 밖의 사람도 프로필을 볼 수 있습니다.')}
            </>,
          )}

          {section(
            'notifications',
            <>
              {toggle('mentionMail', '멘션 이메일', '누군가 나를 멘션하면 메일로 알립니다.')}
              {toggle('commentMail', '댓글 이메일', '내 작업에 댓글이 달리면 알립니다.')}
              {toggle('weeklyReport', '주간 리포트', '매주 월요일 오전에 지난주 요약을 보냅니다.')}
              {row(
                'push',
                '푸시 알림',
                '모바일 앱으로 받을 알림입니다.',
                <RadioGroup name={`${id}-push`} value={values.push} onChange={(e) => set('push', e.target.value)} inline aria-labelledby={`${id}-push-label`}>
                  <Radio value="all" label="모두" />
                  <Radio value="mentions" label="멘션만" />
                  <Radio value="off" label="끄기" />
                </RadioGroup>,
                false,
              )}
              {row(
                'quietFrom',
                '방해 금지 시간',
                '이 시간에는 푸시를 보내지 않습니다.',
                <div className="settings-inline">
                  <Select id={`${id}-quietFrom`} size="sm" aria-label="방해 금지 시작" value={values.quietFrom} onChange={(e) => set('quietFrom', e.target.value)} options={HOURS} />
                  <span aria-hidden="true">–</span>
                  <Select size="sm" aria-label="방해 금지 끝" value={values.quietTo} onChange={(e) => set('quietTo', e.target.value)} options={HOURS} />
                </div>,
              )}
            </>,
          )}

          {section(
            'security',
            <>
              {row(
                'twoFactor',
                '2단계 인증',
                '로그인할 때 인증 앱의 코드를 한 번 더 확인합니다.',
                <div className="settings-inline">
                  <Badge size="sm" variant="soft" color={values.twoFactor ? 'success' : 'warning'}>
                    {values.twoFactor ? '켜짐' : '꺼짐'}
                  </Badge>
                  <Toggle id={`${id}-twoFactor`} checked={values.twoFactor} onChange={(e) => set('twoFactor', e.target.checked)} />
                </div>,
              )}
              {toggle('loginAlert', '새 기기 로그인 알림', '처음 보는 기기에서 로그인하면 메일을 보냅니다.')}
              {row(
                'sessionTimeout',
                '자동 로그아웃',
                '이 기간 동안 활동이 없으면 로그아웃합니다.',
                <Select id={`${id}-sessionTimeout`} size="sm" value={values.sessionTimeout} onChange={(e) => set('sessionTimeout', e.target.value)} options={[{ value: '1d', label: '1일' }, { value: '7d', label: '7일' }, { value: '30d', label: '30일' }, { value: 'never', label: '안 함' }]} />,
              )}
              <div className="settings-row">
                <div className="settings-row-text">
                  <span className="settings-row-label">비밀번호</span>
                  <span className="settings-row-desc">마지막 변경: 3개월 전</span>
                </div>
                <Button size="sm" variant="surface" onClick={() => toast.info('비밀번호 재설정 메일을 보냈습니다. (데모)', { placement: TOAST_PLACEMENT, autoClose: 2500 })}>
                  비밀번호 변경
                </Button>
              </div>
            </>,
          )}

          {section(
            'billing',
            <>
              <div className="settings-plan">
                <div>
                  <span className="settings-row-desc">현재 요금제</span>
                  <strong className="settings-plan-name">
                    Team <Badge size="sm">12명</Badge>
                  </strong>
                </div>
                <div className="settings-plan-price">
                  <strong>{values.yearly ? '₩165,000' : '₩198,000'}</strong>
                  <span className="settings-row-desc">/ 월{values.yearly ? ' · 연간 결제' : ''}</span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-text">
                  <span className="settings-row-label">결제 수단</span>
                  <span className="settings-row-desc">신용카드 •••• 4242 · 만료 08/28</span>
                </div>
                <Button size="sm" variant="surface" onClick={() => toast.info('결제 수단 변경 창을 엽니다. (데모)', { placement: TOAST_PLACEMENT, autoClose: 2500 })}>
                  변경
                </Button>
              </div>
              {row('billingEmail', '청구서 받을 이메일', null, <Input id={`${id}-billingEmail`} size="sm" type="email" value={values.billingEmail} onChange={(e) => set('billingEmail', e.target.value)} />)}
              {toggle('yearly', '연간 결제', '1년치를 한 번에 내면 두 달이 무료입니다.')}
            </>,
          )}

          {section(
            'integrations',
            <>
              {([
                ['slack', 'Slack', '알림을 채널로 보냅니다.', 'messages-square'],
                ['github', 'GitHub', 'PR과 이슈를 작업에 연결합니다.', 'code-xml'],
                ['figma', 'Figma', '파일 미리보기를 붙입니다.', 'pen-tool'],
                ['calendar', 'Google Calendar', '마감일을 일정에 넣습니다.', 'calendar'],
              ] as [Key, string, string, IconName][]).map(([key, label, description, icon]) =>
                row(
                  key,
                  label,
                  description,
                  <div className="settings-inline">
                    {values[key] && (
                      <Badge size="sm" variant="soft" color="success">
                        연결됨
                      </Badge>
                    )}
                    <Toggle id={`${id}-${key}`} checked={values[key] as boolean} onChange={(e) => set(key, e.target.checked as never)} aria-label={`${label} 연결`} />
                  </div>,
                  false,
                  icon,
                ),
              )}
            </>,
          )}

          {section(
            'team',
            <>
              {row(
                'defaultRole',
                '기본 역할',
                '초대받아 들어온 사람의 첫 역할입니다.',
                <Select id={`${id}-defaultRole`} size="sm" value={values.defaultRole} onChange={(e) => set('defaultRole', e.target.value)} options={[{ value: 'admin', label: '관리자' }, { value: 'member', label: '멤버' }, { value: 'viewer', label: '뷰어' }]} />,
              )}
              {toggle('inviteLinks', '초대 링크', '링크를 가진 누구나 참여 요청을 보낼 수 있습니다.')}
              {row('domain', '도메인 자동 가입', '이 도메인 메일로 가입하면 바로 들어옵니다.', <Input id={`${id}-domain`} size="sm" leftIcon={<span className="settings-at">@</span>} value={values.domain} onChange={(e) => set('domain', e.target.value)} />)}
            </>,
          )}

          {section(
            'danger',
            <>
              <div className="settings-row">
                <div className="settings-row-text">
                  <span className="settings-row-label">워크스페이스 소유권 이전</span>
                  <span className="settings-row-desc">다른 관리자에게 소유권을 넘깁니다.</span>
                </div>
                <Button size="sm" variant="outline" onClick={() => toast.info('소유권 이전 창을 엽니다. (데모)', { placement: TOAST_PLACEMENT, autoClose: 2500 })}>
                  이전
                </Button>
              </div>
              <div className="settings-row">
                <div className="settings-row-text">
                  <span className="settings-row-label">워크스페이스 삭제</span>
                  <span className="settings-row-desc">모든 프로젝트와 파일이 지워집니다. 되돌릴 수 없습니다.</span>
                </div>
                <Button
                  size="sm"
                  color="error"
                  variant="outline"
                  onClick={() => {
                    setDeleteText('');
                    setDeleteOpen(true);
                  }}
                >
                  삭제…
                </Button>
              </div>
            </>,
          )}
        </div>

        {/* 변경이 생기면 아래에서 올라오는 저장 바 */}
        <div className="settings-savebar" data-show={showBar || undefined} aria-hidden={!showBar || undefined} ref={inertWhen(!showBar)}>
          <div className="settings-savebar-inner" role="region" aria-label="저장하지 않은 변경">
            <span className="settings-savebar-text" aria-live="polite">
              {saving === 'done' ? (
                <>
                  <Icon name="circle-check" size={16} /> 저장했습니다
                </>
              ) : saving === 'saving' ? (
                '저장하는 중…'
              ) : (
                `저장하지 않은 변경 ${dirty.length}개`
              )}
            </span>
            <Button size="sm" variant="ghost" disabled={saving !== 'idle'} onClick={revert}>
              되돌리기
            </Button>
            <Button size="sm" color="primary" loading={saving === 'saving'} disabled={saving === 'done'} onClick={save}>
              저장
            </Button>
          </div>
        </div>
      </main>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        size="sm"
        title="워크스페이스를 삭제할까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setDeleteOpen(false)}>
              취소
            </Button>
            <Button
              color="error"
              disabled={deleteText !== WORKSPACE}
              onClick={() => {
                setDeleteOpen(false);
                toast.error('워크스페이스 삭제를 예약했습니다. (데모 — 실제로는 지워지지 않습니다)', { placement: TOAST_PLACEMENT, autoClose: 3500 });
              }}
            >
              삭제
            </Button>
          </>
        }
      >
        <div className="module-form">
          <p className="module-muted">프로젝트 48개와 멤버 12명의 접근 권한이 모두 사라집니다.</p>
          <label htmlFor={`${id}-delete`} className="settings-row-label">
            계속하려면 <code className="settings-code">{WORKSPACE}</code>을(를) 입력하세요
          </label>
          <Input id={`${id}-delete`} className="module-fill" autoComplete="off" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
