import './onboarding.css';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  EmptyState,
  Fieldset,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Radio,
  Select,
  Steps,
} from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { isEmail } from '../shared/validate';
import { StepPanel } from './StepPanel';

type StepId = 'workspace' | 'invite' | 'interests';

const STEPS: StepId[] = ['workspace', 'invite', 'interests'];
const STEP_LABEL: Record<StepId, string> = { workspace: '작업 공간', invite: '팀원 초대', interests: '관심 분야' };
const DOMAIN = 'neowave.app/';
/** 데모: 이미 누가 쓰는 주소 */
const TAKEN = ['neowave', 'design', 'admin'];
const ROLES = ['멤버', '관리자', '게스트'];
const INTERESTS = ['디자인 시스템', '제품 기획', '프론트엔드', '백엔드', '데이터 분석', '마케팅', '고객 지원', '운영'];
const SIZES = ['혼자', '2–10명', '11–50명', '51명 이상'];

/** 이름에서 주소를 만든다 — 영문·숫자만 남기고 나머지는 하이픈. 한글 이름이면 빈 값 */
const toSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);

type SlugState = 'empty' | 'invalid' | 'taken' | 'ok';

const slugState = (slug: string): SlugState => {
  if (!slug) return 'empty';
  if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(slug)) return 'invalid';
  return TAKEN.includes(slug) ? 'taken' : 'ok';
};

export interface OnboardingInvite {
  email: string;
  role: string;
}

export interface OnboardingResult {
  name: string;
  /** 주소의 마지막 조각(neowave.app/<url>) */
  url: string;
  invites: OnboardingInvite[];
  interests: string[];
  size: string;
}

export interface OnboardingModuleProps {
  /** 단계 위 머리(제목·설명). 완료 화면에서는 숨긴다 */
  heading?: ReactNode;
  /** 마지막 화면의 첫 버튼을 눌렀을 때 — 작업 공간으로 보내기 */
  onFinish?: (result: OnboardingResult) => void;
  /**
   * 마지막 화면의 첫 버튼 글자
   * @default '작업 공간 열기'
   */
  finishLabel?: string;
  /** 처음 그릴 때 이름 칸에 포커스 — 가입 직후 이 화면으로 온 경우 */
  autoFocus?: boolean;
}

