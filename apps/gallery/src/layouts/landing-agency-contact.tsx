import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Checkbox,
  CheckboxGroup,
  CopyButton,
  DescriptionList,
  Fieldset,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Radio,
  RadioGroup,
  Select,
  Status,
  Textarea,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { emailError } from '../shared/validate';
import { BUDGETS, SERVICES, STUDIO_EMAIL, TIMINGS, type ServiceId } from './landing-agency-data';

/* 에이전시 랜딩의 문의: 왼쪽 연락처, 오른쪽 프로젝트 문의 폼(검사 → 보내는 중 → 접수). 서버로 보내지 않는다. */

type Values = {
  name: string;
  email: string;
  company: string;
  services: ServiceId[];
  budget: string;
  timing: string;
  message: string;
  consent: boolean;
};
type Field = 'name' | 'email' | 'services' | 'budget' | 'message' | 'consent';

const EMPTY: Values = { name: '', email: '', company: '', services: [], budget: '', timing: 'tbd', message: '', consent: false };
const MESSAGE_MIN = 20;
const MESSAGE_MAX = 1000;
/** 오류가 있으면 이 순서로 첫 칸에 포커스를 옮긴다 */
const ORDER: Field[] = ['name', 'email', 'services', 'budget', 'message', 'consent'];

function validate(values: Values): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  if (values.name.trim().length < 2) errors.name = '이름을 두 글자 이상 입력해 주세요.';
  const email = emailError(values.email);
  if (email) errors.email = email;
  if (!values.services.length) errors.services = '필요한 서비스를 하나 이상 골라 주세요.';
  if (!values.budget) errors.budget = '예산 범위를 골라 주세요.';
  if (values.message.trim().length < MESSAGE_MIN)
    errors.message = `프로젝트를 ${MESSAGE_MIN}자 이상 소개해 주세요. 지금 ${values.message.trim().length}자예요.`;
  if (!values.consent) errors.consent = '개인정보 수집에 동의해야 보낼 수 있어요.';
  return errors;
}

export interface AgencyContactProps {
  /** 사례 창에서 ‘비슷한 프로젝트 문의’를 누르면 그 서비스를 골라 둔다. nonce가 바뀔 때마다 적용 */
  preset: { service: ServiceId; nonce: number } | null;
}

