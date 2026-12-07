import './mb-transfer.css';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Alert,
  AppBar,
  Avatar,
  BottomSheet,
  Button,
  CodeInput,
  DescriptionList,
  EmptyState,
  FieldsetHint,
  HighlightText,
  Icon,
  Input,
  Join,
  Label,
  List,
  Loading,
  Select,
  type IconName,
} from '@neowave/core';
import { FINANCE_ACCOUNTS, balanceOf, demoTransactions } from '../modules/financeData';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { won } from '../shared/format';
import { isTypingTarget } from '../shared/keyboard';
import { dateTime } from '../shared/time';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';
import { BANKS, DEMO_PIN, PAYEES, SEND_LIMIT, moneyWords, ownerOf, type Payee } from './mb-transfer-data';
import { TransferKeypad } from './mb-transfer-keypad';

/*
 * NW-MB-TRANSFER — 송금. 받는 사람(최근 · 즐겨찾기 · 내 계좌 · 검색 · 계좌번호 조회) → 금액 키패드(잔액 · 한도 검사)
 * → 확인(처음 보내는 분 경고) → 송금 비밀번호(BottomSheet + CodeInput) → 보내는 중 → 완료 · 실패(점검 중인 은행).
 * 뱅킹 홈(NW-MB-BANK-HOME)이 이 화면을 그대로 열고(onExit · balances · onSent) 보낸 돈을 잔액 · 내역에 더한다.
 */

/** 보낸 돈 — 뱅킹 홈이 잔액 · 내역에 더한다 */
export interface TransferSent {
  from: string;
  amount: number;
  payee: TransferPayee;
  at: number;
}

export interface TransferPayee extends Payee {
  /** 내 다른 계좌(내 계좌로 옮기기) — 그 계좌 id */
  ownAccount?: string;
  icon?: IconName;
}

export interface TransferScreenProps {
  /** 다른 화면(뱅킹 홈) 안에서 열었을 때 — 첫 단계의 뒤로 · 완료의 확인이 부른다 */
  onExit?: () => void;
  /** 처음 고른 출금 계좌 @default 'daily' */
  defaultFrom?: string;
  /** 계좌 잔액(주지 않으면 데모 내역에서 셈하고 이 화면이 줄인다) */
  balances?: Record<string, number>;
  onSent?: (sent: TransferSent) => void;
}

type Page =
  | { kind: 'to' }
  | { kind: 'account' }
  | { kind: 'amount'; payee: TransferPayee }
  | { kind: 'confirm'; payee: TransferPayee; amount: number }
  | { kind: 'result'; payee: TransferPayee; amount: number; status: 'sending' | 'done' | 'failed'; at: number };

type View = 'recent' | 'favorite' | 'mine';
const VIEWS: { value: View; label: string }[] = [
  { value: 'recent', label: '최근' },
  { value: 'favorite', label: '즐겨찾기' },
  { value: 'mine', label: '내 계좌' },
];

const SENDABLE = FINANCE_ACCOUNTS.filter((account) => !account.card && account.number);
const accountName = (id: string) => SENDABLE.find((account) => account.id === id)?.name ?? id;
const ME = '정우진';
const MAX_DIGITS = 9;
const PIN_TRIES = 5;

const ownPayees = (except: string): TransferPayee[] =>
  SENDABLE.filter((account) => account.id !== except).map((account) => ({
    id: `own-${account.id}`,
    name: account.name,
    bank: '웨이브뱅크',
    account: account.number ?? '',
    ownAccount: account.id,
    icon: account.icon,
  }));

function PayeeMark({ payee, size = 'sm' }: { payee: TransferPayee; size?: 'sm' | 'lg' }) {
  return payee.icon ? (
    <span className="mb-transfer-icon" data-size={size}>
      <Icon name={payee.icon} size={size === 'lg' ? 26 : 18} />
    </span>
  ) : (
    <Avatar size={size} name={payee.name} />
  );
}

