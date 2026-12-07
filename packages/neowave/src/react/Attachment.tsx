import React, { forwardRef } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { Progress } from './Progress';
import { cx } from './utils';

export type AttachmentSize = 'sm' | 'md' | 'lg';
export type AttachmentTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

const SIZE: Record<AttachmentSize, string> = {
  sm: 'nw-attachment--sm',
  md: 'nw-attachment--md',
  lg: 'nw-attachment--lg',
};

const TONE: Record<AttachmentTone, string> = {
  neutral: '',
  info: 'nw-attachment--info',
  success: 'nw-attachment--success',
  warning: 'nw-attachment--warning',
  error: 'nw-attachment--error',
};

const ICON_SIZE: Record<AttachmentSize, number> = { sm: 14, md: 18, lg: 28 };

export interface AttachmentProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 파일 이름. 넘치면 말줄임하고 전체 이름은 title로 보인다 */
  name: string;

  /** 이름 옆(sm)·아래(md)의 보조 정보 — 크기, "업로드됨 · 2.4 MB" 같은 것 */
  meta?: React.ReactNode;

  /**
   * 파일 아이콘. 종류별 아이콘은 화면이 고른다
   * @default <Icon name="file" />
   */
  icon?: React.ReactNode;

  /**
   * 아이콘 색 — 종류를 색으로 구분할 때(PDF error, 이미지 info …)
   * @default 'neutral'
   */
  tone?: AttachmentTone;

  /**
   * `sm` 알약(입력창 위 첨부 대기 목록), `md` 카드(업로드 진행·메시지 속 파일),
   * `lg` 타일(위에 큰 미리보기, 아래 이름 — 사진 · 문서 첨부 격자)
   * @default 'md'
   */
  size?: AttachmentSize;

  /** 아이콘 대신 보일 미리보기(보통 `<img>`) — 아이콘 칸(lg는 위쪽 큰 칸)을 덮어 채운다. 장식이라 읽지 않는다 */
  preview?: React.ReactNode;

  /** 주면 이름이 버튼이 되고 카드 전체가 누르는 자리가 된다(미리보기 열기). ✕ · action은 따로 눌린다 */
  onOpen?: () => void;

  /** 주면 이름이 링크(`<a>`)가 되고 카드 전체가 누르는 자리가 된다(내려받기 · 새 탭) */
  href?: string;

  /** 0–100. 100 미만이면 meta 자리에 진행 막대를 그린다(md) */
  progress?: number;

  /** 진행 막대의 접근 이름 @default `${name} 업로드 ${progress}%` */
  progressLabel?: string;

  /** 오류 문구. 있으면 meta·진행 대신 보이고 카드가 오류 색이 된다(role="alert") */
  error?: React.ReactNode;

  /** 첨부 취소. 주면 끝에 ✕ 버튼이 생긴다 — 버튼이 사라지므로 포커스는 화면이 옮긴다 */
  onRemove?: () => void;

  /** ✕ 버튼의 접근 이름 @default `${name} 첨부 취소` */
  removeLabel?: string;

  /** 끝에 붙는 다른 동작(내려받기 링크 등). ✕보다 앞에 온다 */
  action?: React.ReactNode;
}

/**
 * NEOWAVE Attachment — `nw-attachment`
 *
 * 첨부 파일 한 개: 아이콘 · 이름 · 크기(또는 진행 막대·오류) · 동작. 입력창 위 첨부 대기 목록은 `sm`,
 * 업로드 중인 파일이나 메시지·메일 속 파일은 `md`, 사진 · 문서를 격자로 늘어놓을 때는 `lg` 타일. 목록(`<ul>`)과 그 간격은 화면이 둔다.
 * 사진은 `preview`로 아이콘 자리를 채운다. `onOpen`·`href`를 주면 이름이 버튼 · 링크가 되고 카드 어디를 눌러도 열린다.
 *
 * @example
 * ```tsx
 * <ul className="x-files">
 *   {files.map((file) => (
 *     <li key={file.id}>
 *       <Attachment size="sm" name={file.name} meta={fileSize(file.size)} onRemove={() => remove(file.id)} />
 *     </li>
 *   ))}
 * </ul>
 * <Attachment name="시안.pdf" tone="error" progress={42} onRemove={cancel} />
 * <Attachment size="lg" name="현관.jpg" meta="1.2 MB" preview={<img src={url} alt="" />} onOpen={() => view(url)} />
 * ```
 */
export const Attachment = forwardRef<HTMLDivElement, AttachmentProps>(
  (
    {
      name,
      meta,
      icon,
      tone = 'neutral',
      size = 'md',
      preview,
      onOpen,
      href,
      progress,
      progressLabel,
      error,
      onRemove,
      removeLabel,
      action,
      className,
      ...props
    },
    ref,
  ) => {
    const uploading = progress !== undefined && progress < 100 && !error;
    const iconSize = ICON_SIZE[size];
    const showPreview = preview != null && !error;
    const openable = href !== undefined || onOpen !== undefined;

    return (
      <div
        ref={ref}
        className={cx('nw-attachment', SIZE[size], TONE[tone], openable && 'nw-attachment--openable', error ? 'is-error' : null, className)}
        {...props}
      >
        <span className={cx('nw-attachment__icon', showPreview && 'nw-attachment__icon--preview')} aria-hidden="true">
          {error ? <Icon name="triangle-alert" size={iconSize} /> : showPreview ? preview : (icon ?? <Icon name="file" size={iconSize} />)}
        </span>
        <span className="nw-attachment__text">
          {href !== undefined ? (
            <a className="nw-attachment__name nw-attachment__open" href={href} title={name} onClick={onOpen}>
              {name}
            </a>
          ) : onOpen ? (
            <button type="button" className="nw-attachment__name nw-attachment__open" title={name} onClick={onOpen}>
              {name}
            </button>
          ) : (
            <span className="nw-attachment__name" title={name}>
              {name}
            </span>
          )}
          {error ? (
            <span className="nw-attachment__error" role="alert">
              {error}
            </span>
          ) : uploading ? (
            <Progress
              size="xs"
              value={progress}
              max={100}
              className="nw-attachment__progress"
              aria-label={progressLabel ?? `${name} 업로드 ${Math.round(progress)}%`}
            />
          ) : meta != null ? (
            <span className="nw-attachment__meta">{meta}</span>
          ) : null}
        </span>
        {action}
        {onRemove && (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            shape={size === 'md' ? 'square' : 'circle'}
            className="nw-attachment__remove"
            aria-label={removeLabel ?? `${name} 첨부 취소`}
            onClick={onRemove}
          >
            <Icon name="x" size={size === 'sm' ? 12 : 14} />
          </Button>
        )}
      </div>
    );
  },
);

Attachment.displayName = 'Attachment';

export default Attachment;
