import { useEffect, useRef, useState } from 'react';
import { fileSize } from './format';
import { newId } from './ids';
import { notify } from './toast';

/*
 * 가짜 올리기 — 고른 파일을 목록에 넣고 진행률을 조금씩 올린다(서버로 아무것도 보내지 않는다).
 * 첨부 칸이 있는 화면이 쓴다: FileInput의 onChange → add(files), 목록은 core Attachment(progress·error·onRemove).
 * 너무 크거나 자리가 모자란 파일은 받지 않고 알린다(크기 초과는 오류 줄로 남겨 이유를 보인다).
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
}

export interface UploadOptions {
  /** 파일 수 상한 @default 10 */
  max?: number;
  /** 파일 하나의 크기 상한(바이트) @default 20MB */
  maxBytes?: number;
  /** 시작·끝 알림(LiveRegion) */
  onAnnounce?: (message: string) => void;
}

export type Uploads = ReturnType<typeof useUploads>;

export function useUploads({ max = 10, maxBytes = 20 * 1024 * 1024, onAnnounce }: UploadOptions = {}) {
  const [files, setFiles] = useState<Upload[]>([]);
  const timers = useRef(new Map<string, number>());
  const announce = useRef(onAnnounce);
  announce.current = onAnnounce;
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((timer) => window.clearInterval(timer));
  }, []);

  const stop = (id: string) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearInterval(timer);
    timers.current.delete(id);
  };

  /** 고른 파일을 올리기 시작한다 — 받은 파일 수 */
  const add = (picked: FileList | readonly File[] | null): number => {
    const list = picked ? Array.from(picked) : [];
    if (!list.length) return 0;
    const room = Math.max(0, max - files.length);
    if (list.length > room) notify.warning(`파일은 ${max}개까지 올릴 수 있어요.${room > 0 ? ` ${room}개만 올렸어요.` : ''}`);
    const added: Upload[] = list.slice(0, room).map((file) => ({
      id: newId('file'),
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      progress: 0,
      error: file.size > maxBytes ? `${fileSize(maxBytes)}를 넘는 파일은 올릴 수 없어요` : undefined,
    }));
    if (!added.length) return 0;
    setFiles((current) => [...current, ...added]);
    for (const file of added) {
      if (file.error) continue;
      let progress = 0;
      const timer = window.setInterval(() => {
        progress = Math.min(100, progress + 12 + Math.round(Math.random() * 18));
        setFiles((current) => current.map((item) => (item.id === file.id ? { ...item, progress } : item)));
        if (progress >= 100) {
          stop(file.id);
          announce.current?.(`${file.name} 올리기를 마쳤어요.`);
        }
      }, 160);
      timers.current.set(file.id, timer);
    }
    const ok = added.filter((file) => !file.error).length;
    announce.current?.(ok ? `파일 ${ok}개를 올리는 중이에요.` : '올릴 수 없는 파일이에요.');
    return added.length;
  };

  const remove = (id: string) => {
    stop(id);
    setFiles((current) => current.filter((file) => file.id !== id));
  };

  const clear = () => {
    timers.current.forEach((timer) => window.clearInterval(timer));
    timers.current.clear();
    setFiles([]);
  };

  return {
    files,
    add,
    remove,
    clear,
    /** 아직 오르는 파일이 있다 — 보내기를 막을 때 */
    uploading: files.some((file) => !file.error && file.progress < 100),
    /** 다 올라간 파일 */
    done: files.filter((file) => !file.error && file.progress >= 100),
  };
}
