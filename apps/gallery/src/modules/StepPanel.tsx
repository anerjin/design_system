import './step-panel.css';
import type { ReactNode } from 'react';
import { AutoHeight } from '@neowave/core';

export interface StepPanelProps {
  /** 지금 단계 — 바뀌면 새 패널이 들어온다 */
  step: string | number;
  /** 들어오는 쪽 — next는 오른쪽에서, back은 왼쪽에서 */
  dir: 'next' | 'back';
  children: ReactNode;
}

/**
 * 단계 화면(회원가입·비밀번호 재설정·온보딩)이 함께 쓰는 패널(모듈이 아니다 — 카탈로그에 없다).
 * 단계가 바뀌면 새 패널이 온 쪽에서 미끄러져 들어오고, 높이는 AutoHeight가 맞춘다.
 */
export function StepPanel({ step, dir, children }: StepPanelProps) {
  return (
    <AutoHeight>
      <div key={step} className="step-panel" data-dir={dir}>
        {children}
      </div>
    </AutoHeight>
  );
}
