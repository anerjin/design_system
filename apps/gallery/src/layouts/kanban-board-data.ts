/** 프로젝트 보드(NW-L-KANBAN-BOARD) 샘플 데이터. 바꾼 내용은 예제가 마운트된 동안만 유지된다. */
import type { BadgeCategory, Color } from '@neowave/core';

export type KanbanStatus = 'todo' | 'doing' | 'review' | 'done';
export type KanbanPriority = 'urgent' | 'high' | 'medium' | 'low';

export interface KanbanMember {
  id: string;
  name: string;
  initials: string;
  role: string;
  color: Color;
}

export interface KanbanLabel {
  id: string;
  name: string;
  /** 버그처럼 상태(문제)를 뜻하는 라벨은 상태색 */
  color?: Color;
  /** 나머지 라벨은 일의 갈래(종류) — 분류색 번호. 화면 어디서나 같은 색 */
  category?: BadgeCategory;
}

export interface KanbanColumn {
  id: KanbanStatus;
  title: string;
  /** WIP 한도. 없으면 제한 없음 */
  limit?: number;
  empty: string;
}

export interface KanbanCheckItem {
  id: string;
  text: string;
  done: boolean;
}

export interface KanbanComment {
  id: string;
  author: string;
  text: string;
  time: string;
}

export interface KanbanTask {
  id: string;
  key: string;
  title: string;
  status: KanbanStatus;
  assignee: string | null;
  labels: string[];
  /** YYYY-MM-DD */
  due: string | null;
  priority: KanbanPriority;
  description: string;
  checklist: KanbanCheckItem[];
  comments: KanbanComment[];
}

/** 샘플의 기준 날짜(오늘). 마감 표시가 실행 날짜에 따라 바뀌지 않게 고정한다. */
export const BOARD_TODAY = '2026-12-04';
export const ME = 'doyun';

export const PROJECT = {
  name: '모바일 앱 리뉴얼',
  key: 'NW',
  sprint: '스프린트 14',
  period: '12월 1일 – 12월 12일',
  sprintEnd: '2026-12-12',
};

export const MEMBERS: KanbanMember[] = [
  { id: 'doyun', name: '김도윤', initials: '도윤', role: '프로덕트 매니저', color: 'primary' },
  { id: 'seoyeon', name: '이서연', initials: '서연', role: '프로덕트 디자이너', color: 'neutral' },
  { id: 'jihoon', name: '박지훈', initials: '지훈', role: '프론트엔드 개발', color: 'accent' },
  { id: 'subin', name: '최수빈', initials: '수빈', role: '백엔드 개발', color: 'secondary' },
  { id: 'haeun', name: '정하은', initials: '하은', role: 'QA 엔지니어', color: 'neutral' },
];

export const LABELS: KanbanLabel[] = [
  { id: 'design', name: '디자인', category: 2 },
  { id: 'frontend', name: '프론트엔드', category: 1 },
  { id: 'backend', name: '백엔드', category: 3 },
  { id: 'bug', name: '버그', color: 'error' },
  { id: 'research', name: '리서치', category: 5 },
  { id: 'qa', name: 'QA', category: 6 },
];

export const COLUMNS: KanbanColumn[] = [
  { id: 'todo', title: '할 일', empty: '새 카드를 추가하거나 여기로 끌어 놓으세요.' },
  { id: 'doing', title: '진행 중', limit: 4, empty: '진행 중인 작업이 없어요.' },
  { id: 'review', title: '검토', limit: 2, empty: '검토를 기다리는 작업이 없어요.' },
  { id: 'done', title: '완료', empty: '완료한 작업이 여기에 모여요.' },
];

export const PRIORITIES: { value: KanbanPriority; label: string }[] = [
  { value: 'urgent', label: '긴급' },
  { value: 'high', label: '높음' },
  { value: 'medium', label: '보통' },
  { value: 'low', label: '낮음' },
];

let seq = 0;
const check = (text: string, done = false): KanbanCheckItem => ({ id: `chk-${++seq}`, text, done });
const comment = (author: string, text: string, time: string): KanbanComment => ({
  id: `cmt-${++seq}`,
  author,
  text,
  time,
});