export function AgencyContact({ preset }: AgencyContactProps) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [phase, setPhase] = useState<'edit' | 'sending' | 'sent'>('edit');
  const [message, announce] = useAnnouncer();
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!preset) return;
    setPhase('edit');
    setValues((current) => ({
      ...current,
      services: current.services.includes(preset.service) ? current.services : [...current.services, preset.service],
    }));
    setErrors((current) => ({ ...current, services: undefined }));
    announce(`${SERVICES.find((item) => item.id === preset.service)!.label} 서비스를 골라 두었어요.`);
    // announce는 매 렌더 같은 함수가 아니어도 된다 — nonce가 바뀔 때만 적용
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset?.nonce]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const focusField = (field: Field) => {
    const form = formRef.current;
    if (!form) return;
    const target =
      field === 'services' || field === 'budget'
        ? form.querySelector<HTMLInputElement>(`[data-field="${field}"] input`)
        : form.querySelector<HTMLElement>(`#${CSS.escape(id(field))}`);
    target?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate(values);
    setErrors(next);
    const invalid = ORDER.filter((field) => next[field]);
    if (invalid.length) {
      announce(`입력을 확인해 주세요. ${invalid.length}곳을 고쳐야 해요.`);
      focusField(invalid[0]);
      return;
    }
    setPhase('sending');
    timer.current = window.setTimeout(() => {
      setPhase('sent');
      requestAnimationFrame(() => doneRef.current?.focus());
    }, 1200);
  };

  const hint = (field: Field, text?: string) =>
    errors[field] || text ? (
      <FieldsetHint id={id(`${field}-hint`)} color={errors[field] ? 'error' : undefined} icon={Boolean(errors[field])}>
        {errors[field] || text}
      </FieldsetHint>
    ) : null;
  const invalid = (field: Field) =>
    errors[field] ? { 'aria-invalid': true as const, color: 'error' as const } : {};

  return (
    <div className="landing-agency-contact">
      <aside className="landing-agency-contact-info" aria-label="연락처" data-reveal>
        <p className="landing-agency-contact-lead">
          아직 정해진 게 없어도 괜찮아요. 고민을 들려주시면 맞는 방법을 함께 찾을게요.
        </p>
        <span className="landing-agency-contact-reply">
          <Status color="success" pulse aria-hidden="true" />
          평일 평균 6시간 안에 답장
        </span>
        <dl className="landing-agency-contact-list">
          <div>
            <dt>
              <Icon name="mail" size={16} />
              이메일
            </dt>
            <dd>
              {STUDIO_EMAIL}
              <CopyButton value={STUDIO_EMAIL} size="xs" label="복사" copiedLabel="복사됨" />
            </dd>
          </div>
          <div>
            <dt>
              <Icon name="map-pin" size={16} />
              스튜디오
            </dt>
            <dd>서울 성동구 성수이로 77, 4층</dd>
          </div>
          <div>
            <dt>
              <Icon name="clock" size={16} />
              방문 상담
            </dt>
            <dd>화·목 오후 2–6시, 예약제</dd>
          </div>
        </dl>
      </aside>

      <div className="landing-agency-contact-panel" data-reveal>
        {phase === 'sent' ? (
          <div className="landing-agency-sent">
            <span className="landing-agency-sent-icon" aria-hidden="true">
              <Icon name="circle-check" size={28} />
            </span>
            <h3 ref={doneRef} tabIndex={-1}>
              문의가 접수됐어요
            </h3>
            <p>
              <strong>{values.email.trim()}</strong>로 확인 메일을 보냈어요. 평일 하루 안에 담당 디렉터가 연락드릴게요.
            </p>
            <DescriptionList
              layout="side"
              divided
              className="landing-agency-sent-summary"
              items={[
                {
                  label: '서비스',
                  value: values.services.map((key) => SERVICES.find((item) => item.id === key)!.label).join(', '),
                },
                { label: '예산', value: BUDGETS.find((item) => item.value === values.budget)?.label },
                { label: '시작', value: TIMINGS.find((item) => item.value === values.timing)?.label },
              ]}
            />
            <Button
              variant="surface"
              onClick={() => {
                setValues(EMPTY);
                setErrors({});
                setPhase('edit');
                requestAnimationFrame(() => focusField('name'));
              }}
            >
              새 문의 쓰기
            </Button>
          </div>
        ) : (
          <form ref={formRef} className="landing-agency-form" noValidate onSubmit={submit} aria-label="프로젝트 문의">
            {/* core Fieldset이 글자 칸을 줄 폭에 맞춘다. 보내는 동안은 통째로 잠근다 */}
            <Fieldset className="landing-agency-fieldset" disabled={phase === 'sending'}>
            <div className="landing-agency-form-row">
              <div className="landing-agency-field">
                <Label htmlFor={id('name')} required>
                  이름
                </Label>
                <Input
                  id={id('name')}
                  autoComplete="name"
                  value={values.name}
                  onChange={(event) => set('name', event.target.value)}
                  aria-describedby={errors.name ? id('name-hint') : undefined}
                  {...invalid('name')}
                />
                {hint('name')}
              </div>
              <div className="landing-agency-field">
                <Label htmlFor={id('email')} required>
                  이메일
                </Label>
                <Input
                  id={id('email')}
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={values.email}
                  onChange={(event) => set('email', event.target.value)}
                  aria-describedby={errors.email ? id('email-hint') : undefined}
                  {...invalid('email')}
                />
                {hint('email')}
              </div>
            </div>
            <div className="landing-agency-form-row">
              <div className="landing-agency-field">
                <Label htmlFor={id('company')}>회사·팀</Label>
                <Input
                  id={id('company')}
                  autoComplete="organization"
                  placeholder="선택"
                  value={values.company}
                  onChange={(event) => set('company', event.target.value)}
                />
              </div>
              <div className="landing-agency-field">
                <Label htmlFor={id('timing')}>시작 시기</Label>
                <Select
                  id={id('timing')}
                  value={values.timing}
                  onChange={(event) => set('timing', event.target.value)}
                  options={TIMINGS}
                />
              </div>
            </div>

            <div data-field="services">
              <CheckboxGroup label="필요한 서비스" required inline error={errors.services}>
                {SERVICES.map((service) => (
                  <Checkbox
                    key={service.id}
                    variant="chip"
                    value={service.id}
                    label={service.label}
                    checked={values.services.includes(service.id)}
                    onChange={(event) =>
                      set(
                        'services',
                        event.target.checked
                          ? [...values.services, service.id]
                          : values.services.filter((key) => key !== service.id),
                      )
                    }
                  />
                ))}
              </CheckboxGroup>
            </div>

            <div data-field="budget">
              <RadioGroup
                label="예산"
                name={id('budget')}
                required
                inline
                value={values.budget}
                error={errors.budget}
                onChange={(event) => set('budget', event.target.value)}
              >
                {BUDGETS.map((budget) => (
                  <Radio key={budget.value} variant="chip" value={budget.value} label={budget.label} />
                ))}
              </RadioGroup>
            </div>

            <div className="landing-agency-field">
              <Label htmlFor={id('message')} required>
                프로젝트 소개
              </Label>
              <Textarea
                id={id('message')}
                rows={5}
                showCount
                maxLength={MESSAGE_MAX}
                placeholder="무엇을 만들고 싶은지, 지금 어떤 점이 고민인지 들려주세요."
                value={values.message}
                onChange={(event) => set('message', event.target.value)}
                aria-describedby={id('message-hint')}
                {...invalid('message')}
              />
              {hint('message', `${MESSAGE_MIN}자 이상 적어 주시면 더 정확하게 답할 수 있어요.`)}
            </div>

            <div className="landing-agency-field">
              <Checkbox
                id={id('consent')}
                checked={values.consent}
                onChange={(event) => set('consent', event.target.checked)}
                label="답장을 위해 이름·이메일을 수집하는 데 동의해요(1년 보관)."
                aria-describedby={errors.consent ? id('consent-hint') : undefined}
                aria-invalid={errors.consent ? true : undefined}
              />
              {hint('consent')}
            </div>
            </Fieldset>

            <div className="landing-agency-form-actions">
              <Button
                type="submit"
                color="primary"
                size="lg"
                loading={phase === 'sending'}
                rightIcon={phase === 'sending' ? undefined : <Icon name="arrow-right" size={16} />}
              >
                {phase === 'sending' ? '보내는 중' : '문의 보내기'}
              </Button>
              <span className="landing-agency-form-note">* 표시는 꼭 적어 주세요.</span>
            </div>
          </form>
        )}
      </div>
      <LiveRegion message={message} />
    </div>
  );
}
