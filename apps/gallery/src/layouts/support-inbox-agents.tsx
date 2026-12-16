import type { CSSProperties, ReactNode } from 'react';
import { Avatar, Tooltip, type AvatarRing } from '@neowave/core';

/* 상담 워크스페이스 헤더 가운데의 AI 에이전트 — 캐릭터가 든 동그라미 줄. 누르면 AI 도우미가 그 에이전트로 열린다.
 * 캐릭터는 48×48 그림이다. 이미지로 바꾸려면 `art` 대신 AgentFace 자리에 <Avatar src>를 쓴다. */

export interface InboxAgent {
  id: string;
  name: string;
  /** 맡은 일 — 이름 옆에 붙는다 */
  role: string;
  /** AI 도우미를 열었을 때의 소개 */
  intro: string;
  /** 에이전트마다 정한 색(분류색) */
  color: string;
  ring: AvatarRing;
  art: ReactNode;
}

/* 그림의 색: agent-fur 몸(에이전트 색) · agent-light 밝은 면 · agent-ink 눈과 입(배경색) · agent-eyes 깜빡이는 눈 */
export const INBOX_AGENTS: InboxAgent[] = [
  {
    id: 'neo',
    name: '네오',
    role: '답장 초안',
    intro: '대화를 읽고 고객에게 보낼 답장 초안을 써 드려요.',
    color: 'var(--nw-cat-1)',
    ring: 1,
    art: (
      <>
        <path className="agent-line" d="M24 14V9" />
        <circle className="agent-fur" cx="24" cy="8" r="2.5" />
        <rect className="agent-fur" x="7.5" y="20" width="4" height="9" rx="2" />
        <rect className="agent-fur" x="36.5" y="20" width="4" height="9" rx="2" />
        <rect className="agent-fur" x="13" y="38" width="22" height="14" rx="6" />
        <rect className="agent-fur" x="11" y="13.5" width="26" height="22" rx="8" />
        <rect className="agent-ink" x="14.5" y="18" width="19" height="12" rx="5" />
        <g className="agent-eyes">
          <circle className="agent-fur" cx="20" cy="24" r="2" />
          <circle className="agent-fur" cx="28" cy="24" r="2" />
        </g>
      </>
    ),
  },
  {
    id: 'moa',
    name: '모아',
    role: '대화 요약',
    intro: '긴 대화를 몇 줄로 모아 드려요.',
    color: 'var(--nw-cat-4)',
    ring: 4,
    art: (
      <>
        <path className="agent-fur" d="M11 24V11.5c0-1.4 1.6-2.1 2.6-1.2L20 16h8l6.4-5.7c1-.9 2.6-.2 2.6 1.2V24Z" />
        <ellipse className="agent-fur" cx="24" cy="49" rx="12" ry="11" />
        <ellipse className="agent-fur" cx="24" cy="26" rx="13.5" ry="11.5" />
        <g className="agent-eyes">
          <ellipse className="agent-ink" cx="18.5" cy="25" rx="1.9" ry="2.6" />
          <ellipse className="agent-ink" cx="29.5" cy="25" rx="1.9" ry="2.6" />
        </g>
        <path className="agent-mouth" d="M21 30.5c1 1.3 2.4 1.3 3 0 .6 1.3 2 1.3 3 0" />
      </>
    ),
  },
  {
    id: 'tori',
    name: '토리',
    role: '번역',
    intro: '다른 나라 말로 온 대화를 옮기고, 답장도 그 나라 말로 바꿔 드려요.',
    color: 'var(--nw-cat-3)',
    ring: 3,
    art: (
      <>
        <ellipse className="agent-fur" cx="18" cy="13" rx="4" ry="10" transform="rotate(-8 18 13)" />
        <ellipse className="agent-fur" cx="30" cy="13" rx="4" ry="10" transform="rotate(8 30 13)" />
        <ellipse className="agent-light" cx="18" cy="13.5" rx="1.7" ry="6.5" transform="rotate(-8 18 13)" />
        <ellipse className="agent-light" cx="30" cy="13.5" rx="1.7" ry="6.5" transform="rotate(8 30 13)" />
        <ellipse className="agent-fur" cx="24" cy="50" rx="11" ry="10" />
        <circle className="agent-fur" cx="24" cy="29" r="11.5" />
        <g className="agent-eyes">
          <circle className="agent-ink" cx="19.5" cy="28" r="2" />
          <circle className="agent-ink" cx="28.5" cy="28" r="2" />
        </g>
        <path className="agent-mouth" d="M22 32.5c.8 1.2 3.2 1.2 4 0" />
      </>
    ),
  },
  {
    id: 'bugi',
    name: '부기',
    role: '지식 찾기',
    intro: '도움말 글과 지난 대화에서 답을 찾아 드려요.',
    color: 'var(--nw-cat-2)',
    ring: 2,
    art: (
      <>
        <path className="agent-fur" d="M10 12c0-1.6 1.8-2.4 3-1.4l5 3.9h12l5-3.9c1.2-1 3-.2 3 1.4V30c0 8-6 13-14 13S10 38 10 30Z" />
        <ellipse className="agent-fur" cx="24" cy="50" rx="13" ry="9" />
        <circle className="agent-light" cx="18" cy="25" r="5.8" />
        <circle className="agent-light" cx="30" cy="25" r="5.8" />
        <g className="agent-eyes">
          <circle className="agent-fur" cx="18.8" cy="25" r="2.6" />
          <circle className="agent-fur" cx="29.2" cy="25" r="2.6" />
        </g>
        <path className="agent-ink" d="M24 28.5l2.4 2.7L24 34.5l-2.4-3.3Z" />
      </>
    ),
  },
  {
    id: 'gomi',
    name: '고미',
    role: '분류',
    intro: '태그와 우선순위를 살펴보고 알맞은 팀을 골라 드려요.',
    color: 'var(--nw-cat-5)',
    ring: 5,
    art: (
      <>
        <circle className="agent-fur" cx="13.5" cy="15" r="5.5" />
        <circle className="agent-fur" cx="34.5" cy="15" r="5.5" />
        <circle className="agent-light" cx="13.5" cy="15" r="2.4" />
        <circle className="agent-light" cx="34.5" cy="15" r="2.4" />
        <ellipse className="agent-fur" cx="24" cy="50" rx="13" ry="10" />
        <circle className="agent-fur" cx="24" cy="26" r="13" />
        <ellipse className="agent-light" cx="24" cy="31" rx="5.6" ry="4.4" />
        <g className="agent-eyes">
          <circle className="agent-ink" cx="18.5" cy="24" r="1.9" />
          <circle className="agent-ink" cx="29.5" cy="24" r="1.9" />
        </g>
        <ellipse className="agent-fur" cx="24" cy="29.6" rx="1.9" ry="1.3" />
      </>
    ),
  },
];

export interface InboxAgentsProps {
  /** AI 도우미로 부른 에이전트 */
  activeId: string | null;
  onPick: (agent: InboxAgent) => void;
}

export function InboxAgents({ activeId, onPick }: InboxAgentsProps) {
  return (
    <ul className="support-inbox-agents" aria-label="AI 에이전트">
      {INBOX_AGENTS.map((agent) => (
        <li key={agent.id}>
          <Tooltip content={`${agent.name} · ${agent.role}`} placement="bottom">
            <button type="button" className="support-inbox-agent" aria-label={`${agent.name}, ${agent.role}`} aria-pressed={agent.id === activeId} onClick={() => onPick(agent)}>
              <Avatar size="xs" ring={agent.id === activeId && agent.ring}>
                <svg className="support-inbox-agent-art" style={{ '--agent': agent.color } as CSSProperties} viewBox="0 0 48 48" aria-hidden="true">
                  {agent.art}
                </svg>
              </Avatar>
            </button>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
