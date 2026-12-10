/*
 * 파일 드라이브(NW-L-DRIVE) 예제 데이터 — 사람, 파일과 폴더, 미리보기 내용, 활동 기록. 모두 지어낸 것이다.
 */
import { fileKindOf, type FileKind } from '../shared/files';
import type { SocialArtName } from '../modules/social-art';
import type { ArtKind } from './video-editor-model';
import { ME, MY_DRIVE, NO_LINK, SHARED_DRIVE, type DriveEntry, type DriveLink, type DriveLog, type DriveShare, type DriveState } from './drive-model';

const KB = 1024;
const MB = 1024 * KB;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** 저장 공간 — 예제 파일이 대부분을 채워 "거의 참"과 "모자람"을 볼 수 있다 */
export const QUOTA = 1024 * MB;
/** 파일 하나의 크기 상한 */
export const MAX_UPLOAD = 200 * MB;

/* ---- 사람 ------------------------------------------------------------------- */

export interface DrivePerson {
  id: string;
  name: string;
  email: string;
}

export const PEOPLE: readonly DrivePerson[] = [
  { id: ME, name: '한지우', email: 'jiwoo@example.com' },
  { id: 'seojun', name: '이서준', email: 'seojun@example.com' },
  { id: 'minseo', name: '박민서', email: 'minseo@example.com' },
  { id: 'doyun', name: '최도윤', email: 'doyun@example.com' },
  { id: 'haeun', name: '정하은', email: 'haeun@example.com' },
  { id: 'yujin', name: '오유진', email: 'yujin@example.com' },
];

/** 주소록에 없는 사람(이메일로 초대)은 이메일이 곧 id다 */
export const personOf = (id: string): DrivePerson => PEOPLE.find((person) => person.id === id) ?? { id, name: id.split('@')[0], email: id };
export const personLabel = (id: string): string => (id === ME ? '나' : personOf(id).name);

/* ---- 미리보기 내용 -------------------------------------------------------------- */

export type DriveContent =
  | { type: 'doc'; title: string; meta?: string; blocks: readonly (string | { heading: string } | { list: readonly string[] })[] }
  | { type: 'sheet'; rows: readonly (readonly (string | number)[])[]; total?: boolean }
  | { type: 'text'; text: string }
  | { type: 'image'; art: SocialArtName }
  | { type: 'video'; art: ArtKind; seconds: number }
  | { type: 'design'; frames: readonly ('phone' | 'wide' | 'card')[] }
  | { type: 'archive'; files: readonly (readonly [name: string, size: number])[] };

