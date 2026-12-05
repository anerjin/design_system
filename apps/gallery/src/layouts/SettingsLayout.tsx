import './settings.css';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ActionBar, Avatar, Button, EmptyState, Icon, Input, Menu, SectionHeading, Status, type MenuItem } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { hashParam, layoutPage } from '../shared/hash';
import { prefersReducedMotion, scrollBehavior } from '../shared/motion';
import { notify } from '../shared/toast';
import { isEmail } from '../shared/validate';
import {
  DEFAULT_SECTION,
  KEY_SECTION,
  SETTINGS_GROUPS,
  SETTINGS_INITIAL,
  SETTINGS_SECTIONS,
  SLUG_PATTERN,
  isSettingsSection,
  searchSettings,
  sectionOf,
  settingsChanges,
  type SettingsKey,
  type SettingsSearchItem,
  type SettingsSectionId,
  type SettingsValues,
} from './settings-data';
import { SETTINGS_SECTION_BODY } from './settings-sections';

/**
 * 설정 (NW-L-SETTINGS) — 묶음별 왼쪽 메뉴(개인 · 워크스페이스)와 한 번에 한 섹션.
 * 섹션은 주소(`&section=`)가 정한다. 섹션 본문은 기존 모듈로 조립하고(settings-sections.tsx),
 * 저장이 필요한 값은 이 화면이 들고 있다가 아래에서 떠오르는 저장 바(core ActionBar)로 한 번에 저장한다.
 * 검색은 결과를 누르면 그 섹션을 열고 그 칸으로 가서 잠깐 표시한다. 좁으면(760px 이하) 메뉴 → 섹션으로 들어가는 두 단계.
 */

type Job = { target?: string; focus?: 'heading' | 'nav' };

const PAGE_ID = 'NW-L-SETTINGS';

/** 주소의 `&section=` — 없거나 모르는 값이면 null(넓으면 마지막 섹션, 좁으면 섹션 목록) */
function sectionFromHash(): SettingsSectionId | null {
  const value = hashParam('section');
  return isSettingsSection(value) ? value : null;
}

/** 검색으로 찾아간 칸을 표시할 줄 — 칸 하나, 설정 한 줄, 표 한 줄, 상태 줄, 카드 순으로 가까운 것 */
const FLASH_ROW = '.module-field, .nw-setting-row, tr, .settings-status, .settings-inline-form, .settings-card, .settings-danger';
const FOCUSABLE = 'input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])';

