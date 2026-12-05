import './job-apply.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Attachment,
  Button,
  Checkbox,
  Collapse,
  EmptyState,
  Fieldset,
  FieldsetHint,
  FileInput,
  Icon,
  Input,
  Label,
  Radio,
  RadioGroup,
  SectionHeading,
  Select,
  Steps,
  Textarea,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { fileSize } from '../shared/format';
import { notify } from '../shared/toast';
import { useUploads } from '../shared/upload';
import { emailError } from '../shared/validate';

export interface JobApplyTarget {
  title: string;
  company: string;
}

export interface SavedResume {
  name: string;
  size: number;
  /** 고친 날 "11월 28일" */
  updated: string;
}

export interface JobApplication {
  name: string;
  email: string;
  phone: string;
  resume: { name: string; size: number };
  portfolio: string;
  motivation: string;
  start: string;
}

export interface JobApplyModuleProps {
  job?: JobApplyTarget;
  /** 저장해 둔 이력서 — 있으면 그것을 고르는 것이 기본 */
  savedResume?: SavedResume | null;
  defaultValues?: Partial<Pick<JobApplication, 'name' | 'email' | 'phone'>>;
  /** 채용 절차(완료 화면의 다음 단계) */
  process?: string[];
  onSubmit?: (application: JobApplication) => void;
  onCancel?: () => void;
}

type Field = 'name' | 'email' | 'phone' | 'resume' | 'portfolio' | 'motivation' | 'consent';
const ORDER: Field[] = ['name', 'email', 'phone', 'resume', 'portfolio', 'motivation', 'consent'];

const START_OPTIONS = [
  { value: 'now', label: '바로 가능' },
  { value: '1m', label: '1개월 안에' },
  { value: '2m', label: '2개월 안에' },
  { value: 'talk', label: '협의하고 싶어요' },
];
const MOTIVATION_MIN = 50;
const MOTIVATION_MAX = 1000;

const DEFAULT_JOB: JobApplyTarget = { title: '프론트엔드 개발자 (결제)', company: '하늘결제' };
const DEFAULT_RESUME: SavedResume = { name: '최민지_이력서_2026.pdf', size: 482_000, updated: '11월 28일' };
const DEFAULT_PROCESS = ['서류 검토', '과제', '1차 면접', '2차 면접', '최종 합격'];

