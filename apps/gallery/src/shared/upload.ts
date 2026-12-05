import { useEffect, useRef, useState } from 'react';
import { fileSize } from './format';
import { newId } from './ids';
import { notify } from './toast';

/*
 * 가짜 올리기 — 고른 파일을 목록에 넣고 진행률을 조금씩 올린다(서버로 아무것도 보내지 않는다).
 * 첨부 칸이 있는 화면이 쓴다: FileInput의 onChange → add(files), 목록은 core Attachment(progress·error·onRemove).
 * 너무 크거나 자리가 모자란 파일은 받지 않고 알린다(크기 초과는 오류 줄로 남겨 이유를 보인다).
 *
 * 화면마다 다른 것은 옵션으로: 첨부 하나짜리 입력창(replace), 고치는 글의 기존 첨부(initial · reset),
 * 그림 미리보기 주소(preview), 크기에 맞춘 속도(bytesPerSecond), 다 올라간 파일 처리(onDone).
 */

export interface Upload {
  id: string;
  name: string;
  size: number;
  /** MIME — 이미지 미리보기·아이콘을 고를 때 */
  type: string;
  /** 0–100 */
  progress: number;
  /** 올릴 수 없는 이유 — 있으면 진행하지 않는다 */
  error?: string;
  /** 미리보기 주소(`preview`) — 그림을 본문·목록에 바로 보일 때 */
  url?: string;
}

/** 올릴 것 — `File`이거나, 데모의 "최근 파일"처럼 이름·크기만 있는 것 */
export interface UploadSource {
  name: string;
  size: number;
  type?: string;
}

export interface UploadOptions {
  /** 파일 수 상한 @default 10 */
  max?: number;
  /** 파일 하나의 크기 상한(바이트) @default 20MB */
  maxBytes?: number;
  /** 시작·끝 알림(LiveRegion) */
  onAnnounce?: (message: string) => void;
  /** 처음 목록 — 고치는 글에 이미 올라가 있던 파일(진행률 100) */
  initial?: readonly Upload[];
  /** 새로 고르면 있던 파일을 바꾼다 — 첨부 하나짜리 입력창(메신저) */
  replace?: boolean;
  /** 실제 `File`이면 미리보기 주소(`url`)를 만든다. 빼면 돌려준다(글에 남은 파일의 주소는 그대로 둔다) */
  preview?: boolean;
  /** 초당 바이트 — 주면 큰 파일이 오래 걸린다(작아도 1.2초). 없으면 파일마다 1초쯤 */
  bytesPerSecond?: number;
  /** 파일 하나가 다 올라갔을 때(파일 관리자가 목록에 넣을 때) */
  onDone?: (file: Upload) => void;
}

export type Uploads = ReturnType<typeof useUploads>;

const TICK = 160;

export function useUploads({ max = 10, maxBytes = 20 * 1024 * 1024, onAnnounce, initial, replace = false, preview = false, bytesPerSecond, onDone }: UploadOptions = {}) {
  const [files, setFiles] = useState<Upload[]>(() => (initial ? [...initial] : []));
  const timers = useRef(new Map<string, number>());
  /** 이 훅이 만든 미리보기 주소 — 뺄 때만 돌려준다 */
  const created = useRef(new Set<string>());
  const callbacks = useRef({ onAnnounce, onDone });
  callbacks.current = { onAnnounce, onDone };
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((timer) => window.clearInterval(timer));
  }, []);

  const stop = (id: string) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearInterval(timer);
    timers.current.delete(id);
  };
  const stopAll = () => {
    timers.current.forEach((timer) => window.clearInterval(timer));
    timers.current.clear();
  };

  /** 한 번에 오르는 양(%) — 크기를 알면 크기에 맞춰 */
  const stepOf = (size: number) => {
    if (!bytesPerSecond) return 12 + Math.round(Math.random() * 18);
    const duration = Math.max(1200, (size / bytesPerSecond) * 1000);
    return Math.min(34, Math.max(2, (TICK / duration) * 100)) * (0.6 + Math.random() * 0.8);
  };

  /** 고른 파일을 올리기 시작한다 — 목록에 넣은 파일(오류 줄 포함) */
  const add = (picked: FileList | readonly UploadSource[] | null): Upload[] => {
    const list: UploadSource[] = picked ? Array.from(picked) : [];
    if (!list.length) return [];
    if (replace) stopAll();
    const room = Math.max(0, max - (replace ? 0 : files.length));
    if (list.length > room) notify.warning(`파일은 ${max}개까지 올릴 수 있어요.${room > 0 ? ` ${room}개만 올렸어요.` : ''}`);
    const added: Upload[] = list.slice(0, room).map((file) => {
      const tooBig = file.size > maxBytes;
      const url = preview && !tooBig && typeof File !== 'undefined' && file instanceof File ? URL.createObjectURL(file) : undefined;
      if (url) created.current.add(url);
      return {
        id: newId('file'),
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        progress: 0,
        error: tooBig ? `${fileSize(maxBytes)}를 넘는 파일은 올릴 수 없어요` : undefined,
        url,
      };
    });
    if (!added.length) return [];
    setFiles((current) => (replace ? added : [...current, ...added]));
    for (const file of added) {
      if (file.error) continue;
      let progress = 0;
      const timer = window.setInterval(() => {
        progress = Math.min(100, progress + stepOf(file.size));
        setFiles((current) => current.map((item) => (item.id === file.id ? { ...item, progress } : item)));
        if (progress >= 100) {
          stop(file.id);
          callbacks.current.onAnnounce?.(`${file.name} 올리기를 마쳤어요.`);
          callbacks.current.onDone?.({ ...file, progress });
        }
      }, TICK);
      timers.current.set(file.id, timer);
    }
    const ok = added.filter((file) => !file.error).length;
    const failed = added.find((file) => file.error);
    callbacks.current.onAnnounce?.(
      ok ? `파일 ${ok}개를 올리는 중이에요.` : added.length === 1 && failed ? `${failed.name}: ${failed.error}` : '올릴 수 없는 파일이에요.',
    );
    return added;
  };

  /** 하나 빼기 — 오르던 것은 멈추고, 이 훅이 만든 미리보기 주소는 돌려준다 */
  const remove = (id: string) => {
    stop(id);
    const url = files.find((file) => file.id === id)?.url;
    if (url && created.current.has(url)) {
      URL.revokeObjectURL(url);
      created.current.delete(url);
    }
    setFiles((current) => current.filter((file) => file.id !== id));
  };

  /** 모두 빼기(보낸 뒤 입력창 비우기) — 주소는 보낸 메시지·글이 계속 쓸 수 있어 그대로 둔다 */
  const clear = () => {
    stopAll();
    setFiles([]);
  };

  /** 끝난 줄(다 올라감 · 오류)만 빼기 — 올리는 중인 것은 남는다 */
  const clearFinished = () => setFiles((current) => current.filter((file) => !file.error && file.progress < 100));

  /** 목록을 통째로 바꾸기 — 임시 저장한 글을 불러올 때 */
  const reset = (next: readonly Upload[]) => {
    stopAll();
    setFiles([...next]);
  };

  return {
    files,
    add,
    remove,
    clear,
    clearFinished,
    reset,
    /** 아직 오르는 파일이 있다 — 보내기를 막을 때 */
    uploading: files.some((file) => !file.error && file.progress < 100),
    /** 다 올라간 파일 */
    done: files.filter((file) => !file.error && file.progress >= 100),
  };
}
