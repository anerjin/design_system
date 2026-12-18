/* 상담 워크스페이스의 AI 에이전트 — 현황판의 에이전트 카드가 보여 주고, 누르면 오른쪽 AI 도우미가 그 에이전트로 열린다. */

export interface InboxAgent {
  id: string;
  name: string;
  /** 맡은 일 — 이름 옆에 붙는다 */
  role: string;
  /** AI 도우미를 열었을 때의 소개 */
  intro: string;
  /** 에이전트마다 정한 색(분류색) */
  color: string;
}

export const INBOX_AGENTS: InboxAgent[] = [
  { id: 'neo', name: '네오', role: '답장 초안', intro: '대화를 읽고 고객에게 보낼 답장 초안을 써 드려요.', color: 'var(--nw-cat-1)' },
  { id: 'moa', name: '모아', role: '대화 요약', intro: '긴 대화를 몇 줄로 모아 드려요.', color: 'var(--nw-cat-4)' },
  { id: 'tori', name: '토리', role: '번역', intro: '다른 나라 말로 온 대화를 옮기고, 답장도 그 나라 말로 바꿔 드려요.', color: 'var(--nw-cat-3)' },
  { id: 'bugi', name: '부기', role: '지식 찾기', intro: '도움말 글과 지난 대화에서 답을 찾아 드려요.', color: 'var(--nw-cat-2)' },
  { id: 'gomi', name: '고미', role: '분류', intro: '태그와 우선순위를 살펴보고 알맞은 팀을 골라 드려요.', color: 'var(--nw-cat-5)' },
];
