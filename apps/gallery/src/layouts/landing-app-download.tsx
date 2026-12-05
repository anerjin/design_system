import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Button, FieldsetHint, Icon, Input, Label, Modal, Radio, RadioGroup } from '@neowave/core';
import { STORES, type StoreId } from './landing-app-data';

/* 앱 받기: 스토어 버튼(첫 화면·마지막 띠) + 받기 창(QR, 문자로 링크 받기). 서버로 보내지 않는다. */

export function AppStoreButtons({ onPick, size = 'lg' }: { onPick: (store: StoreId) => void; size?: 'md' | 'lg' }) {
  return (
    <div className="landing-app-stores">
      {STORES.map((store) => (
        <Button
          key={store.id}
          type="button"
          size={size}
          color="primary"
          className="landing-app-store"
          leftIcon={<Icon name={store.icon} size={20} />}
          aria-haspopup="dialog"
          onClick={() => onPick(store.id)}
        >
          <span className="landing-app-store-text">
            <span className="landing-app-store-caption">{store.caption}</span>
            <span className="landing-app-store-label">{store.label}</span>
          </span>
        </Button>
      ))}
    </div>
  );
}

/** 스토어마다 다른 그림이 나오게 id로 씨앗을 정한 가짜 QR(데모용, 읽히지 않는다) */
function FakeQr({ seed }: { seed: string }) {
  const SIZE = 25;
  const cells = useMemo(() => {
    let state = [...seed].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) >>> 0;
    const random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 2 ** 32;
    };
    const finder = (x: number, y: number) =>
      [
        [0, 0],
        [SIZE - 7, 0],
        [0, SIZE - 7],
      ].some(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7);
    const out: [number, number][] = [];
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        if (!finder(x, y) && random() > 0.52) out.push([x, y]);
      }
    }
    return out;
  }, [seed]);

  return (
    <svg className="landing-app-qr" viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`} aria-hidden="true">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
      ))}
      {[
        [0, 0],
        [SIZE - 7, 0],
        [0, SIZE - 7],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" fill="none" strokeWidth="1" stroke="currentColor" />
          <rect x={x + 2} y={y + 2} width="3" height="3" />
        </g>
      ))}
    </svg>
  );
}

const PHONE = /^01[016789]-?\d{3,4}-?\d{4}$/;
const masked = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
};

type Send = { state: 'idle' } | { state: 'sending' } | { state: 'sent'; to: string };

export function AppDownloadModal({
  store,
  onStore,
  onClose,
}: {
  /** 열린 창의 스토어. null이면 닫힘 */
  store: StoreId | null;
  onStore: (store: StoreId) => void;
  onClose: () => void;
}) {
  const uid = useId();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [send, setSend] = useState<Send>({ state: 'idle' });
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>();
  const current = STORES.find((item) => item.id === store) ?? STORES[0];

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const reset = () => {
    window.clearTimeout(timer.current);
    setPhone('');
    setError('');
    setSend({ state: 'idle' });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = phone.trim();
    const message = !value ? '휴대폰 번호를 입력해 주세요.' : PHONE.test(value) ? '' : '010-1234-5678 형식으로 입력해 주세요.';
    setError(message);
    if (message) {
      inputRef.current?.focus();
      return;
    }
    setSend({ state: 'sending' });
    timer.current = window.setTimeout(() => setSend({ state: 'sent', to: masked(value) }), 900);
  };

  return (
    <Modal
      open={store !== null}
      size="sm"
      title="휴대폰으로 루티 받기"
      onClose={() => {
        reset();
        onClose();
      }}
    >
      <div className="landing-app-download">
        <RadioGroup
          name={`${uid}-store`}
          value={current.id}
          onChange={(event) => onStore(event.target.value as StoreId)}
          aria-label="스토어"
          inline
        >
          {STORES.map((item) => (
            <Radio key={item.id} variant="chip" value={item.id} label={item.label} />
          ))}
        </RadioGroup>

        <figure className="landing-app-qr-frame">
          <FakeQr seed={current.id} />
          <figcaption>휴대폰 카메라로 비추면 {current.label}의 루티 페이지가 열려요.</figcaption>
        </figure>

        <p className="landing-app-download-or">
          <span>또는 문자로 링크 받기</span>
        </p>

        {send.state === 'sent' ? (
          <div className="landing-app-download-sent" role="status">
            <Icon name="circle-check" size={20} />
            <p>
              <strong>{send.to}</strong>로 {current.label} 링크를 보냈어요.
            </p>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                reset();
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
            >
              다른 번호로 받기
            </Button>
          </div>
        ) : (
          <form className="landing-app-download-form" noValidate onSubmit={submit}>
            <Label htmlFor={`${uid}-phone`}>휴대폰 번호</Label>
            <div className="landing-app-download-row">
              <Input
                ref={inputRef}
                id={`${uid}-phone`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="010-1234-5678"
                value={phone}
                color={error ? 'error' : undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${uid}-phone-hint`}
                onChange={(event) => {
                  setPhone(event.target.value);
                  if (error) setError('');
                }}
              />
              <Button type="submit" color="primary" loading={send.state === 'sending'}>
                {send.state === 'sending' ? '보내는 중' : '링크 받기'}
              </Button>
            </div>
            <FieldsetHint id={`${uid}-phone-hint`} color={error ? 'error' : undefined} icon={Boolean(error)}>
              {error || '번호는 링크를 보내는 데만 쓰고 저장하지 않아요.'}
            </FieldsetHint>
          </form>
        )}
      </div>
    </Modal>
  );
}
