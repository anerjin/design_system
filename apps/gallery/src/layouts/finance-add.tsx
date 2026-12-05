import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, DatePicker, FieldsetHint, Input, Join, Label, Modal, NumberInput, Select } from '@neowave/core';
import type { FinanceAccount, FinanceCategory, Transaction, TxnKind } from '../modules/financeData';

/* 가계부의 "거래 더하기" 대화상자 — 구분 · 금액 · 내용 · 카테고리 · 계좌 · 날짜 · 메모, 검사 → 첫 오류 칸 포커스 → 저장 중. */

export type NewTransaction = Omit<Transaction, 'id'>;

interface Values {
  kind: TxnKind;
  amount: number;
  title: string;
  category: string;
  account: string;
  date: Date | null;
  memo: string;
}

type Field = 'amount' | 'title' | 'date';
const ORDER: Field[] = ['amount', 'title', 'date'];
const MAX_AMOUNT = 100_000_000;

export interface FinanceAddDialogProps {
  open: boolean;
  onClose: () => void;
  categories: readonly FinanceCategory[];
  accounts: readonly FinanceAccount[];
  now: number;
  /** 저장(가짜 지연 뒤 부른다) */
  onAdd: (txn: NewTransaction) => void;
}

const firstOf = (kind: TxnKind, categories: readonly FinanceCategory[]) => categories.find((category) => category.kind === kind)?.id ?? '';

export function FinanceAddDialog({ open, onClose, categories, accounts, now, onAdd }: FinanceAddDialogProps) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const blank = (): Values => ({
    kind: 'out',
    amount: 0,
    title: '',
    category: firstOf('out', categories),
    account: accounts.find((account) => account.card)?.id ?? accounts[0]?.id ?? '',
    date: new Date(now),
    memo: '',
  });
  const [values, setValues] = useState<Values>(blank);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saving, setSaving] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    setValues(blank());
    setErrors({});
    setSaving(false);
    // 금액 칸부터
    requestAnimationFrame(() => document.getElementById(id('amount'))?.focus());
  }, [open]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key as Field]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const setKind = (kind: TxnKind) => {
    setValues((current) => ({
      ...current,
      kind,
      category: categories.find((category) => category.id === current.category)?.kind === kind ? current.category : firstOf(kind, categories),
      // 카드로는 돈이 들어오지 않는다
      account: kind === 'in' && accounts.find((account) => account.id === current.account)?.card ? (accounts.find((account) => !account.card)?.id ?? current.account) : current.account,
    }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const next: Partial<Record<Field, string>> = {};
    if (!(values.amount > 0)) next.amount = '금액을 입력해 주세요.';
    else if (values.amount > MAX_AMOUNT) next.amount = '한 번에 1억 원까지 적을 수 있어요.';
    if (!values.title.trim()) next.title = values.kind === 'out' ? '어디에 썼는지 적어 주세요.' : '어디서 들어왔는지 적어 주세요.';
    if (!values.date) next.date = '날짜를 골라 주세요.';
    else if (values.date.getTime() > now + 60_000) next.date = '앞으로의 날짜는 적을 수 없어요.';
    setErrors(next);
    const first = ORDER.find((field) => next[field]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    setSaving(true);
    timer.current = window.setTimeout(() => {
      setSaving(false);
      const day = values.date!;
      const sameDay = new Date(now).toDateString() === day.toDateString();
      const at = sameDay ? now : new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12).getTime();
      onAdd({
        at,
        kind: values.kind,
        amount: values.amount,
        title: values.title.trim(),
        category: values.category,
        account: values.account,
        memo: values.memo.trim() || undefined,
      });
    }, 600);
  };

  const hint = (field: Field) =>
    errors[field] ? (
      <FieldsetHint key={errors[field]} id={id(`${field}-hint`)} color="error" icon>
        {errors[field]}
      </FieldsetHint>
    ) : null;
  const invalid = (field: Field) =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': id(`${field}-hint`), color: 'error' as const } : {};

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title="거래 더하기"
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onClose} disabled={saving}>
            취소
          </Button>
          <Button color="primary" type="submit" form={id('form')} loading={saving}>
            더하기
          </Button>
        </>
      }
    >
      <form id={id('form')} className="finance-form" noValidate onSubmit={submit}>
        <div className="finance-field">
          <span id={id('kind')} className="finance-label">
            구분
          </span>
          <Join segmented fill role="group" aria-labelledby={id('kind')}>
            <Button size="sm" aria-pressed={values.kind === 'out'} onClick={() => setKind('out')}>
              지출
            </Button>
            <Button size="sm" aria-pressed={values.kind === 'in'} onClick={() => setKind('in')}>
              수입
            </Button>
          </Join>
        </div>
        <div className="finance-form-row">
          <div className="finance-field">
            <Label htmlFor={id('amount')} required>
              금액(원)
            </Label>
            <NumberInput id={id('amount')} className="finance-number" grouping min={0} max={MAX_AMOUNT} step={1_000} value={values.amount} onChange={(value) => set('amount', value)} {...invalid('amount')} />
            {hint('amount')}
          </div>
          <div className="finance-field">
            <Label htmlFor={id('date')} required>
              날짜
            </Label>
            <DatePicker
              id={id('date')}
              size="md"
              value={values.date}
              maxDate={new Date(now)}
              format="yyyy년 MM월 dd일"
              onChange={(date) => set('date', date)}
              {...(errors.date ? { 'aria-invalid': true as const, 'aria-describedby': id('date-hint') } : {})}
            />
            {hint('date')}
          </div>
        </div>
        <div className="finance-field">
          <Label htmlFor={id('title')} required>
            {values.kind === 'out' ? '쓴 곳' : '들어온 곳'}
          </Label>
          <Input
            id={id('title')}
            maxLength={30}
            autoComplete="off"
            placeholder={values.kind === 'out' ? '예: 동네 마트' : '예: 중고 거래 판매'}
            value={values.title}
            onChange={(event) => set('title', event.target.value)}
            {...invalid('title')}
          />
          {hint('title')}
        </div>
        <div className="finance-form-row">
          <div className="finance-field">
            <Label htmlFor={id('category')}>카테고리</Label>
            <Select
              id={id('category')}
              value={values.category}
              options={categories.filter((category) => category.kind === values.kind).map((category) => ({ value: category.id, label: category.label }))}
              onChange={(event) => set('category', event.target.value)}
            />
          </div>
          <div className="finance-field">
            <Label htmlFor={id('account')}>계좌</Label>
            <Select
              id={id('account')}
              value={values.account}
              options={accounts.filter((account) => values.kind === 'out' || !account.card).map((account) => ({ value: account.id, label: account.name }))}
              onChange={(event) => set('account', event.target.value)}
            />
          </div>
        </div>
        <div className="finance-field">
          <Label htmlFor={id('memo')}>메모</Label>
          <Input id={id('memo')} maxLength={40} autoComplete="off" placeholder="선택" value={values.memo} onChange={(event) => set('memo', event.target.value)} />
        </div>
      </form>
    </Modal>
  );
}
