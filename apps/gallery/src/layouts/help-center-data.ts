import type { IconName } from '@neowave/core';
import type { FaqCategory, FaqItem } from '../modules/FaqModule';
import { layoutPage } from '../shared/hash';

/* 도움말 센터 데모 데이터 — 분류 6개, 글 14개(구역 · 단계 · 알림), 자주 묻는 질문, 글 찾기. 메모리에만 있다. */

export type HelpBlock = string | { steps: string[] } | { note: string; tone?: 'info' | 'warning' };

export interface HelpSection {
  id: string;
  title: string;
  blocks: HelpBlock[];
}

export interface HelpCategory {
  id: string;
  label: string;
  icon: IconName;
  description: string;
  /** 문의하기의 문의 유형(ContactFormModule types) */
  contactType: string;
}

export interface HelpArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  keywords: string[];
  /** 마지막으로 고친 날(며칠 전) */
  updated: number;
  views: number;
  helpful: { yes: number; total: number };
  sections: HelpSection[];
  related: string[];
}

export const HELP_CATEGORIES: HelpCategory[] = [
  { id: 'start', label: '시작하기', icon: 'rocket', description: '가입부터 첫 프로젝트까지', contactType: 'usage' },
  { id: 'account', label: '계정 · 보안', icon: 'shield-check', description: '로그인, 비밀번호, 2단계 인증', contactType: 'account' },
  { id: 'billing', label: '결제 · 요금제', icon: 'credit-card', description: '요금제 변경, 영수증, 환불', contactType: 'billing' },
  { id: 'files', label: '파일 · 공유', icon: 'folder', description: '올리기, 공유 링크, 용량', contactType: 'usage' },
  { id: 'team', label: '팀 · 권한', icon: 'users', description: '멤버 초대, 역할, 소유자 넘기기', contactType: 'usage' },
  { id: 'trouble', label: '문제 해결', icon: 'wrench', description: '느려요, 안 열려요, 오류 코드', contactType: 'bug' },
];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'first-project',
    category: 'start',
    title: '첫 프로젝트 만들기',
    summary: '빈 프로젝트나 템플릿으로 시작하고 팀원을 불러오는 방법이에요.',
    keywords: ['시작', '프로젝트', '템플릿', '새로 만들기'],
    updated: 6,
    views: 18200,
    helpful: { yes: 812, total: 880 },
    sections: [
      {
        id: 'create',
        title: '프로젝트 만들기',
        blocks: [
          '홈 화면 왼쪽 위의 ‘새 프로젝트’를 누르면 바로 빈 프로젝트가 생겨요. 이름은 나중에 언제든 바꿀 수 있어요.',
          { steps: ['홈에서 ‘새 프로젝트’를 누릅니다.', '이름을 입력하고 공개 범위(나만 · 팀)를 고릅니다.', '‘만들기’를 누르면 프로젝트가 열립니다.'] },
        ],
      },
      {
        id: 'template',
        title: '템플릿으로 시작하기',
        blocks: [
          '회의록, 주간 계획, 제품 출시처럼 자주 쓰는 틀은 템플릿으로 준비돼 있어요. 템플릿의 내용은 복사본이라 마음껏 고쳐도 원본은 그대로예요.',
          { note: '팀에서 만든 템플릿은 ‘팀 템플릿’ 탭에 모여요. 관리자만 팀 템플릿을 추가할 수 있어요.' },
        ],
      },
      {
        id: 'invite',
        title: '팀원 불러오기',
        blocks: ['프로젝트 오른쪽 위의 ‘공유’에서 이메일을 입력하면 초대가 가요. 아직 가입하지 않은 사람도 초대 메일로 바로 들어올 수 있어요.'],
      },
      {
        id: 'next',
        title: '다음으로 해 볼 것',
        blocks: ['모바일 앱을 설치하면 어디서든 알림을 받을 수 있어요. 계정을 안전하게 지키려면 2단계 인증도 켜 두세요.'],
      },
    ],
    related: ['apps', 'invite', 'two-factor'],
  },
  {
    id: 'apps',
    category: 'start',
    title: '모바일 · 데스크톱 앱 설치하기',
    summary: '지원하는 기기와 설치, 로그인 상태 유지에 대해 알려 드려요.',
    keywords: ['앱', '설치', '모바일', '아이폰', '안드로이드', '윈도우', '맥'],
    updated: 21,
    views: 9400,
    helpful: { yes: 402, total: 455 },
    sections: [
      {
        id: 'devices',
        title: '지원하는 기기',
        blocks: ['iOS 16 이상, Android 10 이상, Windows 10 이상, macOS 13 이상에서 쓸 수 있어요. 웹은 최신 크롬 · 엣지 · 사파리 · 파이어폭스를 지원해요.'],
      },
      {
        id: 'install',
        title: '설치하기',
        blocks: [{ steps: ['기기의 앱 스토어에서 ‘NEOWAVE’를 찾습니다.', '설치한 뒤 앱을 열고 가입한 이메일로 로그인합니다.', '알림을 허용하면 멘션과 댓글을 바로 받아요.'] }],
      },
      {
        id: 'stay',
        title: '로그인 유지',
        blocks: ['앱은 30일 동안 로그인 상태를 유지해요. 공용 기기라면 설정 > 보안에서 ‘다른 기기에서 모두 로그아웃’을 눌러 주세요.'],
      },
    ],
    related: ['first-project', 'two-factor'],
  },
  {
    id: 'reset-password',
    category: 'account',
    title: '비밀번호를 잊었을 때',
    summary: '재설정 메일을 받아 새 비밀번호를 정하는 방법이에요.',
    keywords: ['비밀번호', '재설정', '로그인', '잊어버림', '찾기'],
    updated: 2,
    views: 41300,
    helpful: { yes: 2140, total: 2390 },
    sections: [
      {
        id: 'mail',
        title: '재설정 메일 받기',
        blocks: [{ steps: ['로그인 화면에서 ‘비밀번호 찾기’를 누릅니다.', '가입한 이메일을 입력합니다.', '받은 메일의 ‘비밀번호 다시 정하기’를 누르고 새 비밀번호를 입력합니다.'] }],
      },
      {
        id: 'no-mail',
        title: '메일이 오지 않으면',
        blocks: [
          '스팸함과 프로모션함을 먼저 확인해 주세요. 회사 메일이라면 보안 필터가 메일을 붙잡고 있을 수 있어요.',
          { note: '재설정 링크는 30분 동안만 쓸 수 있어요. 시간이 지났다면 다시 요청해 주세요.', tone: 'warning' },
        ],
      },
      {
        id: 'after',
        title: '바꾼 뒤에',
        blocks: ['비밀번호를 바꾸면 다른 기기의 로그인이 모두 풀려요. 각 기기에서 새 비밀번호로 다시 로그인해 주세요.'],
      },
    ],
    related: ['two-factor', 'change-email'],
  },
  {
    id: 'two-factor',
    category: 'account',
    title: '2단계 인증 켜기',
    summary: '인증 앱을 연결하고 복구 코드를 안전하게 보관하는 방법이에요.',
    keywords: ['2단계', '인증', '보안', 'OTP', '복구 코드', '2FA'],
    updated: 12,
    views: 15800,
    helpful: { yes: 690, total: 760 },
    sections: [
      {
        id: 'why',
        title: '왜 켜야 하나요',
        blocks: ['비밀번호가 새어 나가도 휴대폰의 인증 코드 없이는 로그인할 수 없어요. 관리자는 팀 전체에 2단계 인증을 요구할 수도 있어요.'],
      },
      {
        id: 'connect',
        title: '인증 앱 연결하기',
        blocks: [{ steps: ['설정 > 보안에서 ‘2단계 인증 사용’을 켭니다.', '인증 앱으로 화면의 QR 코드를 찍습니다.', '앱에 나온 6자리 숫자를 입력하면 끝이에요.'] }],
      },
      {
        id: 'codes',
        title: '복구 코드 보관하기',
        blocks: [
          '켜는 순간 복구 코드 10개가 함께 나와요. 휴대폰을 잃어버렸을 때 인증 코드 대신 쓸 수 있어요.',
          { note: '복구 코드는 다시 볼 수 없어요. 내려받거나 인쇄해 안전한 곳에 두세요.', tone: 'warning' },
        ],
      },
      {
        id: 'lost',
        title: '휴대폰을 잃어버렸다면',
        blocks: ['복구 코드 하나로 로그인한 뒤 새 휴대폰으로 인증 앱을 다시 연결하세요. 복구 코드도 없다면 문의하기로 본인 확인을 요청해 주세요.'],
      },
    ],
    related: ['reset-password', 'apps'],
  },
  {
    id: 'change-email',
    category: 'account',
    title: '로그인 이메일 바꾸기',
    summary: '새 주소를 인증하면 로그인 이메일이 바로 바뀌어요.',
    keywords: ['이메일', '변경', '주소', '로그인'],
    updated: 40,
    views: 5200,
    helpful: { yes: 210, total: 248 },
    sections: [
      {
        id: 'how',
        title: '바꾸는 방법',
        blocks: [{ steps: ['설정 > 계정 > 이메일에서 새 주소를 입력합니다.', '새 주소로 온 인증 메일의 버튼을 누릅니다.'] }],
      },
      {
        id: 'company',
        title: '회사 계정이라면',
        blocks: ['회사 도메인으로 로그인(SSO)하는 계정은 관리자만 이메일을 바꿀 수 있어요. 팀 관리자에게 요청해 주세요.'],
      },
    ],
    related: ['reset-password'],
  },
  {
    id: 'change-plan',
    category: 'billing',
    title: '요금제 바꾸기',
    summary: '올리면 바로, 내리면 다음 결제일부터 적용돼요.',
    keywords: ['요금제', '플랜', '업그레이드', '다운그레이드', '결제'],
    updated: 9,
    views: 12100,
    helpful: { yes: 530, total: 610 },
    sections: [
      {
        id: 'up',
        title: '올리기',
        blocks: ['설정 > 결제 > 요금제에서 원하는 요금제를 고르면 바로 바뀌어요. 남은 기간만큼 일할 계산한 금액이 결제돼요.'],
      },
      {
        id: 'down',
        title: '내리기',
        blocks: [
          '내린 요금제는 다음 결제일부터 적용돼요. 그때까지는 지금 요금제의 기능을 그대로 쓸 수 있어요.',
          { note: '새 요금제의 용량보다 많이 쓰고 있다면 파일을 새로 올릴 수 없어요. 기존 파일은 지워지지 않아요.' },
        ],
      },
      {
        id: 'prorate',
        title: '일할 계산',
        blocks: ['예를 들어 한 달 30일 중 10일이 남았을 때 올리면, 두 요금제 차액의 3분의 1만 결제돼요.'],
      },
    ],
    related: ['receipt', 'refund'],
  },
  {
    id: 'receipt',
    category: 'billing',
    title: '영수증 · 세금계산서 받기',
    summary: '결제 내역에서 영수증을 내려받고 세금계산서를 신청할 수 있어요.',
    keywords: ['영수증', '세금계산서', '증빙', '사업자'],
    updated: 30,
    views: 8800,
    helpful: { yes: 377, total: 420 },
    sections: [
      {
        id: 'receipt',
        title: '영수증',
        blocks: ['설정 > 결제 > 결제 내역에서 각 줄의 ‘영수증’을 누르면 PDF로 내려받아요.'],
      },
      {
        id: 'tax',
        title: '세금계산서 신청',
        blocks: [{ steps: ['결제 내역 위의 ‘사업자 정보’에 사업자등록번호와 담당자 이메일을 적습니다.', '‘세금계산서 받기’를 켭니다.', '다음 결제부터 담당자 이메일로 발행돼요.'] }],
      },
      {
        id: 'past',
        title: '지난 결제의 세금계산서',
        blocks: ['이미 끝난 결제는 결제한 달 안에서만 다시 발행할 수 있어요. 달이 지났다면 문의하기로 알려 주세요.'],
      },
    ],
    related: ['change-plan', 'refund'],
  },
  {
    id: 'refund',
    category: 'billing',
    title: '환불 받기',
    summary: '결제 후 7일 안이면 전액 환불받을 수 있어요.',
    keywords: ['환불', '취소', '해지', '결제 취소'],
    updated: 4,
    views: 22600,
    helpful: { yes: 940, total: 1180 },
    sections: [
      {
        id: 'rule',
        title: '환불 기준',
        blocks: ['결제 후 7일 안에 쓴 기록이 없으면 전액 환불돼요. 7일이 지났다면 남은 기간만큼 일할 계산해 돌려 드려요.'],
      },
      {
        id: 'request',
        title: '신청하기',
        blocks: [{ steps: ['설정 > 결제 > 결제 내역에서 환불할 결제를 고릅니다.', '‘환불 요청’을 누르고 사유를 고릅니다.'] }],
      },
      {
        id: 'time',
        title: '처리 기간',
        blocks: [{ note: '카드는 3~5 영업일, 계좌 이체는 1~2 영업일 안에 돌아가요. 카드사 사정에 따라 더 걸릴 수 있어요.' }],
      },
    ],
    related: ['change-plan', 'receipt'],
  },
  {
    id: 'upload-limit',
    category: 'files',
    title: '파일 올리기와 용량',
    summary: '한 파일은 2GB까지, 전체 용량은 요금제에 따라 달라요.',
    keywords: ['업로드', '용량', '파일', '올리기', '실패'],
    updated: 15,
    views: 13900,
    helpful: { yes: 560, total: 690 },
    sections: [
      {
        id: 'types',
        title: '올릴 수 있는 파일',
        blocks: ['문서, 이미지, 영상, 압축 파일 등 대부분의 형식을 올릴 수 있어요. 실행 파일(.exe, .bat)은 안전을 위해 막혀 있어요.'],
      },
      {
        id: 'limit',
        title: '용량 한도',
        blocks: ['한 파일은 2GB까지예요. 전체 용량은 무료 5GB, 팀 1TB이고 설정 > 결제에서 지금 쓴 양을 볼 수 있어요.'],
      },
      {
        id: 'fail',
        title: '올리기가 실패할 때',
        blocks: [
          { steps: ['네트워크가 끊기지 않았는지 확인합니다.', '파일 이름에 특수 문자(/ \\ : * ?)가 있으면 지웁니다.', '그래도 안 되면 브라우저를 새로 고침한 뒤 다시 올립니다.'] },
          { note: '회사 네트워크는 큰 파일을 막기도 해요. 다른 네트워크에서 한 번 시도해 보세요.', tone: 'warning' },
        ],
      },
    ],
    related: ['share-link', 'slow'],
  },
  {
    id: 'share-link',
    category: 'files',
    title: '공유 링크 만들기',
    summary: '링크로 파일을 보여 주고 권한과 만료일을 정할 수 있어요.',
    keywords: ['공유', '링크', '외부', '권한', '만료'],
    updated: 18,
    views: 10400,
    helpful: { yes: 466, total: 512 },
    sections: [
      {
        id: 'make',
        title: '링크 만들기',
        blocks: [{ steps: ['파일에서 ‘공유’를 누릅니다.', '‘링크 만들기’를 누르면 주소가 복사돼요.'] }],
      },
      {
        id: 'options',
        title: '권한과 만료',
        blocks: ['링크마다 보기만 · 댓글 · 편집 권한과 만료일, 비밀번호를 정할 수 있어요. 만료된 링크는 자동으로 꺼져요.'],
      },
      {
        id: 'off',
        title: '링크 끄기',
        blocks: ['같은 화면에서 ‘링크 끄기’를 누르면 바로 아무도 열 수 없어요. 다시 켜면 새 주소가 만들어져요.'],
      },
    ],
    related: ['upload-limit', 'invite'],
  },
  {
    id: 'invite',
    category: 'team',
    title: '팀원 초대하기',
    summary: '이메일로 초대하고 역할을 정해요. 초대는 7일 동안 유효해요.',
    keywords: ['초대', '팀원', '멤버', '역할', '권한'],
    updated: 7,
    views: 16700,
    helpful: { yes: 702, total: 770 },
    sections: [
      {
        id: 'send',
        title: '초대 보내기',
        blocks: [{ steps: ['설정 > 팀 > 멤버에서 ‘초대’를 누릅니다.', '이메일을 쉼표로 나눠 여러 명을 한 번에 적을 수 있어요.', '역할을 고르고 ‘보내기’를 누릅니다.'] }],
      },
      {
        id: 'roles',
        title: '역할',
        blocks: ['관리자는 결제와 멤버를 관리하고, 멤버는 프로젝트를 만들고 편집해요. 게스트는 초대받은 프로젝트만 볼 수 있어요.'],
      },
      {
        id: 'missing',
        title: '초대가 보이지 않으면',
        blocks: ['받는 사람의 스팸함을 확인하고, 멤버 화면에서 ‘초대 다시 보내기’를 눌러 주세요. 초대는 7일이 지나면 만료돼요.'],
      },
    ],
    related: ['transfer-owner', 'first-project'],
  },
  {
    id: 'transfer-owner',
    category: 'team',
    title: '소유자 넘기기',
    summary: '팀을 떠나기 전에 다른 관리자에게 소유자를 넘겨 주세요.',
    keywords: ['소유자', '관리자', '넘기기', '퇴사', '이전'],
    updated: 55,
    views: 3100,
    helpful: { yes: 128, total: 150 },
    sections: [
      {
        id: 'before',
        title: '넘기기 전에',
        blocks: [{ note: '소유자는 관리자 중에서만 고를 수 있어요. 먼저 받을 사람의 역할을 관리자로 바꿔 주세요.' }],
      },
      {
        id: 'how',
        title: '넘기는 방법',
        blocks: [{ steps: ['설정 > 팀 > 일반에서 ‘소유자 넘기기’를 누릅니다.', '받을 관리자를 고르고 비밀번호를 입력합니다.', '받는 사람이 메일에서 수락하면 끝나요.'] }],
      },
    ],
    related: ['invite'],
  },
  {
    id: 'slow',
    category: 'trouble',
    title: '화면이 느리거나 열리지 않아요',
    summary: '브라우저 확인, 캐시 지우기, 그래도 안 되면 알려 주실 것.',
    keywords: ['느림', '안 열림', '로딩', '캐시', '오류', '먹통'],
    updated: 1,
    views: 19800,
    helpful: { yes: 610, total: 840 },
    sections: [
      {
        id: 'check',
        title: '먼저 확인할 것',
        blocks: ['화면 위의 서비스 상태가 ‘정상’인지 봐 주세요. 브라우저 확장 프로그램(광고 차단 등)을 끄고 다시 열어 보는 것도 도움이 돼요.'],
      },
      {
        id: 'cache',
        title: '캐시 지우기',
        blocks: [{ steps: ['브라우저 설정에서 ‘인터넷 사용 기록 삭제’를 엽니다.', '‘캐시된 이미지 및 파일’만 고르고 지웁니다.', '창을 모두 닫았다가 다시 엽니다.'] }],
      },
      {
        id: 'report',
        title: '그래도 안 되면',
        blocks: ['문의하기에 쓰는 기기와 브라우저, 언제부터 그랬는지 적어 주시면 더 빨리 찾을 수 있어요. 화면을 찍어 붙여 주시면 더 좋아요.'],
      },
    ],
    related: ['sync-error', 'upload-limit'],
  },
  {
    id: 'sync-error',
    category: 'trouble',
    title: '동기화 오류 코드',
    summary: 'E101 · E204 · E409 같은 코드가 보일 때 하는 일이에요.',
    keywords: ['동기화', '오류 코드', 'E101', 'E204', 'E409', '충돌'],
    updated: 26,
    views: 6900,
    helpful: { yes: 244, total: 300 },
    sections: [
      {
        id: 'codes',
        title: '자주 보이는 코드',
        blocks: [
          'E101은 네트워크가 끊겼다는 뜻이고 다시 연결되면 저절로 이어져요. E204는 저장 공간이 가득 찬 경우예요.',
          'E409는 같은 파일을 두 곳에서 동시에 고쳐 생긴 충돌이에요. 두 버전이 모두 남아요.',
        ],
      },
      {
        id: 'fix',
        title: '충돌 정리하기',
        blocks: [{ steps: ['파일의 ‘버전 기록’을 엽니다.', '남길 버전을 고르고 ‘이 버전으로 되돌리기’를 누릅니다.'] }],
      },
    ],
    related: ['slow', 'upload-limit'],
  },
];

