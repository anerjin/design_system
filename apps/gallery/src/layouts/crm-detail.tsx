import { useId, useState, type FormEvent } from 'react';
import {
  Avatar,
  Badge,
  Button,
  CopyButton,
  FieldsetHint,
  Icon,
  Input,
  Join,
  Select,
  Timeline,
} from '@neowave/core';
import { CommentsModule } from '../modules/CommentsModule';
import type { ThreadComment } from '../modules/commentsData';
import { won } from '../shared/format';
import { dayLabel, relativeTime } from '../shared/time';
import {
  ACTIVITY,
  DAY,
  NOTE_ME,
  NOTE_PEOPLE,
  STAGES,
  STAGE,
  daysIn,
  dueState,
  type ActivityKind,
  type Deal,
  type NextAction,
  type Rep,
  type StageId,
} from './crm-data';

/* 고객 관리의 거래 상세 — 금액 · 단계 · 담당, 연락처, 다음 할 일(완료 → 새 할 일), 활동 기록, 메모(CommentsModule). */

const DUE_OPTIONS = [
  { value: '0', label: '오늘' },
  { value: '1', label: '내일' },
  { value: '3', label: '3일 뒤' },
  { value: '7', label: '다음 주' },
];
const LOG_KINDS: ActivityKind[] = ['call', 'email', 'meeting'];

export interface CrmDetailProps {
  deal: Deal;
  reps: Rep[];
  now: number;
  headingId: string;
  onStage: (stage: StageId) => void;
  onOwner: (ownerId: string) => void;
  /** 다음 할 일 완료 — 진행 중이면 completing */
  onCompleteNext: () => void;
  completing: boolean;
  onSetNext: (next: NextAction) => void;
  onLog: (kind: ActivityKind, text: string) => void;
  onNotes: (notes: ThreadComment[]) => void;
  onClose?: () => void;
}