export const INITIAL_TASKS: KanbanTask[] = [
  {
    id: 't151',
    key: 'NW-151',
    title: '결제 실패 시 재시도 안내 문구 정리',
    status: 'todo',
    assignee: 'seoyeon',
    labels: ['design'],
    due: '2026-12-10',
    priority: 'medium',
    description:
      '결제가 실패했을 때 다음에 할 일을 바로 알 수 있도록 오류 유형별 안내 문구와 버튼 구성을 정리합니다. 카드 한도 초과, 네트워크 오류, 본인 인증 취소 세 가지를 먼저 다룹니다.',
    checklist: [check('오류 유형 목록 정리', true), check('안내 문구 초안 작성'), check('CS팀 검토 요청')],
    comments: [
      comment('subin', 'PG사 오류 코드 매핑표 공유드렸어요. 인증 취소는 코드가 두 개라 함께 봐 주세요.', '어제'),
      comment('seoyeon', '확인했어요. 두 코드는 같은 문구로 묶을게요.', '3시간 전'),
    ],
  },
  {
    id: 't155',
    key: 'NW-155',
    title: '주문 내역 API 페이지네이션 추가',
    status: 'todo',
    assignee: 'subin',
    labels: ['backend'],
    due: '2026-12-11',
    priority: 'high',
    description:
      '주문이 많은 사용자는 주문 내역 응답이 2초를 넘습니다. 커서 기반 페이지네이션으로 바꾸고 한 번에 20건씩 내려 줍니다.',
    checklist: [check('커서 스펙 합의'), check('쿼리 인덱스 추가'), check('앱 무한 스크롤 연동')],
    comments: [comment('jihoon', '앱은 nextCursor 필드만 있으면 바로 붙일 수 있어요.', '2일 전')],
  },
  {
    id: 't153',
    key: 'NW-153',
    title: '다크 모드 차트 명도 대비 점검',
    status: 'todo',
    assignee: 'haeun',
    labels: ['design', 'qa'],
    due: '2026-12-09',
    priority: 'low',
    description:
      '다크 모드에서 차트 보조선과 범례 글자가 배경과 잘 구분되지 않는다는 제보가 있었습니다. 주요 화면 여섯 곳의 명도 대비를 측정하고 개선안을 공유합니다.',
    checklist: [check('측정할 화면 목록 작성', true), check('명도 대비 측정'), check('개선안 공유')],
    comments: [],
  },
  {
    id: 't157',
    key: 'NW-157',
    title: '푸시 알림 동의 화면 사용자 리서치',
    status: 'todo',
    assignee: 'doyun',
    labels: ['research'],
    due: '2026-12-15',
    priority: 'medium',
    description:
      '첫 실행에서 알림 동의율이 38%에 머물러 있습니다. 동의를 묻는 시점과 문구에 따라 반응이 어떻게 달라지는지 인터뷰로 확인합니다.',
    checklist: [check('인터뷰 대상 모집', true), check('질문지 작성', true), check('인터뷰 5회 진행')],
    comments: [comment('seoyeon', '시안 두 가지 준비해 둘게요. 번갈아 보여 드리면 좋을 것 같아요.', '1시간 전')],
  },
  {
    id: 't158',
    key: 'NW-158',
    title: '앱 리뷰 답변 템플릿 정리',
    status: 'todo',
    assignee: null,
    labels: ['research'],
    due: null,
    priority: 'low',
    description: '스토어 리뷰에 자주 나오는 질문 열 가지를 골라 답변 템플릿을 만듭니다. 담당자를 정해 주세요.',
    checklist: [],
    comments: [],
  },
  {
    id: 't138',
    key: 'NW-138',
    title: '홈 화면 카드 레이아웃 리팩터링',
    status: 'doing',
    assignee: 'jihoon',
    labels: ['frontend'],
    due: '2026-12-05',
    priority: 'high',
    description:
      '홈 화면 카드가 화면 폭마다 다른 컴포넌트로 나뉘어 있어 수정할 때마다 세 곳을 고쳐야 합니다. 하나의 카드 컴포넌트와 컨테이너 쿼리로 합칩니다.',
    checklist: [
      check('기존 카드 세 종류 비교', true),
      check('공통 카드 컴포넌트 작성', true),
      check('컨테이너 쿼리로 반응형 처리', true),
      check('스냅숏 테스트 갱신'),
      check('QA 요청'),
    ],
    comments: [
      comment('seoyeon', '390px에서 썸네일 비율은 4:3으로 맞춰 주세요.', '어제'),
      comment('jihoon', '반영했어요. 스냅숏만 갱신하면 검토로 넘길게요.', '2시간 전'),
      comment('haeun', '넘어오면 안드로이드 작은 화면부터 볼게요.', '40분 전'),
    ],
  },
  {
    id: 't141',
    key: 'NW-141',
    title: '로그인 세션 만료 처리 개선',
    status: 'doing',
    assignee: 'subin',
    labels: ['backend', 'bug'],
    due: '2026-12-03',
    priority: 'urgent',
    description:
      '토큰이 만료된 상태로 결제 화면에 들어가면 빈 화면이 보입니다. 리프레시 토큰으로 조용히 갱신하고, 실패하면 작성 중인 내용을 지키며 로그인으로 안내합니다.',
    checklist: [
      check('재현 경로 확인', true),
      check('리프레시 토큰 갱신 로직', true),
      check('실패 시 로그인 안내'),
      check('작성 중 내용 임시 저장'),
    ],
    comments: [
      comment('doyun', '이번 스프린트 안에 꼭 막아야 하는 건이에요. 막히는 부분 있으면 바로 말해 주세요.', '어제'),
      comment('subin', '갱신 로직은 끝났고 안내 화면만 남았어요.', '1시간 전'),
    ],
  },
  {
    id: 't144',
    key: 'NW-144',
    title: '온보딩 일러스트 4종 제작',
    status: 'doing',
    assignee: 'seoyeon',
    labels: ['design'],
    due: '2026-12-08',
    priority: 'medium',
    description: '온보딩 네 단계에 들어갈 일러스트를 회색조 톤으로 만듭니다. 다크 모드용 변형도 함께 준비합니다.',
    checklist: [check('러프 스케치', true), check('라이트 버전'), check('다크 버전'), check('개발 전달')],
    comments: [comment('doyun', '두 번째 장면은 지난 리서치 인용을 넣어도 좋겠어요.', '3시간 전')],
  },
  {
    id: 't146',
    key: 'NW-146',
    title: '앱 아이콘·스플래시 화면 교체',
    status: 'doing',
    assignee: 'jihoon',
    labels: ['design', 'frontend'],
    due: '2026-12-12',
    priority: 'low',
    description: '새 브랜드 마크로 앱 아이콘과 스플래시 화면을 바꿉니다. iOS와 안드로이드 해상도별 파일을 모두 교체합니다.',
    checklist: [check('해상도별 파일 받기'), check('iOS 교체'), check('안드로이드 교체')],
    comments: [],
  },
  {
    id: 't132',
    key: 'NW-132',
    title: '장바구니 수량 변경 시 합계 금액 오류',
    status: 'review',
    assignee: 'jihoon',
    labels: ['bug', 'frontend'],
    due: '2026-12-04',
    priority: 'urgent',
    description:
      '수량을 빠르게 두 번 바꾸면 합계 금액이 이전 값으로 돌아갑니다. 요청 순서를 보장하도록 고쳤고 회귀 테스트를 추가했습니다.',
    checklist: [check('원인 파악', true), check('수정', true), check('회귀 테스트 추가', true)],
    comments: [
      comment('haeun', '재현 영상 첨부했어요. 네트워크를 느리게 하면 바로 보여요.', '2일 전'),
      comment('jihoon', '마지막 요청만 반영하도록 바꿨어요.', '어제'),
      comment('haeun', '검토 중이에요. 오늘 안에 결과 드릴게요.', '30분 전'),
      comment('doyun', '확인되면 바로 핫픽스로 내보내요.', '방금'),
    ],
  },
  {
    id: 't135',
    key: 'NW-135',
    title: '스크린 리더 라벨 접근성 점검',
    status: 'review',
    assignee: 'haeun',
    labels: ['qa'],
    due: '2026-12-07',
    priority: 'high',
    description: '주요 흐름 다섯 개를 VoiceOver와 TalkBack으로 따라가며 라벨이 없거나 어색한 요소를 찾습니다.',
    checklist: [check('가입 흐름', true), check('검색 흐름', true), check('결제 흐름', true), check('설정 흐름')],
    comments: [
      comment('haeun', '결제 화면의 수량 버튼이 “버튼”으로만 읽혀요.', '어제'),
      comment('jihoon', '라벨 추가해서 같이 올릴게요.', '5시간 전'),
    ],
  },
  {
    id: 't136',
    key: 'NW-136',
    title: '검색 결과 없음 화면 디자인',
    status: 'review',
    assignee: 'seoyeon',
    labels: ['design'],
    due: '2026-12-06',
    priority: 'medium',
    description: '검색 결과가 없을 때 추천 검색어와 최근 본 상품을 보여 주는 화면입니다.',
    checklist: [check('시안 두 가지', true), check('문구 확정', true)],
    comments: [comment('doyun', 'B안으로 가요. 추천 검색어는 세 개면 충분해요.', '어제')],
  },
  {
    id: 't121',
    key: 'NW-121',
    title: '디자인 토큰 v2 적용',
    status: 'done',
    assignee: 'jihoon',
    labels: ['design', 'frontend'],
    due: '2026-11-28',
    priority: 'medium',
    description: '색·간격·모션 토큰을 v2로 바꾸고 하드코딩된 값을 모두 토큰으로 옮겼습니다.',
    checklist: [check('색 토큰', true), check('간격 토큰', true), check('모션 토큰', true), check('하드코딩 값 정리', true)],
    comments: [
      comment('seoyeon', '다크 모드까지 깔끔하네요. 고생 많으셨어요!', '6일 전'),
      comment('doyun', '릴리스 노트에 넣어 둘게요.', '6일 전'),
    ],
  },
  {
    id: 't124',
    key: 'NW-124',
    title: '사용자 인터뷰 5건 결과 정리',
    status: 'done',
    assignee: 'doyun',
    labels: ['research'],
    due: '2026-11-29',
    priority: 'medium',
    description: '11월 인터뷰 다섯 건에서 나온 문제를 주제별로 묶고 다음 스프린트 후보로 정리했습니다.',
    checklist: [check('녹취 정리', true), check('주제별 분류', true), check('공유 세션', true)],
    comments: [comment('subin', '주문 내역 속도 이야기가 많았네요. NW-155로 이어 갈게요.', '5일 전')],
  },
  {
    id: 't127',
    key: 'NW-127',
    title: '결제 SDK 4.2 업데이트',
    status: 'done',
    assignee: 'subin',
    labels: ['backend'],
    due: '2026-12-01',
    priority: 'high',
    description: '보안 패치가 포함된 결제 SDK 4.2로 올리고 스테이징에서 결제·환불을 확인했습니다.',
    checklist: [check('스테이징 결제 확인', true), check('환불 확인', true)],
    comments: [],
  },
  {
    id: 't129',
    key: 'NW-129',
    title: '회원가입 이메일 형식 검사 오류',
    status: 'done',
    assignee: 'haeun',
    labels: ['bug', 'qa'],
    due: '2026-12-02',
    priority: 'high',
    description: '+ 기호가 들어간 이메일을 잘못된 형식으로 막던 문제입니다. 검사 규칙을 바꾸고 테스트 케이스를 추가했습니다.',
    checklist: [check('재현', true), check('검사 규칙 수정', true), check('테스트 케이스 추가', true)],
    comments: [
      comment('haeun', '가입 화면에서 + 이메일이 막혀요.', '4일 전'),
      comment('jihoon', '정규식 고쳤어요. 확인 부탁드려요.', '3일 전'),
      comment('haeun', '확인 완료. 닫을게요.', '2일 전'),
    ],
  },
];

