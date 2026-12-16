import type { ReactNode } from 'react';
import { SupportInboxLayout } from './SupportInboxLayout';

export interface SupportWorkspaceLayoutProps {
  /** 가운데 칸에 상담 현황판 대신 넣을 내용 */
  children?: ReactNode;
}

/**
 * 상담 워크스페이스 — 위에 헤더(로고 · AI 에이전트 · 화면 모드 · 로그인한 사용자), 아래는 앱 줄 | 보기 목록 | 채팅 | 상담 현황판 | 고객 상세 · AI 도우미.
 * 상담 받은편지함과 같은 화면이고 가운데만 다르다: 대화 목록과 대화가 채팅 한 칸에서 바뀌고, 비운 자리에 실시간 현황판(support-inbox-board)이 놓인다.
 */
export function SupportWorkspaceLayout({ children }: SupportWorkspaceLayoutProps) {
  return <SupportInboxLayout shape="workspace">{children}</SupportInboxLayout>;
}
