import './budget.css';
import { useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { AutoHeight, Badge, Button, CountingNumber, EmptyState, FieldsetHint, Icon, NumberInput, Progress } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import {
  DEMO_BUDGETS,
  FINANCE_CATEGORIES,
  categoryOf,
  daysInMonth,
  demoTransactions,
  monthLabel,
  monthStart,
  spentByCategory,
  type BudgetLine,
  type FinanceCategory,
} from './financeData';

const MONEY = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;
const MAX_LINE = 10_000_000;

export interface BudgetModuleProps {
  /** 카테고리별 예산. 주면 제어 — 바뀔 때 onBudgetsChange */
  budgets?: BudgetLine[];
  /** 제어하지 않을 때 처음 예산 (기본: 데모). []를 주면 빈 상태부터 */
  defaultBudgets?: BudgetLine[];
  onBudgetsChange?: (next: BudgetLine[]) => void;
  /** 이번 달 카테고리별 지출 (기본: 데모 내역에서) */
  spent?: Record<string, number>;
  /** 빈 상태의 "지난달 지출로 정하기"에 쓸 지난달 지출 (기본: 데모 내역에서) */
  lastMonthSpent?: Record<string, number>;
  categories?: FinanceCategory[];
  /** 기준 시각(이번 달 · 남은 날) */
  now?: number;
  /** 이 비율을 넘으면 주의 @default 0.85 */
  warnAt?: number;
}

type Tone = 'ok' | 'warn' | 'over';

export function BudgetModule({
  budgets,
  defaultBudgets,
  onBudgetsChange,
  spent: spentProp,
  lastMonthSpent,
  categories = FINANCE_CATEGORIES,
  now: nowProp,
  warnAt = 0.85,
}: BudgetModuleProps) {
  const uid = useId();
  const [initialNow] = useState(() => Date.now());
  const now = nowProp ?? initialNow;
  const demo = useMemo(() => (spentProp && lastMonthSpent ? null : demoTransactions(now)), [spentProp, lastMonthSpent, now]);
  const spent = spentProp ?? spentByCategory(demo ?? [], now);
  const [inner, setInner] = useState<BudgetLine[]>(() => defaultBudgets ?? DEMO_BUDGETS);
  const lines = budgets ?? inner;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [error, setError] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const [announcement, announce] = useAnnouncer();

  const update = (next: BudgetLine[]) => {
    if (!budgets) setInner(next);
    onBudgetsChange?.(next);
  };

  const today = new Date(now).getDate();
  const days = daysInMonth(now);
  const daysLeft = days - today + 1;
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  const used = lines.reduce((sum, line) => sum + (spent[line.category] ?? 0), 0);
  const left = total - used;
  const perDay = left > 0 ? Math.floor(left / daysLeft / 100) * 100 : 0;

  const toneOf = (amount: number, value: number): Tone => (value > amount ? 'over' : amount > 0 && value >= amount * warnAt ? 'warn' : 'ok');
  const rows = lines
    .map((line) => {
      const value = spent[line.category] ?? 0;
      // 지금 속도로 말일까지 쓰면(고정비는 어림하지 않는다) — 천 원 단위
      const projected = categoryOf(line.category, categories).fixed ? value : Math.round((value / today) * days / 1_000) * 1_000;
      return { line, value, projected, tone: toneOf(line.amount, value) };
    })
    .sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'over' ? -1 : b.tone === 'over' ? 1 : a.tone === 'warn' ? -1 : b.tone === 'warn' ? 1 : 0));
  const overCount = rows.filter((row) => row.tone === 'over').length;
  const draftTotal = lines.reduce((sum, line) => sum + (draft[line.category] ?? line.amount), 0);

  const startEdit = () => {
    setDraft(Object.fromEntries(lines.map((line) => [line.category, line.amount])));
    setError('');
    setEditing(true);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>('input')?.focus());
  };

  const cancel = () => {
    setEditing(false);
    setError('');
    requestAnimationFrame(() => editButton.current?.focus());
  };

  const save = () => {
    if (saving) return;
    if (lines.every((line) => (draft[line.category] ?? line.amount) <= 0)) {
      setError('예산을 하나 이상 정해 주세요.');
      formRef.current?.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }
    setError('');
    setSaving(true);
    window.setTimeout(() => {
      update(lines.map((line) => ({ ...line, amount: draft[line.category] ?? line.amount })));
      setSaving(false);
      setEditing(false);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 1600);
      announce(`예산을 저장했습니다. 합계 ${won(draftTotal)}.`);
      requestAnimationFrame(() => editButton.current?.focus());
    }, 500);
  };

  const suggest = () => {
    setSuggesting(true);
    window.setTimeout(() => {
      const base = lastMonthSpent ?? spentByCategory(demo ?? [], monthStart(now, -1));
      const next = categories
        .filter((category) => category.kind === 'out')
        .map((category) => ({ category: category.id, amount: Math.ceil(((base[category.id] ?? 0) * 1.05) / 10_000) * 10_000 }))
        .filter((line) => line.amount > 0);
      update(next);
      setSuggesting(false);
      announce(`지난달 지출을 바탕으로 예산 ${next.length}개를 정했습니다.`);
      requestAnimationFrame(() => headingRef.current?.focus());
    }, 600);
  };

  const onFormKey = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    cancel();
  };

  const headingId = `${uid}-heading`;
  const errorId = `${uid}-error`;

  return (
    <div className="budget">
      <div className="budget-head">
        <h3 id={headingId} ref={headingRef} tabIndex={-1} className="budget-title">
          {monthLabel(now, now)} 예산
        </h3>
        <Badge size="sm" variant="soft">
          오늘 포함 {daysLeft}일 남음
        </Badge>
        {lines.length > 0 && !editing && (
          <Button ref={editButton} size="sm" variant="ghost" leftIcon={<Icon name="pencil" size={14} />} onClick={startEdit} className="budget-edit">
            고치기
          </Button>
        )}
      </div>

      {lines.length === 0 ? (
        <EmptyState
          size="sm"
          variant="dashed"
          icon={<Icon name="piggy-bank" size={22} />}
          title="이번 달 예산이 없어요"
          description="지난달에 쓴 만큼을 바탕으로 카테고리마다 예산을 정해 드려요."
          actions={
            <Button size="sm" color="primary" loading={suggesting} onClick={suggest}>
              지난달 지출로 정하기
            </Button>
          }
        />
      ) : (
        <>
          <div className="budget-summary" data-saved={justSaved || undefined}>
            <Progress
              value={Math.min(used, total)}
              max={Math.max(total, 1)}
              color={left < 0 ? 'error' : used >= total * warnAt ? 'warning' : undefined}
              label="쓴 돈"
              showValue
              formatValue={() => `${won(used)} / ${won(total)}`}
            />
            <p className="budget-summary-note module-small" data-tone={left < 0 ? 'over' : 'ok'}>
              {left < 0 ? (
                <>
                  예산을 <strong>{won(-left)}</strong> 넘었어요.
                </>
              ) : (
                <>
                  남은 <strong>{won(left)}</strong> — 하루 <strong>{won(perDay)}</strong>씩 쓸 수 있어요.
                </>
              )}
              {overCount > 0 && ` 넘은 카테고리 ${overCount}개.`}
            </p>
          </div>

          <AutoHeight>
            {editing ? (
              <form
                ref={formRef}
                className="budget-form"
                aria-labelledby={headingId}
                noValidate
                onKeyDown={onFormKey}
                onSubmit={(event) => {
                  event.preventDefault();
                  save();
                }}
              >
                <ul className="budget-lines">
                  {lines.map((line) => {
                    const category = categoryOf(line.category, categories);
                    const inputId = `${uid}-${line.category}`;
                    return (
                      <li key={line.category} className="budget-edit-row">
                        <label htmlFor={inputId} className="budget-name">
                          <span className="budget-icon">
                            <Icon name={category.icon} size={15} />
                          </span>
                          {category.label}
                        </label>
                        <NumberInput
                          id={inputId}
                          size="sm"
                          grouping
                          min={0}
                          max={MAX_LINE}
                          step={10_000}
                          value={draft[line.category] ?? line.amount}
                          onChange={(value) => setDraft((current) => ({ ...current, [line.category]: value }))}
                          aria-describedby={error ? errorId : undefined}
                          aria-invalid={error ? true : undefined}
                          className="budget-amount-input"
                        />
                        <span className="budget-spent-hint module-small module-muted">지금 {won(spent[line.category] ?? 0)}</span>
                      </li>
                    );
                  })}
                </ul>
                {error && (
                  <FieldsetHint key={error} id={errorId} color="error" icon>
                    {error}
                  </FieldsetHint>
                )}
                <div className="budget-form-foot">
                  <span className="module-small module-muted">
                    합계{' '}
                    <strong className="budget-draft-total">
                      <CountingNumber value={draftTotal} format={MONEY} locale="ko-KR" />
                    </strong>
                  </span>
                  <div className="module-row">
                    <Button size="sm" variant="surface" onClick={cancel}>
                      취소
                    </Button>
                    <Button type="submit" size="sm" color="primary" loading={saving}>
                      저장
                    </Button>
                  </div>
                </div>
              </form>
            ) : (
              <ul className="budget-lines" aria-labelledby={headingId}>
                {rows.map(({ line, value, projected, tone }, index) => {
                  const category = categoryOf(line.category, categories);
                  const remain = line.amount - value;
                  return (
                    <li key={line.category} className="budget-line" data-tone={tone} style={{ '--i': index } as CSSProperties}>
                      <div className="budget-line-head">
                        <span className="budget-name">
                          <span className="budget-icon">
                            <Icon name={category.icon} size={15} />
                          </span>
                          {category.label}
                          {tone === 'over' && (
                            <Badge size="xs" variant="soft" color="error" className="budget-flag">
                              넘음
                            </Badge>
                          )}
                          {tone === 'warn' && (
                            <Badge size="xs" variant="soft" color="warning" className="budget-flag">
                              주의
                            </Badge>
                          )}
                        </span>
                        <span className="budget-figures">
                          <strong>{won(value)}</strong>
                          <span className="module-muted"> / {won(line.amount)}</span>
                        </span>
                      </div>
                      <Progress
                        size="sm"
                        value={Math.min(value, line.amount)}
                        max={Math.max(line.amount, 1)}
                        color={tone === 'over' ? 'error' : tone === 'warn' ? 'warning' : undefined}
                        aria-label={`${category.label} ${won(value)} / ${won(line.amount)}`}
                      />
                      <span className="budget-line-note module-small" data-tone={remain < 0 ? 'over' : projected > line.amount && today < days ? 'pace' : 'ok'}>
                        {remain < 0
                          ? `${won(-remain)} 넘었어요`
                          : projected > line.amount && today < days
                            ? `${won(remain)} 남음 · 이대로면 말일에 약 ${won(projected - line.amount)} 넘어요`
                            : `${won(remain)} 남음`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </AutoHeight>
        </>
      )}
      <LiveRegion message={announcement} />
    </div>
  );
}