export function SettingsLayout() {
  const base = useId();
  const [section, setSection] = useState<SettingsSectionId | null>(sectionFromHash);
  /** 좁은 화면에서 목록으로 돌아와도 마지막 섹션은 기억한다(메뉴에 표시, 넓어지면 그 섹션) */
  const [last, setLast] = useState<SettingsSectionId>(section ?? DEFAULT_SECTION);
  const shown = section ?? last;
  const [visited, setVisited] = useState<SettingsSectionId[]>([shown]);
  const [saved, setSaved] = useState<SettingsValues>(SETTINGS_INITIAL);
  const [values, setValues] = useState<SettingsValues>(SETTINGS_INITIAL);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'done'>('idle');
  const [attempted, setAttempted] = useState(false);
  const [query, setQuery] = useState('');
  const [job, setJob] = useState<{ tick: number; job: Job | null }>({ tick: 0, job: null });
  const mainRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  // 주소가 바깥에서 바뀌면(붙여 넣기, 뒤로 가기) 따라간다
  useEffect(() => {
    const follow = () => setSection(sectionFromHash());
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);

  useEffect(() => {
    if (section) setLast(section);
    if (!visited.includes(shown)) setVisited((list) => [...list, shown]);
  }, [section, shown, visited]);

  /**
   * 섹션을 연다(null이면 좁은 화면의 섹션 목록). 주소는 replaceState로만 바꾼다 — hashchange를 내면 갤러리 라우터가
   * 페이지 전체를 교차 페이드하고 맨 위로 올린다. 바깥에서 바뀐 주소는 위의 hashchange가 따라간다
   */
  const go = (next: SettingsSectionId | null, then: Job) => {
    const hash = layoutPage(PAGE_ID, { section: next });
    if (hash !== window.location.hash) window.history.replaceState(window.history.state, '', hash);
    setSection(next);
    setJob((current) => ({ tick: current.tick + 1, job: then }));
  };

  /** 섹션이 그려진 뒤: 맨 위로, 그리고 제목·메뉴·검색한 칸으로 포커스 */
  useEffect(() => {
    const todo = job.job;
    if (!todo) return undefined;
    const main = mainRef.current;
    if (!main) return undefined;
    if (todo.focus === 'nav') {
      navRef.current?.querySelector<HTMLElement>('[aria-current]')?.focus();
      return undefined;
    }
    main.scrollTop = 0;
    if (todo.focus === 'heading') {
      document.getElementById(`${base}-${shown}-title`)?.focus({ preventScroll: true });
      return undefined;
    }
    if (!todo.target) return undefined;
    // 모듈이 자리를 잡은 다음 프레임에 잰다
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(`${base}-${todo.target}`);
      if (!element) return;
      const row = element.closest<HTMLElement>(FLASH_ROW) ?? element;
      const offset = row.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
      const room = main.clientHeight - Math.min(row.offsetHeight, main.clientHeight);
      main.scrollTo({ top: Math.max(0, offset - room / 2), behavior: scrollBehavior() });
      row.removeAttribute('data-settings-flash');
      void row.offsetWidth; // 같은 줄을 다시 찾아도 표시가 처음부터 다시 돈다
      row.setAttribute('data-settings-flash', '');
      const control = element.matches(FOCUSABLE) ? element : element.querySelector<HTMLElement>(FOCUSABLE);
      timers.current.push(
        window.setTimeout(() => row.removeAttribute('data-settings-flash'), 1600),
        window.setTimeout(() => control?.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 380),
      );
    });
    return () => cancelAnimationFrame(frame);
    // 같은 섹션 안에서 다시 찾아도 돌도록 tick으로 다시 실행한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.tick]);

  /* ---- 저장 바 ---- */
  const changes = settingsChanges(saved, values);
  const changeCount = changes.reduce((sum, change) => sum + change.count, 0);
  const dirtySections = new Set(changes.map((change) => KEY_SECTION[change.key]));
  const showBar = changeCount > 0 || saving !== 'idle';
  const barText = saving === 'done' ? '저장했습니다' : saving === 'saving' ? '저장하는 중…' : `저장하지 않은 변경 ${changeCount}개`;

  const errors: Partial<Record<SettingsKey, string>> = {};
  if (!values.workspaceName.trim()) errors.workspaceName = '워크스페이스 이름을 입력해 주세요.';
  if (!SLUG_PATTERN.test(values.workspaceSlug)) errors.workspaceSlug = '영문 소문자, 숫자, 하이픈으로 3~32자를 입력해 주세요.';
  if (values.domainJoin && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(values.domain.trim())) errors.domain = '예: company.com';
  if (!isEmail(values.billingEmail)) errors.billingEmail = '이메일 형식을 확인해 주세요.';
  if (!values.profile.name.trim()) errors.profile = '이름을 입력해 주세요.';
  else if (!isEmail(values.profile.email)) errors.profile = '이메일 형식을 확인해 주세요.';

  const set = <K extends SettingsKey>(key: K, value: SettingsValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (saving === 'done') setSaving('idle');
  };

  const save = () => {
    const blocked = (Object.keys(errors) as SettingsKey[])[0];
    if (blocked) {
      setAttempted(true);
      notify.error(errors[blocked]!, { autoClose: 3500 });
      const target = blocked === 'profile' ? (values.profile.name.trim() ? 'profile-email' : 'profile-name') : blocked === 'domain' ? 'domain' : blocked;
      go(KEY_SECTION[blocked], { target });
      return;
    }
    setAttempted(false);
    setSaving('saving');
    timers.current.push(
      window.setTimeout(() => {
        setSaved(values);
        setSaving('done');
        timers.current.push(window.setTimeout(() => setSaving((state) => (state === 'done' ? 'idle' : state)), 1600));
      }, 900),
    );
  };

  const revert = () => {
    setValues(saved);
    setAttempted(false);
    document.getElementById(`${base}-${shown}-title`)?.focus({ preventScroll: true });
  };

  /* ---- 검색 ---- */
  const results = searchSettings(query);
  const choose = (item: SettingsSearchItem) => {
    setQuery('');
    go(item.section, { target: item.target });
  };
  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter' && results[0]) {
      event.preventDefault();
      choose(results[0]);
    }
  };

  const navItems: MenuItem[] = SETTINGS_GROUPS.flatMap((group) => [
    { id: `group-${group.id}`, type: 'title' as const, label: group.label },
    ...SETTINGS_SECTIONS.filter((item) => item.group === group.id).map((item): MenuItem => {
      const danger = item.id === 'danger';
      return {
        id: item.id,
        icon: <Icon name={item.icon} size={16} className={danger ? 'settings-nav-danger' : undefined} />,
        label: danger ? <span className="settings-nav-danger">{item.label}</span> : item.label,
        trailing: dirtySections.has(item.id) ? <Status color="warning" size="xs" label="저장하지 않은 변경" /> : undefined,
        active: shown === item.id,
        current: 'page',
        onClick: () => go(item.id, { focus: 'heading' }),
      };
    }),
  ]);

  const shownErrors = attempted ? errors : {};

  return (
    <div className="settings-layout" data-view={section ? 'page' : 'list'}>
      <div className="settings-shell">
        <aside ref={navRef} className="settings-nav" aria-label="설정 메뉴">
          <div className="settings-nav-head">
            <h2 className="settings-nav-title">설정</h2>
            <Input
              size="sm"
              type="search"
              className="module-fill"
              leftIcon={<Icon name="search" size={14} />}
              placeholder="설정 검색"
              aria-label="설정 검색"
              aria-controls={`${base}-results`}
              clearable
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onSearchKey}
            />
          </div>
          {/* 결과 목록 전체 대신 개수만 알린다 */}
          <LiveRegion message={query.trim() ? (results.length ? `설정 ${results.length}개` : '맞는 설정이 없습니다') : ''} />
          {query.trim() ? (
            <div id={`${base}-results`} className="settings-results" role="region" aria-label="검색 결과">
              {results.length ? (
                <Menu
                  variant="plain"
                  size="sm"
                  items={results.map((item) => ({
                    id: item.id,
                    icon: <Icon name={sectionOf(item.section).icon} size={16} />,
                    label: item.label,
                    trailing: <span className="settings-result-section">{sectionOf(item.section).label}</span>,
                    onClick: () => choose(item),
                  }))}
                />
              ) : (
                <EmptyState size="sm" icon={<Icon name="search" />} title={`‘${query.trim()}’에 맞는 설정이 없습니다.`} />
              )}
            </div>
          ) : (
            <nav aria-label="설정 섹션" className="settings-nav-menu">
              <Menu variant="plain" size="sm" items={navItems} />
            </nav>
          )}
          <div className="settings-nav-user">
            <Avatar size="xs" name={saved.profile.name || '나'} src={saved.profile.photo || undefined} color="primary" />
            <span className="settings-nav-user-text">
              <strong>{saved.profile.name || '이름 없음'}</strong>
              <span>{saved.workspaceName}</span>
            </span>
          </div>
        </aside>

        <main ref={mainRef} className="settings-main" aria-label="설정">
          {SETTINGS_SECTIONS.filter((meta) => visited.includes(meta.id) || meta.id === shown).map((meta) => {
            const Body = SETTINGS_SECTION_BODY[meta.id];
            return (
              <section
                key={meta.id}
                className="settings-page"
                hidden={meta.id !== shown}
                data-danger={meta.id === 'danger' || undefined}
                aria-labelledby={`${base}-${meta.id}-title`}
              >
                <Button
                  size="sm"
                  variant="ghost"
                  className="settings-back"
                  leftIcon={<Icon name="chevron-left" size={16} />}
                  onClick={() => go(null, { focus: 'nav' })}
                >
                  설정
                </Button>
                <SectionHeading
                  variant="page"
                  eyebrow={SETTINGS_GROUPS.find((group) => group.id === meta.group)?.label}
                  title={meta.label}
                  description={meta.description}
                  titleProps={{ id: `${base}-${meta.id}-title`, tabIndex: -1, className: 'settings-page-title' }}
                />
                <div className="settings-cards">
                  <Body base={base} values={values} set={set} errors={shownErrors} />
                </div>
              </section>
            );
          })}

          {/* 바뀐 것이 생기면 아래에서 떠오르는 저장 바 — 섹션을 옮겨 다녀도 함께 간다 */}
          <ActionBar
            open={showBar}
            className="settings-savebar"
            label={barText}
            saved={saving === 'done'}
            actions={
              <>
                <Button size="sm" variant="ghost" disabled={saving !== 'idle'} onClick={revert}>
                  되돌리기
                </Button>
                <Button size="sm" color="primary" loading={saving === 'saving'} onClick={save}>
                  저장
                </Button>
              </>
            }
          />
          <LiveRegion message={showBar && saving !== 'done' ? barText : ''} />
        </main>
      </div>
    </div>
  );
}