export const POPULAR_SEARCHES = ['비밀번호', '환불', '2단계 인증', '초대', '용량'];

export const HELP_FAQ_CATEGORIES: FaqCategory[] = [
  { key: 'account', label: '계정' },
  { key: 'billing', label: '결제' },
  { key: 'use', label: '이용' },
];

export const HELP_FAQ: FaqItem[] = [
  { id: 'free', category: 'billing', question: '무료로 계속 쓸 수 있나요?', answer: '네. 무료 요금제는 기간 제한 없이 5GB까지 쓸 수 있어요. 팀 기능이 필요할 때 언제든 올리면 돼요.' },
  { id: 'card', category: 'billing', question: '결제 카드를 바꾸고 싶어요.', answer: '설정 > 결제 > 결제 수단에서 새 카드를 추가하고 ‘기본으로 설정’을 누르세요. 다음 결제부터 새 카드로 청구돼요.' },
  { id: 'cancel', category: 'billing', question: '해지하면 데이터는 어떻게 되나요?', answer: '해지해도 결제한 기간이 끝날 때까지 그대로 쓸 수 있어요. 그 뒤 무료 요금제로 바뀌고 파일은 지워지지 않아요.' },
  { id: 'login', category: 'account', question: '여러 기기에서 같이 로그인할 수 있나요?', answer: '네. 기기 수 제한은 없어요. 설정 > 보안에서 로그인한 기기를 보고 원하는 기기만 로그아웃할 수 있어요.' },
  { id: 'delete', category: 'account', question: '계정을 지우면 어떻게 되나요?', answer: '삭제를 요청하면 14일 뒤 모든 프로젝트와 파일이 영구 삭제돼요. 그 전에는 다시 로그인해 요청을 취소할 수 있어요.' },
  { id: 'offline', category: 'use', question: '인터넷 없이도 쓸 수 있나요?', answer: '앱에서 ‘오프라인으로 쓰기’를 켠 프로젝트는 연결 없이 볼 수 있고, 고친 내용은 다시 연결되면 동기화돼요.' },
  { id: 'export', category: 'use', question: '내 데이터를 한꺼번에 내려받을 수 있나요?', answer: '설정 > 계정 > 데이터 내보내기에서 요청하면 모든 파일을 압축해 메일로 보내 드려요. 보통 1시간 안에 와요.' },
  { id: 'trash', category: 'use', question: '지운 파일을 되살릴 수 있나요?', answer: '휴지통에서 30일 동안 되살릴 수 있어요. 30일이 지나면 영구 삭제돼요.' },
];

