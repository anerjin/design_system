import type { IconName } from '@neowave/core';
import type { Notice } from '../modules/NotificationCenterModule';
import { AGENTS, ME, type TicketMessage } from './helpdesk-data';

/** 상담 받은편지함(SupportInboxLayout)의 데이터 모양 · 데모 · 순수 함수(보기 · 거르기 · 정렬 · 요약). React 없음.
 *  상담원 · 답변 템플릿 · 메시지 모양은 고객 지원(helpdesk-data)과 같은 것을 쓴다. */

export type InboxStatus = 'open' | 'snoozed' | 'resolved';
export type InboxChannel = 'chat' | 'email';
export type InboxPriority = 'high' | 'medium' | 'low';
export type TeamId = 'support' | 'sales' | 'dev' | 'urgent' | 'tier1';
export type StatusFilter = InboxStatus | 'any';
export type SortId = 'recent' | 'oldest' | 'priority';

export interface Contact {
  id: string;
  name: string;
  initials: string;
  email: string;
  /** 주소를 확인했다 */
  verified: boolean;
  phone: string;
  country: string;
  online: boolean;
}

export interface Conversation {
  id: string;
  /** 사람이 부르는 번호 */
  number: number;
  contactId: string;
  subject: string;
  channel: InboxChannel;
  status: InboxStatus;
  priority: InboxPriority;
  assigneeId: string | null;
  teamId: TeamId | null;
  tags: string[];
  /** 안 읽은 고객 글 수 */
  unread: number;
  /** 메모에서 나를 불렀다 */
  mentioned?: boolean;
  messages: TicketMessage[];
  /** AI가 권하는 답장 · 태그 */
  draft: string;
  suggestedTags: string[];
}

export const STATUS_LABEL: Record<InboxStatus, string> = { open: '열림', snoozed: '보류', resolved: '해결' };
export const STATUS_TO: Record<InboxStatus, string> = { open: '열림으로', snoozed: '보류로', resolved: '해결로' };
export const STATUS_COLOR: Record<InboxStatus, 'success' | 'warning' | 'neutral'> = { open: 'success', snoozed: 'warning', resolved: 'neutral' };
export const STATUSES: InboxStatus[] = ['open', 'snoozed', 'resolved'];

export const PRIORITY_LABEL: Record<InboxPriority, string> = { high: '높음', medium: '보통', low: '낮음' };
export const PRIORITY_LEVEL: Record<InboxPriority, 1 | 2 | 3> = { low: 1, medium: 2, high: 3 };

export const CHANNEL: Record<InboxChannel, { label: string; inbox: string; icon: IconName }> = {
  chat: { label: '채팅', inbox: '실시간 채팅', icon: 'message-circle' },
  email: { label: '이메일', inbox: 'help@neowave.example', icon: 'mail' },
};

export const SORT_LABEL: Record<SortId, string> = { recent: '최근 활동순', oldest: '오래 기다린 순', priority: '우선순위순' };

export const TEAMS: { id: TeamId; name: string; icon: IconName }[] = [
  { id: 'support', name: '고객 지원', icon: 'headphones' },
  { id: 'sales', name: '영업', icon: 'banknote' },
  { id: 'dev', name: '개발', icon: 'code-xml' },
  { id: 'urgent', name: '긴급 대응', icon: 'triangle-alert' },
  { id: 'tier1', name: '1차 상담', icon: 'users' },
];
export const TEAM_NAME = new Map(TEAMS.map((team) => [team.id, team.name]));

export interface InboxView {
  id: string;
  label: string;
  group: 'main' | 'team' | 'mine' | 'shared';
  icon?: IconName;
  match: (item: Conversation) => boolean;
}

