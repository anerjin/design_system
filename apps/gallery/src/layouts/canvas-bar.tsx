import type { HTMLAttributes, ReactNode } from 'react';
import './canvas-bar.css';

/*
 * 캔버스 위에 떠 있는 막대 — 도구 막대(아래 가운데) · 고른 것 막대. 화이트보드 · 프레젠테이션 · 자동화 워크플로 · 이미지 편집기가 같이 쓴다.
 * data-ui라서 캔버스의 포인터 처리(선택 · 끌기)가 닿지 않는다 — 캔버스는 `closest('[data-ui]')`면 비켜선다.
 */

export interface CanvasBarProps extends HTMLAttributes<HTMLDivElement> {
  /** 접근성 이름 — '도구', '고른 것: 사각형' */
  label: string;
  /** bottom = 캔버스 아래 가운데(좁으면 폭을 채우고 가로 스크롤), free = 자리는 화면이 정한다 */
  dock?: 'bottom' | 'free';
  children: ReactNode;
}

export function CanvasBar({ label, dock = 'free', className, children, ...props }: CanvasBarProps) {
  return (
    <div
      role="group"
      aria-label={label}
      data-ui=""
      className={['canvas-bar', dock === 'bottom' ? 'canvas-bar-bottom' : '', className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

/** 막대 안 묶음 사이 세로줄 */
export const CanvasBarDivider = () => <span className="canvas-bar-divider" aria-hidden="true" />;
