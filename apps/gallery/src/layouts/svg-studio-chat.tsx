/*
 * SVG 스튜디오 — 왼쪽 채팅. 참고 그림을 넣고(파일 · 붙여 넣기 · 끌어 놓기) 종류 · 스타일을 골라 요청하면 시안 세 개가 카드로 온다.
 * 카드를 누르면 캔버스로 간다. 이어서 "눈을 깜빡이게"처럼 말하면 고친 버전이 쌓이고, 지난 버전으로 언제든 돌아간다.
 * 그림은 이 브라우저 안에서만 읽는다(대표 색을 뽑을 뿐 아무 데도 보내지 않는다).
 */
import { useEffect, useId, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { Attachment, Button, Card, ChatBubble, Composer, DropOverlay, FileInput, Icon, IconTile, Loading, Radio, RadioGroup, Skeleton } from '@neowave/core';
import { fileSize } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import { notify } from '../shared/toast';
import { useUploads } from '../shared/upload';
import { ChatModelPicker } from './ChatModelPicker';
import { exampleChatModels, readModelPreferences, saveModelPreferences } from './chatModels';
import { KINDS, STYLES, type Design, type DesignKind, type DesignStyle } from './svg-studio-model';
import { SvgArt } from './svg-studio-render';

export interface StudioImage {
  id: string;
  name: string;
  url: string;
}

export type StudioMessage =
  | {
      id: string;
      role: 'user';
      text: string;
      images: StudioImage[];
      /** 새 시안을 부탁한 말이면 그 종류 · 스타일(말풍선 아래에 보인다) */
      request?: { kind: DesignKind; style: DesignStyle };
    }
  | {
      id: string;
      role: 'assistant';
      text: string;
      /** 고친 것 한 줄씩 */
      changes?: string[];
      /** 새 시안들 */
      variants?: Design[];
      /** 채팅으로 고친 결과 — 버전 번호와 함께 */
      version?: { design: Design; number: number };
      /** 그리는 중 — 새 시안(자리 카드 셋)이냐 고치기냐 */
      working?: 'variants' | 'edit';
    };

/** 캔버스에 있는 것 — 어느 답장의 몇 번째 시안(버전이면 0) */
export interface Shown {
  message: string;
  index: number;
}

const QUICK = ['눈을 깜빡이게', '통통 튀게', '색을 따뜻하게', '선이 그려지듯', '전체를 천천히'];
const MODEL_KEY = 'nw-chat-selected-model';

export interface SvgStudioChatProps {
  messages: StudioMessage[];
  busy: boolean;
  onSend: (text: string, images: StudioImage[], kind: DesignKind, style: DesignStyle) => void;
  onStop: () => void;
  shown: Shown | null;
  onShow: (message: string, index: number) => void;
  onAnnounce: (message: string) => void;
}

export function SvgStudioChat({ messages, busy, onSend, onStop, shown, onShow, onAnnounce }: SvgStudioChatProps) {
  const uid = useId();
  const [draft, setDraft] = useState('');
  const [kind, setKind] = useState<DesignKind>('character');
  const [style, setStyle] = useState<DesignStyle>('flat');
  const [model, setModel] = useState(() => readModelPreferences(MODEL_KEY)[0] ?? exampleChatModels[0]?.id ?? '');
  const [dropping, setDropping] = useState(false);
  const uploads = useUploads({ max: 3, maxBytes: 10 * 1024 * 1024, preview: true, onAnnounce });
  const fileRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // 새 말이 오면 맨 아래로
  useEffect(() => {
    const log = logRef.current;
    log?.scrollTo({ top: log.scrollHeight, behavior: scrollBehavior() });
  }, [messages]);

  const attach = (files: FileList | File[] | null | undefined) => {
    const all = [...(files ?? [])];
    const images = all.filter((file) => file.type.startsWith('image/'));
    if (images.length < all.length) notify.warning('그림 파일만 참고 그림으로 넣을 수 있어요.');
    if (images.length) uploads.add(images);
    fieldRef.current?.focus();
  };

  const send = (text: string) => {
    if (busy || uploads.uploading) return;
    const images = uploads.done.filter((file) => file.url).map((file) => ({ id: file.id, name: file.name, url: file.url! }));
    if (!text && !images.length) return;
    onSend(text, images, kind, style);
    setDraft('');
    uploads.clear();
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...event.clipboardData.files];
    if (!files.length) return;
    event.preventDefault();
    attach(files);
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setDropping(false);
    attach(event.dataTransfer.files);
  };

  return (
    <section
      className="svg-studio-chat"
      aria-label="AI 디자이너와 채팅"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setDropping(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={onDrop}
    >
      <div ref={logRef} className="svg-studio-log" role="log" aria-label="대화" tabIndex={0}>
        {messages.map((message) => {
          if (message.role === 'user') {
            return (
              <ChatBubble
                key={message.id}
                side="end"
                color="primary"
                size="sm"
                narrow
                header="나"
                headerHidden
                footer={
                  message.request &&
                  `${KINDS.find((item) => item.value === message.request!.kind)!.label} · ${STYLES.find((item) => item.value === message.request!.style)!.label}`
                }
              >
                {message.images.length > 0 && (
                  <span className="svg-studio-msg-images">
                    {message.images.map((image) => (
                      <img key={image.id} src={image.url} alt={`참고 그림 ${image.name}`} />
                    ))}
                  </span>
                )}
                {message.text}
              </ChatBubble>
            );
          }
          return (
            <ChatBubble
              key={message.id}
              side="start"
              variant="plain"
              size="sm"
              className="svg-studio-answer"
              aria-busy={message.working ? true : undefined}
              avatar={<IconTile name="sparkles" size="sm" shape="circle" aria-hidden="true" />}
              header="AI 디자이너"
            >
              {message.working ? (
                <>
                  <span className="svg-studio-working">
                    <Loading variant="dots" size="xs" aria-hidden="true" />
                    {message.text}
                  </span>
                  {message.working === 'variants' && (
                    <span className="svg-studio-variants" aria-hidden="true">
                      {[0, 1, 2].map((index) => (
                        <Skeleton key={index} className="svg-studio-variant-wait" />
                      ))}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <p className="svg-studio-answer-text">{message.text}</p>
                  {message.changes && message.changes.length > 0 && (
                    <ul className="svg-studio-changes">
                      {message.changes.map((change) => (
                        <li key={change}>{change}</li>
                      ))}
                    </ul>
                  )}
                  {message.variants && (
                    <span className="svg-studio-variants" role="group" aria-label="시안">
                      {message.variants.map((design, index) => {
                        const on = shown?.message === message.id && shown.index === index;
                        return (
                          <Card
                            key={index}
                            as="button"
                            variant="tile"
                            selected={on}
                            className="svg-studio-variant"
                            aria-label={`시안 ${index + 1}: ${design.title}${on ? ', 캔버스에 있음' : ''}`}
                            onClick={() => onShow(message.id, index)}
                          >
                            <SvgArt design={design} className="svg-studio-variant-art" />
                            <span className="svg-studio-variant-name">시안 {index + 1}</span>
                          </Card>
                        );
                      })}
                    </span>
                  )}
                  {message.version && (
                    <Card as="button" variant="tile" selected={shown?.message === message.id} className="svg-studio-version" onClick={() => onShow(message.id, 0)}>
                      <SvgArt design={message.version.design} className="svg-studio-version-art" />
                      <span>
                        <strong>버전 {message.version.number}</strong>
                        <span className="svg-studio-muted">{shown?.message === message.id ? '캔버스에 있어요' : '이 버전으로 돌아가기'}</span>
                      </span>
                    </Card>
                  )}
                </>
              )}
            </ChatBubble>
          );
        })}
      </div>

      <div className="svg-studio-chat-foot">
        <div className="svg-studio-quick" role="group" aria-label="이렇게 고쳐 보세요">
          {QUICK.map((text) => (
            <Button key={text} size="xs" variant="soft" disabled={busy} onClick={() => send(text)}>
              {text}
            </Button>
          ))}
        </div>
        <div className="svg-studio-chat-options">
          <RadioGroup name={`${uid}-kind`} value={kind} aria-label="종류" onChange={(event) => setKind(event.target.value as DesignKind)}>
            {KINDS.map((item) => (
              <Radio key={item.value} variant="chip" size="sm" value={item.value} label={item.label} />
            ))}
          </RadioGroup>
          <span className="svg-studio-chat-divider" aria-hidden="true" />
          <RadioGroup name={`${uid}-style`} value={style} aria-label="스타일" onChange={(event) => setStyle(event.target.value as DesignStyle)}>
            {STYLES.map((item) => (
              <Radio key={item.value} variant="chip" size="sm" value={item.value} label={item.label} />
            ))}
          </RadioGroup>
        </div>
        <Composer
          ref={fieldRef}
          rows={2}
          maxRows={6}
          aria-label="요청"
          placeholder="무엇을 만들까요? 참고 그림을 붙여 넣어도 돼요."
          value={draft}
          maxLength={1000}
          busy={busy}
          onStop={onStop}
          stopLabel="그리기 멈추기"
          submitLabel="요청 보내기"
          canSubmit={(draft.trim() !== '' || uploads.done.length > 0) && !uploads.uploading}
          onChange={(event) => setDraft(event.target.value)}
          onSubmit={(text) => send(text)}
          onPaste={onPaste}
          attachments={
            uploads.files.length > 0 && (
              <div className="svg-studio-attachments">
                {uploads.files.map((file) => (
                  <Attachment
                    key={file.id}
                    size="sm"
                    name={file.name}
                    meta={fileSize(file.size)}
                    preview={file.url ? <img src={file.url} alt="" /> : undefined}
                    progress={!file.error && file.progress < 100 ? file.progress : undefined}
                    error={file.error}
                    removeLabel={`${file.name} 빼기`}
                    onRemove={() => {
                      uploads.remove(file.id);
                      fieldRef.current?.focus();
                    }}
                  />
                ))}
              </div>
            )
          }
          tools={
            <>
              <Button size="sm" variant="ghost" shape="circle" aria-label="참고 그림 넣기" title="참고 그림 넣기" onClick={() => fileRef.current?.click()}>
                <Icon name="image-plus" size={16} />
              </Button>
              <ChatModelPicker
                models={exampleChatModels}
                value={model}
                onChange={(selected) => {
                  setModel(selected.id);
                  saveModelPreferences(MODEL_KEY, [selected.id]);
                }}
              />
            </>
          }
        />
      </div>

      <FileInput
        ref={fileRef}
        hidden
        multiple
        accept="image/*"
        aria-label="참고 그림 파일"
        onChange={(event) => {
          attach(event.target.files);
          event.target.value = '';
        }}
      />

      {dropping && <DropOverlay icon={<Icon name="image-plus" size={28} />}>여기에 놓으면 참고 그림으로 넣어요</DropOverlay>}
    </section>
  );
}
