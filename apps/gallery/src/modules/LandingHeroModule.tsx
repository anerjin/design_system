import './landing-hero.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { emailError } from '../shared/validate';
import {
  AutoHeight,
  Avatar,
  AvatarGroup,
  Button,
  CountingNumber,
  Hero,
  FieldsetHint,
  Icon,
  Input,
  Rating,
  RotatingText,
  ShimmeringText,
  Shine,
} from '@neowave/core';

const people = ['김서준', '이하윤', '정민서', '박도현', '최지우', '한유나'];
const words = ['더 빠르게', '더 가볍게', '더 아름답게', '팀과 함께'];

export function LandingHeroModule() {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const frame = useRef(0);
  const timer = useRef(0);
  const [run, setRun] = useState(0);
  const [step, setStep] = useState<'cta' | 'form' | 'sending' | 'sent'>('cta');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  // The reveal plays when the hero first scrolls into view (and again on "다시 보기")
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRun((value) => value + 1);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      window.clearTimeout(timer.current);
    },
    [],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();
    const problem = emailError(value);
    if (problem) return fail(problem);
    setError('');
    setStep('sending');
    timer.current = window.setTimeout(() => setStep('sent'), 1000);
  };
  const fail = (message: string) => {
    setError(message);
    inputRef.current?.focus();
  };

  return (
    <div
      ref={rootRef}
      className="landing-hero"
      onPointerMove={(event) => {
        const node = event.currentTarget;
        const box = node.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * 100;
        const y = ((event.clientY - box.top) / box.height) * 100;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
          node.style.setProperty('--landing-hero-x', `${x}%`);
          node.style.setProperty('--landing-hero-y', `${y}%`);
        });
      }}
    >
      <div className="landing-hero-backdrop" aria-hidden="true">
        <span className="landing-hero-grid" />
        <span className="landing-hero-spot" />
      </div>
      <Button
        size="xs"
        variant="ghost"
        className="landing-hero-replay"
        leftIcon={<Icon name="refresh-cw" size={12} />}
        onClick={() => setRun((value) => value + 1)}
      >
        다시 보기
      </Button>

      <Hero key={run} reveal className="landing-hero-stage" contentClassName="landing-hero-content">
        <div className="landing-hero-stack">
          <p className="landing-hero-eyebrow">
            <span className="landing-hero-new">NEW</span>
            <ShimmeringText duration={2600}>NEOWAVE 3.1 · 모든 컴포넌트에 모션이 들어왔어요</ShimmeringText>
          </p>

          <h3 className="landing-hero-title">
            디자인부터 배포까지
            <br />
            <RotatingText words={words} interval={2400} className="landing-hero-word" /> 만드세요
          </h3>

          <p className="landing-hero-lead">
            72개 React 컴포넌트와 정교한 모션, 라이트·다크 테마, 키보드 접근성까지 기본으로 들어 있는 디자인
            시스템. 화면 조각을 조립하듯 제품을 만드세요.
          </p>

          <AutoHeight className="landing-hero-actions-wrap">
            {step === 'cta' && (
              <div key="cta" className="landing-hero-actions">
                <Shine trigger="loop" interval={3600} radius="pill">
                  <Button
                    ref={ctaRef}
                    size="lg"
                    color="primary"
                    rightIcon={<Icon name="arrow-right" size={16} />}
                    onClick={() => {
                      setStep('form');
                      requestAnimationFrame(() => inputRef.current?.focus());
                    }}
                  >
                    무료로 시작하기
                  </Button>
                </Shine>
                <Button
                  as="a"
                  href="#/docs"
                  size="lg"
                  variant="outline"
                  leftIcon={<Icon name="book-open" size={16} />}
                >
                  문서 보기
                </Button>
              </div>
            )}
            {(step === 'form' || step === 'sending') && (
              <form key="form" className="landing-hero-form" noValidate onSubmit={submit}>
                <div className="landing-hero-fields">
                  <Input
                    ref={inputRef}
                    type="email"
                    size="lg"
                    autoComplete="email"
                    aria-label="업무용 이메일"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${uid}-error` : `${uid}-hint`}
                    placeholder="name@company.com"
                    leftIcon={<Icon name="mail" size={16} />}
                    color={error ? 'error' : undefined}
                    value={email}
                    disabled={step === 'sending'}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError('');
                    }}
                  />
                  <Shine trigger="hover" radius="pill">
                    <Button type="submit" size="lg" color="primary" loading={step === 'sending'}>
                      {step === 'sending' ? '보내는 중…' : '시작 링크 받기'}
                    </Button>
                  </Shine>
                </div>
                {error ? (
                  <FieldsetHint
                    key={error}
                    id={`${uid}-error`}
                    color="error"
                    icon={<Icon name="triangle-alert" size="1.15em" />}
                    className="landing-hero-error"
                    role="alert"
                  >
                    {error}
                  </FieldsetHint>
                ) : (
                  <p id={`${uid}-hint`} className="landing-hero-hint">
                    카드 등록 없이 14일 동안 Pro 기능을 모두 써 볼 수 있어요.{' '}
                    <Button
                      type="button"
                      size="xs"
                      variant="link"
                      inline
                      onClick={() => {
                        setStep('cta');
                        setError('');
                        requestAnimationFrame(() => ctaRef.current?.focus());
                      }}
                    >
                      취소
                    </Button>
                  </p>
                )}
              </form>
            )}
            {step === 'sent' && (
              <div key="sent" className="landing-hero-sent" role="status">
                <span className="landing-hero-sent-icon" aria-hidden="true">
                  <Icon name="mail-check" size={20} />
                </span>
                <span>
                  <strong>{email.trim()}</strong>(으)로 시작 링크를 보냈어요. 메일함을 확인해 주세요.
                </span>
                <Button
                  size="xs"
                  variant="link"
                  onClick={() => {
                    setStep('form');
                    requestAnimationFrame(() => inputRef.current?.select());
                  }}
                >
                  다른 이메일로 받기
                </Button>
              </div>
            )}
          </AutoHeight>

          <div className="landing-hero-proof">
            <AvatarGroup max={4} size="sm" className="landing-hero-avatars" aria-hidden="true">
              {people.map((name, index) => (
                <Avatar key={name} initials={name.slice(0, 1)} color={index % 2 ? 'secondary' : 'neutral'} />
              ))}
            </AvatarGroup>
            <div className="landing-hero-proof-text">
              <p>
                <strong>
                  <CountingNumber value={12480} locale="ko-KR" start="visible" duration={1600} />명
                </strong>
                이 사용 중
              </p>
              <div className="landing-hero-rating">
                <Rating readOnly size="xs" value={5} aria-label="평점 5점 만점에 4.9점" />
                4.9 · 리뷰 1,280개
              </div>
            </div>
          </div>
        </div>
      </Hero>
    </div>
  );
}