export const CONTENT: Record<string, DriveContent> = {
  plan: {
    type: 'doc',
    title: '2027년 사업 계획서',
    meta: '기획팀 · 초안 3',
    blocks: [
      '내년에는 새 기능을 늘리기보다 이미 쓰고 있는 팀이 더 자주, 더 오래 쓰게 만드는 데 집중합니다. 이 문서는 그 방향과 분기별 목표를 정리한 것입니다.',
      { heading: '올해 돌아보기' },
      '가입 팀은 1.6배로 늘었지만 첫 달에 떠나는 팀의 비율은 그대로였습니다. 떠난 팀의 절반은 자료를 옮기는 단계에서 멈췄습니다.',
      { heading: '내년 목표' },
      { list: ['첫 주 안에 자료를 옮긴 팀의 비율 60%', '매주 세 번 이상 쓰는 팀 2배', '문의 첫 답변까지 평균 2시간'] },
      { heading: '분기별 계획' },
      '1분기에는 가져오기 도구와 첫 화면 안내를 고치고, 2분기에는 함께 쓰는 기능(댓글, 권한, 알림)을 다듬습니다. 하반기 계획은 상반기 결과를 보고 다시 정합니다.',
    ],
  },
  terms: {
    type: 'doc',
    title: '서비스 이용약관',
    meta: '2026년 10월 개정안',
    blocks: [
      { heading: '제1조 (목적)' },
      '이 약관은 회사가 제공하는 서비스를 이용할 때 회사와 회원의 권리와 의무, 책임 사항을 정하는 것을 목적으로 합니다.',
      { heading: '제2조 (용어)' },
      { list: ['“서비스”란 회사가 제공하는 모든 온라인 기능을 말합니다.', '“회원”이란 이 약관에 동의하고 계정을 만든 사람을 말합니다.'] },
      { heading: '제3조 (약관의 변경)' },
      '회사는 약관을 바꿀 때 적용일 7일 전까지 서비스 안에서 알립니다. 회원에게 불리한 변경은 30일 전까지 알립니다.',
    ],
  },
  checklist: {
    type: 'doc',
    title: '출시 체크리스트',
    meta: '제품팀',
    blocks: [
      { heading: '출시 전' },
      { list: ['결제 흐름을 실제 카드로 한 번씩 확인', '약관 · 개인정보 처리방침 링크', '오류 화면 문구 검토', '되돌리는 방법과 담당자 정하기'] },
      { heading: '출시 당일' },
      { list: ['오전 10시 — 1% 열기', '오전 11시 — 지표 확인 후 20%', '오후 2시 — 전체 공개', '오후 5시 — 첫날 정리 회의'] },
    ],
  },
  palette: {
    type: 'doc',
    title: '컬러 팔레트',
    meta: '브랜드 가이드 · 2장',
    blocks: [
      '화면은 흰색과 검은색 사이의 회색으로 만들고, 색은 뜻이 있을 때만 씁니다.',
      { heading: '쓰임' },
      { list: ['바탕은 가장 밝은 단계', '본문 글자는 가장 어두운 단계', '선과 나눔은 중간 단계'] },
    ],
  },
  type: {
    type: 'doc',
    title: '타이포그래피 가이드',
    meta: '브랜드 가이드 · 3장',
    blocks: [
      { heading: '크기' },
      { list: ['제목 24 · 30 · 36', '본문 14 · 16', '캡션 12'] },
      { heading: '줄 간격' },
      '본문은 글자 크기의 1.6배, 제목은 1.3배로 둡니다. 한 줄은 40자를 넘기지 않습니다.',
    ],
  },
  contract: {
    type: 'doc',
    title: '업무 협약서',
    meta: '서명본 스캔',
    blocks: [
      '두 회사는 공동 교육 과정을 만들고 운영하기 위해 다음과 같이 협약합니다.',
      { heading: '역할' },
      { list: ['갑: 교육 내용 작성과 강사 섭외', '을: 수강생 모집과 장소 제공'] },
      { heading: '기간' },
      '협약 기간은 서명한 날부터 1년이며, 끝나기 한 달 전까지 별도 의견이 없으면 1년 연장합니다.',
    ],
  },
  brief: {
    type: 'doc',
    title: '봄 캠페인 브리프',
    meta: '마케팅팀 · 박민서',
    blocks: [
      { heading: '한 줄' },
      '“정리는 우리가 할게요” — 흩어진 자료 때문에 지친 팀에게 말을 겁니다.',
      { heading: '대상' },
      '자료를 메신저와 개인 폴더에 나눠 둔 5~30명 규모의 팀.',
      { heading: '만들 것' },
      { list: ['15초 영상 2편', '배너 6종', '랜딩 페이지 1장'] },
    ],
  },
  interview: {
    type: 'doc',
    title: '사용자 인터뷰 정리',
    meta: '리서치 · 8명',
    blocks: [
      '파일을 못 찾을 때 가장 먼저 하는 일은 검색이 아니라 동료에게 묻는 것이었습니다. 여덟 명 가운데 여섯 명이 그렇게 답했습니다.',
      { heading: '자주 나온 말' },
      { list: ['“최신 파일이 어느 것인지 모르겠어요.”', '“링크를 받았는데 권한이 없대요.”', '“지웠다가 되살린 적이 여러 번이에요.”'] },
    ],
  },
  budget: {
    type: 'sheet',
    total: true,
    rows: [
      ['항목', '1분기', '2분기', '3분기', '4분기'],
      ['인건비', 82000, 84500, 86000, 88000],
      ['서버', 12400, 13100, 14800, 15200],
      ['마케팅', 18000, 24000, 16000, 21000],
      ['교육', 3200, 2400, 3600, 2800],
      ['사무실', 9600, 9600, 9600, 9900],
      ['합계', 125200, 133600, 130000, 136900],
    ],
  },
  survey: {
    type: 'sheet',
    rows: [
      ['문항', '만족', '보통', '불만'],
      ['찾기 쉬움', 41, 38, 21],
      ['공유하기', 63, 24, 13],
      ['속도', 72, 19, 9],
      ['모바일', 35, 33, 32],
    ],
  },
  schedule: {
    type: 'sheet',
    rows: [
      ['작업', '담당', '시작', '마감'],
      ['스토리보드', '박민서', '12.14', '12.18'],
      ['촬영', '정하은', '12.21', '12.23'],
      ['편집', '이서준', '12.28', '1.6'],
      ['검수', '한지우', '1.7', '1.8'],
    ],
  },
  minutes: {
    type: 'text',
    text: [
      '# 12월 제품 회의',
      '',
      '- 참석: 한지우, 이서준, 박민서, 최도윤',
      '- 장소: 3층 회의실',
      '',
      '## 정한 것',
      '1. 가져오기 도구는 1월 둘째 주에 연다',
      '2. 권한 화면은 문구부터 고친다',
      '3. 다음 회의 전까지 인터뷰 세 건 더',
      '',
      '## 남은 것',
      '- 저장 공간 요금제를 나눌지 (최도윤)',
      '- 휴지통 보관 기간 (이서준)',
    ].join('\n'),
  },
  readme: {
    type: 'text',
    text: ['이 폴더는 2025년에 끝난 프로젝트를 모아 둔 곳입니다.', '', '고칠 일이 있으면 사본을 만들어 쓰세요.', '3년이 지난 자료는 해마다 1월에 정리합니다.'].join('\n'),
  },
  logo: { type: 'image', art: 'rings' },
  logoWide: { type: 'image', art: 'type' },
  workshop: { type: 'image', art: 'sunset' },
  office: { type: 'image', art: 'grid' },
  poster: { type: 'image', art: 'arch' },
  night: { type: 'image', art: 'night' },
  pattern: { type: 'image', art: 'dots' },
  rain: { type: 'image', art: 'rain' },
  shoot: { type: 'video', art: 'mountain', seconds: 74 },
  teaser: { type: 'video', art: 'ocean', seconds: 15 },
  oldCut: { type: 'video', art: 'road', seconds: 128 },
  landing: { type: 'design', frames: ['wide', 'phone', 'phone'] },
  onboarding: { type: 'design', frames: ['phone', 'phone', 'phone'] },
  banner: { type: 'design', frames: ['card', 'wide', 'card'] },
  icons: {
    type: 'archive',
    files: [
      ['아이콘/화살표.svg', 2 * KB],
      ['아이콘/폴더.svg', 3 * KB],
      ['아이콘/별.svg', 2 * KB],
      ['아이콘/원본.ai', 5.8 * MB],
      ['읽어 주세요.txt', 1 * KB],
    ],
  },
};