/** 010-1234-5678 꼴로 — 숫자만 남겨 자리마다 하이픈 */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length < 4) return digits;
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, digits.length - 4)}-${digits.slice(-4)}`;
}

const isUrl = (value: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(value.trim());

/**
 * NW-M-JOB-APPLY — 채용 지원서.
 * 연락처(전화번호 자동 하이픈) · 이력서(저장한 것 고르기 또는 새로 올리기 — 가짜 업로드, PDF 하나 10MB) · 포트폴리오 링크 ·
 * 지원 동기(50–1,000자, 글자 수) · 입사 가능 시기 · 개인정보 동의(자세히 펼치기). 임시 저장, 보내는 중, 완료(다음 채용 단계).
 * 오류는 필드 아래와 알림으로, 첫 오류 칸으로 포커스. 채용 레이아웃(NW-L-JOBS)이 지원 창에 쓴다.
 */
export function JobApplyModule({
  job = DEFAULT_JOB,
  savedResume = DEFAULT_RESUME,
  defaultValues,
  process = DEFAULT_PROCESS,
  onSubmit,
  onCancel,
}: JobApplyModuleProps) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const [values, setValues] = useState({
    name: defaultValues?.name ?? '',
    email: defaultValues?.email ?? '',
    phone: defaultValues?.phone ?? '',
    portfolio: '',
    motivation: '',
    start: 'now',
    consent: false,
  });
  const [resumeSource, setResumeSource] = useState<'saved' | 'new'>(savedResume ? 'saved' : 'new');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [phase, setPhase] = useState<'form' | 'sending' | 'done'>('form');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const uploads = useUploads({ max: 1, replace: true, maxBytes: 10 * 1024 * 1024, onAnnounce: announce });
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key as Field]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const upload = uploads.files[0];
  const resume =
    resumeSource === 'saved' && savedResume
      ? { name: savedResume.name, size: savedResume.size }
      : upload && !upload.error && upload.progress >= 100
        ? { name: upload.name, size: upload.size }
        : null;

  const validate = (): Partial<Record<Field, string>> => {
    const next: Partial<Record<Field, string>> = {};
    if (!values.name.trim()) next.name = '이름을 적어 주세요.';
    const mail = emailError(values.email);
    if (mail) next.email = mail;
    if (values.phone.replace(/\D/g, '').length < 10) next.phone = '연락받을 휴대폰 번호를 적어 주세요.';
    if (!resume) {
      next.resume =
        resumeSource === 'new' && upload && !upload.error ? '이력서를 올리는 중이에요. 조금만 기다려 주세요.' : '이력서를 골라 주세요.';
    }
    if (values.portfolio.trim() && !isUrl(values.portfolio)) next.portfolio = 'https://로 시작하는 주소를 적어 주세요.';
    const length = values.motivation.trim().length;
    if (length < MOTIVATION_MIN) next.motivation = `지원 동기를 ${MOTIVATION_MIN}자 넘게 적어 주세요. 지금 ${length}자예요.`;
    if (!values.consent) next.consent = '개인정보 수집 · 이용에 동의해야 지원할 수 있어요.';
    return next;
  };

  const focusField = (field: Field) => {
    if (field === 'resume') {
      (formRef.current?.querySelector<HTMLElement>(`[name="${uid}-resume"]:checked`) ?? fileRef.current)?.focus();
      return;
    }
    document.getElementById(id(field))?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (phase !== 'form') return;
    const next = validate();
    setErrors(next);
    const wrong = ORDER.filter((field) => next[field]);
    if (wrong.length) {
      announce(`입력을 확인해 주세요. ${wrong.length}곳을 고쳐야 해요.`);
      focusField(wrong[0]);
      return;
    }
    setPhase('sending');
    announce('지원서를 보내는 중입니다.');
    timer.current = window.setTimeout(() => {
      const application: JobApplication = {
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone,
        resume: resume!,
        portfolio: values.portfolio.trim(),
        motivation: values.motivation.trim(),
        start: values.start,
      };
      setPhase('done');
      announce(`${job.company}에 지원했습니다.`);
      onSubmit?.(application);
      requestAnimationFrame(() => doneRef.current?.focus());
    }, 1200);
  };

  const saveDraft = () => {
    const at = new Date().toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
    setSavedAt(at);
    notify.success('지원서를 임시 저장했어요.');
  };

  const reset = () => {
    setValues((current) => ({ ...current, portfolio: '', motivation: '', start: 'now', consent: false }));
    setErrors({});
    setSavedAt(null);
    setPhase('form');
  };

  const hint = (field: Field, text?: string) =>
    errors[field] || text ? (
      <FieldsetHint
        key={errors[field] ?? 'hint'}
        id={id(`${field}-hint`)}
        color={errors[field] ? 'error' : undefined}
        icon={Boolean(errors[field])}
      >
        {errors[field] ?? text}
      </FieldsetHint>
    ) : null;
  const invalid = (field: Field) => (errors[field] ? { 'aria-invalid': true as const, color: 'error' as const } : {});
  const describedBy = (field: Field, always = false) => (errors[field] || always ? id(`${field}-hint`) : undefined);

  if (phase === 'done') {
    return (
      <div className="job-apply-done" ref={doneRef} tabIndex={-1} aria-labelledby={id('done-title')}>
        <EmptyState
          size="sm"
          color="success"
          icon={<Icon name="circle-check" />}
          titleAs="h3"
          title={<span id={id('done-title')}>지원을 마쳤어요</span>}
          description={`${job.company} · ${job.title}. 서류 검토 결과는 ${values.email.trim()} 메일로 알려 드려요.`}
        />
        <Steps className="job-apply-steps" currentStep={0} steps={process} aria-label="채용 절차" />
        <div className="job-apply-actions">
          {onCancel ? (
            <Button color="primary" onClick={onCancel}>
              닫기
            </Button>
          ) : (
            <Button variant="surface" onClick={reset}>
              다른 공고에 지원하기
            </Button>
          )}
        </div>
        <LiveRegion message={announcement} />
      </div>
    );
  }

  const motivationLength = values.motivation.trim().length;

  return (
    <form ref={formRef} className="job-apply module-form" onSubmit={submit} noValidate aria-labelledby={id('title')}>
      <SectionHeading size="sm" eyebrow={job.company} title={job.title} titleAs="h3" titleProps={{ id: id('title') }} />

      <Fieldset legend="연락처" disabled={phase === 'sending'}>
        <div className="module-form">
          <div className="module-inline-fields">
            <div className="module-field">
              <Label htmlFor={id('name')} required>
                이름
              </Label>
              <Input
                id={id('name')}
                autoComplete="name"
                value={values.name}
                onChange={(event) => set('name', event.target.value)}
                aria-describedby={describedBy('name')}
                {...invalid('name')}
              />
              {hint('name')}
            </div>
            <div className="module-field">
              <Label htmlFor={id('phone')} required>
                휴대폰
              </Label>
              <Input
                id={id('phone')}
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="010-0000-0000"
                value={values.phone}
                onChange={(event) => set('phone', formatPhone(event.target.value))}
                aria-describedby={describedBy('phone')}
                {...invalid('phone')}
              />
              {hint('phone')}
            </div>
          </div>
          <div className="module-field">
            <Label htmlFor={id('email')} required>
              이메일
            </Label>
            <Input
              id={id('email')}
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={values.email}
              onChange={(event) => set('email', event.target.value)}
              aria-describedby={describedBy('email', true)}
              {...invalid('email')}
            />
            {hint('email', '서류 결과와 면접 일정을 이 주소로 보내 드려요.')}
          </div>
        </div>
      </Fieldset>

      <Fieldset legend="이력서 · 포트폴리오" disabled={phase === 'sending'}>
        <div className="module-form">
          <div className="module-field">
            {savedResume ? (
              <RadioGroup inline required label="이력서" aria-describedby={describedBy('resume')}>
                <Radio
                  name={`${uid}-resume`}
                  value="saved"
                  label="저장한 이력서"
                  checked={resumeSource === 'saved'}
                  onChange={() => {
                    setResumeSource('saved');
                    setErrors((current) => ({ ...current, resume: undefined }));
                  }}
                />
                <Radio
                  name={`${uid}-resume`}
                  value="new"
                  label="새 파일 올리기"
                  checked={resumeSource === 'new'}
                  onChange={() => setResumeSource('new')}
                />
              </RadioGroup>
            ) : (
              <Label htmlFor={id('resume')} required>
                이력서
              </Label>
            )}
            {resumeSource === 'saved' && savedResume ? (
              <Attachment size="sm" name={savedResume.name} meta={`${fileSize(savedResume.size)} · ${savedResume.updated} 고침`} />
            ) : (
              <>
                <FileInput
                  ref={fileRef}
                  id={id('resume')}
                  size="sm"
                  accept=".pdf"
                  aria-label={savedResume ? '새 이력서 파일' : undefined}
                  aria-describedby={id('resume-hint')}
                  onChange={(event) => {
                    uploads.add(event.target.files);
                    event.target.value = '';
                    if (errors.resume) setErrors((current) => ({ ...current, resume: undefined }));
                  }}
                  {...invalid('resume')}
                />
                {upload && (
                  <Attachment
                    size="sm"
                    name={upload.name}
                    meta={fileSize(upload.size)}
                    progress={upload.error ? undefined : upload.progress}
                    error={upload.error}
                    removeLabel={`${upload.name} 빼기`}
                    onRemove={() => {
                      uploads.remove(upload.id);
                      fileRef.current?.focus();
                    }}
                  />
                )}
              </>
            )}
            {hint('resume', resumeSource === 'new' ? 'PDF 한 개, 10MB까지' : undefined)}
          </div>
          <div className="module-field">
            <Label htmlFor={id('portfolio')}>포트폴리오 링크</Label>
            <Input
              id={id('portfolio')}
              type="url"
              inputMode="url"
              placeholder="https://"
              leftIcon={<Icon name="link" size={14} />}
              value={values.portfolio}
              onChange={(event) => set('portfolio', event.target.value)}
              aria-describedby={describedBy('portfolio')}
              {...invalid('portfolio')}
            />
            {hint('portfolio')}
          </div>
        </div>
      </Fieldset>

      <Fieldset legend="질문" disabled={phase === 'sending'}>
        <div className="module-form">
          <div className="module-field">
            <Label htmlFor={id('motivation')} required>
              이 포지션에 지원한 이유
            </Label>
            <Textarea
              id={id('motivation')}
              rows={5}
              maxLength={MOTIVATION_MAX}
              showCount
              placeholder="해 온 일과 이 팀에서 하고 싶은 일을 이어서 적어 주세요."
              value={values.motivation}
              onChange={(event) => set('motivation', event.target.value)}
              aria-describedby={describedBy('motivation', true)}
              {...invalid('motivation')}
            />
            {hint(
              'motivation',
              motivationLength < MOTIVATION_MIN
                ? `${MOTIVATION_MIN}자 넘게 — ${MOTIVATION_MIN - motivationLength}자 더 적어 주세요`
                : '좋아요. 충분히 적었어요.',
            )}
          </div>
          <div className="module-field">
            <Label htmlFor={id('start')}>입사 가능 시기</Label>
            <Select
              id={id('start')}
              size="sm"
              options={START_OPTIONS}
              value={values.start}
              onChange={(event) => set('start', event.target.value)}
            />
          </div>
        </div>
      </Fieldset>

      <div className="module-field">
        <Checkbox
          id={id('consent')}
          checked={values.consent}
          disabled={phase === 'sending'}
          onChange={(event) => set('consent', event.target.checked)}
          label="채용을 위해 개인정보를 수집 · 이용하는 데 동의해요(필수)."
          aria-describedby={describedBy('consent')}
          aria-invalid={errors.consent ? true : undefined}
        />
        {hint('consent')}
        <Collapse variant="ghost" className="job-apply-terms" title="수집 · 이용 내용 자세히">
          <ul className="job-apply-terms-list">
            <li>수집 항목: 이름, 이메일, 휴대폰, 이력서, 포트폴리오, 답변</li>
            <li>이용 목적: 서류 검토와 면접 안내</li>
            <li>보관 기간: 채용이 끝나고 180일 뒤 지움(불합격 시 바로 지우기를 요청할 수 있어요)</li>
          </ul>
        </Collapse>
      </div>

      <div className="job-apply-foot">
        <span className="module-small" aria-live="polite">
          {savedAt ? `${savedAt}에 임시 저장했어요` : ''}
        </span>
        <div className="job-apply-actions">
          {onCancel && (
            <Button type="button" variant="surface" onClick={onCancel} disabled={phase === 'sending'}>
              취소
            </Button>
          )}
          <Button type="button" variant="surface" onClick={saveDraft} disabled={phase === 'sending'}>
            임시 저장
          </Button>
          <Button type="submit" color="primary" loading={phase === 'sending'}>
            {phase === 'sending' ? '보내는 중…' : '지원하기'}
          </Button>
        </div>
      </div>
      <LiveRegion message={announcement} />
    </form>
  );
}
