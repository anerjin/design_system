import type { Color } from '@neowave/core';
import { dayLabel as sharedDayLabel } from '../shared/time';

/*
 * 메신저 데모 데이터 — 메신저 모듈(ChatModule)과 모바일 채팅 화면(NW-MB-CHAT)이 함께 쓴다.
 * 시각은 데모를 연 때를 기준으로 만든다. 아무것도 보내지 않는다.
 */

export type ChatStatus = 'sending' | 'sent' | 'read' | 'failed';

export interface ChatMessage {
  id: string;
  /** 'me' 또는 보낸 사람 이름 */
  from: string;
  text?: string;
  file?: { name: string; size: number };
  at: number;
  status?: ChatStatus;
}

export interface ChatConversation {
  id: string;
  name: string;
  initials: string;
  color: Color;
  subtitle: string;
  online: boolean;
  unread: number;
  /** 단체 대화의 다른 사람들 */
  members?: string[];
  /** 보내면 차례로 돌아오는 답 */
  replies: { from: string; text: string }[];
  /** 첫 전송이 실패한다 — 다시 보내기 상태를 보여 준다 */
  flaky?: boolean;
  messages: ChatMessage[];
}

export const CHAT_MINUTE = 60_000;

/** 오늘·어제·'11월 28일' — 요일 없이, 대화 목록의 시각 자리에도 들어가게 */
export const chatDayLabel = (at: number) => sharedDayLabel(at, Date.now(), { weekday: false });

/** 대화 목록의 마지막 메시지 한 줄 */
export const chatPreview = (message?: ChatMessage) =>
  !message ? '아직 대화가 없습니다' : message.file ? `파일: ${message.file.name}` : (message.text ?? '');

type SeedBody = string | { name: string; size: number };

function maker(now: number, prefix: string) {
  let n = 0;
  return (from: string, minutes: number, body: SeedBody, status?: ChatStatus): ChatMessage => ({
    id: `${prefix}-${(n += 1)}`,
    from,
    at: now - minutes * CHAT_MINUTE,
    status,
    ...(typeof body === 'string' ? { text: body } : { file: body }),
  });
}

export function seedConversations(): ChatConversation[] {
  const m = maker(Date.now(), 'seed');
  return [
    {
      id: 'minji',
      name: '김민지',
      initials: '민지',
      color: 'neutral',
      subtitle: '프로덕트 디자이너',
      online: true,
      unread: 2,
      replies: [
        { from: '김민지', text: '확인 감사해요! 말씀하신 부분 반영해서 오후에 다시 공유드릴게요.' },
        { from: '김민지', text: '좋아요 😊 그럼 B안 기준으로 진행할게요.' },
        { from: '김민지', text: '넵, 4시 회의 때 화면 같이 봐요!' },
      ],
      messages: [
        m('김민지', 48, '안녕하세요! 어제 말씀하신 온보딩 화면 시안 정리했어요.'),
        m('김민지', 47, '세 가지 버전 중에 B안이 제일 괜찮은 것 같은데 한번 봐 주실래요?'),
        m('me', 35, '네 좋아요. 지금 바로 확인해 볼게요 👀', 'read'),
        m('김민지', 12, { name: '온보딩_시안_B.fig', size: 9.8 * 1024 * 1024 }),
        m('김민지', 11, '특히 두 번째 단계 일러스트 부분 의견 부탁드려요!'),
      ],
    },
    {
      id: 'marketing',
      name: '마케팅팀',
      initials: '마케',
      color: 'secondary',
      subtitle: '멤버 4명',
      online: true,
      unread: 3,
      members: ['이하윤', '최유나', '정우진'],
      replies: [
        { from: '이하윤', text: '좋아요, 그 방향으로 카피 한 번 더 다듬어 볼게요.' },
        { from: '정우진', text: '예산은 이번 주 안에 확정해서 공유드리겠습니다.' },
      ],
      messages: [
        m('최유나', 190, '12월 캠페인 배너 최종본 드라이브에 올렸습니다.'),
        m('이하윤', 64, '확인했어요. 메인 카피는 “올해의 마무리를 가볍게”로 가는 걸로 할까요?'),
        m('정우진', 30, '저는 좋습니다. 집행 매체는 SNS 두 곳으로 줄였어요.'),
        m('정우진', 29, '예산표도 곧 업데이트할게요.'),
      ],
    },
    {
      id: 'junho',
      name: '박준호',
      initials: '준호',
      color: 'accent',
      subtitle: '프론트엔드 개발',
      online: false,
      unread: 0,
      replies: [{ from: '박준호', text: '확인했습니다. 내일 오전에 QA 결과 공유드릴게요.' }],
      messages: [
        m('me', 26 * 60, '이번 릴리스 배포 일정 공유 부탁드려요.', 'read'),
        m('박준호', 25 * 60, '목요일 오후 6시에 배포 예정입니다. QA는 수요일까지 마무리할게요.'),
      ],
    },
    {
      id: 'doyun',
      name: '이도윤',
      initials: '도윤',
      color: 'neutral',
      subtitle: '외부 파트너 · 연결 불안정',
      online: true,
      unread: 0,
      flaky: true,
      replies: [{ from: '이도윤', text: '네, 계약서 검토 의견은 이번 주 금요일까지 메일로 드릴게요.' }],
      messages: [m('이도윤', 3 * 24 * 60, '다음 주 미팅 장소는 성수 오피스로 잡아 두었습니다.')],
    },
    {
      id: 'minseo',
      name: '정민서',
      initials: '민서',
      color: 'secondary',
      subtitle: '데이터 분석',
      online: false,
      unread: 0,
      replies: [{ from: '정민서', text: '안녕하세요! 메시지 확인했어요. 곧 답장드릴게요.' }],
      messages: [],
    },
  ];
}

/**
 * 대화의 지난 메시지 — "이전 메시지 보기"가 불러온다. 가장 오래된 메시지보다 앞 시각으로 만든다.
 * 이전 기록이 없는 대화는 빈 배열.
 */
export function olderChatMessages(conversation: ChatConversation): ChatMessage[] {
  const first = conversation.messages[0]?.at ?? Date.now();
  const m = maker(first, `old-${conversation.id}`);
  const minutes = (hours: number, extra = 0) => hours * 60 + extra;
  if (conversation.id === 'minji')
    return [
      m('김민지', minutes(22, 30), '내일 온보딩 화면 이야기 잠깐 할 수 있을까요?'),
      m('me', minutes(22, 20), '네, 오전 중에 시안 먼저 보내 주시면 볼게요.', 'read'),
      m('김민지', minutes(22, 18), '좋아요! 세 가지 방향으로 준비해 볼게요.'),
    ];
  if (conversation.id === 'marketing')
    return [
      m('최유나', minutes(26), '배너 시안 1차 올렸어요. 의견 주세요.'),
      m('me', minutes(25, 40), '두 번째 시안 색이 제일 좋아 보여요.', 'read'),
      m('이하윤', minutes(25, 30), '저도 동의해요. 카피만 조금 짧게 줄여 볼게요.'),
    ];
  return [];
}
