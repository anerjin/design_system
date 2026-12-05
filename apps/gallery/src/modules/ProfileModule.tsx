import './profile.css';
import { useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Button, Fieldset, FileInput, Icon, Input, Label } from '@neowave/core';
export interface ProfileValue {
  name: string;
  email: string;
  /** Data URL of the chosen image */
  photo: string | null;
}
export interface ProfileModuleProps {
  /**
   * 지금 값. `onChange`와 함께 주면 제어 모드 — 저장·취소 줄과 완료 알림을 그리지 않고, 바뀔 때마다 `onChange`를 부른다
   * (설정 페이지처럼 화면의 저장 바가 저장할 때)
   */
  value?: ProfileValue;
  onChange?: (value: ProfileValue) => void;
  /** 이름·이메일을 나란히 두 칸으로(넓은 카드). 좁으면 한 칸으로 접힌다 */
  columns?: 1 | 2;
  /** 입력 id 앞부분 — `<prefix>-name`·`<prefix>-email`. 한 화면에 둘 이상 그리거나 페이지가 칸을 찾을 때 */
  idPrefix?: string;
}
const initial: ProfileValue = { name: '김서준', email: 'seojun@neowave.example', photo: null };
const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
export function ProfileModule({ value, onChange, columns = 1, idPrefix = 'module-profile' }: ProfileModuleProps = {}) {
  const controlled = value !== undefined && onChange !== undefined;
  const [saved, setSaved] = useState(initial);
  const [ownDraft, setOwnDraft] = useState(initial);
  const draft = controlled ? value : ownDraft;
  /** 사진을 읽는 사이에 이름이 바뀌어도 그 값 위에 얹는다 */
  const latest = useRef(draft);
  latest.current = draft;
  const setDraft = (next: ProfileValue | ((current: ProfileValue) => ProfileValue)) => {
    const resolved = typeof next === 'function' ? next(latest.current) : next;
    latest.current = resolved;
    if (controlled) onChange(resolved);
    else setOwnDraft(resolved);
  };
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  const dirty = draft.name !== saved.name || draft.email !== saved.email || draft.photo !== saved.photo;
  async function choose(file?: File) {
    if (!file) return;
    const token = ++request.current;
    setMessage('');
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setPending(false);
      setError('JPG, PNG, WebP 이미지(5MB 이하)를 선택해 주세요.');
      return;
    }
    setPending(true);
    try {
      const preview = await readAsDataUrl(file);
      const image = new Image();
      image.src = preview;
      await image.decode();
      if (token === request.current) setDraft((current) => ({ ...current, photo: preview }));
    } catch {
      if (token === request.current) setError('이미지를 읽을 수 없습니다. 다른 파일을 선택해 주세요.');
    } finally {
      if (token === request.current) setPending(false);
    }
  }
  return (
    <form
      className="module-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (controlled) return; // 화면의 저장 바가 저장한다
        if (!draft.name.trim()) {
          setError('이름을 입력해 주세요.');
          return;
        }
        setSaved(draft);
        setError('');
        setMessage('프로필 변경을 적용했습니다.');
      }}
    >
      <div className="module-row">
        <div className="profile-file-trigger">
          <Button
            type="button"
            variant="ghost"
            shape="circle"
            size="xl"
            aria-label="프로필 이미지 변경"
            onClick={() => input.current?.click()}
          >
            <Avatar
              src={draft.photo || undefined}
              alt="내 프로필"
              name={draft.name || '나'}
              size="sm"
              color="primary"
            />
          </Button>
          <span className="module-small">사진을 눌러 변경 · 최대 5MB</span>
        </div>
        {draft.photo && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              request.current++;
              setPending(false);
              setDraft((current) => ({ ...current, photo: null }));
              setMessage('');
            }}
          >
            사진 제거
          </Button>
        )}
      </div>
      <FileInput
        ref={input}
        hidden
        tabIndex={-1}
        accept="image/png,image/jpeg,image/webp"
        aria-label="프로필 이미지 파일"
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <Fieldset>
        <div className={columns === 2 ? 'profile-fields profile-fields--2' : 'profile-fields'}>
          <div className="module-field">
            <Label htmlFor={`${idPrefix}-name`} required>
              이름
            </Label>
            <Input
              id={`${idPrefix}-name`}
              required
              maxLength={40}
              value={draft.name}
              onChange={(event) => {
                setDraft({ ...draft, name: event.target.value });
                setMessage('');
              }}
            />
          </div>
          <div className="module-field">
            <Label htmlFor={`${idPrefix}-email`} required>
              이메일
            </Label>
            <Input
              id={`${idPrefix}-email`}
              type="email"
              required
              value={draft.email}
              onChange={(event) => {
                setDraft({ ...draft, email: event.target.value });
                setMessage('');
              }}
            />
          </div>
        </div>
      </Fieldset>
      {error && <Alert color="error" description={error} />}
      {message && <Alert icon={<Icon name="check" size={20} />} description={message} />}
      {!controlled && (
        <div className="module-row">
          <Button
            type="button"
            variant="surface"
            size="sm"
            disabled={!dirty && !pending && !error}
            onClick={() => {
              request.current++;
              setPending(false);
              setDraft(saved);
              setError('');
              setMessage('');
            }}
          >
            취소
          </Button>
          <Button color="primary" type="submit" size="sm" disabled={!dirty || pending}>
            {pending ? '이미지 확인 중' : '프로필 저장'}
          </Button>
        </div>
      )}
    </form>
  );
}
