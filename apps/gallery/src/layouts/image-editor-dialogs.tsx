import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Alert, Button, Icon, Input, Join, Modal } from '@neowave/core';
import { downloadFile } from '../shared/download';
import { fileSize } from '../shared/format';
import { SAMPLES, type SampleId } from './image-editor-art';
import type { Picture } from './image-editor-model';
import { exportPicture, renderLook, sampleAsset, type ExportType } from './image-editor-render';
import { NO_ADJUST } from './image-editor-color';
import { PictureCanvas } from './image-editor-canvas';
import { InspectorField, InspectorRange } from './inspector';

/*
 * 이미지 편집기의 창 — 새 그림 열기(예제 · 내 그림), 내보내기(실제 파일), 단축키 목록.
 */

export const IMAGE_SHORTCUTS = [
  {
    title: '도구',
    items: [
      { label: '선택 · 화면 이동', keys: [['V'], ['H']] },
      { label: '자르기', keys: [['C']] },
      { label: '붓 · 지우개', keys: [['B'], ['E']] },
      { label: '글 · 도형', keys: [['T'], ['U']] },
      { label: '붓 · 지우개 굵기', keys: [['['], [']']] },
      { label: '누르고 끌면 화면 이동', keys: [['Space']] },
    ],
  },
  {
    title: '그림 위에서',
    items: [
      { label: '레이어 · 자르기 상자 옮기기(Shift: 10배)', keys: [['←'], ['→'], ['↑'], ['↓']] },
      { label: '자르기 상자 크기', keys: [['Alt', '화살표']] },
      { label: '붓 자리 옮기기', keys: [['화살표']] },
      { label: '붓 자리에서 긋기', keys: [['Shift', '화살표']] },
      { label: '가운데에 글 · 도형 넣기, 글 고치기, 자르기', keys: [['Enter']] },
      { label: '위 · 아래 레이어 고르기', keys: [['PageUp'], ['PageDown']] },
      { label: '고르기 풀기 · 자르기 그만두기', keys: [['Esc']] },
    ],
  },
  {
    title: '레이어 · 기록',
    items: [
      { label: '복제', keys: [['Ctrl', 'D']] },
      { label: '지우기', keys: [['Delete'], ['Backspace']] },
      { label: '클립보드 그림 붙이기', keys: [['Ctrl', 'V']] },
      { label: '되돌리기', keys: [['Ctrl', 'Z']] },
      { label: '다시 하기', keys: [['Ctrl', 'Shift', 'Z'], ['Ctrl', 'Y']] },
    ],
  },
  {
    title: '보기',
    items: [
      { label: '보정 전후 비교', keys: [['\\']] },
      { label: '확대 · 축소', keys: [['+'], ['−']] },
      { label: '100%로', keys: [['0']] },
      { label: '화면에 맞추기', keys: [['Shift', '1']] },
      { label: '단축키', keys: [['?']] },
    ],
  },
];

/* ---- 열기 ------------------------------------------------------------------------ */
function SampleThumb({ id }: { id: SampleId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) renderLook(ref.current, sampleAsset(id), NO_ADJUST, 'none', 360, 240);
  }, [id]);
  return <canvas ref={ref} aria-hidden="true" />;
}

export function OpenDialog({ open, onClose, onSample, onFile }: { open: boolean; onClose: () => void; onSample: (id: SampleId) => void; onFile: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="md" title="그림 열기">
      {open && (
        <div className="image-editor-open">
          <div className="image-editor-samples">
            {SAMPLES.map((sample) => (
              <button key={sample.id} type="button" className="image-editor-sample" onClick={() => onSample(sample.id)}>
                <SampleThumb id={sample.id} />
                <strong>{sample.title}</strong>
                <span className="image-editor-muted">{sample.description}</span>
              </button>
            ))}
          </div>
          <Button variant="surface" leftIcon={<Icon name="upload" size={16} />} onClick={onFile}>
            내 그림 고르기
          </Button>
          <p className="image-editor-muted">그림 파일을 여기에 끌어다 놓아도 열려요. 그림은 이 브라우저 안에서만 열리고 어디에도 올라가지 않아요. 지금 그림은 되돌리기로 돌아올 수 있어요.</p>
        </div>
      )}
    </Modal>
  );
}

