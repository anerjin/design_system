/**
 * 게시판 글쓰기·고치기(NW-L-BOARD-WRITE, &edit=<번호>) — owner: 54
 *
 * 분류(필수) · 제목(글 수) · 본문(board-write-editor: 서식 막대 + 미리보기) · 첨부(FileInput → core Attachment,
 * 올리는 막대, 그림은 본문에 넣기) · 설정(비밀글 · 공지로 등록(운영자) · 댓글 허용).
 * 자동 임시 저장(멈추고 1.2초 뒤) + 들어올 때 저장된 글 불러오기. 쓰던 글이 있으면 링크로 나갈 때 묻는다
 * (임시 저장하고 나가기 / 저장하지 않고 나가기 / 계속 쓰기), 창을 닫으면 브라우저가 묻는다.
 * 등록하면 그 글의 보기로. 고칠 글이 없거나 남의 글이면 안내 화면.
 */
import './board-write.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Alert,
  Attachment,
  Button,
  Checkbox,
  EmptyState,
  FieldsetHint,
  FileInput,
  Icon,
  Input,
  Label,
  Modal,
  Select,
} from '@neowave/core';
import { newId } from '../shared/ids';
import { notify } from '../shared/toast';
import { clock } from '../shared/time';
import { fileSize } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import {
  BOARD_ALL,
  ME,
  boardDateTime,
  boardHref,
  clearDraft,
  createPost,
  getBoard,
  getPost,
  goBoard,
  isMine,
  saveDraft,
  updatePost,
  useBoard,
  useBoardParam,
  type BoardAttachment,
  type BoardDraft,
  type BoardPost,
} from './board-data';
import { BoardFrame } from './board-shared';
import { BoardEditor, type BoardEditorHandle } from './board-write-editor';

const MAX_TITLE = 100;
const MAX_FILES = 5;
const MAX_BYTES = 10 * 1024 * 1024;

type Upload = BoardAttachment & { progress: number; error?: string };

interface Form {
  categoryId: string;
  title: string;
  body: string;
  secret: boolean;
  pinned: boolean;
  allowComments: boolean;
  attachments: Upload[];
}

type Field = 'category' | 'title' | 'body' | 'files';

const fromPost = (post: BoardPost): Form => ({
  categoryId: post.categoryId,
  title: post.title,
  body: post.body,
  secret: post.secret,
  pinned: post.pinned,
  allowComments: post.allowComments,
  attachments: post.attachments.map((file) => ({ ...file, progress: 100 })),
});

const fromDraft = (draft: BoardDraft): Form => ({
  categoryId: draft.categoryId,
  title: draft.title,
  body: draft.body,
  secret: draft.secret,
  pinned: draft.pinned,
  allowComments: draft.allowComments,
  attachments: draft.attachments.map((file) => ({ ...file, progress: 100 })),
});

/** 비교·저장용 — 다 올라간 파일만 */
const settled = (form: Form) => ({
  ...form,
  attachments: form.attachments.filter((file) => file.progress >= 100 && !file.error).map(({ progress: _p, error: _e, ...file }) => file),
});
const sameForm = (a: Form, b: Form) => JSON.stringify(settled(a)) === JSON.stringify(settled(b));

export function BoardWriteLayout() {
  const edit = useBoardParam('edit');
  // 같은 페이지 안에서 &edit=가 바뀌면 처음부터
  return <BoardWrite key={edit ?? 'new'} edit={edit} />;
}

