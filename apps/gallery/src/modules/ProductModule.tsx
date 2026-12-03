import './product.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  Accordion,
  AutoHeight,
  Avatar,
  Badge,
  Button,
  Carousel,
  Icon,
  Join,
  Progress,
  Radio,
  Rating,
  Select,
  toast,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

const colors = [
  { id: 'black', label: '블랙' },
  { id: 'charcoal', label: '차콜' },
  { id: 'gray', label: '그레이' },
  { id: 'ivory', label: '아이보리' },
];
const sizes = [
  { id: 'mini', label: '미니', detail: '24 × 20cm' },
  { id: 'small', label: '스몰', detail: '30 × 26cm' },
  { id: 'medium', label: '미디엄', detail: '36 × 32cm' },
  { id: 'large', label: '라지', detail: '42 × 38cm' },
];
/** color → sold-out sizes */
const soldOut: Record<string, string[]> = { black: ['mini'], ivory: ['large', 'mini'] };
const slides = [
  { id: 'front', label: '정면', pattern: 'dots' },
  { id: 'side', label: '측면', pattern: 'stripes' },
  { id: 'detail', label: '손잡이 디테일', pattern: 'grid' },
  { id: 'fabric', label: '원단', pattern: 'plain' },
];
const distribution = [
  { score: 5, count: 94 },
  { score: 4, count: 22 },
  { score: 3, count: 8 },
  { score: 2, count: 3 },
  { score: 1, count: 1 },
];
const reviewTotal = distribution.reduce((sum, row) => sum + row.count, 0);
const average = distribution.reduce((sum, row) => sum + row.score * row.count, 0) / reviewTotal;
const DAY = 86_400_000;
const reviews = [
  {
    id: 'r1',
    name: '박지우',
    score: 5,
    ago: 1,
    option: '차콜 / 미디엄',
    text: '노트북(14인치)이랑 텀블러까지 넉넉하게 들어가요. 바닥이 단단해서 내려놓아도 모양이 무너지지 않는 게 제일 좋네요.',
    helpful: 24,
  },
  {
    id: 'r2',
    name: '김하은',
    score: 5,
    ago: 3,
    option: '아이보리 / 스몰',
    text: '색이 사진보다 살짝 따뜻한 톤이에요. 가볍고 어깨끈 길이가 딱 좋아서 출퇴근용으로 매일 들고 다닙니다.',
    helpful: 12,
  },
  {
    id: 'r3',
    name: '이준서',
    score: 4,
    ago: 6,
    option: '블랙 / 라지',
    text: '수납은 최고인데 안쪽 포켓이 하나뿐이라 조금 아쉬워요. 그래도 이 가격에 이 정도 마감이면 만족합니다.',
    helpful: 8,
  },
  {
    id: 'r4',
    name: '최서아',
    score: 5,
    ago: 9,
    option: '그레이 / 미디엄',
    text: '두 번째 구매예요. 세탁기에 돌려도 형태가 잘 유지돼요.',
    helpful: 5,
  },
  {
    id: 'r5',
    name: '정도현',
    score: 3,
    ago: 14,
    option: '차콜 / 라지',
    text: '라지는 생각보다 커서 여행용으로 쓰고 있어요. 평소 들기엔 미디엄을 추천합니다.',
    helpful: 17,
  },
  {
    id: 'r6',
    name: '한유진',
    score: 2,
    ago: 21,
    option: '아이보리 / 미디엄',
    text: '밝은 색이라 그런지 2주 만에 바닥 모서리에 때가 탔어요. 어두운 색을 고르시는 걸 추천해요.',
    helpful: 9,
  },
];
const won = (value: number) => `₩${value.toLocaleString('ko-KR')}`;
const PRICE = 59000;
const ORIGINAL = 79000;
const STOCK = 5;

/* ---- Module ---------------------------------------------------------- */

function ProductFigure({ pattern, color }: { pattern: string; color: string }) {
  return (
    <span className="product-figure" data-pattern={pattern}>
      {/* The product keeps its real color in both themes: tokens resolve in a light scope */}
      <span className="product-plate" data-theme="neowave-light" data-color={color}>
        <span key={color} className="product-bag" aria-hidden="true">
          <Icon name="shopping-bag" size={96} strokeWidth={1.25} className="product-bag-fill" />
          <Icon name="shopping-bag" size={96} strokeWidth={1.25} className="product-bag-line" />
        </span>
      </span>
    </span>
  );
}