export function CrmDetail({
  deal,
  reps,
  now,
  headingId,
  onStage,
  onOwner,
  onCompleteNext,
  completing,
  onSetNext,
  onLog,
  onNotes,
  onClose,
}: CrmDetailProps) {
  const id = useId();
  const [nextText, setNextText] = useState('');
  const [nextDue, setNextDue] = useState('1');
  const [nextError, setNextError] = useState('');
  const [logKind, setLogKind] = useState<ActivityKind>('call');
  const [logText, setLogText] = useState('');
  const [logError, setLogError] = useState('');
  const due = dueState(deal.next, now);
  const closed = STAGE[deal.stage].closed;

  const saveNext = (event: FormEvent) => {
    event.preventDefault();
    if (!nextText.trim()) {
      setNextError('무엇을 할지 적어 주세요.');
      document.getElementById(`${id}-next`)?.focus();
      return;
    }
    const at = new Date(now + Number(nextDue) * DAY);
    at.setHours(18, 0, 0, 0);
    onSetNext({ text: nextText.trim(), due: at.getTime() });
    setNextText('');
    setNextError('');
  };

  const saveLog = (event: FormEvent) => {
    event.preventDefault();
    if (!logText.trim()) {
      setLogError('기록할 내용을 적어 주세요.');
      document.getElementById(`${id}-log`)?.focus();
      return;
    }
    onLog(logKind, logText.trim());
    setLogText('');
    setLogError('');
  };

  return (
    <article className="crm-detail" aria-labelledby={headingId}>
      <header className="crm-detail-head">
        <div className="crm-detail-title">
          <span className="crm-detail-company">{deal.company}</span>
          <h2 id={headingId} tabIndex={-1}>
            {deal.title}
          </h2>
        </div>
        {onClose && (
          <Button size="sm" variant="ghost" shape="square" aria-label="상세 닫기" onClick={onClose}>
            <Icon name="x" size={18} />
          </Button>
        )}
      </header>

      <div className="crm-detail-amount">
        <strong>{won(deal.amount)}</strong>
        <span>
          예상 계약 {dayLabel(deal.closeDate, now, { weekday: false })} · 이 단계 {daysIn(deal, now)}일째
        </span>
      </div>

      <div className="crm-detail-props">
        <label className="crm-detail-prop">
          <span>단계</span>
          <Select size="sm" value={deal.stage} options={STAGES.map((stage) => ({ value: stage.id, label: stage.label }))} onChange={(event) => onStage(event.target.value as StageId)} />
        </label>
        <label className="crm-detail-prop">
          <span>담당</span>
          <Select size="sm" value={deal.ownerId} options={reps.map((rep) => ({ value: rep.id, label: rep.name }))} onChange={(event) => onOwner(event.target.value)} />
        </label>
      </div>
      {deal.stage === 'lost' && deal.lostReason && (
        <p className="crm-detail-lost">
          <Icon name="circle-x" size={14} />
          무산 이유: {deal.lostReason}
        </p>
      )}

      <section className="crm-detail-section" aria-labelledby={`${id}-contact`}>
        <h3 id={`${id}-contact`}>연락처</h3>
        <div className="crm-contact">
          <Avatar size="sm" initials={deal.contact.initials} alt="" />
          <div className="crm-contact-body">
            <strong>{deal.contact.name}</strong>
            <span>{deal.contact.role}</span>
          </div>
        </div>
        <ul className="crm-contact-lines">
          <li>
            <Icon name="mail" size={14} />
            <span className="crm-contact-text">{deal.contact.email}</span>
            <CopyButton size="xs" value={deal.contact.email} label="복사" copiedLabel="복사됨" />
          </li>
          <li>
            <Icon name="phone" size={14} />
            <span className="crm-contact-text">{deal.contact.phone}</span>
            <CopyButton size="xs" value={deal.contact.phone} label="복사" copiedLabel="복사됨" />
          </li>
        </ul>
      </section>

      {!closed && (
        <section className="crm-detail-section" aria-labelledby={`${id}-next-h`}>
          <h3 id={`${id}-next-h`}>다음 할 일</h3>
          {deal.next ? (
            <div className="crm-next" data-due={due}>
              <Icon name="calendar" size={16} />
              <div className="crm-next-body">
                <strong>{deal.next.text}</strong>
                <span>
                  {dayLabel(deal.next.due, now)}
                  {due === 'overdue' && (
                    <Badge size="xs" variant="soft" color="error">
                      기한 지남
                    </Badge>
                  )}
                  {due === 'today' && (
                    <Badge size="xs" variant="soft" color="warning">
                      오늘
                    </Badge>
                  )}
                </span>
              </div>
              <Button size="sm" variant="surface" loading={completing} leftIcon={completing ? undefined : <Icon name="circle-check" size={15} />} onClick={onCompleteNext}>
                {completing ? '기록 중' : '완료'}
              </Button>
            </div>
          ) : (
            <form className="crm-next-form" noValidate onSubmit={saveNext} aria-label="다음 할 일 정하기">
              <p className="crm-next-lead">다음 할 일이 없어요. 거래가 멈추지 않게 하나 정해 두세요.</p>
              <div className="crm-next-fields">
                <Input
                  id={`${id}-next`}
                  size="sm"
                  aria-label="다음 할 일"
                  placeholder="예: 견적서 보내기"
                  value={nextText}
                  onChange={(event) => {
                    setNextText(event.target.value);
                    if (nextError) setNextError('');
                  }}
                  aria-invalid={nextError ? true : undefined}
                  aria-describedby={nextError ? `${id}-next-hint` : undefined}
                  color={nextError ? 'error' : undefined}
                />
                <Select size="sm" aria-label="기한" options={DUE_OPTIONS} value={nextDue} onChange={(event) => setNextDue(event.target.value)} />
                <Button size="sm" type="submit" color="primary">
                  정하기
                </Button>
              </div>
              {nextError && (
                <FieldsetHint id={`${id}-next-hint`} color="error" icon>
                  {nextError}
                </FieldsetHint>
              )}
            </form>
          )}
        </section>
      )}

      <section className="crm-detail-section" aria-labelledby={`${id}-log-h`}>
        <h3 id={`${id}-log-h`}>활동</h3>
        <form className="crm-log-form" noValidate onSubmit={saveLog} aria-label="활동 기록">
          <Join segmented role="group" aria-label="활동 종류">
            {LOG_KINDS.map((kind) => (
              <Button key={kind} size="xs" aria-pressed={logKind === kind} leftIcon={<Icon name={ACTIVITY[kind].icon} size={12} />} onClick={() => setLogKind(kind)}>
                {ACTIVITY[kind].label}
              </Button>
            ))}
          </Join>
          <div className="crm-log-fields">
            <Input
              id={`${id}-log`}
              size="sm"
              aria-label="활동 내용"
              placeholder={logKind === 'call' ? '통화 내용 한 줄' : logKind === 'email' ? '보낸 메일 요약' : '미팅에서 나온 이야기'}
              value={logText}
              onChange={(event) => {
                setLogText(event.target.value);
                if (logError) setLogError('');
              }}
              aria-invalid={logError ? true : undefined}
              aria-describedby={logError ? `${id}-log-hint` : undefined}
              color={logError ? 'error' : undefined}
            />
            <Button size="sm" type="submit" variant="surface">
              기록
            </Button>
          </div>
          {logError && (
            <FieldsetHint id={`${id}-log-hint`} color="error" icon>
              {logError}
            </FieldsetHint>
          )}
        </form>
        <Timeline
          compact
          snapIcon
          className="crm-timeline"
          items={[...deal.activities].reverse().map((activity) => ({
            id: activity.id,
            done: true,
            box: false,
            icon: <Icon name={ACTIVITY[activity.kind].icon} size={12} />,
            start: (
              <time dateTime={new Date(activity.at).toISOString()} className="crm-timeline-time">
                {relativeTime(activity.at, now)}
              </time>
            ),
            end: (
              <span className="crm-timeline-text" data-fresh={activity.fresh ? '' : undefined}>
                <Badge size="sm" category={ACTIVITY[activity.kind].category} variant="soft" className="crm-timeline-kind">
                  {ACTIVITY[activity.kind].label}
                </Badge>
                {activity.text}
                <span className="crm-timeline-rep">{reps.find((rep) => rep.id === activity.repId)?.name}</span>
              </span>
            ),
          }))}
        />
      </section>

      <CommentsModule
        key={deal.id}
        className="crm-notes"
        title="메모"
        size="sm"
        sortable={false}
        older={false}
        people={[NOTE_ME, ...NOTE_PEOPLE]}
        me={NOTE_ME}
        initialComments={deal.notes}
        placeholder="팀에게 남길 메모 — @로 동료를 부를 수 있어요"
        emptyTitle="메모가 없어요"
        emptyDescription="고객과 나눈 이야기나 주의할 점을 남겨 두세요."
        onChange={onNotes}
      />
    </article>
  );
}
