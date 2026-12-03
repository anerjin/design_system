import './feature-flags.css';
import { useEffect, useId, useRef, useState } from 'react';
import { AutoHeight, Badge, Button, Icon, Modal, Range, SlidingNumber, Tabs, Toggle } from '@neowave/core';

type Env = 'dev' | 'staging' | 'prod';

const ENVS: { key: Env; label: string; users: number }[] = [
  { key: 'dev', label: '개발', users: 24 },
  { key: 'staging', label: '스테이징', users: 180 },
  { key: 'prod', label: '운영', users: 48_210 },
];
const ENV_LABEL = Object.fromEntries(ENVS.map((env) => [env.key, env.label])) as Record<Env, string>;
const ENV_USERS = Object.fromEntries(ENVS.map((env) => [env.key, env.users])) as Record<Env, number>;

/** 이 화면을 쓰는 사람 */
const ME = '김서준';
const HISTORY_SIZE = 5;

interface Flag {
  key: string;
  description: string;
  /** 사용자 비율로 점진 공개하는 플래그 */
  rollout: boolean;
}

const FLAGS: Flag[] = [
  { key: 'checkout.one-page', description: '배송·결제 단계를 한 화면으로 합친 새 결제 흐름', rollout: true },
  { key: 'search.semantic', description: '키워드 대신 문장의 뜻으로 문서를 찾는 검색', rollout: true },
  { key: 'editor.ai-assist', description: '문서 편집기에서 요약·다듬기 제안 보여 주기', rollout: true },
  { key: 'auth.passkey', description: '비밀번호 없이 기기 생체 인증으로 로그인', rollout: false },
  { key: 'billing.annual-banner', description: '결제 페이지 상단에 연간 결제 20% 할인 안내', rollout: false },
];

interface FlagState {
  enabled: boolean;
  rollout: number;
  by: string;
  at: number;
}
type EnvFlags = Record<string, FlagState>;

