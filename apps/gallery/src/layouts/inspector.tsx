import { useId, type ReactNode } from 'react';
import { Range } from '@neowave/core';
import './inspector.css';

/*
 * 편집기 속성 칸의 조각 — 비디오 에디터 · 프레젠테이션 · 이미지 편집기가 같이 쓴다.
 * 제목 있는 구역(위 구분선)과, 이름 · 지금 값 · 슬라이더 한 벌.
 */

export function InspectorSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="inspector-section" aria-labelledby={id}>
      <header className="inspector-section-head">
        <h3 id={id}>{title}</h3>
        {action}
      </header>
      <div className="inspector-section-body">{children}</div>
    </section>
  );
}

export interface InspectorRangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** 보이는 값 — '120%', '−15°' */
  display: string;
  onChange: (value: number) => void;
  /** 손을 뗐을 때 · 키를 놓았을 때 — 되돌리기 묶음을 끝내는 자리(history.seal) */
  onSettle?: () => void;
  disabled?: boolean;
}

export function InspectorRange({ label, value, min, max, step = 1, display, onChange, onSettle, disabled }: InspectorRangeProps) {
  const id = useId();
  return (
    <div className="inspector-field">
      <div className="inspector-field-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="inspector-field-value">
          {display}
        </output>
      </div>
      <Range
        id={id}
        size="xs"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={display}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onSettle}
        onKeyUp={onSettle}
      />
    </div>
  );
}

/** 이름표가 위에 붙는 한 칸(숫자 입력 · 버튼 묶음). 이름은 자식 컨트롤의 aria-label이 따로 갖는다 */
export function InspectorField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="inspector-field">
      <span className="inspector-field-head" aria-hidden="true">
        {label}
      </span>
      {children}
    </div>
  );
}

/** 두 칸 나란히 */
export const InspectorPair = ({ children }: { children: ReactNode }) => <div className="inspector-pair">{children}</div>;