/** 도움말 센터 안의 주소 — article · category · q · contact(+ from) · section */
export const helpHref = (params: Record<string, string | null | undefined> = {}) => layoutPage('NW-L-HELP-CENTER', params);

/* ---- 찾기 -------------------------------------------------------------------------------- */

export const categoryById = (id: string | null | undefined) => HELP_CATEGORIES.find((category) => category.id === id);
export const articleById = (id: string | null | undefined) => HELP_ARTICLES.find((article) => article.id === id);

export const searchTerms = (query: string) => query.trim().toLowerCase().split(/\s+/).filter(Boolean);

const blockText = (block: HelpBlock) => (typeof block === 'string' ? block : 'steps' in block ? block.steps.join(' ') : block.note);

/** 모든 낱말이 어딘가에 들어 있는 글 — 제목 5 · 키워드 3 · 요약 2 · 본문 1점, 같으면 많이 본 순 */
export function searchArticles(query: string, articles: readonly HelpArticle[] = HELP_ARTICLES): HelpArticle[] {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  const scored = articles.flatMap((article) => {
    const title = article.title.toLowerCase();
    const keywords = article.keywords.join(' ').toLowerCase();
    const summary = article.summary.toLowerCase();
    const body = article.sections.map((section) => `${section.title} ${section.blocks.map(blockText).join(' ')}`).join(' ').toLowerCase();
    let score = 0;
    for (const term of terms) {
      const hit = (title.includes(term) ? 5 : 0) + (keywords.includes(term) ? 3 : 0) + (summary.includes(term) ? 2 : 0) + (body.includes(term) ? 1 : 0);
      if (!hit) return [];
      score += hit;
    }
    return [{ article, score }];
  });
  return scored.sort((a, b) => b.score - a.score || b.article.views - a.article.views).map((entry) => entry.article);
}

/** 읽는 데 걸리는 분(500자에 1분) */
export function readMinutes(article: HelpArticle): number {
  const chars = article.sections.reduce((sum, section) => sum + section.title.length + section.blocks.map(blockText).join('').length, article.summary.length);
  return Math.max(1, Math.ceil(chars / 500));
}

export const updatedLabel = (days: number) => (days <= 0 ? '오늘 고침' : days < 7 ? `${days}일 전에 고침` : days < 60 ? `${Math.round(days / 7)}주 전에 고침` : `${Math.round(days / 30)}달 전에 고침`);