const DAY = 24 * 60 * 60 * 1000;
const toTime = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** 오늘과의 날짜 차이(일). 마감이 지났으면 음수 */
export function daysUntil(iso: string) {
  return Math.round((toTime(iso) - toTime(BOARD_TODAY)) / DAY);
}

export function formatDate(iso: string) {
  const [, m, d] = iso.split('-').map(Number);
  return `${m}월 ${d}일`;
}

export type DueTone = 'overdue' | 'soon' | 'normal' | 'done';

/** 카드에 보이는 마감 문구와 상태 */
export function describeDue(task: Pick<KanbanTask, 'due' | 'status'>): { text: string; tone: DueTone; long: string } | null {
  if (!task.due) return null;
  const date = formatDate(task.due);
  if (task.status === 'done') return { text: date, tone: 'done', long: `${date} 마감, 완료됨` };
  const diff = daysUntil(task.due);
  if (diff < 0) return { text: `${-diff}일 지남`, tone: 'overdue', long: `${date} 마감, ${-diff}일 지남` };
  if (diff === 0) return { text: '오늘', tone: 'soon', long: `오늘(${date}) 마감` };
  if (diff === 1) return { text: '내일', tone: 'soon', long: `내일(${date}) 마감` };
  return { text: date, tone: 'normal', long: `${date} 마감` };
}

export const memberById = (id: string | null) => MEMBERS.find((member) => member.id === id) ?? null;
export const labelById = (id: string) => LABELS.find((label) => label.id === id);
export const columnById = (id: KanbanStatus) => COLUMNS.find((column) => column.id === id) ?? COLUMNS[0];
