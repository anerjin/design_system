import './review-write.css';
import { useId, useRef, useState, type FormEvent } from 'react';
import { Badge, Button, EmptyState, FieldsetHint, Icon, Label, Progress, Rating, Textarea, type IconName } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { longDate } from '../shared/time';
import { useUploads, type Upload } from '../shared/upload';

/*
 * 리뷰 쓰기 — 산 물건에 별점(필수) · 항목별 점수 · 글(최소 글자 수, 글자 수 세기) · 사진(5장, 올리는 중 · 너무 큰 파일 오류)을
 * 남기고 등록한다. 등록하면 적립 포인트와 올라간 리뷰 미리보기, 고치기 · 새로 쓰기.
 * 검증: 별점 없음 · 글이 짧음 · 사진이 아직 오르는 중 → 첫 오류 칸으로 포커스.
 */

export interface ReviewWriteProduct {
  name: string;
  /** 고른 옵션 — ‘차콜 / M’ */
  option?: string;
  purchasedAt: number;
  icon?: IconName;
}

export interface ReviewAspect {
  id: string;
  label: string;
}

export interface ReviewWriteValue {
  rating: number;
  scores: Record<string, number>;
  text: string;
  photos: Upload[];
}

export interface ReviewWriteModuleProps {
  product?: ReviewWriteProduct;
  /** 항목별 점수(선택) @default 품질 · 배송 · 포장 */
  aspects?: ReviewAspect[];
  /** @default 20 */
  minLength?: number;
  /** @default 1000 */
  maxLength?: number;
  /** @default 5 */
  maxPhotos?: number;
  /** 적립 포인트 — 글 리뷰 · 사진을 더하면 @default { text: 100, photo: 300 } */
  points?: { text: number; photo: number };
  onSubmit?: (value: ReviewWriteValue) => void;
}

const DEFAULT_PRODUCT: ReviewWriteProduct = {
  name: '울 블렌드 오버핏 니트',
  option: '차콜 / M',
  purchasedAt: Date.now() - 6 * 86_400_000,
  icon: 'shopping-bag',
};
const DEFAULT_ASPECTS: ReviewAspect[] = [
  { id: 'quality', label: '품질' },
  { id: 'delivery', label: '배송' },
  { id: 'packaging', label: '포장' },
];
const SCORE_WORD = ['', '별로예요', '그저 그래요', '보통이에요', '좋아요', '최고예요'];
const IDEAS = ['사이즈가 어땠나요?', '색은 사진과 같았나요?', '어떤 분께 추천하나요?'];
/** 데모 — 그림 파일이 없어도 사진을 넣어 볼 수 있게 */
const SAMPLE_PHOTOS = [
  { name: '착용샷.jpg', size: 1_820_000, type: 'image/jpeg' },
  { name: '소재 클로즈업.jpg', size: 2_430_000, type: 'image/jpeg' },
  { name: '포장 상태.png', size: 960_000, type: 'image/png' },
];

type Errors = Partial<Record<'rating' | 'text' | 'photos', string>>;