/** 작업 공간 만들기 → 팀원 초대(이메일 칩) → 관심 분야(칩) → 완료 */
export function OnboardingModule({ heading, onFinish, finishLabel = '작업 공간 열기', autoFocus = false }: OnboardingModuleProps = {}) {
  const id = useId();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<'next' | 'back'>('next');
  const current = STEPS[step];
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  /** 주소를 직접 고쳤으면 이름을 바꿔도 따라가지 않는다 */
  const [slugEdited, setSlugEdited] = useState(false);
  const [triedWorkspace, setTriedWorkspace] = useState(false);
  const [draft, setDraft] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [invites, setInvites] = useState<OnboardingInvite[]>([]);
  const [inviteError, setInviteError] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [size, setSize] = useState(SIZES[1]);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const draftRef = useRef<HTMLInputElement>(null);
  const chipsRef = useRef<HTMLUListElement>(null);
  const doneRef = useRef<HTMLSpanElement>(null);
  /** 마지막으로 보인 단계 — 처음 그릴 때(StrictMode의 두 번째 실행 포함)는 포커스를 옮기지 않는다 */
  const shownStep = useRef(step);
  /** 칩을 지운 뒤 포커스를 둘 칩 순서(-1이면 입력 칸) */
  const focusChip = useRef<number | null>(null);

  const slugNow = slugState(slug);
  const nameOk = name.trim().length > 0;

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    headingRef.current?.focus();
  }, [step]);
  useEffect(() => {
    if (autoFocus) nameRef.current?.focus();
    // 처음 그릴 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 누른 버튼이 완료 화면과 함께 사라지므로 결과 제목으로
  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);
  // 지운 칩 자리의 다음 칩(없으면 입력 칸)으로
  useEffect(() => {
    if (focusChip.current === null) return;
    const closes = chipsRef.current?.querySelectorAll<HTMLButtonElement>('.nw-badge__close') ?? [];
    const target = closes[Math.min(focusChip.current, closes.length - 1)];
    (target ?? draftRef.current)?.focus();
    focusChip.current = null;
  }, [invites]);

  const go = (next: number) => {
    setDir(next > step ? 'next' : 'back');
    setStep(next);
  };

  /** 쉼표·공백·줄바꿈으로 나눈 주소들을 칩으로. 틀린 것은 입력 칸에 남긴다 */
  const addInvites = (text: string) => {
    const parts = text.split(/[\s,;]+/).map((part) => part.trim().toLowerCase()).filter(Boolean);
    if (!parts.length) return;
    const known = new Set(invites.map((invite) => invite.email));
    const added: string[] = [];
    const bad: string[] = [];
    let duplicate = false;
    parts.forEach((email) => {
      if (!isEmail(email)) bad.push(email);
      else if (known.has(email)) duplicate = true;
      else {
        known.add(email);
        added.push(email);
      }
    });
    if (added.length) {
      setInvites((list) => [...list, ...added.map((email) => ({ email, role }))]);
      setAnnouncement(added.length === 1 ? `${added[0]} 추가` : `${added.length}명 추가`);
    }
    setDraft(bad.join(', '));
    setInviteError(bad.length ? '이메일 형식을 확인해 주세요.' : duplicate ? '이미 추가한 이메일입니다.' : '');
  };

  const removeInvite = (index: number) => {
    const { email } = invites[index];
    focusChip.current = invites.length > 1 ? index : -1;
    setInvites((list) => list.filter((_, i) => i !== index));
    setAnnouncement(`${email} 뺌`);
  };

  const onDraftKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if ((event.key === 'Enter' || event.key === ',') && draft.trim()) {
      event.preventDefault();
      addInvites(draft);
    } else if (event.key === 'Backspace' && !draft && invites.length) {
      event.preventDefault();
      const last = invites[invites.length - 1];
      setInvites((list) => list.slice(0, -1));
      setAnnouncement(`${last.email} 뺌`);
    }
  };

  const reset = () => {
    setStep(0);
    setDir('back');
    setName('');
    setSlug('');
    setSlugEdited(false);
    setTriedWorkspace(false);
    setDraft('');
    setInvites([]);
    setInviteError('');
    setInterests([]);
    setSize(SIZES[1]);
    setDone(false);
  };

  if (done) {
    return (
      <EmptyState
        role="status"
        size="lg"
        color="success"
        icon={<Icon name="sparkles" />}
        title={
          <span ref={doneRef} tabIndex={-1} className="onboarding-done-title">
            {name.trim()} 준비가 끝났어요
          </span>
        }
        description={
          <>
            <span className="module-break">
              {DOMAIN}
              {slug}
            </span>
            {invites.length ? ` · 팀원 ${invites.length}명에게 초대 메일을 보냈습니다.` : ' · 팀원은 나중에 초대할 수 있어요.'}
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              color="primary"
              rightIcon={<Icon name="arrow-right" size={14} />}
              onClick={() => onFinish?.({ name: name.trim(), url: slug, invites, interests, size })}
            >
              {finishLabel}
            </Button>
            <Button size="sm" variant="ghost" onClick={reset}>
              처음부터 다시 해 보기
            </Button>
          </>
        }
      />
    );
  }

  const slugHint: Record<SlugState, { text: string; color?: 'success' | 'error' }> = {
    empty: triedWorkspace ? { text: '주소를 정해 주세요.', color: 'error' } : { text: '영문 소문자·숫자·하이픈(-)으로 3~32자' },
    invalid: { text: '영문 소문자·숫자·하이픈(-)으로 3~32자, 하이픈으로 시작하거나 끝나지 않게 써 주세요.', color: 'error' },
    taken: { text: '이미 쓰는 주소입니다. 다른 주소를 정해 주세요.', color: 'error' },
    ok: { text: `${DOMAIN}${slug} 주소를 쓸 수 있습니다.`, color: 'success' },
  };
  const shownSlug = slugHint[slugNow];

  return (
    <div className="onboarding">
      {heading}
      <Steps className="module-fill" steps={STEPS.map((item) => STEP_LABEL[item])} currentStep={step} />
      <StepPanel step={step} dir={dir}>
        {current === 'workspace' && (
          <form
            className="module-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              setTriedWorkspace(true);
              if (!nameOk) nameRef.current?.focus();
              else if (slugNow === 'ok') go(1);
            }}
          >
            <div className="onboarding-head">
              <h3 ref={headingRef} tabIndex={-1} className="step-panel-title">
                작업 공간 만들기
              </h3>
              <p className="module-muted">팀이 함께 쓸 공간의 이름과 주소를 정해 주세요.</p>
            </div>
            <div className="onboarding-identity">
              <span className="onboarding-avatar" key={name.trim().slice(0, 1) || 'empty'}>
                <Avatar size="md" initials={name.trim() ? name.trim().slice(0, 1).toUpperCase() : '?'} color={nameOk ? 'primary' : 'secondary'} />
              </span>
              <div className="module-field onboarding-grow">
                <Label htmlFor={`${id}-name`} required>
                  이름
                </Label>
                <Input
                  ref={nameRef}
                  id={`${id}-name`}
                  className="module-fill"
                  maxLength={40}
                  placeholder="예: Neowave Design"
                  value={name}
                  aria-invalid={triedWorkspace && !nameOk ? true : undefined}
                  aria-describedby={triedWorkspace && !nameOk ? `${id}-name-hint` : undefined}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (!slugEdited) setSlug(toSlug(event.target.value));
                  }}
                />
                {triedWorkspace && !nameOk && (
                  <FieldsetHint id={`${id}-name-hint`} color="error" icon>
                    작업 공간 이름을 넣어 주세요.
                  </FieldsetHint>
                )}
              </div>
            </div>
            <div className="module-field">
              <Label htmlFor={`${id}-url`} required>
                주소
              </Label>
              <Input
                id={`${id}-url`}
                className="module-fill"
                leftIcon={<span className="onboarding-domain">{DOMAIN}</span>}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                maxLength={32}
                placeholder="my-team"
                value={slug}
                aria-invalid={shownSlug.color === 'error' || undefined}
                aria-describedby={`${id}-url-hint`}
                onChange={(event) => {
                  setSlugEdited(true);
                  setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                }}
              />
              <div id={`${id}-url-hint`} role="status">
                <FieldsetHint key={slugNow} color={shownSlug.color} icon={!!shownSlug.color}>
                  {shownSlug.text}
                </FieldsetHint>
              </div>
            </div>
            <div className="step-panel-actions">
              <span />
              <Button type="submit" color="primary" rightIcon={<Icon name="arrow-right" size={16} />}>
                다음
              </Button>
            </div>
          </form>
        )}

        {current === 'invite' && (
          <form
            className="module-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim()) addInvites(draft);
              else go(2);
            }}
          >
            <div className="onboarding-head">
              <h3 ref={headingRef} tabIndex={-1} className="step-panel-title">
                팀원 초대
              </h3>
              <p className="module-muted">이메일로 초대장을 보냅니다. 나중에 해도 괜찮아요.</p>
            </div>
            <div className="module-field">
              <Label htmlFor={`${id}-invite`}>팀원 이메일</Label>
              <div className="onboarding-invite-row">
                <Input
                  ref={draftRef}
                  id={`${id}-invite`}
                  type="email"
                  autoComplete="off"
                  placeholder="name@company.com"
                  value={draft}
                  aria-invalid={inviteError ? true : undefined}
                  aria-describedby={`${id}-invite-hint`}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    setInviteError('');
                  }}
                  onKeyDown={onDraftKeyDown}
                  onPaste={(event) => {
                    const text = event.clipboardData.getData('text');
                    if (!/[\s,;]/.test(text.trim())) return;
                    event.preventDefault();
                    addInvites(`${draft} ${text}`);
                  }}
                />
                <Select
                  aria-label="초대 역할"
                  className="onboarding-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  options={ROLES.map((value) => ({ value, label: value }))}
                />
                <Button type="button" variant="surface" disabled={!draft.trim()} onClick={() => addInvites(draft)}>
                  추가
                </Button>
              </div>
              <div id={`${id}-invite-hint`} role="status">
                <FieldsetHint key={inviteError || 'idle'} color={inviteError ? 'error' : undefined} icon={!!inviteError}>
                  {inviteError || 'Enter나 쉼표로 여러 명을 한 번에 넣을 수 있습니다.'}
                </FieldsetHint>
              </div>
            </div>
            {invites.length > 0 && (
              <ul ref={chipsRef} className="onboarding-invites" aria-label={`초대할 팀원 ${invites.length}명`}>
                {invites.map((invite, index) => (
                  <li key={invite.email}>
                    <Badge variant="soft" closable closeLabel={`${invite.email} 빼기`} onClose={() => removeInvite(index)}>
                      <span className="module-break">{invite.email}</span>
                      <span className="onboarding-invite-role">{invite.role}</span>
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            <LiveRegion message={announcement} />
            <div className="step-panel-actions">
              <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => go(0)}>
                작업 공간
              </Button>
              <Button type="button" color="primary" rightIcon={<Icon name="arrow-right" size={16} />} onClick={() => go(2)}>
                {invites.length ? `${invites.length}명 초대하고 다음` : '건너뛰기'}
              </Button>
            </div>
          </form>
        )}

        {current === 'interests' && (
          <form
            className="module-form"
            onSubmit={(event) => {
              event.preventDefault();
              setSaving(true);
              window.setTimeout(() => {
                setSaving(false);
                setDone(true);
              }, 900);
            }}
          >
            <div className="onboarding-head">
              <h3 ref={headingRef} tabIndex={-1} className="step-panel-title">
                관심 분야
              </h3>
              <p className="module-muted">고르면 맞는 템플릿과 소식을 먼저 보여 드립니다.</p>
            </div>
            <Fieldset legend="무엇을 주로 하나요? (여러 개)">
              <div className="onboarding-chips">
                {INTERESTS.map((item) => (
                  <Checkbox
                    key={item}
                    variant="chip"
                    label={item}
                    checked={interests.includes(item)}
                    onChange={(event) =>
                      setInterests((list) => (event.target.checked ? [...list, item] : list.filter((value) => value !== item)))
                    }
                  />
                ))}
              </div>
            </Fieldset>
            <Fieldset legend="팀 규모">
              <div className="onboarding-chips">
                {SIZES.map((item) => (
                  <Radio
                    key={item}
                    variant="chip"
                    name={`${id}-size`}
                    label={item}
                    value={item}
                    checked={size === item}
                    onChange={() => setSize(item)}
                  />
                ))}
              </div>
            </Fieldset>
            <div className="step-panel-actions">
              <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => go(1)}>
                팀원 초대
              </Button>
              <Button type="submit" color="primary" loading={saving}>
                {interests.length ? '시작하기' : '고르지 않고 시작'}
              </Button>
            </div>
          </form>
        )}
      </StepPanel>
    </div>
  );
}
