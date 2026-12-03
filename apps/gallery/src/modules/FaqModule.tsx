import './faq.css';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Accordion, Badge, Button, Icon, Input, Tabs } from '@neowave/core';

type Category = 'account' | 'billing' | 'support';
type Faq = { id: string; category: Category; question: string; answer: string };
type Vote = 'yes' | 'no';

const CATEGORIES: { key: 'all' | Category; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'account', label: '계정' },
  { key: 'billing', label: '결제' },
  { key: 'support', label: '기술 지원' },
];
const SUGGESTIONS = ['비밀번호', '환불', '영수증', '업로드'];

const faqs: Faq[] = [
  {
    id: 'password',
    category: 'account',
    question: '비밀번호를 잊어버렸어요. 어떻게 재설정하나요?',
    answer:
      '로그인 화면에서 ‘비밀번호 찾기’를 누르고 가입한 이메일을 입력하세요. 재설정 링크는 30분 동안 유효하며, 메일이 보이지 않으면 스팸함을 확인해 주세요.',
  },
  {
    id: 'email',
    category: 'account',
    question: '로그인 이메일 주소를 바꿀 수 있나요?',
    answer:
      '설정 > 계정 > 이메일에서 새 주소를 입력하면 인증 메일이 발송됩니다. 메일의 인증 버튼을 누르면 로그인 이메일이 바로 바뀝니다.',
  },
  {
    id: 'two-factor',
    category: 'account',
    question: '2단계 인증은 어떻게 켜나요?',
    answer:
      '설정 > 보안에서 ‘2단계 인증 사용’을 켜고 인증 앱으로 QR 코드를 스캔하세요. 함께 발급되는 복구 코드 10개는 휴대폰을 잃어버렸을 때 필요하니 안전한 곳에 보관해 주세요.',
  },
  {
    id: 'delete',
    category: 'account',
    question: '계정을 삭제하면 데이터는 어떻게 되나요?',
    answer:
      '삭제를 요청하면 14일 뒤 모든 프로젝트와 파일이 영구 삭제됩니다. 그 전까지는 같은 계정으로 로그인해 삭제 요청을 취소할 수 있습니다.',
  },
  {
    id: 'card',
    category: 'billing',
    question: '결제 카드를 변경하고 싶어요.',
    answer:
      '설정 > 결제 > 결제 수단에서 새 카드를 추가한 뒤 ‘기본으로 설정’을 누르세요. 다음 결제일부터 새 카드로 청구됩니다.',
  },
  {
    id: 'refund',
    category: 'billing',
    question: '환불은 어떻게 받나요?',
    answer:
      '결제 후 7일 이내이고 사용 기록이 없다면 전액 환불됩니다. 결제 내역에서 ‘환불 요청’을 누르면 영업일 기준 3~5일 안에 카드 결제가 취소됩니다.',
  },
  {
    id: 'receipt',
    category: 'billing',
    question: '영수증이나 세금계산서를 받을 수 있나요?',
    answer:
      '결제 내역에서 영수증을 PDF로 내려받을 수 있습니다. 세금계산서는 사업자 정보를 등록해 두면 매월 5일에 자동으로 발행됩니다.',
  },
  {
    id: 'annual',
    category: 'billing',
    question: '연간 요금제로 바꾸면 얼마나 할인되나요?',
    answer:
      '연간 결제는 월간 결제보다 20% 저렴합니다. 남은 월간 이용 기간은 일할 계산해 첫 연간 결제 금액에서 차감합니다.',
  },
  {
    id: 'upload',
    category: 'support',
    question: '파일 업로드가 계속 실패해요.',
    answer:
      '파일 하나당 최대 2GB까지 올릴 수 있습니다. 네트워크가 불안정하면 업로드가 중단되니 다른 네트워크나 브라우저에서 다시 시도해 주세요.',
  },
  {
    id: 'browser',
    category: 'support',
    question: '지원하는 브라우저는 무엇인가요?',
    answer:
      '최신 버전의 Chrome, Edge, Safari, Firefox를 지원합니다. 오래된 브라우저에서는 일부 편집 기능이 동작하지 않을 수 있습니다.',
  },
  {
    id: 'api',
    category: 'support',
    question: 'API 호출 한도를 늘릴 수 있나요?',
    answer:
      '기본 한도는 분당 600회입니다. 프로 요금제 이상에서는 설정 > API에서 한도 상향을 신청할 수 있으며, 보통 1영업일 안에 처리됩니다.',
  },
  {
    id: 'status',
    category: 'support',
    question: '서비스 장애 여부는 어디서 확인하나요?',
    answer:
      '상태 페이지(status.neowave.example)에서 실시간 장애와 점검 일정을 확인할 수 있습니다. 상태 페이지에서 이메일 알림도 구독할 수 있습니다.',
  },
];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 검색어에 맞는 부분을 <mark>로 감싼다. 띄어 쓴 단어는 각각 표시한다 */
function marked(text: string, terms: string[]): ReactNode {
  if (!terms.length) return text;
  const parts = text.split(new RegExp(`(${terms.map(escape).join('|')})`, 'gi'));
  return parts.map((part, index) =>
    index % 2 ? (
      <mark key={index} className="faq-mark">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export function FaqModule() {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  // 열린 항목은 검색과 따로 쥔다 — 입력하는 동안 결과에서 빠졌다 돌아와도 열린 채로 남는다
  const [openIds, setOpenIds] = useState<string[]>(['password']);
  const [votes, setVotes] = useState<Record<string, Vote>>({});

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = terms.length
    ? faqs.filter((faq) => {
        const text = `${faq.question} ${faq.answer}`.toLowerCase();
        return terms.every((term) => text.includes(term));
      })
    : faqs;
  const countOf = (key: 'all' | Category) =>
    key === 'all' ? matches.length : matches.filter((faq) => faq.category === key).length;
  const results = category === 'all' ? matches : matches.filter((faq) => faq.category === category);
  const label = CATEGORIES.find((item) => item.key === category)!.label;

  const status = terms.length
    ? `${category === 'all' ? '' : `${label}에서 `}‘${query.trim()}’ 검색 결과 ${results.length}개`
    : `${category === 'all' ? '전체' : label} 질문 ${results.length}개`;

  const search = (value: string, everywhere = false) => {
    setQuery(value);
    if (everywhere) setCategory('all');
    searchRef.current?.focus();
  };

  const empty =
    matches.length > 0 ? (
      <div className="faq-empty">
        <span className="faq-empty-icon">
          <Icon name="search" size={22} />
        </span>
        <strong>{label} 질문 중에는 결과가 없습니다</strong>
        <p className="module-muted">다른 카테고리에서 {matches.length}개를 찾았어요.</p>
        <Button
          size="sm"
          variant="surface"
          onClick={() => {
            setCategory('all');
            // 누른 버튼이 사라지므로 포커스를 새로 고른 ‘전체’ 탭으로 옮긴다
            requestAnimationFrame(() =>
              rootRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(),
            );
          }}
        >
          전체에서 보기
        </Button>
      </div>
    ) : (
      <div className="faq-empty">
        <span className="faq-empty-icon">
          <Icon name="circle-help" size={22} />
        </span>
        <strong>‘{query.trim()}’에 맞는 질문을 찾지 못했습니다</strong>
        <p className="module-muted">
          단어를 줄이거나 다른 표현으로 검색해 보세요. 이런 검색어는 어떠세요?
        </p>
        <div className="faq-suggestions" role="group" aria-label="추천 검색어">
          {SUGGESTIONS.map((word) => (
            <Button key={word} size="xs" variant="outline" onClick={() => search(word, true)}>
              {word}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="ghost" onClick={() => search('')}>
          검색어 지우기
        </Button>
      </div>
    );

  const list = results.length ? (
    <Accordion
      className="faq-list"
      icon="plus"
      activeIds={openIds}
      onChange={setOpenIds}
      items={results.map((faq) => {
        const vote = votes[faq.id];
        return {
          id: faq.id,
          title: <span className="faq-question">{marked(faq.question, terms)}</span>,
          content: (
            <div className="faq-answer">
              <p>{marked(faq.answer, terms)}</p>
              <div className="faq-feedback">
                <span className="faq-feedback-label" id={`${uid}-feedback-${faq.id}`}>
                  도움이 됐나요?
                </span>
                <div className="faq-votes" role="group" aria-labelledby={`${uid}-feedback-${faq.id}`}>
                  {(['yes', 'no'] as const).map((value) => (
                    <Button
                      key={value}
                      size="xs"
                      variant={vote === value ? 'soft' : 'surface'}
                      color={vote === value ? 'accent' : undefined}
                      aria-pressed={vote === value}
                      onClick={() => setVotes((current) => ({ ...current, [faq.id]: value }))}
                    >
                      {value === 'yes' ? '예' : '아니요'}
                    </Button>
                  ))}
                </div>
              </div>
              <p className="faq-thanks" role="status">
                {vote && (
                  <span key={vote} className="faq-thanks-text">
                    <Icon name="circle-check" size={14} />
                    {vote === 'yes'
                      ? '의견 감사합니다! 더 좋은 도움말을 만드는 데 참고할게요.'
                      : '의견 감사합니다. 이 답변을 더 알기 쉽게 고쳐 둘게요.'}
                  </span>
                )}
              </p>
            </div>
          ),
        };
      })}
    />
  ) : (
    empty
  );

  return (
    <div className="faq" ref={rootRef}>
      <Input
        ref={searchRef}
        type="search"
        aria-label="질문 검색"
        placeholder="궁금한 내용을 검색하세요 (예: 환불)"
        leftIcon={<Icon name="search" size="1em" />}
        rightIcon={
          query && (
            <Button
              size="xs"
              shape="circle"
              variant="ghost"
              className="faq-clear"
              aria-label="검색어 지우기"
              onClick={() => search('')}
            >
              <Icon name="x" size={12} />
            </Button>
          )
        }
        className="module-fill"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && query) {
            event.preventDefault();
            setQuery('');
          }
        }}
      />
      <p className="module-small faq-status" role="status">
        {status}
      </p>
      <Tabs
        size="sm"
        className="faq-tabs"
        activeKey={category}
        onChange={(key) => setCategory(key as 'all' | Category)}
        items={CATEGORIES.map((item) => ({
          key: item.key,
          label: (
            <>
              {item.label}
              <span className="nw-sr-only"> 질문 </span>
            </>
          ),
          badge: (
            <Badge size="xs" variant="soft">
              {countOf(item.key)}
            </Badge>
          ),
          content: item.key === category ? list : null,
        }))}
      />
    </div>
  );
}
