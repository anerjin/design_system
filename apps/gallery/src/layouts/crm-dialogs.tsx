import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, FieldsetHint, Input, Label, Modal, NumberInput, Radio, RadioGroup, Select } from '@neowave/core';
import { emailError } from '../shared/validate';
import { LOST_REASONS, STAGES, type StageId } from './crm-data';

/* 고객 관리의 대화상자 — 새 거래(검사 · 저장 중), 무산 이유(골라야 옮겨진다, 취소하면 제자리). */

export interface NewDealValues {
  company: string;
  title: string;
  amount: number;
  stage: StageId;
  contact: string;
  email: string;
}

const EMPTY: NewDealValues = { company: '', title: '', amount: 0, stage: 'lead', contact: '', email: '' };
type Field = 'company' | 'title' | 'amount' | 'contact' | 'email';
const ORDER: Field[] = ['company', 'title', 'amount', 'contact', 'email'];

export interface NewDealDialogProps {
  open: boolean;
  onClose: () => void;
  /** 저장(가짜 지연 뒤 부른다) */
  onCreate: (values: NewDealValues) => void;
}

export function NewDealDialog({ open, onClose, onCreate }: NewDealDialogProps) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const [values, setValues] = useState<NewDealValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saving, setSaving] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (open) {
      setValues(EMPTY);
      setErrors({});
      setSaving(false);
    }
  }, [open]);

  const set = <K extends keyof NewDealValues>(key: K, value: NewDealValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key as Field]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Partial<Record<Field, string>> = {};
    if (!values.company.trim()) next.company = '회사 이름을 입력해 주세요.';
    if (!values.title.trim()) next.title = '거래 이름을 입력해 주세요.';
    if (!(values.amount > 0)) next.amount = '예상 금액을 입력해 주세요.';
    if (!values.contact.trim()) next.contact = '담당자 이름을 입력해 주세요.';
    if (values.email.trim()) {
      const email = emailError(values.email);
      if (email) next.email = email;
    }
    setErrors(next);
    const first = ORDER.find((field) => next[field]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    setSaving(true);
    timer.current = window.setTimeout(() => {
      setSaving(false);
      onCreate(values);
    }, 600);
  };

  const hint = (field: Field) =>
    errors[field] ? (
      <FieldsetHint id={id(`${field}-hint`)} color="error" icon>
        {errors[field]}
      </FieldsetHint>
    ) : null;
  const invalid = (field: Field) =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': id(`${field}-hint`), color: 'error' as const } : {};

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title="새 거래"
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onClose} disabled={saving}>
            취소
          </Button>
          <Button color="primary" type="submit" form={id('form')} loading={saving}>
            {saving ? '만드는 중' : '만들기'}
          </Button>
        </>
      }
    >
      <form id={id('form')} className="crm-form" noValidate onSubmit={submit}>
        <div className="crm-field">
          <Label htmlFor={id('company')} required>
            회사
          </Label>
          <Input id={id('company')} value={values.company} onChange={(event) => set('company', event.target.value)} {...invalid('company')} />
          {hint('company')}
        </div>
        <div className="crm-field">
          <Label htmlFor={id('title')} required>
            거래 이름
          </Label>
          <Input id={id('title')} placeholder="예: 연간 전환 30석" value={values.title} onChange={(event) => set('title', event.target.value)} {...invalid('title')} />
          {hint('title')}
        </div>
        <div className="crm-form-row">
          <div className="crm-field">
            <Label htmlFor={id('amount')} required>
              예상 금액(원)
            </Label>
            <NumberInput id={id('amount')} grouping min={0} step={100_000} value={values.amount} onChange={(value) => set('amount', value)} {...invalid('amount')} />
            {hint('amount')}
          </div>
          <div className="crm-field">
            <Label htmlFor={id('stage')}>단계</Label>
            <Select
              id={id('stage')}
              value={values.stage}
              options={STAGES.filter((stage) => !stage.closed).map((stage) => ({ value: stage.id, label: stage.label }))}
              onChange={(event) => set('stage', event.target.value as StageId)}
            />
          </div>
        </div>
        <div className="crm-form-row">
          <div className="crm-field">
            <Label htmlFor={id('contact')} required>
              고객 담당자
            </Label>
            <Input id={id('contact')} autoComplete="off" value={values.contact} onChange={(event) => set('contact', event.target.value)} {...invalid('contact')} />
            {hint('contact')}
          </div>
          <div className="crm-field">
            <Label htmlFor={id('email')}>이메일</Label>
            <Input id={id('email')} type="email" autoComplete="off" placeholder="선택" value={values.email} onChange={(event) => set('email', event.target.value)} {...invalid('email')} />
            {hint('email')}
          </div>
        </div>
      </form>
    </Modal>
  );
}

export interface LostDialogProps {
  open: boolean;
  /** 무산으로 옮길 거래 이름 */
  name: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function LostDialog({ open, name, onConfirm, onCancel }: LostDialogProps) {
  const uid = useId();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open]);

  const confirm = () => {
    if (!reason) {
      setError('무산 이유를 골라 주세요.');
      document.querySelector<HTMLInputElement>(`[name="${CSS.escape(`${uid}-reason`)}"]`)?.focus();
      return;
    }
    onConfirm(LOST_REASONS.find((item) => item.value === reason)?.label ?? reason);
  };

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="무산으로 옮길까요?"
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onCancel}>
            취소
          </Button>
          <Button color="error" onClick={confirm}>
            무산으로 옮기기
          </Button>
        </>
      }
    >
      <p className="crm-lost-lead">
        <strong>{name}</strong> 거래를 닫아요. 이유를 남기면 다음 영업에 참고할 수 있어요.
      </p>
      <RadioGroup
        label="무산 이유"
        name={`${uid}-reason`}
        required
        inline
        value={reason}
        error={error || undefined}
        onChange={(event) => {
          setReason(event.target.value);
          setError('');
        }}
      >
        {LOST_REASONS.map((item) => (
          <Radio key={item.value} variant="chip" size="sm" value={item.value} label={item.label} />
        ))}
      </RadioGroup>
    </Modal>
  );
}