function BoardWrite({ edit }: { edit: string | null }) {
  const board = useBoard();
  const categoryParam = useBoardParam('category');
  const [post] = useState(() => getPost(edit));

  if (edit && !post)
    return (
      <BoardFrame className="board-write">
        <EmptyState
          className="board-write-state"
          icon={<Icon name="search" />}
          title="고칠 글을 찾을 수 없어요"
          description="지워졌거나 주소가 잘못되었을 수 있어요."
          actions={
            <Button as="a" href={boardHref.list()} size="sm" variant="surface">
              목록으로
            </Button>
          }
        />
      </BoardFrame>
    );
  if (post && !isMine(post) && !ME.admin)
    return (
      <BoardFrame className="board-write">
        <EmptyState
          className="board-write-state"
          icon={<Icon name="lock" />}
          title="이 글은 고칠 수 없어요"
          description="글쓴이만 고칠 수 있어요."
          actions={
            <Button as="a" href={boardHref.view(post.id)} size="sm" variant="surface">
              글로 돌아가기
            </Button>
          }
        />
      </BoardFrame>
    );

  const usable = (id: string | null) =>
    id && id !== BOARD_ALL && board.categories.some((category) => category.id === id && (!category.adminOnly || ME.admin)) ? id : '';
  const initial: Form = post
    ? fromPost(post)
    : { categoryId: usable(categoryParam), title: '', body: '', secret: false, pinned: false, allowComments: true, attachments: [] };
  return <BoardWriteForm post={post} initial={initial} />;
}

