import { Icon } from '@neowave/core';

/*
 * 금액 키패드(송금 화면 전용) — 1~9 · 00 · 0 · 지우기. 화면이 글자판(window keydown)도 함께 받는다.
 * 누른 칸은 스프링으로 살짝 눌린다(transform만, × --nw-motion).
 */

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'] as const;

export interface TransferKeypadProps {
  onDigits: (digits: string) => void;
  onBackspace: () => void;
  /** 지우기를 길게 누르면(또는 두 번 누르면) 모두 지우기 — 키보드는 Delete */
  onClear: () => void;
}

export function TransferKeypad({ onDigits, onBackspace, onClear }: TransferKeypadProps) {
  return (
    <div className="mb-transfer-keypad" role="group" aria-label="금액 키패드">
      {KEYS.map((key) =>
        key === 'back' ? (
          <button
            key={key}
            type="button"
            className="mb-transfer-key"
            aria-label="한 자리 지우기"
            title="두 번 누르면 모두 지워요"
            onClick={onBackspace}
            onDoubleClick={onClear}
          >
            <Icon name="arrow-left" size={22} />
          </button>
        ) : (
          <button key={key} type="button" className="mb-transfer-key" onClick={() => onDigits(key)}>
            {key}
          </button>
        ),
      )}
    </div>
  );
}
