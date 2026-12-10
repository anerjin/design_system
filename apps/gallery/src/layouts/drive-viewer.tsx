/**
 * 파일 드라이브 — 크게 보기. 지금 목록의 파일을 이전 · 다음으로 넘긴다.
 * ← → 넘기기, + − 0 확대/축소, S 별표, 스페이스 · Esc 닫기. 닫으면 마지막에 보던 파일로 포커스가 간다(DriveLayout).
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button, Icon, Modal, Tooltip, ZoomControl } from '@neowave/core';
import { FILE_ICON } from '../shared/files';
import { isTypingTarget } from '../shared/keyboard';
import type { DriveActions } from './drive-files';
import type { DriveEntry } from './drive-model';
import { DrivePreview, canZoom } from './drive-preview';

const ZOOM = { min: 0.5, max: 3, step: 1.25 };

export interface DriveViewerProps {
  /** 보고 있는 파일. null이면 닫힘 */
  entry: DriveEntry | null;
  /** 넘겨 볼 파일들(보이는 순서) */
  files: readonly DriveEntry[];
  onEntry: (entry: DriveEntry) => void;
  onClose: () => void;
  /** 공유를 바꿀 수 있는가 */
  canShare: boolean;
  /** 휴지통에 있는 파일 — 보기만 한다 */
  trash: boolean;
  actions: DriveActions;
}

export function DriveViewer({ entry, files, onEntry, onClose, canShare, trash, actions }: DriveViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [direction, setDirection] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const [last, setLast] = useState<DriveEntry | null>(entry);
  if (entry && entry !== last) setLast(entry);
  const shown = entry ?? last;
  const index = files.findIndex((file) => file.id === shown?.id);
  const id = shown?.id;

  useEffect(() => {
    setZoom(1);
    body.current?.scrollTo(0, 0);
  }, [id]);

  const step = (by: number) => {
    const next = files[index + by];
    if (!next) return;
    setDirection(by);
    onEntry(next);
  };
  const scale = (by: number) => setZoom((current) => Math.min(ZOOM.max, Math.max(ZOOM.min, by === 0 ? 1 : current * by)));

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !shown) return;
    // 재생 위치 막대의 화살표, 버튼의 스페이스는 제 일을 한다
    if (isTypingTarget(event.target)) return;
    const button = (event.target as Element).closest('button, video');
    const run = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (event.key === 'ArrowLeft') run(() => step(-1));
    else if (event.key === 'ArrowRight') run(() => step(1));
    else if (event.key === ' ' && !button) run(onClose);
    else if (event.code === 'KeyS' && !trash) run(() => actions.star([shown.id], !shown.starred));
    else if (canZoom(shown)) {
      if (event.key === '+' || event.key === '=') run(() => scale(ZOOM.step));
      else if (event.key === '-') run(() => scale(1 / ZOOM.step));
      else if (event.key === '0') run(() => scale(0));
    }
  };

  return (
    <Modal
      open={entry !== null}
      onClose={onClose}
      onOpen={() => {
        setDirection(0);
        // 닫기 버튼이 아니라 내용에 포커스 — 스페이스로 바로 닫고 화살표로 넘긴다
        requestAnimationFrame(() => body.current?.focus({ preventScroll: true }));
      }}
      size="fullscreen"
      boxClassName="drive-viewer"
      aria-label={shown ? `${shown.name} 크게 보기` : undefined}
      onKeyDown={onKeyDown}
      header={
        shown && (
          <div className="drive-viewer-head">
            <Icon name={FILE_ICON[shown.kind]} size={18} />
            <h2 className="drive-viewer-name">{shown.name}</h2>
            {files.length > 1 && (
              <span className="drive-muted">
                {index + 1} / {files.length}
              </span>
            )}
            {!trash && (
              <div className="drive-viewer-actions">
                <Tooltip content="별표" placement="bottom">
                  <Button size="sm" variant="ghost" shape="circle" color="warning" pressed={shown.starred} aria-label="별표" onClick={() => actions.star([shown.id], !shown.starred)}>
                    <Icon name="star" size={16} />
                  </Button>
                </Tooltip>
                <Tooltip content="내려받기" placement="bottom">
                  <Button size="sm" variant="ghost" shape="circle" aria-label="내려받기" onClick={() => actions.download([shown])}>
                    <Icon name="download" size={16} />
                  </Button>
                </Tooltip>
                <Tooltip content="공유" placement="bottom">
                  <Button size="sm" variant="ghost" shape="circle" disabled={!canShare} aria-label="공유" onClick={() => actions.share(shown)}>
                    <Icon name="user-plus" size={16} />
                  </Button>
                </Tooltip>
              </div>
            )}
          </div>
        )
      }
    >
      {shown && (
        <div className="drive-viewer-stage">
          <div ref={body} className="drive-viewer-scroll" tabIndex={-1} role="group" aria-label="미리보기">
            <div key={shown.id} className="drive-viewer-page" data-direction={direction}>
              <DrivePreview entry={shown} zoom={zoom} onDownload={() => actions.download([shown])} />
            </div>
          </div>
          {index > 0 && (
            <Button variant="surface" shape="circle" className="drive-viewer-prev" aria-label={`이전 파일: ${files[index - 1].name}`} onClick={() => step(-1)}>
              <Icon name="chevron-left" size={18} />
            </Button>
          )}
          {index >= 0 && index < files.length - 1 && (
            <Button variant="surface" shape="circle" className="drive-viewer-next" aria-label={`다음 파일: ${files[index + 1].name}`} onClick={() => step(1)}>
              <Icon name="chevron-right" size={18} />
            </Button>
          )}
          {canZoom(shown) && (
            <ZoomControl className="drive-viewer-zoom" zoom={zoom} onZoomChange={setZoom} min={ZOOM.min} max={ZOOM.max} step={ZOOM.step} />
          )}
        </div>
      )}
    </Modal>
  );
}