export function TransferScreen({ onExit, defaultFrom = 'daily', balances: balancesProp, onSent }: TransferScreenProps = {}) {
  const stack = useMobileStack<Page>({ kind: 'to' });
  const page = stack.top;
  const [now] = useState(() => Date.now());
  const [ownBalances, setOwnBalances] = useState<Record<string, number>>(() => {
    const list = demoTransactions(now);
    return Object.fromEntries(SENDABLE.map((account) => [account.id, balanceOf(account, list)]));
  });
  const balances = balancesProp ?? ownBalances;
  const [from, setFrom] = useState(defaultFrom);
  const [fromOpen, setFromOpen] = useState(false);
  const [digits, setDigits] = useState('');
  const [toName, setToName] = useState(ME);
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinTries, setPinTries] = useState(0);
  const failed = useRef(new Set<string>());
  const [announcement, announce] = useAnnouncer();

  const amount = Number(digits || 0);
  const balance = balances[from] ?? 0;
  const amountError = amount > SEND_LIMIT ? `1회 보낼 수 있는 돈은 ${moneyWords(SEND_LIMIT)}이에요.` : amount > balance ? '출금 가능 금액보다 많아요.' : '';

  const pick = (payee: TransferPayee) => {
    setDigits('');
    if (payee.ownAccount === from) setFrom(SENDABLE.find((account) => account.id !== payee.ownAccount)?.id ?? from);
    stack.push({ kind: 'amount', payee });
  };

  const typeDigits = (key: string) =>
    setDigits((current) => {
      if (!current && /^0+$/.test(key)) return current;
      return (current + key).slice(0, MAX_DIGITS);
    });
  const addAmount = (value: number) => setDigits(String(Math.min(amount + value, 10 ** MAX_DIGITS - 1)));

  // 금액 단계는 글자판으로도 — 숫자 · Backspace · Delete · Enter
  const amountPage = page.kind === 'amount' ? page : null;
  useEffect(() => {
    if (!amountPage || fromOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
      if (/^[0-9]$/.test(event.key)) typeDigits(event.key);
      else if (event.key === 'Backspace') setDigits((current) => current.slice(0, -1));
      else if (event.key === 'Delete') setDigits('');
      else if (event.key === 'Enter' && amount > 0 && !amountError) stack.push({ kind: 'confirm', payee: amountPage.payee, amount });
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [amountPage, fromOpen, amount, amountError, stack]);

  const send = (payee: TransferPayee, value: number) => {
    const at = Date.now();
    stack.reset({ kind: 'result', payee, amount: value, status: 'sending', at });
    announce(`${payee.name}님에게 보내는 중이에요.`);
    window.setTimeout(() => {
      if (payee.flaky && !failed.current.has(payee.id)) {
        failed.current.add(payee.id);
        stack.replace({ kind: 'result', payee, amount: value, status: 'failed', at });
        announce('보내지 못했어요. 받는 은행이 점검 중이에요.');
        return;
      }
      if (!balancesProp) {
        setOwnBalances((current) => ({
          ...current,
          [from]: (current[from] ?? 0) - value,
          ...(payee.ownAccount ? { [payee.ownAccount]: (current[payee.ownAccount] ?? 0) + value } : {}),
        }));
      }
      onSent?.({ from, amount: value, payee, at });
      stack.replace({ kind: 'result', payee, amount: value, status: 'done', at });
      announce(`${payee.name}님에게 ${won(value)}을 보냈어요.`);
    }, 1200);
  };

  const openPin = () => {
    setPin('');
    setPinError('');
    setPinTries(0);
    setPinOpen(true);
  };
  const checkPin = (value: string) => {
    if (page.kind !== 'confirm') return;
    if (value !== DEMO_PIN) {
      const tries = pinTries + 1;
      setPinTries(tries);
      setPin('');
      setPinError(
        tries >= PIN_TRIES
          ? `${PIN_TRIES}번 틀렸어요. 실제 앱이라면 송금이 잠겨요 — 데모라서 다시 해 볼 수 있어요.`
          : `비밀번호가 맞지 않아요. (${tries}/${PIN_TRIES})`,
      );
      return;
    }
    setPinOpen(false);
    send(page.payee, page.amount);
  };

  const finish = () => {
    setDigits('');
    setToName(ME);
    if (onExit) onExit();
    else stack.reset({ kind: 'to' });
  };

  // AppBar(4b) 연결 자리 — 단계마다 제목 · 뒤로
  const bar: { title: string; onBack?: () => void } =
    page.kind === 'to'
      ? { title: '송금', onBack: onExit }
      : page.kind === 'account'
        ? { title: '계좌번호로 보내기', onBack: stack.pop }
        : page.kind === 'amount'
          ? { title: '보낼 금액', onBack: stack.pop }
          : page.kind === 'confirm'
            ? { title: '보내기 전 확인', onBack: stack.pop }
            : { title: page.status === 'done' ? '송금 완료' : page.status === 'failed' ? '송금 실패' : '보내는 중' };

  let body: ReactNode;
  let bottomBar: ReactNode;
  if (page.kind === 'to') {
    body = <ToPage from={from} onPick={pick} onAccount={() => stack.push({ kind: 'account' })} />;
  } else if (page.kind === 'account') {
    body = <AccountPage onFound={pick} />;
  } else if (page.kind === 'amount') {
    const fromAccount = SENDABLE.find((account) => account.id === from);
    body = (
      <MobileBody className="mb-transfer-amount">
        <MobileSection emphasis>
          <div className="mb-transfer-stack">
            <PayeeLine payee={page.payee} />
            <div className="mb-transfer-figure-wrap">
              <output className="mb-transfer-figure" data-empty={!amount || undefined} data-error={amountError ? '' : undefined} aria-live="polite">
                {amount ? won(amount) : '얼마를 보낼까요?'}
              </output>
              <span className="mb-transfer-words">{moneyWords(amount)}</span>
              {amountError ? (
                <FieldsetHint key={amountError} color="error" icon>
                  {amountError}
                </FieldsetHint>
              ) : (
                <span className="mb-transfer-note">출금 가능 {won(balance)}</span>
              )}
            </div>
          </div>
        </MobileSection>
        <MobileSection box="flush">
          <List
            variant="plain"
            items={[
              {
                id: 'from',
                leading: (
                  <span className="mb-transfer-icon">
                    <Icon name={fromAccount?.icon ?? 'landmark'} size={18} />
                  </span>
                ),
                content: (
                  <>
                    <span className="mb-transfer-sub">출금 계좌</span>
                    <span className="mb-transfer-name">{fromAccount?.name}</span>
                  </>
                ),
                trailing: <span className="mb-transfer-money">{won(balance)}</span>,
                chevron: true,
                label: `출금 계좌 ${fromAccount?.name}, 잔액 ${won(balance)} — 바꾸기`,
                onClick: () => setFromOpen(true),
              },
            ]}
          />
        </MobileSection>
        {/* 금액 더하기 · 키패드 — 입력 도구라 상자 없이 화면 아래쪽에 붙는다 */}
        <div className="mb-transfer-pad-tools">
          <div className="mb-transfer-quick" role="group" aria-label="금액 더하기">
            {[10_000, 50_000, 100_000].map((value) => (
              <Button key={value} size="sm" variant="surface" onClick={() => addAmount(value)}>
                +{moneyWords(value).replace('원', '')}
              </Button>
            ))}
            <Button size="sm" variant="surface" onClick={() => setDigits(String(Math.min(balance, SEND_LIMIT)))}>
              전액
            </Button>
          </div>
          <TransferKeypad onDigits={typeDigits} onBackspace={() => setDigits((current) => current.slice(0, -1))} onClear={() => setDigits('')} />
        </div>
      </MobileBody>
    );
    bottomBar = (
      <Button color="primary" size="lg" block disabled={!amount || !!amountError} onClick={() => stack.push({ kind: 'confirm', payee: page.payee, amount })}>
        다음
      </Button>
    );
  } else if (page.kind === 'confirm') {
    body = <ConfirmPage payee={page.payee} amount={page.amount} from={from} balance={balance} toName={toName} onToName={setToName} />;
    bottomBar = (
      <Button color="primary" size="lg" block onClick={openPin}>
        {won(page.amount)} 보내기
      </Button>
    );
  } else {
    body = (
      <ResultPage
        page={page}
        fromName={accountName(from)}
        balance={balance}
        onRetry={() => send(page.payee, page.amount)}
        onDone={finish}
        onRestart={() => {
          setDigits('');
          stack.reset({ kind: 'to' });
        }}
      />
    );
  }

  return (
    <MobileApp appBar={<AppBar title={bar.title} onBack={bar.onBack} />} bottomBar={bottomBar}>
      <MobilePage stack={stack} className="mb-transfer">
        {body}
      </MobilePage>

      <BottomSheet open={fromOpen} onClose={() => setFromOpen(false)} title="출금 계좌">
        <List
          variant="plain"
          items={SENDABLE.filter((account) => !(amountPage && amountPage.payee.ownAccount === account.id)).map((account) => ({
            id: account.id,
            leading: (
              <span className="mb-transfer-icon">
                <Icon name={account.icon} size={18} />
              </span>
            ),
            content: (
              <>
                <span className="mb-transfer-name">{account.name}</span>
                <span className="mb-transfer-sub">{account.number}</span>
              </>
            ),
            trailing: (
              <span className="mb-transfer-pick">
                <span className="mb-transfer-money">{won(balances[account.id] ?? 0)}</span>
                {account.id === from && <Icon name="check" size={18} className="mb-transfer-check" />}
              </span>
            ),
            label: `${account.name}, 잔액 ${won(balances[account.id] ?? 0)}${account.id === from ? ', 고른 계좌' : ''}`,
            onClick: () => {
              setFrom(account.id);
              setFromOpen(false);
              announce(`${account.name}에서 보내요.`);
            },
          }))}
        />
      </BottomSheet>

      <BottomSheet open={pinOpen} onClose={() => setPinOpen(false)} title="송금 비밀번호">
        <div className="mb-transfer-pin">
          <p className="mb-transfer-note">비밀번호 6자리를 눌러 주세요. 데모 비밀번호는 {DEMO_PIN}이에요.</p>
          <CodeInput
            length={6}
            type="numeric"
            size="lg"
            mask
            autoFocus
            value={pin}
            invalid={!!pinError && pin.length === 0}
            onChange={setPin}
            onComplete={checkPin}
            digitLabel={(index) => `비밀번호 ${index + 1}번째 자리`}
          />
          {pinError && (
            <FieldsetHint key={pinTries} color="error" icon>
              {pinError}
            </FieldsetHint>
          )}
        </div>
      </BottomSheet>
      <LiveRegion message={announcement} />
    </MobileApp>
  );
}

/* ---- 받는 사람 ------------------------------------------------------------------------------ */

function ToPage({ from, onPick, onAccount }: { from: string; onPick: (payee: TransferPayee) => void; onAccount: () => void }) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('recent');
  const mine = ownPayees(from);
  const text = query.trim();
  const number = text.replace(/[^0-9]/g, '');
  const pool: TransferPayee[] = text
    ? [...PAYEES, ...mine].filter((payee) => payee.name.includes(text) || (number.length >= 3 && payee.account.replace(/-/g, '').includes(number)))
    : view === 'recent'
      ? PAYEES.filter((payee) => payee.lastDays !== undefined).sort((a, b) => (a.lastDays ?? 0) - (b.lastDays ?? 0))
      : view === 'favorite'
        ? PAYEES.filter((payee) => payee.favorite)
        : mine;

  return (
    <MobileBody>
      <MobileSection>
        <div className="mb-transfer-stack">
          <Input
            block
            size="lg"
            aria-label="받는 사람 찾기"
            placeholder="이름 · 계좌번호로 찾기"
            leftIcon={<Icon name="search" size={18} />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            clearable
            clearLabel="검색어 지우기"
            onClear={() => setQuery('')}
          />
          <Button block variant="soft" leftIcon={<Icon name="landmark" size={18} />} onClick={onAccount}>
            계좌번호로 보내기
          </Button>
        </div>
      </MobileSection>
      <MobileSection title={text ? '찾은 받는 사람' : '받는 사람'} description={pool.length ? `${pool.length}명` : undefined} box="flush">
        {!text && (
          <div className="mb-transfer-views">
            <Join segmented fill role="group" aria-label="받는 사람 묶음">
              {VIEWS.map((item) => (
                <Button key={item.value} size="sm" aria-pressed={view === item.value} onClick={() => setView(item.value)}>
                  {item.label}
                </Button>
              ))}
            </Join>
          </div>
        )}
        {pool.length ? (
          <List
            variant="plain"
            aria-label={text ? '찾은 받는 사람' : VIEWS.find((item) => item.value === view)?.label}
            items={pool.map((payee) => ({
              id: payee.id,
              leading: <PayeeMark payee={payee} />,
              content: (
                <>
                  <span className="mb-transfer-name">
                    <HighlightText text={payee.name} query={text} />
                  </span>
                  <span className="mb-transfer-sub">
                    {payee.bank} {payee.account}
                  </span>
                </>
              ),
              trailing:
                !text && view === 'recent' && payee.lastDays !== undefined ? <span className="mb-transfer-sub">{payee.lastDays}일 전</span> : undefined,
              onClick: () => onPick(payee),
            }))}
          />
        ) : (
          <div className="mb-transfer-empty">
            <EmptyState
              size="sm"
              icon={<Icon name="search-x" size={22} />}
              title={text ? `‘${text}’을(를) 찾지 못했어요` : '즐겨찾는 분이 없어요'}
              description="계좌번호를 알면 바로 보낼 수 있어요."
              actions={
                <Button size="sm" onClick={onAccount}>
                  계좌번호로 보내기
                </Button>
              }
            />
          </div>
        )}
      </MobileSection>
    </MobileBody>
  );
}

/* ---- 계좌번호 조회 -------------------------------------------------------------------------- */

function AccountPage({ onFound }: { onFound: (payee: TransferPayee) => void }) {
  const uid = useId();
  const [bank, setBank] = useState('');
  const [number, setNumber] = useState('');
  const [error, setError] = useState<{ field: 'bank' | 'number'; text: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [found, setFound] = useState<TransferPayee | null>(null);
  const bankRef = useRef<HTMLSelectElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (checking) return;
    const digits = number.replace(/[^0-9]/g, '');
    if (!bank) {
      setError({ field: 'bank', text: '은행을 골라 주세요.' });
      bankRef.current?.focus();
      return;
    }
    if (digits.length < 10 || digits.length > 14) {
      setError({ field: 'number', text: '계좌번호는 숫자 10~14자리예요.' });
      numberRef.current?.focus();
      return;
    }
    setError(null);
    setChecking(true);
    window.setTimeout(() => {
      setChecking(false);
      // 데모: 같은 숫자만 있거나 000으로 시작하면 없는 계좌
      if (/^(\d)\1+$/.test(digits) || digits.startsWith('000')) {
        setError({ field: 'number', text: '없는 계좌예요. 은행과 번호를 다시 확인해 주세요.' });
        numberRef.current?.focus();
        return;
      }
      setFound({ id: `acc-${digits}`, name: ownerOf(digits), bank, account: number.trim() });
    }, 800);
  };

  const errorId = `${uid}-error`;
  return (
    <MobileBody>
      <MobileSection title="받는 계좌" description="은행과 계좌번호를 넣으면 예금주를 확인해요">
        <form className="mb-transfer-stack" noValidate onSubmit={submit}>
          <div className="mb-transfer-field">
            <Label htmlFor={`${uid}-bank`}>은행</Label>
            <Select block
              ref={bankRef}
              id={`${uid}-bank`}
              size="lg"
              placeholder="은행 고르기"
              options={BANKS.map((name) => ({ value: name, label: name }))}
              value={bank}
              aria-invalid={error?.field === 'bank' || undefined}
              aria-describedby={error?.field === 'bank' ? errorId : undefined}
              onChange={(event) => {
                setBank(event.target.value);
                setFound(null);
              }}
            />
          </div>
          <div className="mb-transfer-field">
            <Label htmlFor={`${uid}-number`}>계좌번호</Label>
            <Input block
              ref={numberRef}
              id={`${uid}-number`}
              size="lg"
              inputMode="numeric"
              autoComplete="off"
              placeholder="- 없이 숫자만"
              maxLength={20}
              value={number}
              aria-invalid={error?.field === 'number' || undefined}
              aria-describedby={error?.field === 'number' ? errorId : undefined}
              onChange={(event) => {
                setNumber(event.target.value.replace(/[^0-9-]/g, ''));
                setFound(null);
              }}
            />
          </div>
          {error && (
            <FieldsetHint key={error.text} id={errorId} color="error" icon>
              {error.text}
            </FieldsetHint>
          )}
          {found ? (
            <div className="mb-transfer-found" role="status">
              <Avatar size="md" name={found.name} />
              <span className="mb-transfer-found-text">
                <span className="mb-transfer-name">받는 분 {found.name}</span>
                <span className="mb-transfer-sub">
                  {found.bank} {found.account}
                </span>
              </span>
              <Button color="primary" block className="mb-transfer-found-action" onClick={() => onFound(found)}>
                이 분에게 보내기
              </Button>
            </div>
          ) : (
            <Button type="submit" color="primary" size="lg" block loading={checking}>
              {checking ? '예금주 확인 중' : '확인'}
            </Button>
          )}
          <p className="mb-transfer-note">데모: 1111111111처럼 같은 숫자만 넣으면 없는 계좌로 나와요.</p>
        </form>
      </MobileSection>
    </MobileBody>
  );
}

/* ---- 금액 · 확인 · 결과 -------------------------------------------------------------------- */

function PayeeLine({ payee }: { payee: TransferPayee }) {
  return (
    <div className="mb-transfer-payee">
      <PayeeMark payee={payee} />
      <span className="mb-transfer-payee-text">
        <span className="mb-transfer-name">{payee.name}님에게</span>
        <span className="mb-transfer-sub">
          {payee.bank} {payee.account}
        </span>
      </span>
    </div>
  );
}

function ConfirmPage({
  payee,
  amount,
  from,
  balance,
  toName,
  onToName,
}: {
  payee: TransferPayee;
  amount: number;
  from: string;
  balance: number;
  toName: string;
  onToName: (value: string) => void;
}) {
  const uid = useId();
  const firstTime = !payee.ownAccount && payee.lastDays === undefined;
  return (
    <MobileBody>
      <MobileSection emphasis>
        <div className="mb-transfer-confirm">
          <PayeeMark payee={payee} size="lg" />
          <h2 className="mb-transfer-question">
            <strong>{payee.name}</strong>님에게
            <br />
            <strong>{won(amount)}</strong>을 보낼까요?
          </h2>
        </div>
      </MobileSection>
      {firstTime && (
        <Alert
          color="warning"
          variant="soft"
          icon={<Icon name="triangle-alert" size={18} />}
          title="처음 보내는 분이에요"
          description="받는 분 이름과 계좌가 맞는지 한 번 더 확인해 주세요."
        />
      )}
      <MobileSection title="보내는 내용">
        <DescriptionList
          layout="row"
          divided
          items={[
            { key: 'to', label: '받는 계좌', value: `${payee.bank} ${payee.account}` },
            { key: 'from', label: '출금 계좌', value: accountName(from) },
            { key: 'fee', label: '수수료', value: '면제' },
            { key: 'after', label: '보낸 뒤 잔액', value: won(balance - amount), emphasis: true },
          ]}
        />
      </MobileSection>
      <MobileSection>
        <div className="mb-transfer-field">
          <Label htmlFor={`${uid}-name`}>받는 분 통장에 표시</Label>
          <Input block id={`${uid}-name`} value={toName} maxLength={10} showCount onChange={(event) => onToName(event.target.value)} />
        </div>
      </MobileSection>
    </MobileBody>
  );
}

function ResultPage({
  page,
  fromName,
  balance,
  onRetry,
  onDone,
  onRestart,
}: {
  page: Extract<Page, { kind: 'result' }>;
  fromName: string;
  balance: number;
  onRetry: () => void;
  onDone: () => void;
  onRestart: () => void;
}) {
  const { payee, amount, status, at } = page;
  if (status === 'sending') {
    return (
      <MobileBody className="mb-transfer-result">
        <MobileSection>
          <div className="mb-transfer-sending" aria-busy="true">
            <Loading size="lg" />
            <p className="mb-transfer-question">
              <strong>{payee.name}</strong>님에게
              <br />
              {won(amount)} 보내는 중…
            </p>
          </div>
        </MobileSection>
      </MobileBody>
    );
  }
  if (status === 'failed') {
    return (
      <MobileBody className="mb-transfer-result">
        <MobileSection>
          <EmptyState
            color="error"
            icon={<Icon name="triangle-alert" size={28} />}
            title="보내지 못했어요"
            description={`받는 은행(${payee.bank})이 점검 중이라 지금은 보낼 수 없어요. 돈은 빠져나가지 않았어요.`}
            actions={
              <>
                <Button color="primary" onClick={onRetry}>
                  다시 시도
                </Button>
                <Button variant="surface" onClick={onRestart}>
                  처음으로
                </Button>
              </>
            }
          />
        </MobileSection>
      </MobileBody>
    );
  }
  const receipt = `[웨이브뱅크] ${payee.name}님에게 ${won(amount)}을 보냈어요. (${dateTime(at)})`;
  return (
    <MobileBody className="mb-transfer-result">
      <MobileSection>
        <div className="mb-transfer-stack">
          <EmptyState color="success" icon={<Icon name="circle-check" size={28} />} title="보냈어요" description={`${payee.name}님에게 ${won(amount)}`} />
          <DescriptionList
            layout="row"
            divided
            size="sm"
            items={[
              { key: 'at', label: '보낸 때', value: dateTime(at) },
              { key: 'to', label: '받는 계좌', value: `${payee.bank} ${payee.account}` },
              { key: 'from', label: '출금 계좌', value: fromName },
              { key: 'left', label: '남은 잔액', value: won(balance) },
            ]}
          />
        </div>
      </MobileSection>
      <div className="mb-transfer-stack">
        <Button color="primary" size="lg" block onClick={onDone}>
          확인
        </Button>
        <Button variant="ghost" block leftIcon={<Icon name="copy" size={16} />} onClick={() => copyWithToast(receipt, { ok: '보낸 내역을 복사했어요.' })}>
          보낸 내역 복사
        </Button>
      </div>
    </MobileBody>
  );
}
