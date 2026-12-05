// 메일 레이아웃 샘플 데이터 — owner: b5. 화면에만 쓰는 데모 데이터다(전송·저장 없음).
import type { BadgeCategory, IconName } from '@neowave/core';

export type MailFolder = 'inbox' | 'starred' | 'sent' | 'drafts' | 'archive' | 'spam' | 'trash';
export type MailLabel = 'work' | 'personal' | 'billing';

export interface MailAttachment {
  name: string;
  size: string;
  kind: 'image' | 'file';
}

export interface MailMessage {
  id: string;
  from: string;
  email: string;
  to: string;
  /** epoch ms */
  at: number;
  body: string[];
  attachments?: MailAttachment[];
}

export interface Mail {
  id: string;
  folder: Exclude<MailFolder, 'starred'>;
  subject: string;
  unread: boolean;
  starred: boolean;
  labels: MailLabel[];
  thread: MailMessage[];
}

export const FOLDERS: { id: MailFolder; label: string; icon: IconName }[] = [
  { id: 'inbox', label: '받은편지함', icon: 'mail' },
  { id: 'starred', label: '별표', icon: 'star' },
  { id: 'sent', label: '보낸편지함', icon: 'send' },
  { id: 'drafts', label: '임시보관함', icon: 'file' },
  { id: 'archive', label: '보관함', icon: 'box' },
  { id: 'spam', label: '스팸', icon: 'triangle-alert' },
  { id: 'trash', label: '휴지통', icon: 'trash-2' },
];

/** 라벨은 종류 — 분류색 번호(--nw-cat-N)는 여기 한 곳: 옆 목록 점과 읽기 화면 배지가 같은 색 */
export const LABELS: { id: MailLabel; label: string; category: BadgeCategory }[] = [
  { id: 'work', label: '업무', category: 1 },
  { id: 'personal', label: '개인', category: 4 },
  { id: 'billing', label: '청구서', category: 2 },
];

export const ME = { name: '김서준', email: 'seojun@neowave.example' };

const MIN = 60_000;
const now = Date.now();

const people = [
  ['이하윤', 'hayun@neowave.example'],
  ['정민서', 'minseo@neowave.example'],
  ['박도윤', 'doyun@studio-ondo.kr'],
  ['최지우', 'jiwoo@neowave.example'],
  ['NEOWAVE 결제', 'billing@neowave.example'],
  ['한서아', 'seoa@brightlab.co'],
  ['오태민', 'taemin@neowave.example'],
  ['GitHub', 'noreply@github.com'],
  ['윤하린', 'harin@cloudnine.io'],
  ['강유진', 'yujin@neowave.example'],
] as const;

const subjects: [string, string, MailLabel[]][] = [
  ['12월 디자인 리뷰 일정 확정', '목요일 오후 3시로 잡았습니다. 시안은 수요일까지 공유 부탁드려요.', ['work']],
  ['새 대시보드 시안 피드백', '전체적으로 좋습니다. 차트 범례 위치만 한 번 더 봐 주세요.', ['work']],
  ['[청구서] 12월 Team 요금제', '이번 달 청구 금액은 ₩198,000입니다. 12월 10일에 자동 결제됩니다.', ['billing']],
  ['주말 등산 같이 가요?', '토요일 아침 8시 북한산 어떠세요? 날씨 좋다고 하네요.', ['personal']],
  ['접근성 점검 결과 공유', '키보드 포커스 순서 문제 3건, 대비 부족 2건을 찾았습니다.', ['work']],
  ['계약서 최종본 전달드립니다', '수정 사항 반영한 최종본입니다. 확인 후 회신 부탁드립니다.', ['work']],
  ['[GitHub] PR #482 리뷰 요청', 'feat(motion): 스와이프로 닫기 추가 — 리뷰어로 지정되었습니다.', ['work']],
  ['저녁 모임 장소 변경', '성수동 쪽으로 바꿨어요. 지도 링크 보내드릴게요.', ['personal']],
  ['분기 OKR 초안', '팀별 핵심 결과 초안을 정리했습니다. 금요일까지 의견 주세요.', ['work']],
  ['배포 일정 안내 (v3.2)', '다음 주 화요일 오전 10시에 배포합니다. 동결은 월요일부터.', ['work']],
];

