/**
 * 내 학습 — 대화상자: 강의 평가 · 환불 요청 · 수강 취소(무료 강의). owner: 54
 * 모두 core Modal. 부르는 쪽이 key로 강의마다 새로 그리고, 닫힌 뒤 포커스를 "더 보기" 버튼으로 돌린다.
 */
import { useId, useRef, useState, type FormEvent } from 'react';
import { Alert, Button, DescriptionList, FieldsetHint, Label, Modal, Rating, Select, Textarea } from '@neowave/core';
import { won } from '../shared/format';
import { longDate } from '../shared/time';
import type { CatalogCourse } from './course-catalog-data';
import { REFUND_DAYS, REFUND_PROGRESS, refundCheck, type CourseProgress, type LearningRecord } from './my-learning-data';

interface DialogBase {
  course: CatalogCourse;
  record: LearningRecord;
  open: boolean;
  onClose: () => void;
}

/* ---- 강의 평가 -------------------------------------------------------------- */

export interface RateDialogProps extends DialogBase {
  onSave: (rating: number, review: string) => void;
}

export function RateDialog({ course, record, open, onClose, onSave }: RateDialogProps) {
  const id = useId();
  const [rating, setRating] = useState(record.rating ?? 0);
  const [review, setReview] = useState(record.review ?? '');
  const [error, setError] = useState(false);
  const starsRef = useRef<HTMLDivElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!rating) {
      setError(true);
      starsRef.current?.querySelector<HTMLInputElement>('input:not(.nw-rating__clear)')?.focus();
      return;
    }
    onSave(rating, review);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="강의 평가"
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="primary" type="submit" form={`${id}-form`}>
            {record.rating ? '평가 고치기' : '평가 남기기'}
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} className="my-learning-dialog" onSubmit={submit} noValidate>
        <p className="my-learning-dialog-course">{course.title}</p>
        <div className="my-learning-dialog-field">
          <span id={`${id}-stars`} className="my-learning-dialog-label">
            별점
          </span>
          <Rating
            ref={starsRef}
            role="radiogroup"
            aria-labelledby={`${id}-stars`}
            aria-describedby={error ? `${id}-error` : undefined}
            size="lg"
            value={rating}
            onChange={(value) => {
              setRating(value);
              setError(false);
            }}
          />
          {error && (
            <FieldsetHint id={`${id}-error`} color="error" icon>
              별점을 골라 주세요.
            </FieldsetHint>
          )}
        </div>
        <div className="my-learning-dialog-field">
          <Label htmlFor={`${id}-review`}>한 줄 후기 (선택)</Label>
          <Textarea
            id={`${id}-review`}
            rows={3}
            maxLength={300}
            showCount
            value={review}
            placeholder="다른 수강생에게 도움이 될 점을 적어 주세요."
            onChange={(event) => setReview(event.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}

/* ---- 환불 요청 -------------------------------------------------------------- */

const REASONS = ['기대한 내용과 달라요', '공부할 시간이 없어요', '다른 강의로 바꾸려고요', '실수로 결제했어요', '기타'];

export interface RefundDialogProps extends DialogBase {
  progress: CourseProgress;
  onSubmit: (reason: string) => void;
}

export function RefundDialog({ course, record, progress, open, onClose, onSubmit }: RefundDialogProps) {
  const id = useId();
  const check = refundCheck(course, record, progress);
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [error, setError] = useState(false);
  const [sending, setSending] = useState(false);
  const reasonRef = useRef<HTMLSelectElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    if (!reason) {
      setError(true);
      reasonRef.current?.focus();
      return;
    }
    setSending(true);
    window.setTimeout(() => onSubmit(detail.trim() ? `${reason} — ${detail.trim()}` : reason), 600);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="환불 요청"
      size="sm"
      footer={
        check.ok ? (
          <>
            <Button variant="surface" onClick={onClose} disabled={sending}>
              취소
            </Button>
            <Button color="error" type="submit" form={`${id}-form`} loading={sending}>
              환불 요청
            </Button>
          </>
        ) : (
          <Button variant="surface" onClick={onClose}>
            닫기
          </Button>
        )
      }
    >
      <form id={`${id}-form`} className="my-learning-dialog" onSubmit={submit} noValidate>
        <p className="my-learning-dialog-course">{course.title}</p>
        <DescriptionList
          size="sm"
          divided
          items={[
            { label: '결제 금액', value: won(course.price) },
            { label: '수강 신청일', value: longDate(record.enrolledAt) },
            { label: '진도', value: `${progress.percent}% (수업 ${progress.done}/${progress.total})` },
            { label: '환불 예정 금액', value: check.ok ? won(check.amount) : '없음', emphasis: true },
          ]}
        />
        {check.ok ? (
          <>
            <p className="my-learning-dialog-note">
              수강 신청 후 {REFUND_DAYS}일 이내, 진도 {REFUND_PROGRESS}% 미만이면 전액 환불돼요. 승인되면 결제한 수단으로 돌려드리고 수강 목록에서 빠져요.
            </p>
            <div className="my-learning-dialog-field">
              <Label htmlFor={`${id}-reason`} required>
                환불 사유
              </Label>
              <Select
                ref={reasonRef}
                id={`${id}-reason`}
                placeholder="사유를 골라 주세요"
                value={reason}
                aria-invalid={error || undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                options={REASONS.map((value) => ({ value, label: value }))}
                onChange={(event) => {
                  setReason(event.target.value);
                  setError(false);
                }}
              />
              {error && (
                <FieldsetHint id={`${id}-error`} color="error" icon>
                  환불 사유를 골라 주세요.
                </FieldsetHint>
              )}
            </div>
            <div className="my-learning-dialog-field">
              <Label htmlFor={`${id}-detail`}>더 알려 주실 점 (선택)</Label>
              <Textarea id={`${id}-detail`} rows={2} maxLength={200} showCount value={detail} onChange={(event) => setDetail(event.target.value)} />
            </div>
          </>
        ) : (
          <Alert color="warning" title="환불할 수 없는 강의예요" description={check.reason} />
        )}
      </form>
    </Modal>
  );
}

/* ---- 수강 취소(무료) -------------------------------------------------------- */

export interface CancelDialogProps extends DialogBase {
  progress: CourseProgress;
  onConfirm: () => void;
}

export function CancelDialog({ course, progress, open, onClose, onConfirm }: CancelDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="수강을 취소할까요?"
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            계속 들을게요
          </Button>
          <Button color="error" onClick={onConfirm}>
            수강 취소
          </Button>
        </>
      }
    >
      <div className="my-learning-dialog">
        <p className="my-learning-dialog-course">{course.title}</p>
        <p className="my-learning-dialog-note">
          {progress.done > 0 ? `지금까지 들은 수업 ${progress.done}개(${progress.percent}%)와 ` : ''}이 강의의 노트·질문 기록이 함께 지워져요. 무료 강의라 언제든 다시 신청할 수 있지만 처음부터
          시작해요.
        </p>
      </div>
    </Modal>
  );
}
