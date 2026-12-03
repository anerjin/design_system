import './prompt-library.css';
import { useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Icon,
  Input,
  Label,
  Modal,
  Progress,
  Select,
  Textarea,
  toast,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

const TAGS = ['글쓰기', '개발', '마케팅', '요약', '번역'] as const;
type Tag = (typeof TAGS)[number];
type Prompt = {
  id: string;
  title: string;
  tag: Tag;
  body: string;
  favorite: boolean;
  uses: number;
  updatedAt: number;
};

const DAY = 86_400_000;
const ago = (days: number) => Date.now() - days * DAY;
const SEED: Prompt[] = [
  {
    id: 'blog-outline',
    title: '블로그 글 개요 만들기',
    tag: '글쓰기',
    body: '{주제}에 대한 블로그 글 개요를 짜 줘. 대상 독자는 {독자}이고, 소제목 5개와 각 소제목의 핵심 내용을 두 문장으로 정리해 줘.',
    favorite: true,
    uses: 42,
    updatedAt: ago(1),
  },
  {
    id: 'code-review',
    title: '코드 리뷰 요청',
    tag: '개발',
    body: '다음 {언어} 코드를 리뷰해 줘. 버그 가능성, 성능, 가독성 순서로 지적하고 고친 코드를 함께 보여 줘.\n\n{코드}',
    favorite: true,
    uses: 31,
    updatedAt: ago(3),
  },
  {
    id: 'meeting-notes',
    title: '회의록 요약',
    tag: '요약',
    body: '아래 회의록을 {형식}으로 요약해 줘. 결정 사항, 담당자, 마감일은 따로 표로 정리해 줘.\n\n{회의록}',
    favorite: false,
    uses: 27,
    updatedAt: ago(2),
  },
  {
    id: 'product-copy',
    title: '제품 소개 문구',
    tag: '마케팅',
    body: '{제품명}의 장점 3가지를 {말투} 말투로 소개하는 문구를 써 줘. 문구마다 40자를 넘지 않게 해 줘.',
    favorite: false,
    uses: 18,
    updatedAt: ago(6),
  },
  {
    id: 'email-translate',
    title: '영문 이메일 번역',
    tag: '번역',
    body: '다음 한국어 이메일을 {받는 사람}에게 보내는 정중한 영어 이메일로 번역해 줘. 첫 문장은 안부 인사로 시작해 줘.\n\n{본문}',
    favorite: true,
    uses: 15,
    updatedAt: ago(9),
  },
  {
    id: 'sql',
    title: 'SQL 쿼리 작성',
    tag: '개발',
    body: '{테이블} 테이블에서 {조건}을 만족하는 행을 찾는 SQL 쿼리를 써 줘. 각 절이 하는 일을 한 줄씩 설명해 줘.',
    favorite: false,
    uses: 12,
    updatedAt: ago(14),
  },
  {
    id: 'sns-ideas',
    title: 'SNS 게시물 아이디어',
    tag: '마케팅',
    body: '{브랜드}의 {채널} 게시물 아이디어 5개를 제안해 줘. 아이디어마다 해시태그 3개를 붙여 줘.',
    favorite: false,
    uses: 9,
    updatedAt: ago(21),
  },
  {
    id: 'paper',
    title: '논문 핵심 정리',
    tag: '요약',
    body: '‘{논문 제목}’ 논문의 연구 질문, 방법, 결과, 한계를 각각 세 줄 이내로 정리해 줘.',
    favorite: false,
    uses: 6,
    updatedAt: ago(33),
  },
];

/** {변수} placeholders, in order, without duplicates */
const VARIABLE = /\{([^{}\n]{1,20})\}/g;
const variablesOf = (body: string) => [...new Set(Array.from(body.matchAll(VARIABLE), (match) => match[1].trim()))];
/** Long values (code, minutes, letters) get a textarea */
const LONG = /코드|본문|회의록|내용|원문/;

const relative = (at: number) => {
  const days = Math.floor((Date.now() - at) / DAY);
  if (days < 1) return '오늘';
  if (days < 7) return `${days}일 전`;
  if (days < 30) return `${Math.floor(days / 7)}주 전`;
  return `${Math.floor(days / 30)}달 전`;
};

/** Splits a body into text and {변수} parts */
function pieces(body: string) {
  const out: { text: string; variable?: string }[] = [];
  let last = 0;
  for (const match of body.matchAll(VARIABLE)) {
    const index = match.index ?? 0;
    if (index > last) out.push({ text: body.slice(last, index) });
    out.push({ text: match[0], variable: match[1].trim() });
    last = index + match[0].length;
  }
  if (last < body.length) out.push({ text: body.slice(last) });
  return out;
}

const fill = (body: string, values: Record<string, string>) =>
  body.replace(VARIABLE, (whole, name: string) => values[name.trim()]?.trim() || whole);

/* ---- Module ---------------------------------------------------------- */

export function PromptLibraryModule() {
  const uid = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const firstFieldRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const [prompts, setPrompts] = useState(SEED);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<Tag | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  // Use dialog
  const [openId, setOpenId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, Record<string, string>>>({});
  const [showMissing, setShowMissing] = useState(false);

  // Create dialog
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ title: '', tag: '글쓰기' as Tag, body: '' });
  const [draftError, setDraftError] = useState<{ field: 'title' | 'body'; message: string } | null>(null);

  const term = query.trim().toLowerCase();
  const searched = prompts.filter(
    (item) => !term || item.title.toLowerCase().includes(term) || item.body.toLowerCase().includes(term),
  );
  const visible = searched.filter((item) => (!tag || item.tag === tag) && (!favoritesOnly || item.favorite));
  const favoriteCount = searched.filter((item) => item.favorite).length;

  const current = prompts.find((item) => item.id === openId) ?? null;
  // Keep showing the last prompt while the dialog plays its exit
  const lastOpen = useRef<Prompt | null>(null);
  if (current) lastOpen.current = current;
  const open = current ?? lastOpen.current;
  const openVars = open ? variablesOf(open.body) : [];
  const openValues = (open && values[open.id]) || {};
  const missing = openVars.filter((name) => !openValues[name]?.trim());

  const resetFilters = () => {
    setQuery('');
    setTag(null);
    setFavoritesOnly(false);
    searchRef.current?.focus();
  };

  const toggleFavorite = (item: Prompt) => {
    setPrompts((list) => list.map((entry) => (entry.id === item.id ? { ...entry, favorite: !entry.favorite } : entry)));
    setStatus(item.favorite ? `‘${item.title}’을(를) 즐겨찾기에서 뺐습니다.` : `‘${item.title}’을(를) 즐겨찾기에 추가했습니다.`);
  };

  const openPrompt = (item: Prompt) => {
    setOpenId(item.id);
    setShowMissing(false);
  };

  const copy = async () => {
    if (!current || !open) return;
    if (missing.length) {
      setShowMissing(true);
      document.getElementById(`${uid}-var-${openVars.indexOf(missing[0])}`)?.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(fill(open.body, openValues));
      setPrompts((list) =>
        list.map((entry) => (entry.id === open.id ? { ...entry, uses: entry.uses + 1, updatedAt: Date.now() } : entry)),
      );
      setOpenId(null);
      toast.success(`‘${open.title}’ 프롬프트를 복사했습니다.`, { placement: 'bottom-end', autoClose: 2500 });
    } catch {
      toast.error('복사하지 못했습니다. 미리보기를 직접 선택해 복사해 주세요.', { placement: 'bottom-end' });
    }
  };

  const startCreate = () => {
    setDraft({ title: '', tag: tag ?? '글쓰기', body: '' });
    setDraftError(null);
    setCreating(true);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const title = draft.title.trim();
    const body = draft.body.trim();
    if (!title) return setDraftError({ field: 'title', message: '제목을 입력해 주세요.' });
    if (prompts.some((item) => item.title === title))
      return setDraftError({ field: 'title', message: '같은 제목의 프롬프트가 이미 있습니다.' });
    if (body.length < 10) return setDraftError({ field: 'body', message: '프롬프트를 10자 이상 입력해 주세요.' });
    const created: Prompt = {
      id: crypto.randomUUID(),
      title,
      tag: draft.tag,
      body,
      favorite: false,
      uses: 0,
      updatedAt: Date.now(),
    };
    setPrompts((list) => [created, ...list]);
    // Make sure the new card is on screen
    setQuery('');
    setFavoritesOnly(false);
    if (tag && tag !== created.tag) setTag(null);
    setFresh(created.id);
    setCreating(false);
    toast.success(`‘${title}’ 프롬프트를 저장했습니다.`, { placement: 'bottom-end', autoClose: 2500 });
  };

  const draftVars = variablesOf(draft.body);
  const summary = [
    tag ?? '전체',
    favoritesOnly ? '즐겨찾기' : '',
    term ? `‘${query.trim()}’ 검색 결과 ${visible.length}개` : `프롬프트 ${visible.length}개`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="prompt-library">
      <div className="prompt-library-toolbar">
        <Input
          ref={searchRef}
          type="search"
          size="sm"
          className="prompt-library-search"
          aria-label="프롬프트 검색"
          placeholder="제목·내용 검색"
          leftIcon={<Icon name="search" size={14} />}
          rightIcon={
            query && (
              <Button
                size="xs"
                shape="circle"
                variant="ghost"
                className="prompt-library-clear"
                aria-label="검색어 지우기"
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
              >
                <Icon name="x" size={12} />
              </Button>
            )
          }
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query) {
              event.preventDefault();
              setQuery('');
            }
          }}
        />
        <Button size="sm" color="primary" leftIcon={<Icon name="plus" size={14} />} onClick={startCreate}>
          새 프롬프트
        </Button>
      </div>

      <div className="prompt-library-filters" role="group" aria-label="분류 필터">
        {[null, ...TAGS].map((item) => {
          const count = item ? searched.filter((entry) => entry.tag === item).length : searched.length;
          const pressed = tag === item;
          return (
            <button
              key={item ?? 'all'}
              type="button"
              className="prompt-library-filter"
              aria-pressed={pressed}
              aria-label={`${item ?? '전체'} ${count}개`}
              onClick={() => setTag(item)}
            >
              <Badge variant={pressed ? 'solid' : 'outline'} color={pressed ? 'primary' : undefined}>
                {item ?? '전체'}
                <span className="prompt-library-filter-count">{count}</span>
              </Badge>
            </button>
          );
        })}
        <button
          type="button"
          className="prompt-library-filter prompt-library-filter-fav"
          aria-pressed={favoritesOnly}
          aria-label={`즐겨찾기만 ${favoriteCount}개`}
          onClick={() => setFavoritesOnly((value) => !value)}
        >
          <Badge variant={favoritesOnly ? 'solid' : 'outline'} color={favoritesOnly ? 'primary' : undefined}>
            <Icon name="star" size={12} />
            즐겨찾기
          </Badge>
        </button>
      </div>

      <p className="module-small prompt-library-summary" role="status">
        {summary}
      </p>

      {visible.length === 0 ? (
        <div className="prompt-library-empty">
          <span className="prompt-library-empty-icon" aria-hidden="true">
            <Icon name={favoritesOnly && !term ? 'star' : 'search'} size={20} />
          </span>
          {favoritesOnly && !term ? (
            <>
              <strong>즐겨찾기한 프롬프트가 없습니다</strong>
              <span className="module-small">카드의 별을 눌러 자주 쓰는 프롬프트를 모아 보세요.</span>
            </>
          ) : (
            <>
              <strong>{term ? `‘${query.trim()}’와(과) 일치하는 프롬프트가 없습니다` : '이 분류에 프롬프트가 없습니다'}</strong>
              <span className="module-small">다른 검색어를 쓰거나 새 프롬프트를 만들어 보세요.</span>
            </>
          )}
          <Button size="sm" variant="surface" onClick={resetFilters}>
            필터 초기화
          </Button>
        </div>
      ) : (
        <ul key={`${tag}|${favoritesOnly}`} className="prompt-library-list" aria-label="프롬프트 목록">
          {visible.map((item, index) => {
            const vars = variablesOf(item.body);
            return (
              <li key={item.id} style={{ '--i': Math.min(index, 8) } as CSSProperties}>
                <Card
                  variant="border"
                  size="sm"
                  className="prompt-library-card"
                  data-fresh={fresh === item.id || undefined}
                  onAnimationEnd={(event) => {
                    if (event.animationName === 'prompt-library-flash') setFresh(null);
                  }}
                >
                  <Card.Body>
                    <div className="prompt-library-card-head">
                      <button
                        type="button"
                        className="prompt-library-open"
                        aria-haspopup="dialog"
                        onClick={() => openPrompt(item)}
                      >
                        {item.title}
                      </button>
                      <button
                        type="button"
                        className="prompt-library-star"
                        aria-pressed={item.favorite}
                        aria-label={`${item.title} 즐겨찾기`}
                        onClick={() => toggleFavorite(item)}
                      >
                        <Icon name="star" size={16} />
                      </button>
                    </div>
                    <p className="prompt-library-preview">
                      {pieces(item.body).map((piece, pieceIndex) =>
                        piece.variable ? (
                          <span key={pieceIndex} className="prompt-library-var">
                            {piece.variable}
                          </span>
                        ) : (
                          <span key={pieceIndex}>{piece.text}</span>
                        ),
                      )}
                    </p>
                    <div className="prompt-library-meta">
                      <Badge size="sm" variant="soft">
                        {item.tag}
                      </Badge>
                      <span>변수 {vars.length}개</span>
                      <span aria-hidden="true">·</span>
                      <span>사용 {item.uses}회</span>
                      <span aria-hidden="true">·</span>
                      <span>{relative(item.updatedAt)}</span>
                    </div>
                  </Card.Body>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <p className="nw-sr-only" aria-live="polite">
        {status}
      </p>

      {/* Use: fill the {변수} fields, watch the preview, copy */}
      <Modal
        open={current !== null}
        onClose={() => setOpenId(null)}
        onOpen={() => requestAnimationFrame(() => firstFieldRef.current?.focus())}
        size="md"
        boxClassName="prompt-library-dialog"
        header={
          open && (
            <span className="prompt-library-dialog-title">
              {open.title}
              <Badge size="sm" variant="soft">
                {open.tag}
              </Badge>
            </span>
          )
        }
        footer={
          <>
            <Button variant="surface" onClick={() => setOpenId(null)}>
              취소
            </Button>
            <Button color="primary" leftIcon={<Icon name="copy" size={14} />} onClick={() => void copy()}>
              복사하기
            </Button>
          </>
        }
      >
        {open && (
          <div className="prompt-library-use">
            {openVars.length > 0 ? (
              <section className="prompt-library-fields" aria-labelledby={`${uid}-vars`}>
                <div className="prompt-library-fields-head">
                  <h3 id={`${uid}-vars`} className="prompt-library-section-title">
                    변수 입력
                  </h3>
                  <span className="module-small">
                    {openVars.length - missing.length} / {openVars.length}
                  </span>
                </div>
                <Progress
                  size="xs"
                  value={openVars.length - missing.length}
                  max={openVars.length}
                  aria-label="입력한 변수"
                />
                {openVars.map((name, index) => {
                  const id = `${uid}-var-${index}`;
                  const invalid = showMissing && missing.includes(name);
                  const setFirst = (node: HTMLElement | null) => {
                    firstFieldRef.current = node;
                  };
                  const field = {
                    id,
                    className: 'module-fill',
                    value: openValues[name] ?? '',
                    color: invalid ? ('error' as const) : undefined,
                    'aria-invalid': invalid || undefined,
                    'aria-describedby': invalid ? `${uid}-missing` : undefined,
                    placeholder: `${name} 입력`,
                    onChange: (event: { target: { value: string } }) =>
                      setValues((all) => ({ ...all, [open.id]: { ...all[open.id], [name]: event.target.value } })),
                  };
                  return (
                    <div key={name} className="module-field">
                      <Label htmlFor={id}>{name}</Label>
                      {LONG.test(name) ? (
                        <Textarea
                          {...field}
                          ref={index === 0 ? setFirst : undefined}
                          rows={3}
                          size="sm"
                        />
                      ) : (
                        <Input
                          {...field}
                          ref={index === 0 ? setFirst : undefined}
                          size="sm"
                        />
                      )}
                    </div>
                  );
                })}
                {showMissing && missing.length > 0 && (
                  <p id={`${uid}-missing`} className="prompt-library-missing" role="alert">
                    <Icon name="triangle-alert" size={14} />
                    채우지 않은 변수가 {missing.length}개 있습니다: {missing.join(', ')}
                  </p>
                )}
              </section>
            ) : (
              <p className="module-muted">변수가 없는 프롬프트입니다. 그대로 복사해 쓰세요.</p>
            )}
            <section className="prompt-library-result" aria-labelledby={`${uid}-preview`}>
              <h3 id={`${uid}-preview`} className="prompt-library-section-title">
                미리보기
              </h3>
              <p className="prompt-library-filled" tabIndex={0} aria-label="채운 프롬프트 미리보기">
                {pieces(open.body).map((piece, index): ReactNode => {
                  if (!piece.variable) return <span key={index}>{piece.text}</span>;
                  const value = openValues[piece.variable]?.trim();
                  return value ? (
                    <mark key={`${index}-filled`} className="prompt-library-fill">
                      {value}
                    </mark>
                  ) : (
                    <span
                      key={`${index}-empty`}
                      className="prompt-library-var"
                      data-missing={showMissing || undefined}
                    >
                      {piece.variable}
                    </span>
                  );
                })}
              </p>
              <span className="module-small">{fill(open.body, openValues).length.toLocaleString('ko-KR')}자</span>
            </section>
          </div>
        )}
      </Modal>

      {/* Create */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        onOpen={() => requestAnimationFrame(() => titleRef.current?.focus())}
        size="md"
        title="새 프롬프트"
        footer={
          <>
            <Button variant="surface" onClick={() => setCreating(false)}>
              취소
            </Button>
            <Button color="primary" type="submit" form={`${uid}-create`}>
              저장
            </Button>
          </>
        }
      >
        <form id={`${uid}-create`} className="module-form" noValidate onSubmit={save}>
          <div className="module-field">
            <Label htmlFor={`${uid}-title`} required>
              제목
            </Label>
            <Input
              ref={titleRef}
              id={`${uid}-title`}
              className="module-fill"
              size="sm"
              maxLength={40}
              placeholder="예: 주간 보고서 초안"
              value={draft.title}
              color={draftError?.field === 'title' ? 'error' : undefined}
              aria-invalid={draftError?.field === 'title' || undefined}
              aria-describedby={draftError?.field === 'title' ? `${uid}-error` : undefined}
              onChange={(event) => {
                setDraft((current) => ({ ...current, title: event.target.value }));
                setDraftError(null);
              }}
            />
          </div>
          <div className="module-field">
            <Label htmlFor={`${uid}-tag`}>분류</Label>
            <Select
              id={`${uid}-tag`}
              size="sm"
              className="module-fill"
              value={draft.tag}
              onChange={(event) => setDraft((current) => ({ ...current, tag: event.target.value as Tag }))}
              options={TAGS.map((value) => ({ value, label: value }))}
            />
          </div>
          <div className="module-field">
            <Label htmlFor={`${uid}-body`} required>
              프롬프트
            </Label>
            <Textarea
              id={`${uid}-body`}
              className="module-fill"
              rows={5}
              size="sm"
              maxLength={1000}
              placeholder="{제품명}의 장점을 {말투} 말투로 소개해 줘."
              value={draft.body}
              color={draftError?.field === 'body' ? 'error' : undefined}
              aria-invalid={draftError?.field === 'body' || undefined}
              aria-describedby={`${uid}-body-hint${draftError?.field === 'body' ? ` ${uid}-error` : ''}`}
              onChange={(event) => {
                setDraft((current) => ({ ...current, body: event.target.value }));
                setDraftError(null);
              }}
            />
            <p id={`${uid}-body-hint`} className="module-small prompt-library-hint">
              바꿔 쓸 부분은 중괄호로 감싸세요. 예: {'{주제}'}
            </p>
            <div className="prompt-library-detected" aria-live="polite">
              {draftVars.length ? (
                <>
                  <span className="module-small">변수 {draftVars.length}개</span>
                  {draftVars.map((name) => (
                    <Badge key={name} size="sm" variant="outline" className="prompt-library-detected-var">
                      {name}
                    </Badge>
                  ))}
                </>
              ) : (
                <span className="module-small">아직 변수가 없습니다.</span>
              )}
            </div>
          </div>
          {draftError && (
            <Alert
              id={`${uid}-error`}
              color="error"
              icon={<Icon name="triangle-alert" size={16} />}
              description={draftError.message}
            />
          )}
        </form>
      </Modal>
    </div>
  );
}
