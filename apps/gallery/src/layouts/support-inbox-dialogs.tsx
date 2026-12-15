import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, FieldsetHint, Input, Label, Modal, Select, Textarea } from '@neowave/core';
import { CONTACTS } from './support-inbox-data';

/* 상담 받은편지함의 새 대화 — 고객을 고르고 제목과 첫 글을 쓴다(검사 · 보내는 중). */

export interface NewConversationValues {
  contactId: string;
  subject: string;
  text: string;
}

const EMPTY: NewConversationValues = { contactId: '', subject: '', text: '' };
const ORDER = ['contactId', 'subject', 'text'] as const;

export interface NewConversationDialogProps {
  open: boolean;
  onClose: () => void;
  /** 보낸 뒤(가짜 지연 뒤 부른다) */
  onCreate: (values: NewConversationValues) => void;
}

export function NewConversationDialog({ open, onClose, onCreate }: NewConversationDialogProps) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<NewConversationValues>>({});
  const [sending, setSending] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    setValues(EMPTY);
    setErrors({});
    setSending(false);
  }, [open]);

  const set = (key: keyof NewConversationValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Partial<NewConversationValues> = {};
    if (!values.contactId) next.contactId = '받는 고객을 골라 주세요.';
    if (!values.subject.trim()) next.subject = '제목을 입력해 주세요.';
    if (!values.text.trim()) next.text = '보낼 내용을 입력해 주세요.';
    setErrors(next);
    const first = ORDER.find((field) => next[field]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    setSending(true);
    timer.current = window.setTimeout(() => {
      setSending(false);
      onCreate({ contactId: values.contactId, subject: values.subject.trim(), text: values.text.trim() });
    }, 700);
  };

  const invalid = (field: keyof NewConversationValues) =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': id(`${field}-hint`), color: 'error' as const } : {};
  const hint = (field: keyof NewConversationValues) =>
    errors[field] ? (
      <FieldsetHint id={id(`${field}-hint`)} color="error" icon>
        {errors[field]}
      </FieldsetHint>
    ) : null;

  return (
    <Modal
      open={open}
      onClose={() => !sending && onClose()}
      title="새 대화"
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onClose} disabled={sending}>
            취소
          </Button>
          <Button color="primary" type="submit" form={id('form')} loading={sending}>
            {sending ? '보내는 중' : '보내기'}
          </Button>
        </>
      }
    >
      <form id={id('form')} className="support-inbox-form" noValidate onSubmit={submit}>
        <div>
          <Label htmlFor={id('contactId')} required>
            받는 고객
          </Label>
          <Select
            id={id('contactId')}
            block
            value={values.contactId}
            options={[{ value: '', label: '고객 고르기' }, ...CONTACTS.map((contact) => ({ value: contact.id, label: `${contact.name} · ${contact.email}` }))]}
            onChange={(event) => set('contactId', event.target.value)}
            {...invalid('contactId')}
          />
          {hint('contactId')}
        </div>
        <div>
          <Label htmlFor={id('subject')} required>
            제목
          </Label>
          <Input id={id('subject')} block value={values.subject} onChange={(event) => set('subject', event.target.value)} {...invalid('subject')} />
          {hint('subject')}
        </div>
        <div>
          <Label htmlFor={id('text')} required>
            내용
          </Label>
          <Textarea id={id('text')} block rows={5} value={values.text} onChange={(event) => set('text', event.target.value)} {...invalid('text')} />
          {hint('text')}
        </div>
      </form>
    </Modal>
  );
}
