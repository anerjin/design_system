import './feedback.css';
import { useId, useRef, useState } from 'react';
import {
  AutoHeight,
  Badge,
  Button,
  Checkbox,
  Filter,
  FieldsetHint,
  Icon,
  IconTile,
  Input,
  Label,
  Rating,
  Textarea,
} from '@neowave/core';
import { notify } from '../shared/toast';

const MAX = 500;
const LABELS = ['', '아쉬워요', '그저 그래요', '괜찮아요', '좋아요', '최고예요'];
const TOPICS = [
  { value: 'design', label: '디자인' },
  { value: 'speed', label: '속도' },
  { value: 'feature', label: '기능 제안' },
  { value: 'bug', label: '오류' },
  { value: 'etc', label: '기타' },
];

export interface FeedbackTopic {
  value: string;
  label: string;
}

export interface FeedbackValues {
  rating: number;
  topic: string;
  text: string;
  email: string;
}

export interface FeedbackModuleProps {
  /** 별점을 묻는다 — 끄면 주제나 의견 중 하나만 있어도 보낼 수 있다 @default true */
  rating?: boolean;
  /** @default '이번 경험은 어떠셨나요?' */
  ratingLabel?: string;
  /** 주제 칩 @default 디자인 · 속도 · 기능 제안 · 오류 · 기타 */
  topics?: readonly FeedbackTopic[];
  /** @default '어떤 부분에 대한 의견인가요?' */
  topicLabel?: string;
  /** @default '자세한 의견 (선택)' */
  textLabel?: string;
  /** @default '좋았던 점이나 불편했던 점을 알려 주세요.' */
  placeholder?: string;
  /** "답변을 이메일로 받을게요" @default true */
  reply?: boolean;
  /** 보낸 뒤(가짜 지연 뒤 부른다) */
  onSubmit?: (values: FeedbackValues) => void;
  /** @default '소중한 의견 감사합니다' */
  thanksTitle?: string;
  /** @default '보내 주신 내용은 다음 업데이트를 정할 때 함께 살펴봅니다.' */
  thanksText?: string;
  /** 폼 이름(화면 낭독기) @default '피드백 작성' */
  label?: string;
}

export function FeedbackModule({
  rating: askRating = true,
  ratingLabel = '이번 경험은 어떠셨나요?',
  topics = TOPICS,
  topicLabel = '어떤 부분에 대한 의견인가요?',
  textLabel = '자세한 의견 (선택)',
  placeholder = '좋았던 점이나 불편했던 점을 알려 주세요.',
  reply: askReply = true,
  onSubmit,
  thanksTitle = '소중한 의견 감사합니다',
  thanksText = '보내 주신 내용은 다음 업데이트를 정할 때 함께 살펴봅니다.',
  label = '피드백 작성',
}: FeedbackModuleProps = {}) {
  const id = useId();
  const [rating, setRating] = useState(0);
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('');
  const [reply, setReply] = useState(false);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ rating: number; topic: string } | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [emailError, setEmailError] = useState('');
  const emailRef = useRef<HTMLInputElement>(null);
  const left = MAX - text.length;
  const ready = askRating ? rating > 0 : Boolean(topic || text.trim());

  // Filter가 자체 <form>을 쓰므로 바깥은 form이 아니다 — 보내기에서 직접 확인한다
  const submit = () => {
    if (!ready || sending) return;
    if (reply && !emailRef.current?.checkValidity()) {
      setEmailError('답변 받을 이메일 주소를 확인해 주세요.');
      emailRef.current?.focus();
      return;
    }
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setSent({ rating, topic });
      onSubmit?.({ rating, topic, text: text.trim(), email: reply ? email.trim() : '' });
      notify.success('피드백을 보냈습니다. 고맙습니다!', { autoClose: 3000 });
    }, 700);
  };

  const reset = () => {
    setRating(0);
    setTopic('');
    setText('');
    setReply(false);
    setEmail('');
    setEmailError('');
    setSent(null);
    setFormKey((key) => key + 1);
  };

  return (
    <AutoHeight>
      {sent ? (
        <div className="feedback-thanks" role="status">
          <IconTile name="heart" size="xl" shape="circle" tone="ink" className="feedback-thanks-icon" />
          <strong>{thanksTitle}</strong>
          <span className="module-muted">
            {askRating && `${LABELS[sent.rating]} · `}
            {topics.find((t) => t.value === sent.topic)?.label ?? '주제 없음'}
          </span>
          <span className="module-small">{thanksText}</span>
          <Button size="sm" variant="surface" onClick={reset}>
            의견 하나 더 남기기
          </Button>
        </div>
      ) : (
        <div key={formKey} className="feedback" role="group" aria-label={label}>
          {askRating && (
            <div className="feedback-rating">
              <span className="feedback-label" id={`${id}-rating`}>
                {ratingLabel}
              </span>
              <div className="feedback-rating-row">
                <Rating name={`${id}-stars`} value={rating} onChange={setRating} size="lg" aria-labelledby={`${id}-rating`} />
                <span key={rating} className="feedback-rating-text" aria-live="polite">
                  {rating ? LABELS[rating] : '별을 눌러 평가해 주세요'}
                </span>
              </div>
            </div>
          )}

          <div className="module-field">
            <span className="feedback-label">{topicLabel}</span>
            <Filter name={`${id}-topic`} options={[...topics]} value={topic} onChange={setTopic} />
          </div>

          <div className="module-field">
            <Label htmlFor={`${id}-text`}>{textLabel}</Label>
            <Textarea
              id={`${id}-text`}
              className="module-fill"
              rows={4}
              maxLength={MAX}
              placeholder={placeholder}
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-describedby={`${id}-count`}
            />
            <span id={`${id}-count`} className="feedback-count" data-low={left <= 50 || undefined}>
              {text.length} / {MAX}
            </span>
          </div>

          {askReply && <Checkbox label="답변을 이메일로 받을게요" checked={reply} onChange={(event) => setReply(event.target.checked)} />}
          <AutoHeight>
            {askReply && reply && (
              <div className="module-field feedback-email">
                <Label htmlFor={`${id}-email`} required>
                  이메일
                </Label>
                <Input
                  ref={emailRef}
                  className="module-fill"
                  id={`${id}-email`}
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  aria-invalid={emailError ? true : undefined}
                  aria-describedby={emailError ? `${id}-email-error` : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError('');
                  }}
                  onKeyDown={(event) => event.key === 'Enter' && submit()}
                />
                {emailError && (
                  <FieldsetHint key={emailError} id={`${id}-email-error`} color="error" role="alert">
                    {emailError}
                  </FieldsetHint>
                )}
              </div>
            )}
          </AutoHeight>

          <div className="module-row">
            {askRating && rating ? (
              <Badge size="sm" variant="soft">
                별점 {rating}점
              </Badge>
            ) : !askRating && ready ? (
              <span />
            ) : (
              <span className="module-small">{askRating ? '별점을 고르면 보낼 수 있습니다.' : '이유를 고르거나 적으면 보낼 수 있어요.'}</span>
            )}
            <Button type="button" color="primary" disabled={!ready} loading={sending} leftIcon={<Icon name="send" size={16} />} onClick={submit}>
              보내기
            </Button>
          </div>
        </div>
      )}
    </AutoHeight>
  );
}