/** 예제 내용이 없는 파일(올린 파일 · 확장자를 바꾼 파일)은 종류만으로 그린다 */
export function contentOf(entry: DriveEntry): DriveContent | null {
  if (entry.text !== undefined) return { type: 'text', text: entry.text };
  return (entry.content && CONTENT[entry.content]) || null;
}

/* ---- 파일 · 폴더 ---------------------------------------------------------------- */

interface Seed {
  owner?: string;
  starred?: boolean;
  trashedAgo?: number;
  shares?: readonly DriveShare[];
  link?: DriveLink;
  /** CONTENT 열쇠 — 없으면 id */
  content?: string;
}

const share = (person: string, role: DriveShare['role']): DriveShare => ({ person, role });

/** [id, 이름, 폴더, 크기, 고친 지(ms), 나머지] — 확장자가 없고 크기가 0이면 폴더 */
const ROWS: readonly (readonly [string, string, string, number, number, Seed?])[] = [
  ['design', '디자인', MY_DRIVE, 0, 2 * HOUR, { starred: true, shares: [share('seojun', 'editor'), share('minseo', 'commenter')] }],
  ['docs', '문서', MY_DRIVE, 0, 1 * DAY, { shares: [share('doyun', 'viewer')] }],
  ['photos', '사진 · 영상', MY_DRIVE, 0, 6 * DAY],
  ['archive', '지난 프로젝트', MY_DRIVE, 0, 40 * DAY],
  ['inbox', '받은 자료', MY_DRIVE, 0, 15 * DAY],
  ['budget', '2027_예산안.xlsx', MY_DRIVE, 248 * KB, 35 * MINUTE, { starred: true, shares: [share('doyun', 'editor')] }],
  ['checklist', '출시_체크리스트.pdf', MY_DRIVE, 1.2 * MB, 3 * DAY, { link: { scope: 'team', role: 'viewer' } }],
  ['logo', '팀_로고.png', MY_DRIVE, 532 * KB, 12 * DAY],
  ['interview', '사용자_인터뷰_정리.docx', MY_DRIVE, 386 * KB, 5 * DAY, { shares: [share('haeun', 'editor'), share('minseo', 'viewer')] }],

  ['brand', '브랜드 가이드', 'design', 0, 4 * DAY],
  ['landing', '랜딩_시안_v3.fig', 'design', 18.4 * MB, 2 * HOUR],
  ['onboarding', '온보딩_플로우.fig', 'design', 9.8 * MB, 1 * DAY + 3 * HOUR],
  ['icons', '아이콘_세트.zip', 'design', 6.1 * MB, 9 * DAY],
  ['poster', '행사_포스터.png', 'design', 7.4 * MB, 20 * DAY],
  ['logo-wide', '로고_가로형.svg', 'brand', 24 * KB, 4 * DAY, { content: 'logoWide', starred: true }],
  ['pattern', '배경_무늬.svg', 'brand', 41 * KB, 4 * DAY],
  ['palette', '컬러_팔레트.pdf', 'brand', 890 * KB, 21 * DAY],
  ['type', '타이포그래피_가이드.pdf', 'brand', 2.3 * MB, 33 * DAY],

  ['contracts', '계약', 'docs', 0, 17 * DAY],
  ['plan', '2027_사업계획서.docx', 'docs', 2.4 * MB, 1 * DAY, { starred: true, shares: [share('yujin', 'commenter')] }],
  ['minutes', '12월_회의록.md', 'docs', 18 * KB, 5 * HOUR],
  ['terms', '서비스_이용약관.docx', 'docs', 164 * KB, 64 * DAY],
  ['survey', '만족도_조사_결과.csv', 'docs', 12 * KB, 26 * DAY],
  ['contract', '업무_협약서_스캔.pdf', 'contracts', 4.7 * MB, 17 * DAY],

  ['workshop', '워크숍_바다.jpg', 'photos', 4.2 * MB, 6 * DAY],
  ['office', '사무실_창가.jpg', 'photos', 3.1 * MB, 6 * DAY],
  ['rain', '비_오는_날.jpg', 'photos', 2.8 * MB, 8 * DAY],
  ['shoot', '제품_촬영_원본.mov', 'photos', 412 * MB, 8 * DAY],

  ['old-cut', '2025_소개_영상.mp4', 'archive', 236 * MB, 310 * DAY, { content: 'oldCut' }],
  ['readme', '읽어 주세요.txt', 'archive', 2 * KB, 340 * DAY],

  ['campaign', '봄 캠페인', SHARED_DRIVE, 0, 7 * HOUR, { owner: 'minseo', shares: [share(ME, 'editor'), share('seojun', 'editor'), share('haeun', 'viewer')] }],
  ['brief', '캠페인_브리프.pdf', 'campaign', 1.8 * MB, 2 * DAY, { owner: 'minseo' }],
  ['schedule', '제작_일정.xlsx', 'campaign', 54 * KB, 7 * HOUR, { owner: 'minseo' }],
  ['teaser', '예고편_15초.mp4', 'campaign', 38 * MB, 3 * DAY, { owner: 'haeun' }],
  ['banner', '배너_시안.fig', 'campaign', 12.6 * MB, 1 * DAY, { owner: 'seojun' }],
  ['people', '인사 안내', SHARED_DRIVE, 0, 30 * DAY, { owner: 'yujin', shares: [share(ME, 'viewer')] }],
  ['leave', '휴가_규정.pdf', 'people', 640 * KB, 30 * DAY, { owner: 'yujin' }],
  ['night', '사옥_야경.jpg', SHARED_DRIVE, 5.2 * MB, 11 * DAY, { owner: 'haeun', shares: [share(ME, 'viewer')] }],

  ['trash-video', '촬영_테스트_01.mov', 'photos', 198 * MB, 22 * DAY, { trashedAgo: 2 * DAY, content: 'shoot' }],
  ['trash-poster', '포스터_초안.png', 'design', 6.2 * MB, 28 * DAY, { trashedAgo: 4 * DAY, content: 'poster' }],
  ['trash-folder', '임시 자료', MY_DRIVE, 0, 50 * DAY, { trashedAgo: 9 * DAY }],
  ['trash-note', '메모_조각.txt', 'trash-folder', 4 * KB, 50 * DAY, { content: 'readme' }],
];