const files: MailAttachment[][] = [
  [{ name: '대시보드_시안_v3.png', size: '2.4 MB', kind: 'image' }],
  [{ name: '12월_청구서.pdf', size: '184 KB', kind: 'file' }],
  [
    { name: '계약서_최종.pdf', size: '1.1 MB', kind: 'file' },
    { name: '서명_페이지.png', size: '640 KB', kind: 'image' },
  ],
];

/** 받은편지함 57통 + 다른 폴더 몇 통 — 페이지 넘김(20통씩)을 보여 줄 만큼 */
export function createMails(): Mail[] {
  const mails: Mail[] = [];
  for (let i = 0; i < 57; i += 1) {
    const [from, email] = people[i % people.length];
    const [subject, first, labels] = subjects[i % subjects.length];
    const at = now - (i < 6 ? i * 47 * MIN + 9 * MIN : i * 11 * 60 * MIN);
    const replies = i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
    const thread: MailMessage[] = Array.from({ length: replies }, (_, r) => {
      const mine = r % 2 === 1;
      return {
        id: `m${i}-${r}`,
        from: mine ? ME.name : from,
        email: mine ? ME.email : email,
        to: mine ? from : ME.name,
        at: at - (replies - 1 - r) * 95 * MIN,
        body:
          r === 0
            ? [`안녕하세요, ${ME.name}님.`, first, '좋은 하루 보내세요.']
            : mine
              ? ['확인했습니다. 내일 오전 중에 정리해서 다시 회신드릴게요.']
              : ['빠른 회신 감사합니다! 그럼 그 방향으로 진행할게요.'],
        attachments: r === 0 && i % 5 === 0 ? files[(i / 5) % files.length] : undefined,
      };
    });
    mails.push({
      id: `mail-${i}`,
      folder: i === 13 || i === 29 ? 'spam' : 'inbox',
      subject: i >= subjects.length ? `${subject} (${Math.floor(i / subjects.length) + 1}차)` : subject,
      unread: i < 5 || i % 7 === 3,
      starred: i % 6 === 1,
      labels,
      thread,
    });
  }
  mails.push(
    {
      id: 'sent-1',
      folder: 'sent',
      subject: 'Re: 접근성 점검 결과 공유',
      unread: false,
      starred: false,
      labels: ['work'],
      thread: [{ id: 's1', from: ME.name, email: ME.email, to: '최지우', at: now - 300 * MIN, body: ['공유 감사합니다. 포커스 순서부터 이번 스프린트에 고칠게요.'] }],
    },
    {
      id: 'draft-1',
      folder: 'drafts',
      subject: '연말 회고 안건',
      unread: false,
      starred: false,
      labels: ['work'],
      thread: [{ id: 'd1', from: ME.name, email: ME.email, to: '팀 전체', at: now - 1500 * MIN, body: ['1. 올해 잘한 점', '2. 아쉬웠던 점', '3. 내년에 해 볼 것'] }],
    },
    {
      id: 'trash-1',
      folder: 'trash',
      subject: '광고) 연말 특가 마지막 기회',
      unread: false,
      starred: false,
      labels: [],
      thread: [{ id: 't1', from: '쇼핑 알림', email: 'promo@example.com', to: ME.name, at: now - 3000 * MIN, body: ['최대 70% 할인!'] }],
    },
  );
  return mails;
}

export function timeLabel(at: number) {
  const date = new Date(at);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' }).format(date);
  }
  return new Intl.DateTimeFormat('ko-KR', { month: 'short', day: 'numeric' }).format(date);
}

export function fullTimeLabel(at: number) {
  return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(at);
}