export const VIEWS: InboxView[] = [
  { id: 'my', label: '내 담당', group: 'main', icon: 'user-round', match: (item) => item.assigneeId === ME },
  { id: 'mentions', label: '멘션', group: 'main', icon: 'at-sign', match: (item) => Boolean(item.mentioned) },
  { id: 'unassigned', label: '미배정', group: 'main', icon: 'circle-dashed', match: (item) => item.assigneeId === null },
  { id: 'all', label: '전체', group: 'main', icon: 'list', match: () => true },
  ...TEAMS.map<InboxView>((team) => ({ id: `team-${team.id}`, label: team.name, group: 'team', icon: team.icon, match: (item) => item.teamId === team.id })),
  { id: 'no-tags', label: '태그 없는 대화', group: 'mine', match: (item) => item.tags.length === 0 },
  { id: 'unread', label: '안 읽은 대화', group: 'mine', match: (item) => item.unread > 0 },
  { id: 'high', label: '우선순위 높음', group: 'mine', match: (item) => item.priority === 'high' },
  { id: 'billing', label: '결제 문의', group: 'shared', match: (item) => item.tags.includes('결제') },
  { id: 'email', label: '이메일로 온 대화', group: 'shared', match: (item) => item.channel === 'email' },
  { id: 'urgent-high', label: '긴급 대응 · 높음', group: 'shared', match: (item) => item.teamId === 'urgent' && item.priority === 'high' },
];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const CONTACTS: Contact[] = [
  { id: 'taemin', name: '문태민', initials: '태민', email: 'taemin.moon@sprout.example', verified: true, phone: '010-6123-4571', country: '대한민국 · 성남', online: false },
  { id: 'sohee', name: '라소희', initials: '소희', email: 'sohee.ra@example.com', verified: true, phone: '010-2204-8813', country: '대한민국 · 서울', online: true },
  { id: 'mina', name: '배미나', initials: '미나', email: 'mina@northlab.example', verified: true, phone: '010-7781-0026', country: '대한민국 · 판교', online: true },
  { id: 'minseok', name: '천민석', initials: '민석', email: 'minseok.chun@example.com', verified: false, phone: '010-3390-5512', country: '싱가포르', online: false },
  { id: 'aram', name: '강아람', initials: '아람', email: 'aram@brightmail.example', verified: true, phone: '010-9917-2048', country: '대한민국 · 대구', online: false },
  { id: 'yujin', name: '노유진', initials: '유진', email: 'yujin.noh@example.com', verified: true, phone: '010-4471-3309', country: '프랑스 · 리옹', online: false },
  { id: 'jihoon', name: '위지훈', initials: '지훈', email: 'jihoon@widgetshop.example', verified: true, phone: '010-5128-7740', country: '대한민국 · 부산', online: true },
  { id: 'gaeun', name: '서가은', initials: '가은', email: 'gaeun.seo@enterprise.example', verified: true, phone: '010-8830-1194', country: '대한민국 · 서울', online: false },
  { id: 'dongwook', name: '신동욱', initials: '동욱', email: 'dongwook.shin@example.com', verified: false, phone: '010-6602-9915', country: '대한민국 · 인천', online: false },
  { id: 'jisoo', name: '안지수', initials: '지수', email: 'jisoo.ahn@clinic.example', verified: true, phone: '010-2957-6681', country: '대한민국 · 광주', online: false },
  { id: 'woojin', name: '심우진', initials: '우진', email: 'woojin.shim@example.com', verified: true, phone: '010-1173-4402', country: '대한민국 · 제주', online: false },
];
export const CONTACT_MAP = new Map(CONTACTS.map((contact) => [contact.id, contact]));

const [, SEOJUN, DOYUN, YUNA] = AGENTS.map((agent) => agent.id);

