import type { ReactNode } from 'react';
import { SupportInboxLayout } from './SupportInboxLayout';

export interface SupportWorkspaceLayoutProps {
  /** 가운데 칸에 상담 현황판 대신 넣을 내용 */
  children?: ReactNode;
}

/**
 * 상담 워크스페이스 — 헤더 없이 받은편지함 카드 | 상담 현황판 | 고객 상세 · AI 도우미. 앱 줄 맨 위에 로고, 아래에 알림 · 화면 모드 · 로그인한 사용자.
 * 상담 받은편지함과 같은 화면이고 앞쪽만 다르다: 앱 줄과 받은편지함이 카드 하나에 묶이고, 그 아이콘 탭 "받은편지함"(보기 목록) | "채팅"(목록 ↔ 대화)이
 * 따로 있던 채팅 칸을 대신한다. 탭 줄 끝의 버튼으로 접으면 앱 줄 옆에 탭 아이콘만 남는다. 비운 자리에 실시간 현황판(support-inbox-board)이 놓인다.
 * 휴대폰(한 칸)에서는 현황판이 받은편지함 카드의 세 번째 탭 "상담 현황"이 된다.
 */
export function SupportWorkspaceLayout({ children }: SupportWorkspaceLayoutProps) {
  return <SupportInboxLayout shape="workspace">{children}</SupportInboxLayout>;
}
