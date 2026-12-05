import { Fragment, useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react';
import {
  Alert,
  Attachment,
  AutoHeight,
  Avatar,
  Badge,
  Button,
  Card,
  ChatBubble,
  Composer,
  CountdownTimer,
  DescriptionList,
  FieldsetHint,
  FileInput,
  Icon,
  Input,
  Label,
  Modal,
  Radio,
  RadioGroup,
  Rating,
  SectionHeading,
  Select,
  Textarea,
  Timeline,
  cx,
} from '@neowave/core';
import { downloadFile } from '../shared/download';
import { fileSize, won } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import { clock, dateTime, dayLabel, longDate, relativeTime, shortDate } from '../shared/time';
import { useUploads, type Upload, type Uploads } from '../shared/upload';
import { PACKAGE_LABEL, marketHref, sellerOf, type MarketService } from './market-data';
import { orderDays, orderTotal } from './market-service-buy';
import { responseText } from './market-service-sections';
import { MarketLevel, sellerInitial } from './market-shared';
import { ThumbArt } from './thumb-art';
import {
  AUTO_CONFIRM_DAYS,
  BUYER,
  CANCEL_REASONS,
  DAY,
  briefQuestions,
  revisionsLeft,
  type OrderDelivery,
  type OrderFile,
  type OrderIntent,
  type OrderStage,
  type OrderState,
  type OrderView,
} from './market-order-data';

/*
 * 주문 진행(NW-L-MARKET-ORDER)의 구역들 — 단계 카드(요구사항 · 작업 중 · 납품 · 확정·후기 · 취소),
 * 판매자와의 메시지, 옆 칸(주문 요약 · 상대 · 진행 기록 · 취소 요청), 알림 줄(연장·취소 요청), 확인 창 셋.
 * 상태는 화면이 orderReducer로 들고, 여기서는 동작(OrderIntent)만 올려 보낸다.
 */

type Act = (intent: OrderIntent) => void;

const IMAGE = /\.(png|jpe?g|gif|webp|svg)$/i;

const toOrderFiles = (files: readonly Upload[]): OrderFile[] => files.map(({ id, name, size }) => ({ id, name, size }));

/** 데모라 실제 파일 대신 안내 글을 받는다 */
function downloadOrderFiles(name: string, files: readonly OrderFile[]) {
  const lines = files.map((file) => `- ${file.name} (${fileSize(file.size)})`).join('\n');
  downloadFile(`${name}.txt`, `NEOWAVE 마켓 데모 — 실제 파일 대신 받는 안내 파일이에요.\n\n${lines}\n`);
}

/* ---- 틀 ------------------------------------------------------------------------------- */

export function OrderCard({
  titleId,
  title,
  description,
  actions,
  className,
  children,
}: {
  titleId: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Card variant="border" role="group" aria-labelledby={titleId} className={cx('market-order-card', className)}>
      <Card.Body className="market-order-card-body">
        <SectionHeading
          size="sm"
          titleAs="h2"
          title={title}
          description={description}
          actions={actions}
          titleProps={{ id: titleId, tabIndex: -1, className: 'market-order-card-title' }}
        />
        {children}
      </Card.Body>
    </Card>
  );
}

function OrderFiles({ files, label }: { files: readonly OrderFile[]; label: string }) {
  return (
    <ul className="market-order-files" aria-label={label}>
      {files.map((file) => (
        <li key={file.id}>
          <Attachment
            size="sm"
            name={file.name}
            meta={fileSize(file.size)}
            icon={<Icon name={IMAGE.test(file.name) ? 'image' : 'file'} size={16} />}
            action={
              <Button size="xs" variant="ghost" shape="circle" aria-label={`${file.name} 받기`} onClick={() => downloadOrderFiles(file.name, [file])}>
                <Icon name="download" size={14} />
              </Button>
            }
          />
        </li>
      ))}
    </ul>
  );
}

/** 파일 칸 — FileInput + 올라가는 파일 목록(core Attachment). 뺀 뒤에는 파일 칸으로 포커스 */
function UploadField({
  id,
  label,
  help,
  uploads,
  max,
  required,
  error,
  inputRef,
}: {
  id: string;
  label: string;
  help: string;
  uploads: Uploads;
  max: number;
  required?: boolean;
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const own = useRef<HTMLInputElement | null>(null);
  return (
    <div className="module-field market-order-wide">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <FileInput
        ref={(node: HTMLInputElement | null) => {
          own.current = node;
          if (typeof inputRef === 'function') inputRef(node);
          else if (inputRef) (inputRef as { current: HTMLInputElement | null }).current = node;
        }}
        id={id}
        size="sm"
        multiple
        disabled={uploads.files.length >= max}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`}
        onChange={(event) => {
          uploads.add(event.target.files);
          event.target.value = '';
        }}
      />
      <span id={`${id}-help`} className="module-small">
        {help}
      </span>
      {error && (
        <FieldsetHint id={`${id}-error`} color="error" icon>
          {error}
        </FieldsetHint>
      )}
      {uploads.files.length > 0 && (
        <ul className="market-order-files" aria-label={`${label} 목록`}>
          {uploads.files.map((file) => (
            <li key={file.id}>
              <Attachment
                name={file.name}
                meta={fileSize(file.size)}
                icon={<Icon name={file.type.startsWith('image/') ? 'image' : 'file'} size={18} />}
                progress={file.error ? undefined : file.progress}
                progressLabel={`${file.name} 올리는 중`}
                error={file.error}
                onRemove={() => {
                  uploads.remove(file.id);
                  own.current?.focus();
                }}
                removeLabel={`${file.name} 빼기`}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 남은 시간 띠 — 왼쪽에 무엇까지인지, 오른쪽에 core CountdownTimer */
function TimerStrip({ icon, title, hint, at, onComplete }: { icon: 'timer' | 'clock'; title: string; hint: string; at: number; onComplete?: () => void }) {
  const late = at <= Date.now();
  return (
    <div className="market-order-timer" data-late={late || undefined}>
      <Icon name={late ? 'triangle-alert' : icon} size={20} />
      <div className="market-order-timer-text">
        <strong>{late ? `${title}이 지났어요` : title}</strong>
        <span className="module-small">{hint}</span>
      </div>
      {!late && <CountdownTimer target={new Date(at)} onComplete={onComplete} className="market-order-countdown" />}
    </div>
  );
}

const DueLine = ({ dueAt }: { dueAt: number }) => <TimerStrip icon="timer" title="납품 마감" hint={`${dayLabel(dueAt)}까지 받기로 했어요`} at={dueAt} />;

const AutoConfirmLine = ({ at, onComplete }: { at: number; onComplete?: () => void }) => (
  <TimerStrip icon="clock" title="자동 구매 확정" hint={`${dayLabel(at)} — 그때까지 아무것도 하지 않으면 저절로 확정돼요`} at={at} onComplete={onComplete} />
);

export function BriefSummary({ service, brief, title }: { service: MarketService; brief: NonNullable<OrderState['brief']>; title: string }) {
  return (
    <section className="market-order-sub" aria-label={title}>
      <h3 className="market-order-subhead">
        {title} <span className="market-order-muted">· {relativeTime(brief.at)}</span>
      </h3>
      <DescriptionList
        size="sm"
        layout="side"
        divided
        items={briefQuestions(service).map((question) => ({ key: question.id, label: question.label, value: brief.answers[question.id] || '—' }))}
      />
      {brief.files.length > 0 && <OrderFiles files={brief.files} label="보낸 참고 파일" />}
    </section>
  );
}

/* ---- 단계 카드 -------------------------------------------------------------------------- */

export interface OrderStagePanelProps {
  service: MarketService;
  state: OrderState;
  view: OrderView;
  titleId: string;
  act: Act;
  onConfirm: () => void;
  onExtend: () => void;
  announce: (message: string) => void;
}

export function OrderStagePanel(props: OrderStagePanelProps) {
  const { state, view } = props;
  if (state.stage === 'cancelled') return <CancelledPanel {...props} />;
  if (state.stage === 'confirmed') return view === 'buyer' && !state.review ? <ReviewForm {...props} /> : <ConfirmedPanel {...props} />;
  if (view === 'buyer') {
    if (state.stage === 'brief') return <BriefForm {...props} />;
    if (state.stage === 'working') return <BuyerWorking {...props} />;
    return <BuyerDelivered {...props} />;
  }
  if (state.stage === 'brief') return <SellerBrief {...props} />;
  if (state.stage === 'working') return <SellerWorking {...props} />;
  return <SellerDelivered {...props} />;
}

function BriefForm({ service, state, titleId, act, announce }: OrderStagePanelProps) {
  const id = useId();
  const questions = briefQuestions(service);
  const days = orderDays(service, state.order);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempted, setAttempted] = useState(false);
  const uploads = useUploads({ max: 5, onAnnounce: announce });
  const missing = questions.filter((question) => question.required && !(answers[question.id] ?? '').trim());

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (missing.length) {
      document.getElementById(`${id}-${missing[0].id}`)?.focus();
      return;
    }
    if (uploads.uploading) return;
    const clean = Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, value.trim()]));
    act({ type: 'brief', answers: clean, files: toOrderFiles(uploads.done), days });
  };

  return (
    <OrderCard titleId={titleId} title="요구사항을 보내 주세요" description={`보내는 날부터 작업일 ${days}일이 시작돼요. 판매자는 이 내용으로 작업해요.`}>
      <form className="market-order-form" onSubmit={submit} noValidate>
        {questions.map((question) => {
          const fieldId = `${id}-${question.id}`;
          const error = attempted && missing.includes(question) ? `${question.label}을(를) 알려 주세요` : undefined;
          const common = {
            id: fieldId,
            value: answers[question.id] ?? '',
            'aria-invalid': error ? true : undefined,
            'aria-describedby': error ? `${fieldId}-error` : undefined,
          };
          const change = (value: string) => setAnswers((current) => ({ ...current, [question.id]: value }));
          return (
            <div key={question.id} className={cx('module-field', question.kind === 'textarea' && 'market-order-wide')}>
              <Label htmlFor={fieldId} required={question.required}>
                {question.label}
              </Label>
              {question.kind === 'select' ? (
                <Select
                  {...common}
                  size="sm"
                  className="module-fill"
                  placeholder="골라 주세요"
                  options={(question.options ?? []).map((option) => ({ value: option, label: option }))}
                  onChange={(event) => change(event.target.value)}
                />
              ) : question.kind === 'textarea' ? (
                <Textarea {...common} rows={4} maxLength={1000} placeholder={question.placeholder} onChange={(event) => change(event.target.value)} />
              ) : (
                <Input {...common} size="sm" className="module-fill" placeholder={question.placeholder} onChange={(event) => change(event.target.value)} />
              )}
              {error && (
                <FieldsetHint id={`${fieldId}-error`} color="error" icon>
                  {error}
                </FieldsetHint>
              )}
            </div>
          );
        })}
        <UploadField id={`${id}-files`} label="참고 파일 (선택)" help="사진·문서·압축 파일, 5개까지 · 하나에 20MB까지" uploads={uploads} max={5} />
        <div className="market-order-form-foot market-order-wide">
          <span className="module-small">보낸 뒤에도 메시지로 더 알려 주실 수 있어요.</span>
          <Button type="submit" color="primary" leftIcon={<Icon name="send" size={16} />} disabled={uploads.uploading}>
            요구사항 보내기
          </Button>
        </div>
      </form>
    </OrderCard>
  );
}

function BuyerWorking({ service, state, titleId }: OrderStagePanelProps) {
  const round = state.deliveries.length + 1;
  return (
    <OrderCard
      titleId={titleId}
      title={state.revision ? `${round}차 납품을 준비하고 있어요` : '판매자가 작업하고 있어요'}
      description={state.revision ? '요청하신 수정을 반영하는 중이에요. 궁금한 점은 아래 메시지로 물어보세요.' : '궁금한 점은 아래 메시지로 물어보세요.'}
    >
      {state.dueAt && <DueLine dueAt={state.dueAt} />}
      {state.revision && <Alert color="info" title={`요청한 수정 · ${state.revisionsUsed}회째`} description={state.revision} />}
      {state.brief && <BriefSummary service={service} brief={state.brief} title="보낸 요구사항" />}
    </OrderCard>
  );
}

const NUDGE = '안녕하세요! 요구사항을 보내 주시면 바로 작업을 시작할게요. 참고 자료가 있으면 함께 올려 주세요.';

function SellerBrief({ service, state, titleId, act }: OrderStagePanelProps) {
  const [nudged, setNudged] = useState(false);
  return (
    <OrderCard
      titleId={titleId}
      title="구매자의 요구사항을 기다리고 있어요"
      description={`${relativeTime(state.paidAt)}에 결제됐어요. 요구사항을 받은 날부터 작업일 ${orderDays(service, state.order)}일이 시작돼요.`}
    >
      <div className="market-order-actions">
        <Button
          size="sm"
          variant="surface"
          leftIcon={<Icon name={nudged ? 'check' : 'send'} size={14} />}
          disabled={nudged}
          onClick={() => {
            act({ type: 'message', from: 'seller', text: NUDGE });
            setNudged(true);
          }}
        >
          {nudged ? '요청 메시지를 보냈어요' : '요구사항 요청 메시지 보내기'}
        </Button>
      </div>
    </OrderCard>
  );
}

function SellerWorking({ service, state, titleId, act, onExtend, announce }: OrderStagePanelProps) {
  const id = useId();
  const uploads = useUploads({ max: 10, maxBytes: 50 * 1024 * 1024, onAnnounce: announce });
  const [note, setNote] = useState('');
  const [attempted, setAttempted] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const round = state.deliveries.length + 1;
  const noNote = !note.trim();
  const noFiles = uploads.done.length === 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (noNote) {
      noteRef.current?.focus();
      return;
    }
    if (noFiles) {
      fileRef.current?.focus();
      return;
    }
    if (uploads.uploading) return;
    act({ type: 'deliver', note: note.trim(), files: toOrderFiles(uploads.done) });
  };

  return (
    <OrderCard
      titleId={titleId}
      title={state.revision ? `수정을 반영해 ${round}차로 납품해 주세요` : `작업해서 ${round}차로 납품해 주세요`}
      description="납품하면 구매자가 확인하고 구매를 확정하거나 수정을 요청해요."
      actions={
        <Button size="sm" variant="surface" leftIcon={<Icon name="calendar" size={14} />} disabled={!!state.extension} onClick={onExtend}>
          {state.extension ? '연장 요청 중' : '마감 연장 요청'}
        </Button>
      }
    >
      {state.dueAt && <DueLine dueAt={state.dueAt} />}
      {state.revision && <Alert color="warning" title={`구매자의 수정 요청 · ${state.revisionsUsed}회째`} description={state.revision} />}
      <form className="market-order-form" onSubmit={submit} noValidate>
        <div className="module-field market-order-wide">
          <Label htmlFor={`${id}-note`} required>
            구매자에게 전할 말
          </Label>
          <Textarea
            ref={noteRef}
            id={`${id}-note`}
            rows={3}
            maxLength={1000}
            placeholder="무엇을 보내는지, 어떻게 보면 좋은지 적어 주세요"
            value={note}
            aria-invalid={attempted && noNote ? true : undefined}
            aria-describedby={attempted && noNote ? `${id}-note-error` : undefined}
            onChange={(event) => setNote(event.target.value)}
          />
          {attempted && noNote && (
            <FieldsetHint id={`${id}-note-error`} color="error" icon>
              구매자에게 전할 말을 적어 주세요
            </FieldsetHint>
          )}
        </div>
        <UploadField
          id={`${id}-files`}
          inputRef={fileRef}
          label="납품 파일"
          required
          help="결과물 파일, 10개까지 · 하나에 50MB까지"
          uploads={uploads}
          max={10}
          error={attempted && noFiles && !uploads.uploading ? '납품할 파일을 올려 주세요' : undefined}
        />
        <div className="market-order-form-foot market-order-wide">
          <span className="module-small">납품하면 {AUTO_CONFIRM_DAYS}일 뒤 저절로 구매 확정돼요.</span>
          <Button type="submit" color="primary" leftIcon={<Icon name="package" size={16} />} disabled={uploads.uploading}>
            {round}차 납품하기
          </Button>
        </div>
      </form>
      {state.brief && <BriefSummary service={service} brief={state.brief} title="구매자의 요구사항" />}
    </OrderCard>
  );
}

function EarlierDeliveries({ deliveries }: { deliveries: readonly OrderDelivery[] }) {
  return (
    <section className="market-order-sub" aria-label="이전 납품">
      <h3 className="market-order-subhead">이전 납품</h3>
      <ul className="market-order-rows">
        {deliveries.map((delivery) => (
          <li key={delivery.id}>
            <Badge size="xs" variant="outline">
              {delivery.round}차
            </Badge>
            <span>
              {shortDate(delivery.at)} · 파일 {delivery.files.length}개
            </span>
            <Button
              size="xs"
              variant="ghost"
              leftIcon={<Icon name="download" size={14} />}
              aria-label={`${delivery.round}차 납품 파일 모두 받기`}
              onClick={() => downloadOrderFiles(`${delivery.round}차 납품`, delivery.files)}
            >
              모두 받기
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DeliveryBody({ delivery }: { delivery: OrderDelivery }) {
  return (
    <>
      <p className="market-order-note">{delivery.note}</p>
      <div className="market-order-sub">
        <div className="market-order-files-head">
          <h3 className="market-order-subhead">파일 {delivery.files.length}개</h3>
          <Button size="xs" variant="ghost" leftIcon={<Icon name="download" size={14} />} onClick={() => downloadOrderFiles(`${delivery.round}차 납품`, delivery.files)}>
            모두 받기
          </Button>
        </div>
        <OrderFiles files={delivery.files} label={`${delivery.round}차 납품 파일`} />
      </div>
    </>
  );
}

function BuyerDelivered({ service, state, titleId, act, onConfirm }: OrderStagePanelProps) {
  const id = useId();
  const delivery = state.deliveries[state.deliveries.length - 1];
  const left = revisionsLeft(service, state);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) {
      setError(true);
      textRef.current?.focus();
      return;
    }
    act({ type: 'revise', text: text.trim() });
  };

  return (
    <OrderCard titleId={titleId} title={`${delivery.round}차 납품이 도착했어요`} description={`${relativeTime(delivery.at)}에 받았어요. 살펴보고 확정하거나 수정을 요청해 주세요.`}>
      <DeliveryBody delivery={delivery} />
      {state.autoConfirmAt && <AutoConfirmLine at={state.autoConfirmAt} onComplete={() => act({ type: 'confirm', auto: true })} />}
      <div className="market-order-actions">
        <Button color="primary" leftIcon={<Icon name="badge-check" size={16} />} onClick={onConfirm}>
          구매 확정
        </Button>
        <Button
          ref={toggleRef}
          variant="outline"
          leftIcon={<Icon name="repeat" size={16} />}
          aria-expanded={asking}
          aria-controls={`${id}-revise`}
          disabled={left === 0}
          onClick={() => setAsking((value) => !value)}
        >
          수정 요청
          <Badge size="xs" variant="soft">
            {left === null ? '무제한' : `남은 ${left}회`}
          </Badge>
        </Button>
      </div>
      {left === 0 && <FieldsetHint icon>수정 횟수를 다 썼어요. 더 고칠 점은 메시지로 견적을 받아 보세요.</FieldsetHint>}
      <AutoHeight>
        <div id={`${id}-revise`}>
          {asking && (
            <form className="market-order-revise" onSubmit={send} noValidate>
              <Label htmlFor={`${id}-text`} required>
                고칠 점
              </Label>
              <Textarea
                ref={textRef}
                id={`${id}-text`}
                rows={3}
                maxLength={1000}
                autoFocus
                placeholder="어느 시안의 무엇을 어떻게 바꾸면 좋을지 적어 주세요"
                value={text}
                aria-invalid={error || undefined}
                aria-describedby={error ? `${id}-text-error` : undefined}
                onChange={(event) => {
                  setText(event.target.value);
                  if (event.target.value.trim()) setError(false);
                }}
              />
              {error && (
                <FieldsetHint id={`${id}-text-error`} color="error" icon>
                  고칠 점을 적어 주세요
                </FieldsetHint>
              )}
              <div className="market-order-actions">
                <Button type="submit" size="sm" color="primary" leftIcon={<Icon name="send" size={14} />}>
                  수정 요청 보내기
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setAsking(false);
                    toggleRef.current?.focus();
                  }}
                >
                  닫기
                </Button>
              </div>
            </form>
          )}
        </div>
      </AutoHeight>
      {state.deliveries.length > 1 && <EarlierDeliveries deliveries={state.deliveries.slice(0, -1)} />}
    </OrderCard>
  );
}

function SellerDelivered({ state, titleId }: OrderStagePanelProps) {
  const delivery = state.deliveries[state.deliveries.length - 1];
  return (
    <OrderCard titleId={titleId} title={`${delivery.round}차 납품을 보냈어요`} description="구매자가 확인하고 있어요. 수정 요청이 오면 여기에 보여요.">
      {state.autoConfirmAt && <AutoConfirmLine at={state.autoConfirmAt} />}
      <DeliveryBody delivery={delivery} />
      {state.deliveries.length > 1 && <EarlierDeliveries deliveries={state.deliveries.slice(0, -1)} />}
    </OrderCard>
  );
}

function ReviewForm({ service, titleId, act }: OrderStagePanelProps) {
  const id = useId();
  const seller = sellerOf(service);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const starsRef = useRef<HTMLDivElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!rating) {
      setError(true);
      starsRef.current?.querySelector<HTMLInputElement>('input:not(.nw-rating__clear)')?.focus();
      return;
    }
    act({ type: 'review', rating, text: text.trim() });
  };

  return (
    <OrderCard titleId={titleId} title="구매가 확정됐어요" description={`${seller.name}의 작업은 어떠셨나요? 후기는 다른 구매자에게 큰 도움이 돼요.`}>
      <form className="market-order-review" onSubmit={submit} noValidate>
        <div className="module-field">
          <span id={`${id}-stars`} className="market-order-label">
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
              별점을 골라 주세요
            </FieldsetHint>
          )}
        </div>
        <div className="module-field">
          <Label htmlFor={`${id}-text`}>후기 (선택)</Label>
          <Textarea
            id={`${id}-text`}
            rows={4}
            maxLength={500}
            placeholder="결과물, 소통, 일정은 어땠는지 적어 주세요"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <div className="market-order-actions">
          <Button type="submit" color="primary" leftIcon={<Icon name="star" size={16} />}>
            후기 남기기
          </Button>
        </div>
      </form>
    </OrderCard>
  );
}

function ConfirmedPanel({ service, state, view, titleId }: OrderStagePanelProps) {
  const total = won(orderTotal(service, state.order));
  const { review } = state;
  return (
    <OrderCard
      titleId={titleId}
      title={view === 'buyer' ? '후기를 남겨 주셔서 고마워요' : '구매가 확정됐어요'}
      description={view === 'buyer' ? `구매를 확정해 ${total}이 판매자에게 전달됐어요.` : `${total}은 수수료를 뺀 뒤 다음 정산일에 들어와요.`}
    >
      {review ? (
        <figure className="market-order-review-card">
          <Rating readOnly value={review.rating} size="sm" aria-label={`별 5개 중 ${review.rating}개`} />
          <blockquote>{review.text || '별점만 남겼어요.'}</blockquote>
          <figcaption className="module-small">
            {BUYER.name} · {relativeTime(review.at)}
          </figcaption>
        </figure>
      ) : (
        <p className="module-small">구매자가 아직 후기를 쓰지 않았어요.</p>
      )}
      {view === 'buyer' && (
        <div className="market-order-actions">
          <Button as="a" href={marketHref.service(service.id)} variant="surface" leftIcon={<Icon name="repeat" size={16} />}>
            이 서비스 또 맡기기
          </Button>
          <Button as="a" href={marketHref.home()} variant="ghost" leftIcon={<Icon name="store" size={16} />}>
            다른 서비스 둘러보기
          </Button>
        </div>
      )}
    </OrderCard>
  );
}

function CancelledPanel({ service, state, view, titleId }: OrderStagePanelProps) {
  const total = won(orderTotal(service, state.order));
  return (
    <OrderCard
      titleId={titleId}
      title="취소된 주문이에요"
      description={state.cancelledFrom === 'brief' ? `작업을 시작하기 전이라 ${total}이 전액 환불돼요.` : '진행한 만큼을 뺀 금액이 3영업일 안에 결제 수단으로 돌아가요.'}
    >
      {view === 'buyer' && (
        <div className="market-order-actions">
          <Button as="a" href={marketHref.home()} variant="surface" leftIcon={<Icon name="store" size={16} />}>
            다른 서비스 둘러보기
          </Button>
        </div>
      )}
    </OrderCard>
  );
}

/* ---- 메시지 ----------------------------------------------------------------------------- */

const SELLER_REPLIES = [
  '확인했어요! 말씀하신 내용 반영해서 진행할게요.',
  '네, 그 부분 참고할게요. 정리되면 바로 알려 드릴게요.',
  '좋은 의견 고마워요. 한 번 더 살펴보고 연락드릴게요.',
];
export const sellerReply = (count: number) => SELLER_REPLIES[count % SELLER_REPLIES.length];

export function OrderThread({ service, state, view, onSend }: { service: MarketService; state: OrderState; view: OrderView; onSend: (text: string) => void }) {
  const id = useId();
  const seller = sellerOf(service);
  const [draft, setDraft] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const other = view === 'buyer' ? seller.name : `${BUYER.name} 님`;
  const nameOf = (from: 'buyer' | 'seller') => (from === 'seller' ? seller.name : BUYER.name);

  // 새 메시지가 오면 대화 상자만 맨 아래로(페이지는 움직이지 않는다)
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    log.scrollTo({ top: log.scrollHeight, behavior: first.current ? 'auto' : scrollBehavior() });
    first.current = false;
  }, [state.messages.length, view]);

  let lastDay = '';
  return (
    <OrderCard
      titleId={`${id}-title`}
      title={`${other}와 메시지`}
      description={view === 'buyer' ? `보통 ${responseText(seller.responseMinutes)} 안에 답해요 · 연락 가능 ${seller.hours}` : `주문 ${state.number}의 구매자예요.`}
    >
      <div ref={logRef} className="market-order-thread" role="log" aria-labelledby={`${id}-title`} tabIndex={0}>
        {state.messages.map((message) => {
          const day = dayLabel(message.at);
          const divider = day !== lastDay;
          lastDay = day;
          const time = (
            <time dateTime={new Date(message.at).toISOString()} title={dateTime(message.at)}>
              {clock(message.at)}
            </time>
          );
          const mine = message.from === view;
          return (
            <Fragment key={message.id}>
              {divider && (
                <p className="market-order-day">
                  <span>{day}</span>
                </p>
              )}
              {message.from === 'system' ? (
                <p className="market-order-event">
                  <Icon name={message.icon ?? 'info'} size={14} aria-hidden="true" />
                  <span>{message.text}</span>
                  {time}
                </p>
              ) : (
                <ChatBubble
                  side={mine ? 'end' : 'start'}
                  size="sm"
                  color={mine ? 'primary' : undefined}
                  avatar={mine ? undefined : <Avatar size="sm" initials={message.from === 'seller' ? sellerInitial(seller) : BUYER.initials} alt="" />}
                  header={
                    <>
                      {mine ? '나' : nameOf(message.from)} {time}
                    </>
                  }
                >
                  {message.text}
                </ChatBubble>
              )}
            </Fragment>
          );
        })}
      </div>
      {state.stage !== 'cancelled' && (
        <Composer
          layout="inline"
          maxRows={5}
          submitLabel="보내기"
          aria-label={`${other}에게 보낼 메시지`}
          placeholder={`${other}에게 메시지 보내기`}
          value={draft}
          maxLength={1000}
          onChange={(event) => setDraft(event.target.value)}
          onSubmit={(text) => {
            const value = text.trim();
            if (!value) return;
            onSend(value);
            setDraft('');
          }}
        />
      )}
    </OrderCard>
  );
}

/* ---- 옆 칸 ------------------------------------------------------------------------------ */

export function OrderSide({ service, state, view, onCancel }: { service: MarketService; state: OrderState; view: OrderView; onCancel: () => void }) {
  const id = useId();
  const seller = sellerOf(service);
  const pkg = service.packages[state.order.pkg];
  const options = service.options.filter((option) => state.order.options.includes(option.id));
  const left = revisionsLeft(service, state);
  const open = state.stage !== 'confirmed' && state.stage !== 'cancelled';

  return (
    <>
      <Card variant="border" className="market-order-card">
        <Card.Body className="market-order-card-body">
          <a href={marketHref.service(service.id)} className="market-order-service">
            <ThumbArt tone={service.tone} icon={service.icon} ratio="square" iconSize={20} rounded className="market-order-thumb" />
            <span className="market-order-service-title">{service.title}</span>
          </a>
          <DescriptionList
            size="sm"
            layout="side"
            items={[
              { key: 'pkg', label: '패키지', value: `${PACKAGE_LABEL[pkg.key]} · ${pkg.name}` },
              { key: 'options', label: '옵션', value: options.length ? options.map((option) => option.label).join(', ') : '없음' },
              ...(state.order.qty > 1 ? [{ key: 'qty', label: '수량', value: `${state.order.qty}개` }] : []),
              { key: 'due', label: '납품 마감', value: state.dueAt ? longDate(state.dueAt) : `요구사항 받은 날부터 ${orderDays(service, state.order)}일` },
              { key: 'revisions', label: '수정', value: left === null ? '무제한' : `${pkg.revisions}회 중 ${left}회 남음` },
              { key: 'total', label: '결제 금액', value: won(orderTotal(service, state.order)), emphasis: true },
            ]}
          />
        </Card.Body>
      </Card>

      <Card variant="border" className="market-order-card">
        <Card.Body className="market-order-card-body">
          <div className="market-order-person">
            <Avatar size="sm" initials={view === 'buyer' ? sellerInitial(seller) : BUYER.initials} alt="" />
            <div>
              <p className="market-order-person-name">
                {view === 'buyer' ? seller.name : BUYER.name}
                {view === 'buyer' && <MarketLevel level={seller.level} />}
              </p>
              <p className="module-small">{view === 'buyer' ? `평균 응답 ${responseText(seller.responseMinutes)} · ${seller.hours}` : '구매자 · 이 판매자에게 첫 주문'}</p>
            </div>
          </div>
        </Card.Body>
      </Card>

      <Card variant="border" className="market-order-card" role="group" aria-labelledby={`${id}-log`}>
        <Card.Body className="market-order-card-body">
          <h2 id={`${id}-log`} className="market-order-subhead">
            진행 기록
          </h2>
          <Timeline
            compact
            snapIcon
            className="market-order-log"
            items={state.log.map((event) => ({
              id: event.id,
              start: (
                <time dateTime={new Date(event.at).toISOString()} title={dateTime(event.at)}>
                  {relativeTime(event.at)}
                </time>
              ),
              end: event.text,
              icon: <Icon name={event.icon} size={12} />,
              done: true,
              box: false,
            }))}
          />
        </Card.Body>
      </Card>

      {view === 'buyer' && open && (
        <Card variant="border" className="market-order-card">
          <Card.Body className="market-order-card-body">
            <p className="module-small">
              {state.stage === 'brief'
                ? '작업을 시작하기 전이라 지금 취소하면 전액 환불돼요.'
                : '문제가 있으면 먼저 메시지로 이야기해 보세요. 풀리지 않으면 취소를 요청할 수 있어요.'}
            </p>
            <Button size="sm" variant="surface" color="error" leftIcon={<Icon name="flag" size={14} />} disabled={!!state.cancel} onClick={onCancel}>
              {state.stage === 'brief' ? '주문 취소' : state.cancel ? '취소 요청 중' : '취소·분쟁 요청'}
            </Button>
          </Card.Body>
        </Card>
      )}
    </>
  );
}

/* ---- 알림 줄 ---------------------------------------------------------------------------- */

export function OrderBanners({ id, state, view, act }: { id: string; state: OrderState; view: OrderView; act: Act }) {
  const { extension, cancel } = state;
  if (!extension && !cancel) return null;
  return (
    <div id={id} className="market-order-banners" tabIndex={-1}>
      {extension &&
        (view === 'buyer' ? (
          <Alert
            color="info"
            icon={<Icon name="calendar" size={20} />}
            title={`판매자가 마감을 ${extension.days}일 미루자고 해요`}
            description={`“${extension.reason}” — 받아들이면 ${longDate((state.dueAt ?? Date.now()) + extension.days * DAY)}까지 받아요.`}
            actions={
              <>
                <Button size="sm" color="primary" onClick={() => act({ type: 'extend-answer', accept: true })}>
                  받아들이기
                </Button>
                <Button size="sm" variant="surface" onClick={() => act({ type: 'extend-answer', accept: false })}>
                  거절
                </Button>
              </>
            }
          />
        ) : (
          <Alert
            color="info"
            icon={<Icon name="calendar" size={20} />}
            title={`마감을 ${extension.days}일 미루자고 요청했어요`}
            description="구매자가 답하기를 기다리고 있어요."
            actions={
              <Button size="sm" variant="surface" onClick={() => act({ type: 'extend-withdraw' })}>
                요청 거두기
              </Button>
            }
          />
        ))}
      {cancel &&
        (cancel.status === 'disputed' ? (
          <Alert
            color="error"
            icon={<Icon name="flag" size={20} />}
            title="마켓이 중재하고 있어요"
            description="양쪽 이야기를 듣고 2영업일 안에 연락드려요."
            actions={
              view === 'buyer' && (
                <Button size="sm" variant="surface" onClick={() => act({ type: 'cancel-withdraw' })}>
                  요청 거두기
                </Button>
              )
            }
          />
        ) : view === 'buyer' ? (
          <Alert
            color="warning"
            icon={<Icon name="flag" size={20} />}
            title="취소를 요청했어요"
            description={`${cancel.reason} — 판매자의 답을 기다리고 있어요.`}
            actions={
              <Button size="sm" variant="surface" onClick={() => act({ type: 'cancel-withdraw' })}>
                요청 거두기
              </Button>
            }
          />
        ) : (
          <Alert
            color="warning"
            icon={<Icon name="flag" size={20} />}
            title="구매자가 취소를 요청했어요"
            description={cancel.detail ? `${cancel.reason} — “${cancel.detail}”` : cancel.reason}
            actions={
              <>
                <Button size="sm" color="error" onClick={() => act({ type: 'cancel-answer', accept: true })}>
                  취소 받아들이기
                </Button>
                <Button size="sm" variant="surface" onClick={() => act({ type: 'cancel-answer', accept: false })}>
                  거절하고 중재 요청
                </Button>
              </>
            }
          />
        ))}
    </div>
  );
}

/* ---- 확인 창 ---------------------------------------------------------------------------- */

export function ConfirmDialog({ open, onClose, onConfirm, total, sellerName }: { open: boolean; onClose: () => void; onConfirm: () => void; total: string; sellerName: string }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="구매를 확정할까요?"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="primary" onClick={onConfirm}>
            구매 확정
          </Button>
        </>
      }
    >
      <p>
        확정하면 {total}이 {sellerName}에게 전달되고, 더 이상 수정을 요청하거나 취소할 수 없어요.
      </p>
    </Modal>
  );
}

export function CancelDialog({
  open,
  stage,
  total,
  onClose,
  onSubmit,
}: {
  open: boolean;
  stage: OrderStage;
  total: string;
  onClose: () => void;
  onSubmit: (reason: string, detail: string) => void;
}) {
  const id = useId();
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [attempted, setAttempted] = useState(false);
  const needDetail = reason === CANCEL_REASONS[CANCEL_REASONS.length - 1];
  const now = stage === 'brief';
  const detailError = attempted && needDetail && !detail.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!reason) {
      document.querySelector<HTMLInputElement>(`input[name="${id}-reason"]`)?.focus();
      return;
    }
    if (needDetail && !detail.trim()) {
      document.getElementById(`${id}-detail`)?.focus();
      return;
    }
    onSubmit(reason, detail.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={now ? '주문을 취소할까요?' : '취소·분쟁 요청'}
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            닫기
          </Button>
          <Button type="submit" form={`${id}-form`} color="error">
            {now ? '주문 취소' : '요청 보내기'}
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} className="market-order-dialog" onSubmit={submit} noValidate>
        <Alert
          color={now ? 'info' : 'warning'}
          description={
            now
              ? `작업을 시작하기 전이라 바로 취소되고 ${total}이 전액 환불돼요.`
              : '판매자가 받아들이면 진행한 만큼을 빼고 환불돼요. 거절하면 마켓이 양쪽 이야기를 듣고 중재해요.'
          }
        />
        <RadioGroup
          label="사유"
          name={`${id}-reason`}
          value={reason}
          required
          error={attempted && !reason ? '사유를 골라 주세요' : undefined}
          onChange={(event) => setReason(event.target.value)}
        >
          {CANCEL_REASONS.map((value) => (
            <Radio key={value} value={value} label={value} />
          ))}
        </RadioGroup>
        <div className="module-field">
          <Label htmlFor={`${id}-detail`} required={needDetail}>
            자세한 내용{needDetail ? '' : ' (선택)'}
          </Label>
          <Textarea
            id={`${id}-detail`}
            rows={3}
            maxLength={1000}
            value={detail}
            aria-invalid={detailError || undefined}
            aria-describedby={detailError ? `${id}-detail-error` : undefined}
            onChange={(event) => setDetail(event.target.value)}
          />
          {detailError && (
            <FieldsetHint id={`${id}-detail-error`} color="error" icon>
              어떤 이유인지 적어 주세요
            </FieldsetHint>
          )}
        </div>
      </form>
    </Modal>
  );
}

const EXTEND_DAYS = [1, 2, 3, 5, 7];

export function ExtendDialog({ open, dueAt, onClose, onSubmit }: { open: boolean; dueAt: number; onClose: () => void; onSubmit: (days: number, reason: string) => void }) {
  const id = useId();
  const [days, setDays] = useState(2);
  const [reason, setReason] = useState('');
  const [attempted, setAttempted] = useState(false);
  const error = attempted && !reason.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!reason.trim()) {
      document.getElementById(`${id}-reason`)?.focus();
      return;
    }
    onSubmit(days, reason.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="마감 연장 요청"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            닫기
          </Button>
          <Button type="submit" form={`${id}-form`} color="primary">
            요청 보내기
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} className="market-order-dialog" onSubmit={submit} noValidate>
        <div className="module-field">
          <Label htmlFor={`${id}-days`}>미룰 날</Label>
          <Select
            id={`${id}-days`}
            size="sm"
            className="module-fill"
            value={String(days)}
            options={EXTEND_DAYS.map((value) => ({ value: String(value), label: `${value}일` }))}
            onChange={(event) => setDays(Number(event.target.value))}
          />
          <span className="module-small">
            {longDate(dueAt)} → {longDate(dueAt + days * DAY)}
          </span>
        </div>
        <div className="module-field">
          <Label htmlFor={`${id}-reason`} required>
            이유
          </Label>
          <Textarea
            id={`${id}-reason`}
            rows={3}
            maxLength={500}
            placeholder="구매자에게 그대로 보여요"
            value={reason}
            aria-invalid={error || undefined}
            aria-describedby={error ? `${id}-reason-error` : undefined}
            onChange={(event) => setReason(event.target.value)}
          />
          {error && (
            <FieldsetHint id={`${id}-reason-error`} color="error" icon>
              이유를 적어 주세요
            </FieldsetHint>
          )}
        </div>
      </form>
    </Modal>
  );
}