export function demoConversations(now: number): Conversation[] {
  let seq = 0;
  const at = (days: number, hours = 0, minutes = 0) => now - days * DAY - hours * HOUR - minutes * MINUTE;
  const from = (contactId: string, time: number, text: string, files?: string[]): TicketMessage => ({ id: `s${(seq += 1)}`, kind: 'customer', authorId: contactId, at: time, text, files });
  const reply = (agentId: string, time: number, text: string, read = true): TicketMessage => ({ id: `s${(seq += 1)}`, kind: 'reply', authorId: agentId, at: time, text, read });
  const note = (agentId: string, time: number, text: string): TicketMessage => ({ id: `s${(seq += 1)}`, kind: 'note', authorId: agentId, at: time, text });

  return [
    {
      id: 'c-149',
      number: 149,
      contactId: 'sohee',
      subject: '비밀번호를 바꿔도 로그인이 안 돼요',
      channel: 'chat',
      status: 'open',
      priority: 'high',
      assigneeId: ME,
      teamId: 'support',
      tags: ['로그인'],
      unread: 2,
      messages: [
        from('sohee', at(0, 2, 10), '비밀번호를 새로 바꿨는데도 계속 정보가 올바르지 않다고 나와요.'),
        reply(ME, at(0, 1, 52), '불편을 드려 죄송해요. 브라우저에 저장된 사이트 데이터를 지우고 다시 로그인해 보시겠어요?'),
        from('sohee', at(0, 0, 14), '사이트 데이터를 지우니 해결됐어요. 이제 로그인돼요.'),
        from('sohee', at(0, 0, 12), '혹시 휴대폰 앱에서도 같은 방법으로 하면 되나요?'),
      ],
      draft: '잘 해결되어 다행이에요. 휴대폰 앱에서는 설정 → 저장 공간 → 캐시 지우기를 누른 뒤 새 비밀번호로 다시 로그인해 주세요. 그래도 안 되면 앱 버전을 알려 주시면 바로 확인할게요.',
      suggestedTags: ['비밀번호', '모바일 앱'],
    },
    {
      id: 'c-148',
      number: 148,
      contactId: 'mina',
      subject: '사내 로그인(SSO) 연결 뒤 오류가 나요',
      channel: 'email',
      status: 'open',
      priority: 'high',
      assigneeId: DOYUN,
      teamId: 'dev',
      tags: ['SSO', '오류'],
      unread: 0,
      mentioned: true,
      messages: [
        from('mina', at(0, 5, 40), '사내 로그인으로 들어가면 우리 화면으로 돌아온 다음 빈 화면만 보여요. 요청 번호는 req-7f31이에요.', ['error.png']),
        note(DOYUN, at(0, 4, 30), '@김서연 인증서 만료일이 어제였어요. 고객 쪽에서 새로 올려야 해서 안내 부탁드려요.'),
        from('mina', at(0, 3, 5), '요청 번호로 확인되셨을까요? 우리 팀 12명이 모두 못 들어가고 있어요.'),
      ],
      draft: '요청 번호로 확인해 보니 등록된 인증서가 어제 만료됐어요. 관리자 화면의 보안 → 사내 로그인에서 새 인증서를 올리시면 바로 다시 들어오실 수 있어요. 올리시는 동안 쓸 임시 로그인 링크도 함께 보내 드릴게요.',
      suggestedTags: ['인증서', '장애'],
    },
    {
      id: 'c-146',
      number: 146,
      contactId: 'minseok',
      subject: '다른 상담 도구의 대화를 옮겨 올 수 있나요?',
      channel: 'email',
      status: 'open',
      priority: 'medium',
      assigneeId: SEOJUN,
      teamId: 'sales',
      tags: ['가져오기'],
      unread: 0,
      messages: [
        from('minseok', at(1, 3), '지금 쓰는 상담 도구에 대화가 8천 건쯤 있어요. 옮겨 올 수 있을까요?'),
        reply(SEOJUN, at(0, 22), '네, CSV나 JSON으로 내보낸 파일이면 옮길 수 있어요. 작은 예시 파일을 먼저 보내 주시면 항목을 맞춰 볼게요.'),
      ],
      draft: '예시 파일을 받으면 하루 안에 항목을 맞춘 결과를 보내 드릴게요. 첨부 파일까지 옮기시려면 파일 주소가 함께 들어 있는지도 확인해 주세요.',
      suggestedTags: ['도입 검토'],
    },
    {
      id: 'c-145',
      number: 145,
      contactId: 'aram',
      subject: '보낸 메일이 스팸함으로 들어가요',
      channel: 'email',
      status: 'open',
      priority: 'high',
      assigneeId: YUNA,
      teamId: 'support',
      tags: ['메일 발송'],
      unread: 0,
      messages: [
        from('aram', at(1, 6), '고객에게 보낸 답장이 자꾸 스팸함으로 들어간대요.'),
        reply(YUNA, at(1, 4), '보내는 주소의 도메인 설정을 확인해 주세요. SPF와 DKIM 두 줄이 모두 등록돼 있어야 해요.'),
        from('aram', at(1, 1), 'SPF만 있고 DKIM이 빠져 있었네요. 담당자에게 요청해 둘게요.'),
        reply(YUNA, at(0, 23, 30), '원인을 바로 찾으셨네요. 등록하신 뒤 알려 주시면 저희 쪽에서도 한 번 더 확인해 드릴게요.'),
      ],
      draft: 'DKIM 등록은 잘 마무리되셨나요? 등록하고 나서 반영까지 길면 하루가 걸려요. 내일도 스팸함으로 들어가면 받은 메일의 원문을 보내 주세요.',
      suggestedTags: ['도메인 설정'],
    },
    {
      id: 'c-142',
      number: 142,
      contactId: 'taemin',
      subject: '상담 메일함을 하나 더 연결하고 싶어요',
      channel: 'chat',
      status: 'open',
      priority: 'low',
      assigneeId: null,
      teamId: 'tier1',
      tags: ['온보딩', '의견'],
      unread: 0,
      messages: [
        from('taemin', at(2, 1, 24), '일본어 상담용 메일 주소가 따로 있는데, 메일함을 하나 더 연결할 수 있나요?'),
        reply(ME, at(1, 0, 10), '네, 메일함마다 따로 연결할 수 있어요. 설정의 받은편지함에서 주소를 더하시면 돼요.'),
        from('taemin', at(0, 21, 30), '상담원이 두 메일함을 한 목록에서 볼 수 있을까요?'),
        from('taemin', at(0, 20, 45), '그리고 일본어 메일함만 특정 팀으로 보낼 수도 있나요?'),
      ],
      draft: '두 메일함 모두 ‘전체’ 보기 한 목록에서 보실 수 있어요. 일본어 메일함만 나누려면 설정 → 자동 배정에서 ‘받은 주소가 일본어 메일함이면 1차 상담 팀으로’ 규칙을 하나 만들어 주세요. 규칙 만드는 화면을 함께 보내 드릴게요.',
      suggestedTags: ['메일함', '자동 배정'],
    },
    {
      id: 'c-141',
      number: 141,
      contactId: 'yujin',
      subject: '청구서에 예전 주소가 나와요',
      channel: 'email',
      status: 'open',
      priority: 'medium',
      assigneeId: ME,
      teamId: 'support',
      tags: ['결제', '청구서'],
      unread: 0,
      messages: [
        from('yujin', at(3, 2), '사무실을 옮겼는데 이번 달 청구서에도 예전 주소가 적혀 있어요.', ['청구서-12월.pdf']),
        reply(ME, at(2, 20), '알려 주셔서 감사해요. 결제 정보의 주소를 바꾸시면 저희가 청구서를 새로 만들어 드릴게요.'),
      ],
      draft: '주소가 바뀐 것을 확인했어요. 새 주소로 다시 만든 12월 청구서를 첨부해 드려요. 다음 달부터는 새 주소로 자동 발행돼요.',
      suggestedTags: ['주소 변경'],
    },
    {
      id: 'c-139',
      number: 139,
      contactId: 'jihoon',
      subject: '채팅 버튼이 결제 버튼을 가려요',
      channel: 'chat',
      status: 'open',
      priority: 'high',
      assigneeId: null,
      teamId: 'urgent',
      tags: [],
      unread: 1,
      messages: [
        from('jihoon', at(0, 7, 20), '휴대폰에서 채팅 버튼이 결제하기 버튼 위에 떠서 손님들이 결제를 못 해요.', ['화면.png']),
        from('jihoon', at(0, 6, 58), '임시로라도 위치를 옮길 방법이 있을까요?'),
      ],
      draft: '급하신 상황이라 먼저 방법부터 안내드려요. 설정 → 채팅 버튼 → 위치에서 ‘아래 여백’을 80으로 바꾸시면 결제 버튼 위로 올라가요. 적용까지 1분 정도 걸려요.',
      suggestedTags: ['채팅 버튼', '모바일'],
    },
    {
      id: 'c-137',
      number: 137,
      contactId: 'gaeun',
      subject: '상담원 120명 규모로 연장하려고 해요',
      channel: 'email',
      status: 'open',
      priority: 'high',
      assigneeId: SEOJUN,
      teamId: 'sales',
      tags: ['계약', '결제'],
      unread: 0,
      messages: [
        from('gaeun', at(4, 5), '다음 달에 계약이 끝나요. 상담원을 120명으로 늘려서 연장하면 조건이 어떻게 되나요?'),
        reply(SEOJUN, at(3, 22), '연장 견적과 구매 서류 묶음을 내일 오전까지 보내 드릴게요.'),
        note(SEOJUN, at(3, 21, 50), '120석이면 연 계약 할인 적용 가능. 견적서는 영업 공유 폴더에 있어요.'),
      ],
      draft: '연장 견적서와 구매 서류를 함께 보내 드려요. 120석 연 계약에는 할인이 적용돼 있고, 이번 달 안에 확정하시면 지금 요금이 그대로 이어져요.',
      suggestedTags: ['연장'],
    },
    {
      id: 'c-136',
      number: 136,
      contactId: 'dongwook',
      subject: '비즈니스 요금 결제가 실패했어요',
      channel: 'email',
      status: 'open',
      priority: 'medium',
      assigneeId: null,
      teamId: 'support',
      tags: ['결제'],
      unread: 1,
      messages: [
        reply(YUNA, at(5, 3), '카드사에서 한도 초과로 거절했어요. 한도를 확인하신 뒤 다시 시도해 주세요.'),
        from('dongwook', at(0, 9, 12), '결제 화면에 아직도 지난번 실패 내역이 떠 있어요. 다시 결제해도 괜찮을까요?'),
      ],
      draft: '네, 다시 결제하셔도 두 번 빠져나가지 않아요. 화면의 실패 내역은 기록으로만 남아 있는 거예요. 새로 결제하시면 바로 ‘완료’로 바뀌어요.',
      suggestedTags: ['카드'],
    },
    {
      id: 'c-133',
      number: 133,
      contactId: 'jisoo',
      subject: '개인정보 처리 기준 문서가 필요해요',
      channel: 'email',
      status: 'snoozed',
      priority: 'high',
      assigneeId: DOYUN,
      teamId: 'dev',
      tags: ['보안'],
      unread: 0,
      messages: [
        from('jisoo', at(6, 4), '병원에서 쓰려면 개인정보 처리 기준 문서와 서버 구성도가 필요해요.'),
        reply(DOYUN, at(6, 1), '기술 개요와 구성도를 준비해서 보내 드릴게요. 검토에 사흘 정도 걸려요.'),
      ],
      draft: '기다려 주셔서 감사해요. 요청하신 기술 개요와 서버 구성도를 첨부해 드려요. 병원 심사 양식이 따로 있으면 보내 주세요. 저희가 채워 드릴게요.',
      suggestedTags: ['문서 요청'],
    },
    {
      id: 'c-131',
      number: 131,
      contactId: 'woojin',
      subject: '웹훅 서명 검증이 실패해요',
      channel: 'chat',
      status: 'resolved',
      priority: 'high',
      assigneeId: DOYUN,
      teamId: 'dev',
      tags: ['API', '웹훅'],
      unread: 0,
      messages: [
        from('woojin', at(7, 6), '문서대로 했는데 웹훅 서명이 맞지 않는다고 나와요.'),
        reply(DOYUN, at(7, 5), '본문을 JSON으로 바꾸기 전의 원문으로 서명을 계산해 주세요. 줄바꿈 하나만 달라도 값이 달라져요.'),
        from('woojin', at(7, 2), '원문으로 바꾸니 바로 됐어요. 감사합니다!'),
      ],
      draft: '잘 해결되어 다행이에요. 문서에도 ‘원문으로 계산하기’ 예시를 더해 둘게요.',
      suggestedTags: ['문서 개선'],
    },
    {
      id: 'c-118',
      number: 118,
      contactId: 'taemin',
      subject: '팀원 초대 메일이 안 와요',
      channel: 'email',
      status: 'resolved',
      priority: 'medium',
      assigneeId: YUNA,
      teamId: 'tier1',
      tags: ['온보딩'],
      unread: 0,
      messages: [
        from('taemin', at(19, 4), '팀원 두 명에게 초대 메일이 오지 않았대요.'),
        reply(YUNA, at(19, 2), '메일 주소에 오타가 있었어요. 고쳐서 다시 보냈습니다.'),
        from('taemin', at(19, 1), '방금 받았대요. 고맙습니다.'),
      ],
      draft: '확인해 주셔서 감사해요. 다른 팀원도 초대하실 때 여러 주소를 한 번에 붙여 넣으셔도 돼요.',
      suggestedTags: ['초대'],
    },
  ];
}

