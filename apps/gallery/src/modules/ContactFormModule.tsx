import './contact-form.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Attachment,
  AutoHeight,
  Button,
  Checkbox,
  CopyButton,
  DescriptionList,
  EmptyState,
  Fieldset,
  FieldsetHint,
  FileInput,
  Icon,
  Input,
  Label,
  Radio,
  RadioGroup,
  Select,
  Textarea,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { fileSize } from '../shared/format';
import { useUploads } from '../shared/upload';
import { emailError } from '../shared/validate';

export interface ContactType {
  value: string;
  label: string;
}

export interface ContactValues {
  type: string;
  name: string;
  email: string;
  /** 결제·환불일 때 */
  order: string;
  /** 오류 신고일 때 */
  platform: string;
  subject: string;
  message: string;
  consent: boolean;
}

export interface ContactFormModuleProps {
  /** 문의 유형(기본: 이용 방법 · 결제·환불 · 오류 신고 · 계정 · 제휴·제안 · 기타). 'billing'·'bug'가 있으면 추가 칸이 열린다 */
  types?: readonly ContactType[];
  /** 처음 값 — 로그인한 사람의 이름·이메일, 다른 화면에서 고른 유형 */
  defaultValues?: Partial<ContactValues>;
  /** 첨부 개수 상한 @default 3 */
  maxFiles?: number;
  /** 접수했을 때(가짜 지연 뒤) — 접수 번호와 값, 다 올라간 첨부 이름 */
  onSubmit?: (ticket: string, values: ContactValues, files: string[]) => void;
}

const TYPES: ContactType[] = [
  { value: 'usage', label: '이용 방법' },
  { value: 'billing', label: '결제·환불' },
  { value: 'bug', label: '오류 신고' },
  { value: 'account', label: '계정' },
  { value: 'partner', label: '제휴·제안' },
  { value: 'etc', label: '기타' },
];
const PLATFORMS = [
  { value: 'web', label: '웹 브라우저' },
  { value: 'ios', label: 'iOS 앱' },
  { value: 'android', label: 'Android 앱' },
  { value: 'desktop', label: '데스크톱 앱' },
];
const EMPTY: ContactValues = { type: '', name: '', email: '', order: '', platform: '', subject: '', message: '', consent: false };
const SUBJECT_MAX = 80;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;
const ORDER_PATTERN = /^NW-\d{8}-\d{4}$/i;

type Field = 'type' | 'name' | 'email' | 'order' | 'platform' | 'subject' | 'message' | 'files' | 'consent';
/** 오류가 있으면 이 순서로 첫 칸에 포커스 */
const ORDER: Field[] = ['type', 'name', 'email', 'order', 'platform', 'subject', 'message', 'files', 'consent'];

function validate(values: ContactValues, files: { uploading: boolean; failed: number }) {
  const errors: Partial<Record<Field, string>> = {};
  if (!values.type) errors.type = '문의 유형을 골라 주세요.';
  if (values.name.trim().length < 2) errors.name = '이름을 두 글자 이상 입력해 주세요.';
  const email = emailError(values.email);
  if (email) errors.email = email;
  if (values.type === 'billing' && values.order.trim() && !ORDER_PATTERN.test(values.order.trim()))
    errors.order = '주문 번호는 NW-20261205-0142처럼 적어 주세요.';
  if (values.type === 'bug' && !values.platform) errors.platform = '어디에서 생긴 오류인지 골라 주세요.';
  if (!values.subject.trim()) errors.subject = '제목을 입력해 주세요.';
  if (values.message.trim().length < MESSAGE_MIN)
    errors.message = `내용을 ${MESSAGE_MIN}자 이상 적어 주세요. 지금 ${values.message.trim().length}자예요.`;
  if (files.uploading) errors.files = '파일을 올리는 중이에요. 다 올라간 뒤에 보내 주세요.';
  else if (files.failed) errors.files = '올릴 수 없는 파일을 빼 주세요.';
  if (!values.consent) errors.consent = '답변을 위해 개인정보 수집에 동의해 주세요.';
  return errors;
}

/**
 * 문의하기 — 유형(칩) · 이름 · 이메일 · 유형에 따라 열리는 칸(결제·환불 → 주문 번호, 오류 신고 → 사용 환경) ·
 * 제목 · 내용 · 첨부(shared/upload, 진행 막대 · 크기 초과 오류) · 동의. 보내면 검사 → 첫 오류 칸으로 포커스 →
 * 보내는 중(Fieldset 잠금) → 접수 화면(접수 번호 복사, 요약, 새 문의).
 */
