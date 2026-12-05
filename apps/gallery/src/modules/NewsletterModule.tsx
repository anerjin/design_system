import './newsletter.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { EMAIL_PATTERN, emailError } from '../shared/validate';
import {
  Alert,
  AutoHeight,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Checkbox,
  CheckboxGroup,
  CountingNumber,
  EmptyState,
  Icon,
  Input,
  Typography,
  Validator,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

const topics = [
  { id: 'product', label: '제품 업데이트' },
  { id: 'design', label: '디자인 팁' },
  { id: 'dev', label: '개발 가이드' },
  { id: 'event', label: '이벤트·웨비나' },
] as const;
type TopicId = (typeof topics)[number]['id'];

/** Addresses the "server" already knows — try one to see the duplicate error */
const DEMO_DUPLICATE = 'hello@neowave.kr';
const existing = new Set([DEMO_DUPLICATE, 'team@neowave.kr']);
const readers = ['윤서', '도현', '하린', '지호'];

/* ---- Module ---------------------------------------------------------- */

export function NewsletterModule() {
  const uid = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);
  const [email, setEmail] = useState('');
  const [chosen, setChosen] = useState<TopicId[]>(['product', 'design']);
  const [step, setStep] = useState<'form' | 'sending' | 'done'>('form');
  const [invalid, setInvalid] = useState(false);
  const [duplicate, setDuplicate] = useState(false);
  const [topicError, setTopicError] = useState(false);
  const [status, announce] = useAnnouncer();
  const [count, setCount] = useState(18240);
  const [subscribed, setSubscribed] = useState<string[]>([]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const value = email.trim();
  const hint = duplicate ? '이미 구독 중인 이메일이에요. 다른 주소를 입력해 주세요.' : emailError(value);

  const focusEmail = () => requestAnimationFrame(() => inputRef.current?.focus());

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step !== 'form') return;
    if (chosen.length === 0) {
      setTopicError(true);
      return;
    }
    announce('');
    setStep('sending');
    timer.current = window.setTimeout(() => {
      const key = value.toLowerCase();
      if (existing.has(key) || subscribed.includes(key)) {
        // A server-side answer: mark the field invalid so Validator shows the hint and shakes it
        setStep('form');
        setDuplicate(true);
        setInvalid(true);
        inputRef.current?.setCustomValidity('이미 구독 중인 이메일입니다.');
        announce('이미 구독 중인 이메일이에요. 다른 주소를 입력해 주세요.');
        focusEmail();
        return;
      }
      setSubscribed((list) => [...list, key]);
      setCount((total) => total + 1);
      setStep('done');
      announce(`${value} 주소로 구독을 완료했어요.`);
      requestAnimationFrame(() => doneRef.current?.focus());
    }, 1100);
  };

  const restart = () => {
    setEmail('');
    setInvalid(false);
    setDuplicate(false);
    announce('');
    setStep('form');
    focusEmail();
  };

  const busy = step === 'sending';

  return (
    <section className="newsletter" aria-labelledby={`${uid}-title`}>
      <div className="newsletter-head">
        <span className="newsletter-mark" data-state={step} aria-hidden="true">
          <Icon name={step === 'done' ? 'mail-check' : step === 'sending' ? 'send' : 'mail'} size={22} />
        </span>
        <Typography as="p" variant="overline" color="muted">
          NEOWAVE 위클리 · 매주 화요일
        </Typography>
        <h3 id={`${uid}-title`} className="newsletter-title">
          5분이면 읽는 디자인 시스템 소식
        </h3>
        <p className="newsletter-lead">
          새 컴포넌트와 모션 팁, 실제 팀의 적용 사례를 한 통에 정리해 보내 드려요.
        </p>
        <div className="newsletter-readers">
          <AvatarGroup max={4} size="xs" aria-hidden="true">
            {readers.map((name, index) => (
              <Avatar key={name} name={name} color={index % 2 ? 'secondary' : 'neutral'} />
            ))}
          </AvatarGroup>
          <span>
            <strong>
              <CountingNumber value={count} locale="ko-KR" start="visible" />명
            </strong>
            이 구독 중
          </span>
        </div>
      </div>

      <AutoHeight className="newsletter-body">
        {step === 'done' ? (
          <EmptyState
            key="done"
            color="success"
            variant="soft"
            titleAs="h4"
            icon={<Icon name="check" />}
            title={
              <span ref={doneRef} tabIndex={-1} className="newsletter-done-title">
                구독을 완료했어요
              </span>
            }
            description={
              <>
                <strong className="module-break">{value}</strong> 주소로 확인 메일을 보냈어요. 첫 소식은{' '}
                <strong>12월 8일(화) 오전 8시</strong>에 도착해요.
              </>
            }
          >
            <ul className="newsletter-chosen" aria-label="받을 소식">
              {topics
                .filter((topic) => chosen.includes(topic.id))
                .map((topic, index) => (
                  <li key={topic.id} style={{ animationDelay: `calc(${index + 4} * var(--nw-stagger) * 2)` }}>
                    <Badge size="sm" variant="soft">
                      <Icon name="check" size={12} />
                      {topic.label}
                    </Badge>
                  </li>
                ))}
            </ul>
            <Button size="sm" variant="outline" onClick={restart}>
              다른 이메일로 구독하기
            </Button>
          </EmptyState>
        ) : (
          <form
            key="form"
            className="newsletter-form"
            onSubmit={submit}
            onInvalidCapture={(event) => {
              // Validator's hint replaces the browser bubble; focus lands on the field
              event.preventDefault();
              setInvalid(true);
              inputRef.current?.focus();
            }}
          >
            <label htmlFor={`${uid}-email`} className="newsletter-label">
              이메일 주소
            </label>
            <div className="newsletter-fields">
              <Validator
                className="newsletter-validator"
                reserveSpace={false}
                hint={<span id={`${uid}-hint`}>{hint}</span>}
              >
                <Input
                  ref={inputRef}
                  id={`${uid}-email`}
                  type="email"
                  required
                  pattern={EMAIL_PATTERN.source}
                  autoComplete="email"
                  inputMode="email"
                  placeholder="name@company.com"
                  leftIcon={<Icon name="mail" size={16} />}
                  value={email}
                  disabled={busy}
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? `${uid}-hint` : undefined}
                  onChange={(event) => {
                    const input = event.target;
                    input.setCustomValidity('');
                    setDuplicate(false);
                    setEmail(input.value);
                    if (invalid) setInvalid(!input.validity.valid);
                  }}
                />
              </Validator>
              <Button
                type="submit"
                color="primary"
                loading={busy}
                className="newsletter-submit"
                rightIcon={busy ? undefined : <Icon name="arrow-right" size={16} />}
              >
                {busy ? '구독하는 중…' : '구독하기'}
              </Button>
            </div>

            <CheckboxGroup
              label="받고 싶은 소식"
              inline
              className="newsletter-topics"
              error={topicError ? '받을 소식을 하나 이상 골라 주세요.' : undefined}
            >
              {topics.map((topic) => (
                <Checkbox
                  key={topic.id}
                  size="sm"
                  label={topic.label}
                  checked={chosen.includes(topic.id)}
                  disabled={busy}
                  onChange={(event) => {
                    const on = event.target.checked;
                    setTopicError(false);
                    setChosen((list) =>
                      on ? [...list, topic.id] : list.filter((item) => item !== topic.id),
                    );
                  }}
                />
              ))}
            </CheckboxGroup>

            <p className="newsletter-privacy">
              <Icon name="lock" size={14} />
              <span>
                주 1회만 보내요. 메일 하단 링크로 언제든 구독을 해지할 수 있어요.{' '}
                <a href="#/docs" className="nw-link">
                  개인정보 처리방침
                </a>
              </span>
            </p>
            <Alert variant="dash" role="note" className="newsletter-demo">
              데모: <code>{DEMO_DUPLICATE}</code>은 이미 구독 중인 주소예요.{' '}
              <Button
                type="button"
                variant="link"
                inline
                disabled={busy}
                onClick={() => {
                  const input = inputRef.current;
                  input?.setCustomValidity('');
                  setDuplicate(false);
                  setInvalid(false);
                  setEmail(DEMO_DUPLICATE);
                  focusEmail();
                }}
              >
                넣어 보기
              </Button>
            </Alert>
          </form>
        )}
      </AutoHeight>
      <LiveRegion message={status} />
    </section>
  );
}