/** 종 모양 알림 — id가 대화 id라 누르면 그 대화를 연다 */
export function demoNotices(now: number): Notice[] {
  const actor = (id: string) => {
    const agent = AGENTS.find((item) => item.id === id);
    return agent && { name: agent.name, initials: agent.initials };
  };
  return [
    { id: 'c-148', kind: 'mention', actor: actor(DOYUN), text: '님이 메모에서 나를 불렀어요', target: '#148 사내 로그인(SSO) 연결 뒤 오류가 나요', quote: '인증서 만료일이 어제였어요.', at: now - 4.5 * HOUR, read: false },
    { id: 'c-139', kind: 'assign', text: '긴급 대응 팀에 새 대화가 들어왔어요', target: '#139 채팅 버튼이 결제 버튼을 가려요', at: now - 7 * HOUR, read: false },
    { id: 'c-141', kind: 'assign', actor: actor(YUNA), text: '님이 대화를 나에게 배정했어요', target: '#141 청구서에 예전 주소가 나와요', at: now - 50 * HOUR, read: true },
  ];
}

/* ---- 순수 함수 ----------------------------------------------------------- */

const publicMessages = (item: Conversation) => item.messages.filter((message) => message.kind === 'customer' || message.kind === 'reply');

/** 마지막 공개 글 — 목록 미리보기(내가 · 동료가 보낸 글이면 답장 표시) */
export function lastMessage(item: Conversation): TicketMessage | undefined {
  const list = publicMessages(item);
  return list[list.length - 1];
}