interface Change {
  id: string;
  env: Env;
  flag: string;
  kind: 'on' | 'off' | 'rollout';
  from?: number;
  to?: number;
  by: string;
  at: number;
  /** 이 화면에서 방금 만든 기록 — 진입 애니메이션을 준다 */
  fresh?: boolean;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function seed(now: number) {
  const s = (enabled: boolean, rollout: number, by: string, ago: number): FlagState => ({
    enabled,
    rollout,
    by,
    at: now - ago,
  });
  const flags: Record<Env, EnvFlags> = {
    dev: {
      'checkout.one-page': s(true, 100, '박지호', 3 * DAY),
      'search.semantic': s(true, 100, '박지호', 6 * DAY),
      'editor.ai-assist': s(true, 100, '이하윤', 2 * HOUR),
      'auth.passkey': s(true, 100, '최유나', 9 * DAY),
      'billing.annual-banner': s(false, 100, '이하윤', 12 * DAY),
    },
    staging: {
      'checkout.one-page': s(true, 100, '박지호', 2 * DAY),
      'search.semantic': s(true, 50, '박지호', DAY + 3 * HOUR),
      'editor.ai-assist': s(false, 20, '이하윤', 5 * HOUR),
      'auth.passkey': s(true, 100, '최유나', 4 * DAY),
      'billing.annual-banner': s(false, 100, '이하윤', 12 * DAY),
    },
    prod: {
      'checkout.one-page': s(true, 25, ME, DAY + 6 * HOUR),
      'search.semantic': s(false, 10, '박지호', 3 * DAY),
      'editor.ai-assist': s(false, 0, '이하윤', 7 * DAY),
      'auth.passkey': s(false, 100, '최유나', 14 * DAY),
      'billing.annual-banner': s(true, 100, '이하윤', 20 * DAY),
    },
  };
  const history: Change[] = [
    { id: 'h1', env: 'dev', flag: 'editor.ai-assist', kind: 'on', by: '이하윤', at: now - 2 * HOUR },
    { id: 'h2', env: 'staging', flag: 'editor.ai-assist', kind: 'off', by: '이하윤', at: now - 5 * HOUR },
    { id: 'h3', env: 'staging', flag: 'search.semantic', kind: 'rollout', from: 20, to: 50, by: '박지호', at: now - DAY - 3 * HOUR },
    { id: 'h4', env: 'prod', flag: 'checkout.one-page', kind: 'rollout', from: 10, to: 25, by: ME, at: now - DAY - 6 * HOUR },
  ];
  return { flags, history };
}

function ago(time: number, now: number) {
  const diff = Math.max(0, now - time);
  if (diff < MIN) return '방금';
  if (diff < HOUR) return `${Math.floor(diff / MIN)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  return `${Math.floor(diff / DAY)}일 전`;
}

const people = (count: number) => Math.round(count).toLocaleString('ko-KR');

function describe(change: Change) {
  if (change.kind === 'on') return '켬';
  if (change.kind === 'off') return '끔';
  return `롤아웃 ${change.from}% → ${change.to}%`;
}

export function FeatureFlagsModule() {
  const uid = useId();
  const [initial] = useState(() => seed(Date.now()));
  const [flags, setFlags] = useState(initial.flags);
  const [history, setHistory] = useState(initial.history);
  const [tab, setTab] = useState<Env>('prod');
  const [confirm, setConfirm] = useState<{ env: Env; flag: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [now, setNow] = useState(Date.now);
  /** 드래그 한 번을 기록 한 건으로 묶는다: 플래그별 시작 값과 대기 타이머 */
  const pending = useRef(new Map<string, { from: number; timer: number }>());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    const timers = pending.current;
    return () => {
      window.clearInterval(timer);
      timers.forEach((entry) => window.clearTimeout(entry.timer));
    };
  }, []);

  const log = (change: Omit<Change, 'id' | 'by' | 'at' | 'fresh'>) => {
    const at = Date.now();
    setNow(at);
    setHistory((current) => [{ ...change, id: crypto.randomUUID(), by: ME, at, fresh: true }, ...current]);
  };

  const update = (env: Env, key: string, patch: Partial<FlagState>) =>
    setFlags((current) => ({
      ...current,
      [env]: { ...current[env], [key]: { ...current[env][key], ...patch, by: ME, at: Date.now() } },
    }));

  const setEnabled = (env: Env, key: string, enabled: boolean) => {
    update(env, key, { enabled });
    log({ env, flag: key, kind: enabled ? 'on' : 'off' });
  };

  const requestToggle = (env: Env, key: string, enabled: boolean) => {
    if (enabled && env === 'prod') {
      setConfirm({ env, flag: key });
      setConfirmOpen(true);
      return;
    }
    setEnabled(env, key, enabled);
  };

  const changeRollout = (env: Env, key: string, value: number) => {
    const id = `${env}:${key}`;
    const waiting = pending.current.get(id);
    const from = waiting ? waiting.from : flags[env][key].rollout;
    if (waiting) window.clearTimeout(waiting.timer);
    const timer = window.setTimeout(() => {
      pending.current.delete(id);
      if (from !== value) log({ env, flag: key, kind: 'rollout', from, to: value });
    }, 600);
    pending.current.set(id, { from, timer });
    update(env, key, { rollout: value });
  };

  const confirmFlag = confirm ? FLAGS.find((flag) => flag.key === confirm.flag) : undefined;
  const confirmState = confirm ? flags[confirm.env][confirm.flag] : undefined;

  return (
    <div className="feature-flags">
      <Tabs
        variant="box"
        size="sm"
        justified
        activeKey={tab}
        onChange={(key) => setTab(key as Env)}
        className="feature-flags-tabs"
        items={ENVS.map((env) => {
          const on = FLAGS.filter((flag) => flags[env.key][flag.key].enabled).length;
          return {
            key: env.key,
            label: env.label,
            badge: (
              <span className="feature-flags-tab-count">
                {on}
                <span className="nw-sr-only">개 켜짐</span>
              </span>
            ),
            content: (
              <div className="feature-flags-panel">
                <div className="feature-flags-summary">
                  <span className="module-small">
                    {FLAGS.length}개 중 <strong>{on}개</strong> 켜짐 · 활성 사용자 {people(env.users)}명
                  </span>
                  {env.key === 'prod' && (
                    <span className="feature-flags-guard">
                      <Icon name="lock" size={12} />
                      켜기 전 확인
                    </span>
                  )}
                </div>
                <ul className="feature-flags-list" aria-label={`${env.label} 환경 기능 플래그`}>
                  {FLAGS.map((flag) => {
                    const state = flags[env.key][flag.key];
                    const descId = `${uid}-${env.key}-${flag.key}-desc`;
                    return (
                      <li key={flag.key} className="feature-flags-item" data-on={state.enabled ? '' : undefined}>
                        <div className="feature-flags-main">
                          <div className="feature-flags-text">
                            <code className="feature-flags-key">{flag.key}</code>
                            <p className="feature-flags-desc" id={descId}>
                              {flag.description}
                            </p>
                          </div>
                          <Toggle
                            size="sm"
                            role="switch"
                            checked={state.enabled}
                            aria-label={`${flag.key} (${env.label})`}
                            aria-describedby={descId}
                            onChange={(event) => requestToggle(env.key, flag.key, event.target.checked)}
                          />
                        </div>
                        {flag.rollout && (
                          <div className="feature-flags-rollout">
                            <Range
                              size="xs"
                              min={0}
                              max={100}
                              step={5}
                              value={state.rollout}
                              disabled={!state.enabled}
                              aria-label={`${flag.key} 롤아웃 비율 (${env.label})`}
                              aria-valuetext={`${state.rollout}%`}
                              onChange={(event) => changeRollout(env.key, flag.key, Number(event.target.value))}
                            />
                            <span className="feature-flags-percent" aria-hidden="true">
                              <SlidingNumber value={state.rollout} />%
                            </span>
                          </div>
                        )}
                        <p className="feature-flags-changed">
                          <Icon name="clock" size={12} />
                          <span>
                            {state.by} · {ago(state.at, now)} 변경
                            {flag.rollout &&
                              state.enabled &&
                              ` · 약 ${people((env.users * state.rollout) / 100)}명에게 공개`}
                          </span>
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ),
          };
        })}
      />

      <section className="feature-flags-history" aria-labelledby={`${uid}-history`}>
        <div className="feature-flags-history-head">
          <h3 id={`${uid}-history`} className="feature-flags-history-title">
            변경 기록
          </h3>
          <span className="module-small">최근 {Math.min(history.length, HISTORY_SIZE)}건</span>
        </div>
        <AutoHeight>
          <ol className="feature-flags-log" role="log" aria-live="polite" aria-labelledby={`${uid}-history`}>
            {history.slice(0, HISTORY_SIZE).map((change) => (
              <li key={change.id} className="feature-flags-log-item" data-fresh={change.fresh ? '' : undefined}>
                <Badge size="xs" variant="soft" color={change.env === 'prod' ? 'warning' : undefined}>
                  {ENV_LABEL[change.env]}
                </Badge>
                <span className="feature-flags-log-text">
                  <code>{change.flag}</code> {describe(change)}
                </span>
                <span className="feature-flags-log-meta">
                  {change.by} · {ago(change.at, now)}
                </span>
              </li>
            ))}
          </ol>
        </AutoHeight>
      </section>

      <Modal
        open={confirmOpen}
        size="sm"
        title="운영 환경에서 켤까요?"
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirmOpen(false)}>
              취소
            </Button>
            <Button
              color="primary"
              onClick={() => {
                if (confirm) setEnabled(confirm.env, confirm.flag, true);
                setConfirmOpen(false);
              }}
            >
              운영에서 켜기
            </Button>
          </>
        }
      >
        {confirmFlag && confirmState && confirm && (
          <div className="feature-flags-confirm">
            <div className="feature-flags-confirm-flag">
              <code className="feature-flags-key">{confirmFlag.key}</code>
              <Badge size="sm" variant="soft" color="warning">
                {ENV_LABEL[confirm.env]}
              </Badge>
            </div>
            <p className="feature-flags-desc">{confirmFlag.description}</p>
            <p className="feature-flags-confirm-impact">
              {confirmFlag.rollout
                ? `켜는 즉시 운영 사용자의 ${confirmState.rollout}%(약 ${people(
                    (ENV_USERS[confirm.env] * confirmState.rollout) / 100,
                  )}명)에게 공개됩니다.`
                : `켜는 즉시 운영 환경의 모든 사용자(${people(ENV_USERS[confirm.env])}명)에게 적용됩니다.`}
            </p>
            <p className="module-note">문제가 생기면 다시 끄는 즉시 되돌아갑니다. 변경은 감사 로그에 남습니다.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