const LOG: readonly (readonly [entry: string, who: string, ago: number, text: string])[] = [
  ['budget', ME, 35 * MINUTE, '내용을 고쳤어요'],
  ['budget', 'doyun', 5 * HOUR, '3분기 마케팅 비용에 댓글을 남겼어요'],
  ['landing', 'seojun', 2 * HOUR, '내용을 고쳤어요'],
  ['minutes', ME, 5 * HOUR, '내용을 고쳤어요'],
  ['schedule', 'minseo', 7 * HOUR, '마감 날짜를 바꿨어요'],
  ['plan', 'yujin', 20 * HOUR, '댓글 두 개를 남겼어요'],
  ['plan', ME, 1 * DAY, '오유진 님을 초대했어요 · 댓글'],
  ['banner', 'seojun', 1 * DAY, '파일을 올렸어요'],
  ['checklist', ME, 3 * DAY, '링크 공개 범위를 ‘우리 회사 누구나 · 보기’로 바꿨어요'],
  ['interview', 'haeun', 5 * DAY, '내용을 고쳤어요'],
  ['interview', ME, 6 * DAY, '박민서 님을 초대했어요 · 보기'],
  ['design', ME, 30 * DAY, '이서준 님을 초대했어요 · 편집'],
];

/** 처음 상태 */
export function seedDrive(now: number): DriveState {
  const entries = ROWS.map(([id, name, parent, size, ago, seed = {}]): DriveEntry => {
    const kind: FileKind = size === 0 ? 'folder' : fileKindOf(name);
    return {
      id,
      name,
      kind,
      parent,
      size: Math.round(size),
      modified: now - ago,
      created: now - ago - 9 * DAY,
      owner: seed.owner ?? ME,
      starred: seed.starred ?? false,
      trashed: seed.trashedAgo === undefined ? null : now - seed.trashedAgo,
      shares: seed.shares ?? [],
      link: seed.link ?? NO_LINK,
      content: kind === 'folder' ? undefined : (seed.content ?? id),
    };
  });
  const edits = LOG.map(([entry, who, ago, text], index): DriveLog => ({ id: `seed-${index}`, entry, who, at: now - ago, text }));
  const births = entries.map(
    (entry): DriveLog => ({
      id: `seed-new-${entry.id}`,
      entry: entry.id,
      who: entry.owner,
      at: entry.created,
      text: entry.kind === 'folder' ? '폴더를 만들었어요' : '파일을 올렸어요',
    }),
  );
  return { entries, log: [...edits, ...births].sort((a, b) => b.at - a.at) };
}

/** 최근 연 파일(파일 id → 시각) */
export const seedOpened = (now: number): Record<string, number> => ({
  budget: now - 32 * MINUTE,
  landing: now - 3 * HOUR,
  minutes: now - 5 * HOUR,
  schedule: now - 1 * DAY,
  plan: now - 1 * DAY - 2 * HOUR,
  workshop: now - 6 * DAY,
  teaser: now - 7 * DAY,
});