export function ProductModule() {
  const uid = useId();
  const carouselRef = useRef<HTMLDivElement>(null);
  const reviewsRef = useRef<HTMLElement>(null);
  const [slide, setSlide] = useState(0);
  const [color, setColor] = useState('charcoal');
  const [size, setSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(0); // >0 = invalid; the number replays the shake
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<'idle' | 'loading' | 'done'>('idle');
  const [liked, setLiked] = useState(false);
  const [filter, setFilter] = useState<number | null>(null);
  const [sort, setSort] = useState('recent');
  const [helpful, setHelpful] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Which slide is showing (scroll-snap, arrows, swipe or thumbnails)
  useEffect(() => {
    const node = carouselRef.current;
    if (!node) return;
    const onScroll = () => setSlide(Math.round(node.scrollLeft / Math.max(1, node.clientWidth)));
    node.addEventListener('scroll', onScroll, { passive: true });
    return () => node.removeEventListener('scroll', onScroll);
  }, []);
  const goTo = (index: number) => {
    const node = carouselRef.current;
    const target = node?.children[index];
    if (!node || !(target instanceof HTMLElement)) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollTo({ left: target.offsetLeft - node.offsetLeft, behavior: reduced ? 'auto' : 'smooth' });
    setSlide(index);
  };

  const colorLabel = colors.find((item) => item.id === color)!.label;
  const sizeLabel = sizes.find((item) => item.id === size)?.label;
  const unavailable = soldOut[color] ?? [];

  const addToCart = () => {
    if (!size) {
      setSizeError((count) => count + 1);
      return;
    }
    setCart('loading');
    timer.current = window.setTimeout(() => {
      setCart('done');
      toast.show({
        color: 'success',
        title: '장바구니에 담았습니다',
        description: `캔버스 데일리 토트백 · ${colorLabel} / ${sizeLabel} · ${quantity}개`,
        placement: 'bottom-end',
      });
      timer.current = window.setTimeout(() => setCart('idle'), 2400);
    }, 900);
  };

  const shown = reviews
    .filter((review) => filter === null || review.score === filter)
    .sort(
      (a, b) =>
        (sort === 'high' ? b.score - a.score : sort === 'low' ? a.score - b.score : 0) || a.ago - b.ago,
    );

  return (
    <div className="product">
      <div className="product-main">
        <div className="product-gallery">
          <Carousel
            ref={carouselRef}
            showControls
            tabIndex={0}
            aria-label="상품 이미지"
            className="product-carousel"
            itemClassName="product-slide"
            items={slides.map((item) => ({
              id: `${uid}-${item.id}`,
              content: (
                <figure className="product-slide-figure" aria-label={`${colorLabel} ${item.label}`}>
                  <ProductFigure pattern={item.pattern} color={color} />
                  <figcaption className="product-slide-caption">{item.label}</figcaption>
                </figure>
              ),
            }))}
          />
          <div className="product-thumbs" role="group" aria-label="이미지 선택">
            {slides.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="product-thumb"
                data-slide={item.id}
                aria-label={`${index + 1}번째 이미지: ${item.label}`}
                aria-current={slide === index || undefined}
                onClick={() => goTo(index)}
              >
                <ProductFigure pattern={item.pattern} color={color} />
              </button>
            ))}
          </div>
        </div>

        <div className="product-info">
          <div className="product-heading">
            <span className="product-brand">NEOWAVE STUDIO</span>
            <h3 className="product-title">캔버스 데일리 토트백</h3>
            <div className="product-rating-row">
              <Rating
                readOnly
                half
                size="xs"
                value={Math.round(average * 2) / 2}
                aria-label={`평점 5점 중 ${average.toFixed(1)}점`}
              />
              <strong>{average.toFixed(1)}</strong>
              <Button
                size="xs"
                variant="link"
                className="product-review-link"
                onClick={() =>
                  reviewsRef.current?.scrollIntoView({
                    block: 'start',
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                      ? 'auto'
                      : 'smooth',
                  })
                }
              >
                리뷰 {reviewTotal}개
              </Button>
            </div>
          </div>
          <div className="product-price">
            <Badge variant="soft" color="error" size="sm">
              {Math.round((1 - PRICE / ORIGINAL) * 100)}%
            </Badge>
            <strong>{won(PRICE)}</strong>
            <s aria-label={`정가 ${won(ORIGINAL)}`}>{won(ORIGINAL)}</s>
          </div>
          <p className="product-shipping">
            <Icon name="package" size={14} />
            무료 배송 · 오후 2시 전 주문 시 오늘 출발
          </p>

          <fieldset className="product-option">
            <legend>
              색상 <span className="product-option-value">{colorLabel}</span>
            </legend>
            <div className="product-swatches">
              {colors.map((item) => (
                <label key={item.id} className="product-swatch" title={item.label}>
                  <Radio
                    name={`${uid}-color`}
                    value={item.id}
                    className="product-swatch-radio"
                    checked={color === item.id}
                    aria-label={item.label}
                    onChange={() => {
                      setColor(item.id);
                      if (size && soldOut[item.id]?.includes(size)) setSize(null);
                    }}
                  />
                  <span
                    className="product-swatch-chip"
                    data-theme="neowave-light"
                    data-color={item.id}
                    aria-hidden="true"
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="product-option" data-invalid={sizeError > 0 || undefined}>
            <legend>
              사이즈 <span className="product-option-value">{sizeLabel ?? '선택해 주세요'}</span>
            </legend>
            <div key={sizeError} className="product-size-row">
              <Join aria-label="사이즈" className="product-sizes">
                {sizes.map((item) => {
                  const out = unavailable.includes(item.id);
                  return (
                    <Button
                      key={item.id}
                      size="sm"
                      variant="outline"
                      aria-pressed={size === item.id}
                      aria-describedby={sizeError > 0 ? `${uid}-size-error` : undefined}
                      disabled={out}
                      title={out ? `${item.label} 품절` : item.detail}
                      onClick={() => {
                        setSize(item.id);
                        setSizeError(0);
                      }}
                    >
                      {item.label}
                      {out && <span className="nw-sr-only"> (품절)</span>}
                    </Button>
                  );
                })}
              </Join>
            </div>
            {sizeError > 0 ? (
              <p id={`${uid}-size-error`} className="product-error" role="alert">
                <Icon name="triangle-alert" size={14} />
                사이즈를 선택해 주세요.
              </p>
            ) : (
              <p className="module-small">
                {size
                  ? sizes.find((item) => item.id === size)!.detail
                  : '품절된 사이즈는 선택할 수 없습니다.'}
              </p>
            )}
          </fieldset>

          <div className="product-quantity">
            <span className="product-option-label" id={`${uid}-qty`}>
              수량
            </span>
            <Join aria-labelledby={`${uid}-qty`}>
              <Button
                size="sm"
                variant="outline"
                shape="square"
                aria-label="수량 줄이기"
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => value - 1)}
              >
                <Icon name="minus" size={14} />
              </Button>
              <Join.Item
                as="output"
                className="product-quantity-value"
                aria-live="polite"
                aria-label={`수량 ${quantity}개`}
              >
                {quantity}
              </Join.Item>
              <Button
                size="sm"
                variant="outline"
                shape="square"
                aria-label="수량 늘리기"
                disabled={quantity >= STOCK}
                onClick={() => setQuantity((value) => value + 1)}
              >
                <Icon name="plus" size={14} />
              </Button>
            </Join>
            <span className="module-small">
              {quantity >= STOCK ? `1인 최대 ${STOCK}개` : `남은 수량 ${STOCK * 3}개`}
            </span>
            <strong className="product-total" aria-live="polite">
              {won(PRICE * quantity)}
            </strong>
          </div>

          <div className="product-cta">
            <Button
              color="primary"
              className="product-add"
              data-state={cart}
              loading={cart === 'loading'}
              leftIcon={
                cart === 'done' ? (
                  <Icon name="check" size={16} className="product-add-check" />
                ) : (
                  <Icon name="shopping-bag" size={16} />
                )
              }
              onClick={cart === 'idle' ? addToCart : undefined}
              aria-disabled={cart !== 'idle' || undefined}
            >
              {cart === 'loading' ? '담는 중…' : cart === 'done' ? '장바구니에 담았어요' : '장바구니 담기'}
            </Button>
            <Button
              variant="outline"
              shape="square"
              className="product-like"
              aria-pressed={liked}
              aria-label="찜하기"
              onClick={() => setLiked((value) => !value)}
            >
              <Icon name="heart" size={18} />
            </Button>
          </div>

          <Accordion
            variant="ghost"
            icon="plus"
            className="product-details"
            items={[
              {
                id: 'info',
                title: '상품 정보',
                content: (
                  <ul className="product-spec">
                    <li>
                      <span>소재</span>겉감 코튼 캔버스 100% · 안감 폴리 100%
                    </li>
                    <li>
                      <span>수납</span>노트북 포켓(14인치), 안쪽 지퍼 포켓 1개
                    </li>
                    <li>
                      <span>무게</span>미디엄 기준 420g
                    </li>
                    <li>
                      <span>제조</span>대한민국 · 2026년 10월
                    </li>
                  </ul>
                ),
              },
              {
                id: 'delivery',
                title: '배송 · 교환 · 반품',
                content: (
                  <p className="module-small">
                    CJ대한통운으로 1~2일 안에 도착합니다. 받은 날로부터 7일 안에 무료로 교환·반품할 수 있으며,
                    사용 흔적이 있으면 반품이 어려울 수 있어요.
                  </p>
                ),
              },
            ]}
          />
        </div>
      </div>

      <section ref={reviewsRef} className="product-reviews" aria-labelledby={`${uid}-reviews`}>
        <h4 id={`${uid}-reviews`} className="product-reviews-title">
          리뷰 <span>{reviewTotal}</span>
        </h4>
        <div className="product-summary">
          <div className="product-score">
            <strong>{average.toFixed(1)}</strong>
            <Rating
              readOnly
              half
              size="sm"
              value={Math.round(average * 2) / 2}
              aria-label={`평균 ${average.toFixed(1)}점`}
            />
            <span className="module-small">리뷰 {reviewTotal}개 · 재구매 61%</span>
          </div>
          <ul className="product-bars" aria-label="평점 분포 — 눌러서 걸러 보기">
            {distribution.map((row) => (
              <li key={row.score}>
                <button
                  type="button"
                  className="product-bar"
                  aria-pressed={filter === row.score}
                  aria-label={`${row.score}점 ${row.count}개${filter === row.score ? ', 필터 해제' : ', 이 평점만 보기'}`}
                  onClick={() => setFilter((current) => (current === row.score ? null : row.score))}
                >
                  <span className="product-bar-label">
                    <Icon name="star" size={12} />
                    {row.score}
                  </span>
                  <Progress
                    size="sm"
                    color={filter === row.score ? 'primary' : 'neutral'}
                    value={row.count}
                    max={reviewTotal}
                    aria-hidden="true"
                    className="product-bar-track"
                  />
                  <span className="product-bar-count">{row.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="product-review-toolbar">
          <span className="module-small" aria-live="polite">
            {filter === null ? `최근 리뷰 ${shown.length}개` : `최근 리뷰 중 ${filter}점 ${shown.length}개`}
          </span>
          {filter !== null && (
            <Button
              size="xs"
              variant="ghost"
              leftIcon={<Icon name="x" size={12} />}
              onClick={() => setFilter(null)}
            >
              필터 해제
            </Button>
          )}
          <Select
            size="sm"
            aria-label="리뷰 정렬"
            className="product-review-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            options={[
              { value: 'recent', label: '최신순' },
              { value: 'high', label: '평점 높은순' },
              { value: 'low', label: '평점 낮은순' },
            ]}
          />
        </div>

        <AutoHeight>
          {shown.length === 0 ? (
            <div className="product-review-empty">
              <Icon name="message-square-more" size={22} />
              <span>최근 리뷰 중 {filter}점 리뷰가 없습니다.</span>
              <Button size="xs" variant="surface" onClick={() => setFilter(null)}>
                전체 리뷰 보기
              </Button>
            </div>
          ) : (
            <ul key={`${filter}-${sort}`} className="product-review-list" id={`${uid}-review-list`}>
              {(expanded ? shown : shown.slice(0, 3)).map((review, index) => {
                const marked = helpful.includes(review.id);
                const date = new Date(Date.now() - review.ago * DAY);
                return (
                  <li key={review.id} className="product-review" style={{ '--i': index } as CSSProperties}>
                    <div className="product-review-head">
                      <Avatar size="xs" initials={review.name.slice(1)} color="neutral" />
                      <div className="product-review-who">
                        <strong>{review.name.slice(0, 1)}**</strong>
                        <span className="module-small">
                          {date.getMonth() + 1}월 {date.getDate()}일 · {review.option}
                        </span>
                      </div>
                      <Rating
                        readOnly
                        size="xs"
                        value={review.score}
                        aria-label={`5점 중 ${review.score}점`}
                      />
                    </div>
                    <p className="product-review-text">{review.text}</p>
                    <Button
                      size="xs"
                      variant={marked ? 'soft' : 'ghost'}
                      aria-pressed={marked}
                      leftIcon={<Icon name="heart" size={12} />}
                      onClick={() =>
                        setHelpful((current) =>
                          marked ? current.filter((id) => id !== review.id) : [...current, review.id],
                        )
                      }
                    >
                      도움돼요 {review.helpful + (marked ? 1 : 0)}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </AutoHeight>
        {shown.length > 3 && (
          <Button
            size="sm"
            variant="surface"
            className="product-more"
            aria-expanded={expanded}
            aria-controls={`${uid}-review-list`}
            rightIcon={<Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={14} />}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? '리뷰 접기' : `리뷰 ${shown.length - 3}개 더 보기`}
          </Button>
        )}
      </section>
    </div>
  );
}
