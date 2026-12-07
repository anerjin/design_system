import { useId, useRef, useState, type FormEvent } from 'react';
import { Button, CopyField, Icon, Input, Mask, Modal } from '@neowave/core';
import { emailError } from '../shared/validate';
import type { SkillGroup } from './landing-academy-data';

/*
 * NW-L-LANDING-ACADEMY 부품 — 강사 그림, 이름 · 이메일 한 줄 가입 폼(기수 대기 명단 · 무료 이메일 강의), 스킬 설치 창.
 */

const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

/** 사진 대신 쓰는 강사 그림 — 조명 아래 상반신(장식). fade면 아래쪽이 바탕으로 번진다 */
export function AcademyPortrait({ className, fade = true }: { className?: string; fade?: boolean }) {
  return (
    <Mask
      fade={fade ? 'bottom' : undefined}
      fadeSize={fade ? 'lg' : undefined}
      className={join('landing-academy-portrait', className)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 400 480" preserveAspectRatio="xMidYMax meet" focusable="false">
        <path className="landing-academy-portrait-shirt" d="M24 480c10-92 70-132 136-146l40 30 40-30c66 14 126 54 136 146z" />
        <path className="landing-academy-portrait-collar" d="M160 334l40 30 40-30-10-14-30 22-30-22z" />
        <path className="landing-academy-portrait-skin" d="M168 262h64v72l-32 30-32-30z" />
        <ellipse className="landing-academy-portrait-skin" cx="120" cy="196" rx="14" ry="24" />
        <ellipse className="landing-academy-portrait-skin" cx="280" cy="196" rx="14" ry="24" />
        <ellipse className="landing-academy-portrait-skin" cx="200" cy="184" rx="80" ry="100" />
        <path className="landing-academy-portrait-light" d="M200 84c44 0 74 30 80 70-24-30-52-44-80-44s-56 14-80 44c6-40 36-70 80-70z" />
        <g className="landing-academy-portrait-glasses">
          <rect x="138" y="178" width="52" height="38" rx="14" />
          <rect x="210" y="178" width="52" height="38" rx="14" />
          <path d="M190 194h20M138 192l-18-4M262 192l18-4" />
        </g>
      </svg>
    </Mask>
  );
}

export interface AcademySignupProps {
  /** 제출 버튼 글자 */
  submitLabel: string;
  /** 접수 뒤 한 줄(이메일이 들어간다) */
  doneMessage: (email: string) => string;
  /** 버튼까지 한 줄 폭에 늘인다(넓은 카드 안) */
  className?: string;
  /** 이름 칸에 붙일 ref — 머리줄 버튼이 이 폼으로 포커스를 옮길 때 */
  nameRef?: React.Ref<HTMLInputElement>;
}

/** 이름 · 이메일 · 버튼 한 줄 가입 폼 — 검사 → 보내는 중 → 접수(서버로 보내지 않는다) */
export function AcademySignup({ submitLabel, doneMessage, className, nameRef }: AcademySignupProps) {
  const uid = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const doneRef = useRef<HTMLParagraphElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = emailError(email);
    setError(message);
    if (message) {
      emailRef.current?.focus();
      return;
    }
    setState('sending');
    window.setTimeout(() => {
      setState('done');
      requestAnimationFrame(() => doneRef.current?.focus());
    }, 700);
  };

  if (state === 'done') {
    return (
      <div className={join('landing-academy-signup', 'landing-academy-signup--done', className)}>
        <p ref={doneRef} tabIndex={-1} role="status">
          <Icon name="circle-check" size={18} />
          {doneMessage(email.trim())}
        </p>
        <Button
          variant="link"
          size="sm"
          onClick={() => {
            setState('idle');
            setEmail('');
            requestAnimationFrame(() => emailRef.current?.focus());
          }}
        >
          다른 주소로 받기
        </Button>
      </div>
    );
  }

  return (
    <form className={join('landing-academy-signup', className)} onSubmit={submit} noValidate>
      <div className="landing-academy-signup-row">
        <Input
          ref={nameRef}
          className="landing-academy-signup-name"
          aria-label="이름"
          placeholder="이름"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          ref={emailRef}
          className="landing-academy-signup-email"
          type="email"
          aria-label="이메일"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          value={email}
          color={error ? 'error' : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${uid}-error` : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError('');
          }}
        />
        <Button type="submit" color="primary" loading={state === 'sending'}>
          {submitLabel}
        </Button>
      </div>
      {error && (
        <p id={`${uid}-error`} className="landing-academy-signup-error">
          {error}
        </p>
      )}
    </form>
  );
}

/** ‘…로 시작’ 줄 버튼이 여는 설치 안내 — 복사할 설치 명령과 첫 명령 */
export function SkillInstallModal({ group, onClose }: { group: SkillGroup | null; onClose: () => void }) {
  const [last, setLast] = useState(group);
  if (group && group !== last) setLast(group);
  const shown = group ?? last;
  return (
    <Modal
      open={group !== null}
      onClose={onClose}
      size="sm"
      title={shown ? `${shown.title} 스킬 설치` : '스킬 설치'}
      footer={
        <Button variant="surface" onClick={onClose}>
          닫기
        </Button>
      }
    >
      {shown && (
        <div className="landing-academy-install">
          <p>터미널에서 한 줄로 설치하세요. 설치한 뒤 에이전트 채팅에 첫 명령을 입력하면 됩니다.</p>
          <CopyField mono value={`npx realcode add ${shown.id}`} aria-label="설치 명령" />
          <p>
            첫 명령 <code>{shown.start}</code> · 이 묶음의 명령 {shown.commands.length}개
          </p>
        </div>
      )}
    </Modal>
  );
}
