import './file-parts.css';
import { useId, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type FormEvent } from 'react';
import { Alert, Button, Icon, IconTile, Input, Join, Label, Modal, Progress, Select } from '@neowave/core';
import { FILE_ICON, fileKindOf, fileNameError, stemEnd, type FileKind, type FileSort, type FileSortKey } from '../shared/files';
import { fileSize } from '../shared/format';
import type { Upload } from '../shared/upload';

/* 파일 화면 공용 부품 — 파일 관리자 모듈(NW-M-FILE-MANAGER)과 파일 드라이브(NW-L-DRIVE)가 같이 쓴다.
 * 계산(종류 · 정렬 · 이름 규칙)은 shared/files.ts. */

/* ---- 보기 ------------------------------------------------------------------- */

export type FileView = 'list' | 'grid';

/** 목록 · 격자 전환 */
export function FileViewToggle({ view, onChange }: { view: FileView; onChange: (view: FileView) => void }) {
  return (
    <Join segmented role="group" aria-label="보기 방식">
      <Button size="sm" shape="square" aria-label="목록 보기" aria-pressed={view === 'list'} onClick={() => onChange('list')}>
        <Icon name="list" size={16} />
      </Button>
      <Button size="sm" shape="square" aria-label="격자 보기" aria-pressed={view === 'grid'} onClick={() => onChange('grid')}>
        <Icon name="layout-grid" size={16} />
      </Button>
    </Join>
  );
}

export interface FileTileProps extends ComponentPropsWithoutRef<'li'> {
  /** 몇 번째 칸 — 차례로 떠오른다 */
  index: number;
  /** 고른 칸 */
  selected?: boolean;
  /** 방금 생긴 칸 — 한 번 반짝인다 */
  fresh?: boolean;
}

/**
 * 격자의 한 칸 틀 — 테두리 · 고른 표시 · 반짝임 · 포커스 링. 안의 배치와 체크 자리는 화면마다 정한다.
 * 칸을 대표하는 버튼에 `data-tile-open`을 주면 포커스 링이 칸 전체에 둘린다.
 */
export function FileTile({ index, selected, fresh, className, style, ...props }: FileTileProps) {
  return (
    <li
      className={['file-parts-tile', className].filter(Boolean).join(' ')}
      data-selected={selected || undefined}
      data-fresh={fresh || undefined}
      style={{ '--i': Math.min(index, 12), ...style } as CSSProperties}
      {...props}
    />
  );
}

/** 정렬 기준 + 방향 — 표 머리가 없는 격자 보기에서 */
export function FileSortControl({ sort, onChange }: { sort: FileSort; onChange: (sort: FileSort) => void }) {
  return (
    <Join aria-label="정렬">
      <Select
        size="sm"
        aria-label="정렬 기준"
        value={sort.key}
        onChange={(event) => onChange({ ...sort, key: event.target.value as FileSortKey })}
        options={[
          { value: 'name', label: '이름' },
          { value: 'size', label: '크기' },
          { value: 'modified', label: '수정한 날짜' },
        ]}
      />
      <Button
        size="sm"
        variant="outline"
        shape="square"
        aria-label={sort.direction === 'asc' ? '오름차순 — 내림차순으로 바꾸기' : '내림차순 — 오름차순으로 바꾸기'}
        onClick={() => onChange({ ...sort, direction: sort.direction === 'asc' ? 'desc' : 'asc' })}
      >
        <Icon name={sort.direction === 'asc' ? 'chevron-up' : 'chevron-down'} size={14} />
      </Button>
    </Join>
  );
}

/* ---- 올리기 목록 -------------------------------------------------------------- */

type UploadStatus = 'uploading' | 'done' | 'error';
const statusOf = (upload: Upload): UploadStatus => (upload.error ? 'error' : upload.progress >= 100 ? 'done' : 'uploading');

export interface FileUploadsProps {
  /** shared/upload의 `files`. 비면 아무것도 그리지 않는다 */
  files: readonly Upload[];
  onCancel: (id: string) => void;
  /** 끝난 줄 치우기 */
  onClearFinished: () => void;
  className?: string;
}