/* ---- 내보내기 -------------------------------------------------------------------- */
const TYPES: readonly { type: ExportType; label: string; extension: string; note: string }[] = [
  { type: 'image/png', label: 'PNG', extension: 'png', note: '화질 그대로, 투명한 곳도 지켜요.' },
  { type: 'image/jpeg', label: 'JPEG', extension: 'jpg', note: '파일이 작아요. 투명한 곳은 흰색이 돼요.' },
  { type: 'image/webp', label: 'WebP', extension: 'webp', note: '작으면서 투명한 곳도 지켜요.' },
];
const SCALES = [0.5, 1, 2] as const;

type Result = { state: 'working' } | { state: 'ready'; blob: Blob } | { state: 'failed'; message: string };

export function ExportDialog({ open, onClose, picture, title, version, onSaved }: { open: boolean; onClose: () => void; picture: Picture; title: string; version: number; onSaved: (file: string) => void }) {
  const [name, setName] = useState(title);
  const [type, setType] = useState<ExportType>('image/png');
  const [scale, setScale] = useState<number>(1);
  const [quality, setQuality] = useState(88);
  const [result, setResult] = useState<Result>({ state: 'working' });
  const format = TYPES.find((item) => item.type === type)!;

  useEffect(() => {
    if (open) setName(title);
  }, [open, title]);

  /* 고른 대로 정말 만들어 보고 크기를 보여 준다. 저장은 그 파일을 그대로 */
  useEffect(() => {
    if (!open) return undefined;
    let stale = false;
    setResult({ state: 'working' });
    const timer = window.setTimeout(() => {
      exportPicture(picture, { type, scale, quality }).then(
        (blob) => !stale && setResult({ state: 'ready', blob }),
        (error: Error) => !stale && setResult({ state: 'failed', message: error.message }),
      );
    }, 200);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [open, picture, type, scale, quality, version]);

  const save = () => {
    if (result.state !== 'ready') return;
    // 파일 이름에 쓸 수 없는 글자는 뺀다
    const file = `${name.replace(/[\\/:*?"<>|]/g, '').trim() || '그림'}.${format.extension}`;
    downloadFile(file, result.blob, type);
    onSaved(file);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="내보내기"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button color="primary" leftIcon={<Icon name="download" size={16} />} disabled={result.state !== 'ready'} onClick={save}>
            {format.label} 저장
          </Button>
        </>
      }
    >
      {open && (
        <div className="image-editor-export">
          <div className="image-editor-export-view">
            <PictureCanvas picture={picture} version={version} />
          </div>
          <div className="image-editor-export-form">
            <InspectorField label="파일 이름">
              <Input size="sm" block aria-label="파일 이름" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
            </InspectorField>
            <InspectorField label="형식">
              <Join segmented fill aria-label="형식">
                {TYPES.map((item) => (
                  <Button key={item.type} size="sm" aria-pressed={type === item.type} onClick={() => setType(item.type)}>
                    {item.label}
                  </Button>
                ))}
              </Join>
            </InspectorField>
            <p className="image-editor-muted">{format.note}</p>
            <InspectorField label="크기">
              <Join segmented fill aria-label="크기">
                {SCALES.map((item) => (
                  <Button key={item} size="sm" aria-pressed={scale === item} onClick={() => setScale(item)}>
                    {item * 100}%
                  </Button>
                ))}
              </Join>
            </InspectorField>
            {type !== 'image/png' && <InspectorRange label="화질" min={30} max={100} value={quality} display={`${quality}%`} onChange={setQuality} />}
            <p className="image-editor-export-size" role="status">
              {Math.round(picture.w * scale)} × {Math.round(picture.h * scale)}px
              {result.state === 'ready' && ` · ${fileSize(result.blob.size)}`}
              {result.state === 'working' && ' · 크기 재는 중…'}
            </p>
            {result.state === 'failed' && (
              <Alert color="error">
                {result.message}
              </Alert>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