export function lastActivity(item: Conversation): number {
  return lastMessage(item)?.at ?? 0;
}

/** 열린 대화만 센다 — 왼쪽 보기의 숫자 */
export function countOpen(list: Conversation[], view: InboxView): number {
  return list.filter((item) => item.status === 'open' && view.match(item)).length;
}

export function matchesQuery(item: Conversation, query: string): boolean {
  const text = query.trim().replace(/^#/, '').toLowerCase();
  if (!text) return true;
  const contact = CONTACT_MAP.get(item.contactId);
  return [String(item.number), item.subject, contact?.name ?? '', contact?.email ?? '', ...item.tags, ...publicMessages(item).map((message) => message.text)].some((value) =>
    value.toLowerCase().includes(text),
  );
}

export function sortConversations(list: Conversation[], sort: SortId): Conversation[] {
  return [...list].sort((a, b) => {
    if (sort === 'priority' && a.priority !== b.priority) return PRIORITY_LEVEL[b.priority] - PRIORITY_LEVEL[a.priority];
    return sort === 'oldest' ? lastActivity(a) - lastActivity(b) : lastActivity(b) - lastActivity(a);
  });
}

/** 처음 온 글 · 첫 답장 · 마지막 답장 시각 — 정보 칸 */
export function timings(item: Conversation): { started?: number; firstReply?: number; lastReply?: number } {
  const replies = item.messages.filter((message) => message.kind === 'reply');
  return { started: item.messages[0]?.at, firstReply: replies[0]?.at, lastReply: replies[replies.length - 1]?.at };
}

/** AI 도우미의 요약 — 대화에서 바로 만든다 */
export function summarize(item: Conversation, agentName: (id: string) => string): string {
  const contact = CONTACT_MAP.get(item.contactId);
  const list = publicMessages(item);
  const asked = list.filter((message) => message.kind === 'customer');
  const last = list[list.length - 1];
  const reply = [...list].reverse().find((message) => message.kind === 'reply');
  return [
    `**${contact?.name}** 님의 문의예요. 주제는 “${item.subject}”입니다.`,
    [
      `- **요청**: ${asked[0]?.text ?? '아직 고객 글이 없어요.'}`,
      reply ? `- **지금까지 안내**: ${reply.text}` : '- **지금까지 안내**: 아직 답장하지 않았어요.',
      `- **남은 일**: ${item.status === 'resolved' ? '해결된 대화예요.' : last?.kind === 'customer' ? `고객의 마지막 글에 답해야 해요 — “${last.text}”` : '고객의 답을 기다리고 있어요.'}`,
      `- **담당**: ${item.assigneeId ? agentName(item.assigneeId) : '미배정'}`,
    ].join('\n'),
  ].join('\n\n');
}

export function nextSteps(item: Conversation): string {
  const steps = [
    !item.assigneeId && '담당자를 정해 주세요. 지금은 미배정이에요.',
    lastMessage(item)?.kind === 'customer' && item.status === 'open' && '고객의 마지막 글에 답장해 주세요. 아래 질문 예시의 초안을 쓰면 빨라요.',
    item.suggestedTags.some((tag) => !item.tags.includes(tag)) && `태그를 더하면 찾기 쉬워요: ${item.suggestedTags.filter((tag) => !item.tags.includes(tag)).join(', ')}`,
    item.status === 'open' && '답장한 뒤 고객이 확인하면 상태를 해결로 바꿔 주세요.',
  ].filter(Boolean);
  return steps.length ? steps.map((step, index) => `${index + 1}. ${step}`).join('\n') : '더 할 일이 없어요. 해결된 대화예요.';
}