export function ContactFormModule({ types = TYPES, defaultValues, maxFiles = 3, onSubmit }: ContactFormModuleProps) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const initial = { ...EMPTY, ...defaultValues };
  const [values, setValues] = useState<ContactValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [phase, setPhase] = useState<'edit' | 'sending' | 'sent'>('edit');
  const [ticket, setTicket] = useState('');
  const [message, announce] = useAnnouncer();
  const uploads = useUploads({ max: maxFiles, maxBytes: 10 * 1024 * 1024, onAnnounce: announce });
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLSpanElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const failed = uploads.files.filter((file) => file.error).length;

  // "올리는 중" 오류는 다 올라가면 스스로 걷힌다(오류 파일 때문이면 남는다)
  useEffect(() => {
    if (!uploads.uploading && errors.files && !failed) setErrors((current) => ({ ...current, files: undefined }));
  }, [uploads.uploading, failed, errors.files]);
  const typeLabel = types.find((type) => type.value === values.type)?.label;

  const set = <K extends keyof ContactValues>(key: K, value: ContactValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key as Field]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const focusField = (field: Field) => {
    const form = formRef.current;
    if (!form) return;
    const target =
      field === 'type'
        ? form.querySelector<HTMLInputElement>(`[data-field="type"] input:checked, [data-field="type"] input`)
        : field === 'files'
          ? fileRef.current
          : form.querySelector<HTMLElement>(`#${CSS.escape(id(field))}`);
    target?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate(values, { uploading: uploads.uploading, failed });
    setErrors(next);
    const invalid = ORDER.filter((field) => next[field]);
    if (invalid.length) {
      announce(`입력을 확인해 주세요. ${invalid.length}곳을 고쳐야 해요.`);
      focusField(invalid[0]);
      return;
    }
    setPhase('sending');
    announce('문의를 보내는 중이에요.');
    timer.current = window.setTimeout(() => {
      const today = new Date();
      const number = `CS-${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}-${String(Math.floor(1000 + Math.random() * 9000))}`;
      setTicket(number);
      setPhase('sent');
      onSubmit?.(number, values, uploads.done.map((file) => file.name));
      requestAnimationFrame(() => doneRef.current?.focus());
    }, 1000);
  };

  const reset = () => {
    setValues(initial);
    setErrors({});
    uploads.clear();
    setPhase('edit');
    requestAnimationFrame(() => focusField('type'));
  };

  const hint = (field: Field, text?: string) =>
    errors[field] || text ? (
      <FieldsetHint
        key={errors[field] ?? 'hint'}
        id={id(`${field}-hint`)}
        color={errors[field] ? 'error' : undefined}
        icon={Boolean(errors[field])}
      >
        {errors[field] || text}
      </FieldsetHint>
    ) : null;
  const invalid = (field: Field) => (errors[field] ? { 'aria-invalid': true as const, color: 'error' as const } : {});
  const describedBy = (field: Field, alwaysHint = false) => (errors[field] || alwaysHint ? id(`${field}-hint`) : undefined);

  if (phase === 'sent') {
    return (
      <div className="contact-form-done">
        <EmptyState
          size="sm"
          color="success"
          icon={<Icon name="circle-check" size={22} />}
          title={
            <span ref={doneRef} tabIndex={-1} className="contact-form-done-title">
              문의가 접수됐어요
            </span>
          }
          description={
            <>
              평일 기준 하루 안에 <strong>{values.email.trim()}</strong>로 답변드릴게요.
            </>
          }
          actions={
            <>
              <CopyButton value={ticket} size="sm" label="접수 번호 복사" copiedLabel="복사됨" />
              <Button size="sm" variant="surface" onClick={reset}>
                새 문의 쓰기
              </Button>
            </>
          }
        >
          <DescriptionList
            size="sm"
            divided
            layout="side"
            className="contact-form-summary"
            items={[
              { key: 'ticket', label: '접수 번호', value: ticket, emphasis: true },
              { key: 'type', label: '유형', value: typeLabel },
              { key: 'subject', label: '제목', value: values.subject.trim() },
              { key: 'files', label: '첨부', value: uploads.done.length ? `${uploads.done.length}개` : '없음' },
            ]}
          />
        </EmptyState>
        <LiveRegion message={message} />
      </div>
    );
  }

  return (
    <form ref={formRef} className="contact-form" noValidate onSubmit={submit} aria-label="문의하기">
      <Fieldset className="contact-form-fields" disabled={phase === 'sending'}>
        <div data-field="type">
          <RadioGroup
            label="문의 유형"
            name={id('type')}
            required
            inline
            value={values.type}
            error={errors.type}
            onChange={(event) => set('type', event.target.value)}
          >
            {types.map((type) => (
              <Radio key={type.value} variant="chip" size="sm" value={type.value} label={type.label} />
            ))}
          </RadioGroup>
        </div>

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
            <Label htmlFor={id('email')} required>
              답변 받을 이메일
            </Label>
            <Input
              id={id('email')}
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={values.email}
              onChange={(event) => set('email', event.target.value)}
              aria-describedby={describedBy('email')}
              {...invalid('email')}
            />
            {hint('email')}
          </div>
        </div>

        {/* 유형에 따라 열리는 칸 — 비었을 때 격자 간격이 두 번 들지 않게 위로 당겨 둔다 */}
        <AutoHeight className="contact-form-extra-wrap">
          {values.type === 'billing' && (
            <div className="module-field contact-form-extra">
              <Label htmlFor={id('order')}>주문 번호</Label>
              <Input
                id={id('order')}
                placeholder="NW-20261205-0142"
                value={values.order}
                onChange={(event) => set('order', event.target.value)}
                aria-describedby={describedBy('order', true)}
                {...invalid('order')}
              />
              {hint('order', '알면 적어 주세요. 결제 내역에서 찾을 수 있어요.')}
            </div>
          )}
          {values.type === 'bug' && (
            <div className="module-field contact-form-extra">
              <Label htmlFor={id('platform')} required>
                사용 환경
              </Label>
              <Select
                id={id('platform')}
                placeholder="어디에서 생긴 오류인가요?"
                options={PLATFORMS}
                value={values.platform}
                onChange={(event) => set('platform', event.target.value)}
                aria-describedby={describedBy('platform')}
                {...invalid('platform')}
              />
              {hint('platform')}
            </div>
          )}
        </AutoHeight>

        <div className="module-field">
          <Label htmlFor={id('subject')} required>
            제목
          </Label>
          <Input
            id={id('subject')}
            maxLength={SUBJECT_MAX}
            showCount
            value={values.subject}
            onChange={(event) => set('subject', event.target.value)}
            aria-describedby={describedBy('subject')}
            {...invalid('subject')}
          />
          {hint('subject')}
        </div>

        <div className="module-field">
          <Label htmlFor={id('message')} required>
            내용
          </Label>
          <Textarea
            id={id('message')}
            rows={5}
            showCount
            maxLength={MESSAGE_MAX}
            placeholder={values.type === 'bug' ? '무엇을 하다가, 어떤 화면에서, 무엇이 달랐는지 적어 주세요.' : '궁금한 점을 자세히 적어 주시면 더 빨리 도와드릴 수 있어요.'}
            value={values.message}
            onChange={(event) => set('message', event.target.value)}
            aria-describedby={describedBy('message')}
            {...invalid('message')}
          />
          {hint('message')}
        </div>

        <div className="module-field">
          <Label htmlFor={id('files')}>첨부</Label>
          <FileInput
            ref={fileRef}
            id={id('files')}
            multiple
            size="sm"
            accept="image/*,.pdf,.txt,.log,.zip"
            aria-describedby={id('files-hint')}
            onChange={(event) => {
              uploads.add(event.target.files);
              event.target.value = '';
              if (errors.files) setErrors((current) => ({ ...current, files: undefined }));
            }}
            {...invalid('files')}
          />
          {hint('files', `그림 · PDF · 로그 파일, ${maxFiles}개까지 · 하나에 10MB`)}
          {uploads.files.length > 0 && (
            <ul className="contact-form-files" aria-label="첨부한 파일">
              {uploads.files.map((file) => (
                <li key={file.id}>
                  <Attachment
                    size="sm"
                    name={file.name}
                    meta={fileSize(file.size)}
                    progress={file.error ? undefined : file.progress}
                    error={file.error}
                    removeLabel={`${file.name} 빼기`}
                    onRemove={() => {
                      uploads.remove(file.id);
                      // 누른 버튼이 사라지므로 파일 고르기로
                      fileRef.current?.focus();
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="module-field">
          <Checkbox
            id={id('consent')}
            checked={values.consent}
            onChange={(event) => set('consent', event.target.checked)}
            label="답변을 위해 이름·이메일을 수집하는 데 동의해요(답변 뒤 1년 보관)."
            aria-describedby={describedBy('consent')}
            aria-invalid={errors.consent ? true : undefined}
          />
          {hint('consent')}
        </div>
      </Fieldset>

      <div className="contact-form-actions">
        <span className="module-small">* 표시는 꼭 적어 주세요.</span>
        <Button type="submit" color="primary" loading={phase === 'sending'} leftIcon={phase === 'sending' ? undefined : <Icon name="send" size={16} />}>
          {phase === 'sending' ? '보내는 중' : '문의 보내기'}
        </Button>
      </div>
      <LiveRegion message={message} />
    </form>
  );
}