/** 올리는 중인 파일의 진행 목록 — 줄마다 막대 · 취소, 끝나면 완료/실패 */
export function FileUploads({ files, onCancel, onClearFinished, className }: FileUploadsProps) {
  if (!files.length) return null;
  const finished = files.filter((file) => statusOf(file) !== 'uploading').length;
  const failed = files.filter((file) => file.error).length;
  return (
    <section className={['file-parts-uploads', className].filter(Boolean).join(' ')} aria-label="업로드">
      <div className="file-parts-uploads-head">
        <strong>
          업로드 {files.length}개 중 {finished}개 완료{failed ? ` · 실패 ${failed}개` : ''}
        </strong>
        <Button size="xs" variant="ghost" disabled={finished === 0} onClick={onClearFinished}>
          완료 항목 지우기
        </Button>
      </div>
      <ul className="file-parts-upload-list">
        {files.map((upload) => {
          const status = statusOf(upload);
          return (
            <li key={upload.id} className="file-parts-upload" data-status={status}>
              <IconTile name={FILE_ICON[fileKindOf(upload.name)]} size="sm" />
              <div className="file-parts-upload-body">
                <div className="file-parts-upload-line">
                  <span className="file-parts-upload-name">{upload.name}</span>
                  <span className="module-small">
                    {status === 'error' ? upload.error : status === 'done' ? `${fileSize(upload.size)} · 완료` : `${Math.round(upload.progress)}%`}
                  </span>
                </div>
                <Progress
                  size="xs"
                  value={Math.round(upload.progress)}
                  color={status === 'error' ? 'error' : status === 'done' ? 'success' : 'primary'}
                  aria-label={`${upload.name} 업로드 진행률`}
                />
              </div>
              {status === 'uploading' ? (
                <Button size="xs" shape="circle" variant="ghost" aria-label={`${upload.name} 업로드 취소`} onClick={() => onCancel(upload.id)}>
                  <Icon name="x" size={12} />
                </Button>
              ) : (
                <Icon
                  name={status === 'done' ? 'circle-check' : 'circle-x'}
                  size={16}
                  className="file-parts-upload-state"
                  aria-label={status === 'done' ? '완료' : '실패'}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---- 이름 대화상자 -------------------------------------------------------------- */

export interface FileNameRequest {
  mode: 'create' | 'rename';
  /** 칸에 처음 들어 있는 이름 */
  name: string;
  kind: FileKind;
  /** 같은 폴더의 다른 이름들 — 겹치면 막는다 */
  siblings: readonly string[];
}

export interface FileNameDialogProps {
  /** null이면 닫힘 */
  request: FileNameRequest | null;
  onClose: () => void;
  onSubmit: (name: string) => void;
}

/** 새 폴더 · 이름 바꾸기. 열면 확장자를 뺀 이름이 골라져 있다 */
export function FileNameDialog({ request, onClose, onSubmit }: FileNameDialogProps) {
  const formId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  // 마지막 요청 — 닫히는 동안에도 제목 · 버튼 글이 바뀌지 않는다. 새 요청이면 칸을 그 이름으로 채운다
  const [last, setLast] = useState<FileNameRequest | null>(null);
  if (request && request !== last) {
    setLast(request);
    setName(request.name);
    setError('');
  }
  const create = last?.mode === 'create';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!request) return;
    const problem = fileNameError(name, request.siblings);
    if (problem) setError(problem);
    else onSubmit(name.trim());
  };

  return (
    <Modal
      open={request !== null}
      onClose={onClose}
      onOpen={() =>
        requestAnimationFrame(() => {
          const field = input.current;
          if (!field) return;
          field.focus();
          field.setSelectionRange(0, stemEnd(field.value, request?.kind));
        })
      }
      title={create ? '새 폴더' : '이름 바꾸기'}
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="primary" type="submit" form={formId}>
            {create ? '만들기' : '바꾸기'}
          </Button>
        </>
      }
    >
      <form id={formId} className="module-form" noValidate onSubmit={submit}>
        <div className="module-field">
          <Label htmlFor={`${formId}-name`} required>
            이름
          </Label>
          <Input
            ref={input}
            id={`${formId}-name`}
            value={name}
            maxLength={60}
            color={error ? 'error' : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${formId}-error` : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setError('');
            }}
          />
        </div>
        {error && <Alert id={`${formId}-error`} color="error" description={error} />}
      </form>
    </Modal>
  );
}
