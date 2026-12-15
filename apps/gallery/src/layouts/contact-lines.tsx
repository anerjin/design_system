import './contact-lines.css';
import type { ReactNode } from 'react';
import { CopyButton, Icon, type IconName } from '@neowave/core';

export interface ContactLine {
  icon: IconName;
  /** 무엇인지(화면 낭독기) — "이메일" */
  label: string;
  text: ReactNode;
  /** 주면 줄 끝에 복사 버튼 */
  copy?: string;
  /** 다른 곳으로 가는 줄 */
  href?: string;
  /** 글 앞 표시 — 확인된 주소 */
  mark?: ReactNode;
}

/** 사람의 연락처 줄(아이콘 · 값 · 복사 | 링크) — 상세 칸에 쓴다. 고객 관리 · 상담 받은편지함 */
export function ContactLines({ lines }: { lines: ContactLine[] }) {
  return (
    <ul className="contact-lines">
      {lines.map((line) => (
        <li key={line.label}>
          <Icon name={line.icon} size={14} />
          <span className="nw-sr-only">{line.label}: </span>
          {line.mark}
          {line.href ? (
            <a href={line.href} className="contact-lines-text">
              {line.text}
            </a>
          ) : (
            <span className="contact-lines-text">{line.text}</span>
          )}
          {line.copy && <CopyButton iconOnly size="xs" variant="ghost" feedback="bubble" value={line.copy} label={`${line.label} 복사`} copiedLabel="복사됨" />}
        </li>
      ))}
    </ul>
  );
}