export function ReviewWriteModule({
  product = DEFAULT_PRODUCT,
  aspects = DEFAULT_ASPECTS,
  minLength = 20,
  maxLength = 1000,
  maxPhotos = 5,
  points = { text: 100, photo: 300 },
  onSubmit,
}: ReviewWriteModuleProps) {
  const id = useId();
  const [rating, setRating] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<ReviewWriteValue | null>(null);
  const [announcement, announce] = useAnnouncer();
  const uploads = useUploads({ max: maxPhotos, maxBytes: 10 * 1024 * 1024, preview: true, onAnnounce: announce });
  const ratingRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sampleNext = useRef(0);

  const photos = uploads.files;
  const length = text.trim().length;
  const earn = points.text + (uploads.done.length ? points.photo : 0);

  const validate = (): Errors => {
    const next: Errors = {};
    if (!rating) next.rating = '별점을 골라 주세요.';
    if (length < minLength) next.text = length ? `${minLength - length}자 더 써 주세요. (${minLength}자 이상)` : `${minLength}자 이상 써 주세요.`;
    if (uploads.uploading) next.photos = '사진이 아직 올라가는 중이에요. 잠시 뒤 등록해 주세요.';
    return next;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (next.rating) {
      ratingRef.current?.querySelector<HTMLInputElement>('.nw-rating__item')?.focus();
      announce(next.rating);
      return;
    }
    if (next.text) {
      textRef.current?.focus();
      announce(next.text);
      return;
    }
    if (next.photos) {
      addRef.current?.focus();
      announce(next.photos);
      return;
    }
    setPending(true);
    window.setTimeout(() => {
      const value: ReviewWriteValue = { rating, scores, text: text.trim(), photos: uploads.done };
      setPending(false);
      setDone(value);
      onSubmit?.(value);
      announce(`리뷰를 등록했습니다. ${formatNumber(earn)}포인트를 적립했습니다.`);
      requestAnimationFrame(() => titleRef.current?.focus());
    }, 700);
  };

  const reset = () => {
    setRating(0);
    setScores({});
    setText('');
    setErrors({});
    uploads.clear();
    setDone(null);
    announce('새 리뷰를 씁니다.');
  };

  const removePhoto = (photo: Upload, index: number) => {
    uploads.remove(photo.id);
    announce(`${photo.name}을(를) 뺐습니다.`);
    // 누른 ✕가 사라지므로 옆 사진의 ✕, 없으면 사진 추가 버튼으로
    requestAnimationFrame(() => {
      const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-review-photos="${id}"] .review-write-photo-remove`);
      (buttons[Math.min(index, buttons.length - 1)] ?? addRef.current)?.focus();
    });
  };

  const errorId = (key: keyof Errors) => `${id}-${key}-error`;
  const hint = (key: keyof Errors) =>
    errors[key] ? (
      <FieldsetHint id={errorId(key)} color="error" icon key={errors[key]}>
        {errors[key]}
      </FieldsetHint>
    ) : null;

  /* ---- 등록 끝 ---------------------------------------------------------- */
  if (done) {
    return (
      <div className="review-write review-write--done">
        <EmptyState
          size="sm"
          color="success"
          icon={<Icon name="circle-check" size={28} />}
          title={
            <span ref={titleRef} tabIndex={-1} className="review-write-done-title">
              리뷰를 등록했어요
            </span>
          }
          description={`${formatNumber(points.text + (done.photos.length ? points.photo : 0))}P를 적립했어요${done.photos.length ? ' (사진 리뷰 포함)' : ''}. 다른 구매자에게 큰 도움이 돼요.`}
        />
        <article className="review-write-preview" aria-label="등록한 리뷰">
          <div className="review-write-preview-head">
            <Rating readOnly size="sm" value={done.rating} />
            <strong>{SCORE_WORD[done.rating]}</strong>
            <span className="module-small">{product.option}</span>
          </div>
          {Object.keys(done.scores).length > 0 && (
            <ul className="review-write-preview-scores">
              {aspects
                .filter((a) => done.scores[a.id])
                .map((a) => (
                  <li key={a.id}>
                    <span className="module-small">{a.label}</span> {SCORE_WORD[done.scores[a.id]]}
                  </li>
                ))}
            </ul>
          )}
          <p className="review-write-preview-text">{done.text}</p>
          {done.photos.length > 0 && (
            <ul className="review-write-preview-photos" aria-label={`사진 ${done.photos.length}장`}>
              {done.photos.map((photo) => (
                <li key={photo.id}>{photo.url ? <img src={photo.url} alt="" /> : <Icon name="image" size={18} />}</li>
              ))}
            </ul>
          )}
        </article>
        <div className="module-row review-write-done-actions">
          <Button size="sm" variant="surface" onClick={() => setDone(null)}>
            고치기
          </Button>
          <Button size="sm" color="primary" onClick={reset}>
            새 리뷰 쓰기
          </Button>
        </div>
        <LiveRegion message={announcement} />
      </div>
    );
  }

  /* ---- 쓰기 -------------------------------------------------------------- */
  return (
    <form className="review-write" onSubmit={submit} noValidate>
      <div className="review-write-product">
        <span className="review-write-thumb" aria-hidden="true">
          <Icon name={product.icon ?? 'package'} size={22} />
        </span>
        <span className="review-write-product-text">
          <strong>{product.name}</strong>
          <span className="module-small">
            {product.option && `${product.option} · `}
            {longDate(product.purchasedAt)} 구매
          </span>
        </span>
      </div>

      <div className="review-write-overall">
        <span id={`${id}-rating-label`} className="review-write-label">
          이 상품 어떠셨나요? <span className="review-write-required" aria-hidden="true">*</span>
        </span>
        <div
          ref={ratingRef}
          role="radiogroup"
          aria-labelledby={`${id}-rating-label`}
          aria-required="true"
          aria-invalid={!!errors.rating || undefined}
          aria-describedby={errors.rating ? errorId('rating') : undefined}
          className="review-write-stars"
        >
          <Rating
            size="lg"
            value={rating}
            onChange={(value) => {
              setRating(value);
              if (errors.rating) setErrors((e) => ({ ...e, rating: undefined }));
            }}
          />
          <span key={rating} className="review-write-word" aria-hidden={!rating}>
            {rating ? SCORE_WORD[rating] : '별을 눌러 주세요'}
          </span>
        </div>
        {hint('rating')}
      </div>

      {aspects.length > 0 && (
        <fieldset className="review-write-aspects">
          <legend className="review-write-label">
            항목별 점수 <span className="module-small">(선택)</span>
          </legend>
          {aspects.map((aspect) => (
            <div key={aspect.id} className="review-write-aspect">
              <span id={`${id}-${aspect.id}`}>{aspect.label}</span>
              <div role="radiogroup" aria-labelledby={`${id}-${aspect.id}`}>
                <Rating size="sm" value={scores[aspect.id] ?? 0} onChange={(value) => setScores((s) => ({ ...s, [aspect.id]: value }))} />
              </div>
              <span className="module-small review-write-aspect-word">{scores[aspect.id] ? SCORE_WORD[scores[aspect.id]] : ''}</span>
            </div>
          ))}
        </fieldset>
      )}

      <div className="module-field">
        <Label htmlFor={`${id}-text`} required>
          리뷰
        </Label>
        <Textarea
          ref={textRef}
          id={`${id}-text`}
          rows={5}
          maxLength={maxLength}
          showCount
          countWarnAt={0.9}
          placeholder={`${minLength}자 이상 써 주세요. 좋았던 점, 아쉬운 점을 구체적으로 남기면 도움이 돼요.`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (errors.text && e.target.value.trim().length >= minLength) setErrors((x) => ({ ...x, text: undefined }));
          }}
          aria-invalid={!!errors.text || undefined}
          aria-describedby={errors.text ? errorId('text') : undefined}
        />
        {hint('text')}
        <div className="review-write-ideas" role="group" aria-label="쓸거리">
          {IDEAS.map((idea) => (
            <Button
              key={idea}
              size="xs"
              variant="outline"
              onClick={() => {
                setText((t) => (t.trim() ? `${t.trimEnd()}\n${idea} ` : `${idea} `));
                textRef.current?.focus();
              }}
            >
              {idea}
            </Button>
          ))}
        </div>
      </div>

      <div className="module-field">
        <span id={`${id}-photos-label`} className="review-write-label">
          사진 <span className="module-small">({photos.length}/{maxPhotos}, 한 장에 10MB까지 · 사진 리뷰 +{formatNumber(points.photo)}P)</span>
        </span>
        <ul className="review-write-photos" aria-labelledby={`${id}-photos-label`} data-review-photos={id}>
          {photos.map((photo, index) => (
            <li key={photo.id} className="review-write-photo" data-error={photo.error ? '' : undefined}>
              {photo.url ? <img src={photo.url} alt={photo.name} /> : <Icon name={photo.error ? 'triangle-alert' : 'image'} size={20} aria-label={photo.name} />}
              {!photo.error && photo.progress < 100 && (
                <Progress className="review-write-photo-progress" value={photo.progress} size="xs" aria-label={`${photo.name} 올리는 중`} />
              )}
              <Button
                size="xs"
                shape="circle"
                variant="surface"
                className="review-write-photo-remove"
                aria-label={`${photo.name} 빼기`}
                onClick={() => removePhoto(photo, index)}
              >
                <Icon name="x" size={12} />
              </Button>
              {photo.error && <span className="review-write-photo-error">{photo.error}</span>}
            </li>
          ))}
          {photos.length < maxPhotos && (
            <li>
              <button
                ref={addRef}
                type="button"
                className="review-write-photo-add"
                aria-describedby={errors.photos ? errorId('photos') : undefined}
                onClick={() => fileRef.current?.click()}
              >
                <Icon name="camera" size={20} />
                <span>사진 추가</span>
              </button>
            </li>
          )}
        </ul>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            uploads.add(e.target.files);
            setErrors((x) => ({ ...x, photos: undefined }));
            e.target.value = '';
          }}
        />
        {hint('photos')}
        {photos.length < maxPhotos && (
          <Button
            size="xs"
            variant="link"
            inline
            className="review-write-sample"
            onClick={() => {
              const sample = SAMPLE_PHOTOS[sampleNext.current % SAMPLE_PHOTOS.length];
              sampleNext.current += 1;
              uploads.add([sample]);
            }}
          >
            그림 파일이 없으면 샘플 사진 넣기
          </Button>
        )}
      </div>

      <div className="review-write-foot">
        <span className="review-write-earn">
          <Badge size="sm" variant="soft" key={earn} className="review-write-earn-badge">
            +{formatNumber(earn)}P
          </Badge>
          <span className="module-small">{uploads.done.length ? '사진 리뷰 포인트 포함' : `사진을 더하면 +${formatNumber(points.photo)}P`}</span>
        </span>
        <Button type="submit" size="sm" color="primary" loading={pending}>
          리뷰 등록
        </Button>
      </div>
      <LiveRegion message={announcement} />
    </form>
  );
}
