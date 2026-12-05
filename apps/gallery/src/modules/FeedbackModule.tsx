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

export function FeedbackModule() {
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

  // Filter가 자체 <form>을 쓰므로 바깥은 form이 아니다 — 보내기에서 직접 확인한다
  const submit = () => {
    if (!rating || sending) return;
    if (reply && !emailRef.current?.checkValidity()) {
      setEmailError('답변 받을 이메일 주소를 확인해 주세요.');
      emailRef.current?.focus();
      return;
    }
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setSent({ rating, topic });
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
          <span className="feedback-thanks-icon">
            <Icon name="heart" size={28} />
          </span>
          <strong>소중한 의견 감사합니다</strong>
          <span className="module-muted">
            {LABELS[sent.rating]} · {TOPICS.find((t) => t.value === sent.topic)?.label ?? '주제 없음'}
          </span>
          <span className="module-small">보내 주신 내용은 다음 업데이트를 정할 때 함께 살펴봅니다.</span>
          <Button size="sm" variant="surface" onClick={reset}>
            의견 하나 더 남기기
          </Button>
        </div>
      ) : (
        <div key={formKey} className="feedback" role="group" aria-label="피드백 작성">
          <div className="feedback-rating">
            <span className="feedback-label" id={`${id}-rating`}>
              이번 경험은 어떠셨나요?
            </span>
            <div className="feedback-rating-row">
              <Rating name={`${id}-stars`} value={rating} onChange={setRating} size="lg" aria-labelledby={`${id}-rating`} />
              <span key={rating} className="feedback-rating-text" aria-live="polite">
                {rating ? LABELS[rating] : '별을 눌러 평가해 주세요'}
              </span>
            </div>
          </div>

          <div className="module-field">
            <span className="feedback-label">어떤 부분에 대한 의견인가요?</span>
            <Filter name={`${id}-topic`} options={TOPICS} value={topic} onChange={setTopic} />
          </div>

          <div className="module-field">
            <Label htmlFor={`${id}-text`}>자세한 의견 (선택)</Label>
            <Textarea
              id={`${id}-text`}
              className="module-fill"
              rows={4}
              maxLength={MAX}
              placeholder="좋았던 점이나 불편했던 점을 알려 주세요."
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-describedby={`${id}-count`}
            />
            <span id={`${id}-count`} className="feedback-count" data-low={left <= 50 || undefined}>
              {text.length} / {MAX}
            </span>
          </div>

          <Checkbox label="답변을 이메일로 받을게요" checked={reply} onChange={(event) => setReply(event.target.checked)} />
          <AutoHeight>
            {reply && (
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
            {rating ? (
              <Badge size="sm" variant="soft">
                별점 {rating}점
              </Badge>
            ) : (
              <span className="module-small">별점을 고르면 보낼 수 있습니다.</span>
            )}
            <Button type="button" color="primary" disabled={!rating} loading={sending} leftIcon={<Icon name="send" size={16} />} onClick={submit}>
              보내기
            </Button>
          </div>
        </div>
      )}
    </AutoHeight>
  );
}