function BoardWriteForm({ post, initial }: { post?: BoardPost; initial: Form }) {
  const id = useId();
  const board = useBoard();
  const [base] = useState(initial);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [offer, setOffer] = useState<BoardDraft | null>(() => {
    const draft = getBoard().draft;
    return draft && draft.editId === (post?.id ?? null) && !sameForm(fromDraft(draft), initial) ? draft : null;
  });
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [message, announce] = useAnnouncer();
  const editor = useRef<BoardEditorHandle>(null);
  const files = useRef<HTMLInputElement | null>(null);
  const imagePicker = useRef<HTMLInputElement>(null);
  const fieldRefs = useRef<Partial<Record<Field, HTMLElement | null>>>({});
  const timers = useRef(new Map<string, number>());
  const leaving = useRef(false);
  const editing = !!post;
  const dirty = !sameForm(form, base) && !leaving.current;
  const uploading = form.attachments.some((file) => file.progress < 100 && !file.error);
  const cancelHref = post ? boardHref.view(post.id) : boardHref.list(form.categoryId || undefined);

  const patch = (next: Partial<Form>) => setForm((current) => ({ ...current, ...next }));

  /* ---- 임시 저장 -------------------------------------------------------------------- */

  const draftOf = (value: Form) => ({ editId: post?.id ?? null, ...settled(value) });
  const saveNow = () => {
    const saved = saveDraft(draftOf(form));
    setSavedAt(saved.savedAt);
    return saved;
  };

  // 멈추고 1.2초 뒤 자동 저장. 불러오기를 고르기 전에는 저장된 글을 덮지 않는다
  useEffect(() => {
    if (!dirty || offer || submitting) return undefined;
    const timer = window.setTimeout(() => setSavedAt(saveDraft(draftOf(form)).savedAt), 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, offer, submitting]);

  const loadDraft = () => {
    if (!offer) return;
    setForm(fromDraft(offer));
    setSavedAt(offer.savedAt);
    setOffer(null);
    announce('임시 저장된 글을 불러왔습니다.');
    editor.current?.focus();
  };
  const dropDraft = () => {
    clearDraft();
    setOffer(null);
    announce('임시 저장된 글을 지웠습니다.');
  };

  /* ---- 나가기 확인 ------------------------------------------------------------------ */

  useEffect(() => {
    if (!dirty) return undefined;
    const onClick = (event: MouseEvent) => {
      if (leaving.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href^="#"]');
      if (!anchor || anchor.getAttribute('target') === '_blank') return;
      const href = anchor.getAttribute('href') ?? '';
      if (href === window.location.hash) return;
      event.preventDefault();
      event.stopPropagation();
      setLeaveTo(href);
    };
    const onUnload = (event: BeforeUnloadEvent) => {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [dirty]);

  const leave = (keep: boolean) => {
    const href = leaveTo;
    if (!href) return;
    if (keep) saveNow();
    else clearDraft();
    leaving.current = true;
    setLeaveTo(null);
    goBoard(href);
  };

  /* ---- 첨부 ------------------------------------------------------------------------- */

  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((timer) => window.clearInterval(timer));
  }, []);

  const upload = (picked: FileList | null, insert = false) => {
    if (!picked?.length) return;
    const room = MAX_FILES - form.attachments.length;
    const list = Array.from(picked);
    if (list.length > room) notify.warning(`파일은 ${MAX_FILES}개까지 올릴 수 있어요. ${room > 0 ? `${room}개만 올렸어요.` : ''}`.trim());
    const added: Upload[] = list.slice(0, Math.max(0, room)).map((file) => {
      const tooBig = file.size > MAX_BYTES;
      return {
        id: newId('file'),
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        url: tooBig ? undefined : URL.createObjectURL(file),
        progress: 0,
        error: tooBig ? '10MB를 넘는 파일은 올릴 수 없어요' : undefined,
      };
    });
    if (!added.length) return;
    setForm((current) => ({ ...current, attachments: [...current.attachments, ...added] }));
    setErrors((current) => ({ ...current, files: undefined }));
    for (const file of added) {
      if (file.error) continue;
      // 가짜 업로드 — 조금씩 오른다
      const timer = window.setInterval(() => {
        setForm((current) => ({
          ...current,
          attachments: current.attachments.map((item) =>
            item.id === file.id ? { ...item, progress: Math.min(100, item.progress + 14 + Math.round(Math.random() * 18)) } : item,
          ),
        }));
      }, 160);
      timers.current.set(file.id, timer);
    }
    const ok = added.filter((file) => !file.error);
    announce(ok.length ? `파일 ${ok.length}개를 올리는 중입니다.` : '올릴 수 없는 파일입니다.');
    if (insert) {
      const image = ok.find((file) => file.type.startsWith('image/'));
      if (image) editor.current?.insertBlock(`![${image.name.replace(/\.[^.]+$/, '')}](attachment:${image.id})`);
    }
  };

  // 다 오른 파일의 타이머를 멈춘다
  useEffect(() => {
    for (const file of form.attachments) {
      const timer = timers.current.get(file.id);
      if (timer !== undefined && file.progress >= 100) {
        window.clearInterval(timer);
        timers.current.delete(file.id);
        announce(`${file.name} 올리기를 마쳤습니다.`);
      }
    }
  }, [form.attachments, announce]);

  const removeFile = (file: Upload) => {
    const timer = timers.current.get(file.id);
    if (timer !== undefined) window.clearInterval(timer);
    timers.current.delete(file.id);
    // 이 글에 원래 있던 파일이 아니면 미리보기 주소를 돌려준다
    if (file.url && !post?.attachments.some((item) => item.id === file.id)) URL.revokeObjectURL(file.url);
    const reference = new RegExp(`\\n*!\\[[^\\]]*\\]\\(attachment:${file.id}\\)\\n*`, 'g');
    setForm((current) => ({
      ...current,
      attachments: current.attachments.filter((item) => item.id !== file.id),
      body: current.body.replace(reference, '\n\n').replace(/^\n+/, ''),
    }));
    announce(`${file.name}을(를) 뺐습니다.`);
    files.current?.focus();
  };

  /* ---- 등록 ------------------------------------------------------------------------- */

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Partial<Record<Field, string>> = {};
    if (!form.categoryId) next.category = '분류를 골라 주세요.';
    if (!form.title.trim()) next.title = '제목을 입력해 주세요.';
    if (!form.body.trim()) next.body = '내용을 입력해 주세요.';
    if (uploading) next.files = '파일을 올리는 중이에요. 끝나면 등록해 주세요.';
    setErrors(next);
    const first = (['category', 'title', 'body', 'files'] as Field[]).find((field) => next[field]);
    if (first) {
      if (first === 'body') editor.current?.focus();
      else fieldRefs.current[first]?.focus();
      announce(next[first] ?? '');
      return;
    }
    setSubmitting(true);
    const input = { ...settled(form), title: form.title.trim() };
    window.setTimeout(() => {
      const saved = post ? (updatePost(post.id, input), post) : createPost(input);
      clearDraft();
      leaving.current = true;
      notify.success(post ? '글을 고쳤어요.' : '글을 올렸어요.');
      goBoard(boardHref.view(saved.id, input.categoryId));
    }, 500);
  };

  const errorId = (field: Field) => `${id}-${field}-error`;
  const hint = (field: Field) =>
    errors[field] && (
      <FieldsetHint key={errors[field]} id={errorId(field)} color="error" icon>
        {errors[field]}
      </FieldsetHint>
    );
  const categories = board.categories.filter((category) => !category.adminOnly || ME.admin);

  return (
    <BoardFrame
      className="board-write"
      actions={
        <Button as="a" href={cancelHref} size="sm" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />}>
          {post ? '글로' : '목록'}
        </Button>
      }
    >
      <form className="board-write-form" noValidate onSubmit={submit}>
        <h1 className="board-write-title">{editing ? '글 고치기' : '글쓰기'}</h1>

        {offer && (
          <Alert
            color="info"
            title="임시 저장된 글이 있어요"
            description={`${boardDateTime(offer.savedAt)}에 저장한 ‘${offer.title.trim() || '제목 없음'}’을(를) 이어서 쓸까요?`}
            actions={
              <>
                <Button type="button" size="sm" color="primary" onClick={loadDraft}>
                  불러오기
                </Button>
                <Button type="button" size="sm" variant="surface" onClick={dropDraft}>
                  지우기
                </Button>
              </>
            }
          />
        )}

        <div className="board-write-row">
          <div className="board-write-field board-write-category">
            <Label htmlFor={`${id}-category`} required>
              분류
            </Label>
            <Select
              ref={(node: HTMLSelectElement | null) => {
                fieldRefs.current.category = node;
              }}
              id={`${id}-category`}
              required
              aria-invalid={!!errors.category || undefined}
              aria-describedby={errors.category ? errorId('category') : undefined}
              value={form.categoryId}
              onChange={(event) => {
                patch({ categoryId: event.target.value });
                setErrors((current) => ({ ...current, category: undefined }));
              }}
              placeholder="분류를 고르세요"
              options={categories.map((category) => ({ value: category.id, label: category.adminOnly ? `${category.name} (운영자)` : category.name }))}
            />
            {hint('category')}
          </div>
          <div className="board-write-field board-write-subject">
            <Label htmlFor={`${id}-title`} required>
              제목
            </Label>
            <Input
              ref={(node) => {
                fieldRefs.current.title = node;
              }}
              id={`${id}-title`}
              required
              maxLength={MAX_TITLE}
              showCount
              placeholder="제목을 입력하세요"
              aria-invalid={!!errors.title || undefined}
              aria-describedby={errors.title ? errorId('title') : undefined}
              value={form.title}
              onChange={(event) => {
                patch({ title: event.target.value });
                setErrors((current) => ({ ...current, title: undefined }));
              }}
            />
            {hint('title')}
          </div>
        </div>

        <div className="board-write-field">
          <Label htmlFor={`${id}-body`} required>
            본문
          </Label>
          <BoardEditor
            ref={editor}
            id={`${id}-body`}
            value={form.body}
            onChange={(body) => {
              patch({ body });
              setErrors((current) => ({ ...current, body: undefined }));
            }}
            attachments={form.attachments}
            onPickImage={() => imagePicker.current?.click()}
            invalid={!!errors.body}
            describedBy={errors.body ? errorId('body') : undefined}
          />
          {hint('body')}
          <input
            ref={imagePicker}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              upload(event.target.files, true);
              event.target.value = '';
            }}
          />
        </div>

        <div className="board-write-field">
          <Label htmlFor={`${id}-files`}>첨부 파일</Label>
          <FileInput
            ref={(node: HTMLInputElement | null) => {
              files.current = node;
              fieldRefs.current.files = node;
            }}
            id={`${id}-files`}
            size="sm"
            multiple
            disabled={form.attachments.length >= MAX_FILES}
            aria-describedby={`${id}-files-help${errors.files ? ` ${errorId('files')}` : ''}`}
            onChange={(event) => {
              upload(event.target.files);
              event.target.value = '';
            }}
          />
          <span id={`${id}-files-help`} className="board-write-help">
            {MAX_FILES}개까지, 하나에 10MB까지. 그림은 본문에 넣을 수 있어요. ({form.attachments.length}/{MAX_FILES})
          </span>
          {hint('files')}
          {form.attachments.length > 0 && (
            <ul className="board-write-files" aria-label="첨부한 파일">
              {form.attachments.map((file) => {
                const image = file.type.startsWith('image/');
                const done = file.progress >= 100 && !file.error;
                return (
                  <li key={file.id}>
                    <Attachment
                      name={file.name}
                      meta={fileSize(file.size)}
                      icon={<Icon name={image ? 'image' : 'paperclip'} size={18} />}
                      progress={file.error ? undefined : file.progress}
                      progressLabel={`${file.name} 올리는 중`}
                      error={file.error}
                      onRemove={() => removeFile(file)}
                      removeLabel={`${file.name} 빼기`}
                      action={
                        image && done ? (
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={() => editor.current?.insertBlock(`![${file.name.replace(/\.[^.]+$/, '')}](attachment:${file.id})`)}
                          >
                            본문에 넣기
                          </Button>
                        ) : undefined
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <fieldset className="board-write-options">
          <legend className="board-write-legend">설정</legend>
          <Checkbox
            label="비밀글"
            description="나만 볼 수 있어요."
            checked={form.secret}
            onChange={(event) => patch({ secret: event.target.checked })}
          />
          {ME.admin && (
            <Checkbox
              label="공지로 등록"
              description="모든 분류의 목록 맨 위에 고정돼요."
              checked={form.pinned}
              onChange={(event) => patch({ pinned: event.target.checked })}
            />
          )}
          <Checkbox
            label="댓글 허용"
            checked={form.allowComments}
            onChange={(event) => patch({ allowComments: event.target.checked })}
          />
        </fieldset>

        <div className="board-write-actions">
          <span className="board-write-saved" aria-live="off">
            {savedAt ? `임시 저장됨 · ${clock(savedAt, { hour12: false })}` : dirty ? '쓰는 중…' : ''}
          </span>
          <Button type="button" size="sm" variant="ghost" leftIcon={<Icon name="save" size={15} />} disabled={!dirty || submitting} onClick={() => {
            saveNow();
            setOffer(null);
            announce('임시 저장했습니다.');
          }}>
            임시 저장
          </Button>
          <Button as="a" href={cancelHref} size="sm" variant="surface">
            취소
          </Button>
          <Button type="submit" size="sm" color="primary" loading={submitting} disabled={submitting}>
            {editing ? '고치기' : '등록'}
          </Button>
        </div>
      </form>

      <Modal
        open={leaveTo !== null}
        onClose={() => setLeaveTo(null)}
        title="쓰던 글이 있어요"
        size="sm"
        footer={
          <>
            <Button size="sm" variant="surface" onClick={() => setLeaveTo(null)}>
              계속 쓰기
            </Button>
            <Button size="sm" color="error" variant="outline" onClick={() => leave(false)}>
              저장하지 않고 나가기
            </Button>
            <Button size="sm" color="primary" onClick={() => leave(true)}>
              임시 저장하고 나가기
            </Button>
          </>
        }
      >
        <p className="board-write-leave">
          이 페이지를 나가면 쓰던 내용이 화면에서 사라져요. 임시 저장하면 다음에 글쓰기를 열 때 불러올 수 있어요.
        </p>
      </Modal>
      <LiveRegion message={message} />
    </BoardFrame>
  );
}
