/**
 * 파일 드라이브 — 종류별 미리보기. 작은 그림(타일 · 상세)과 크게 보기가 같은 내용을 같은 모양으로 그린다.
 * 작은 그림은 칸 폭에 맞춰 글자까지 줄어든 축소판이고(장식), 크게 보기는 읽고 고를 수 있는 실제 내용이다.
 * 그림은 modules/social-art, 영상 장면은 비디오 에디터의 SceneArt(재생 시간에 따라 움직인다)를 쓴다.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Button, EmptyState, Icon, List, Range } from '@neowave/core';
import { FILE_ICON, FILE_KIND_LABEL, fileKindOf } from '../shared/files';
import { fileSize, formatNumber } from '../shared/format';
import { duration } from '../shared/time';
import { SocialArt } from '../modules/social-art';
import { contentOf, type DriveContent } from './drive-data';
import type { DriveEntry } from './drive-model';
import { SceneArt } from './video-editor-art';

type Of<T extends DriveContent['type']> = Extract<DriveContent, { type: T }>;

function Paper({ content }: { content: Of<'doc'> }) {
  return (
    <article className="drive-paper">
      <h3 className="drive-paper-title">{content.title}</h3>
      {content.meta && <p className="drive-paper-meta">{content.meta}</p>}
      {content.blocks.map((block, index) =>
        typeof block === 'string' ? (
          <p key={index}>{block}</p>
        ) : 'heading' in block ? (
          <h4 key={index}>{block.heading}</h4>
        ) : (
          <ul key={index}>
            {block.list.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </article>
  );
}

function Sheet({ content }: { content: Of<'sheet'> }) {
  const [head, ...rows] = content.rows;
  return (
    <table className="drive-sheet" data-total={content.total || undefined}>
      <thead>
        <tr>
          {head.map((cell) => (
            <th key={cell} scope="col">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]}>
            {row.map((cell, index) =>
              index === 0 ? (
                <th key={index} scope="row">
                  {cell}
                </th>
              ) : (
                <td key={index} data-number={typeof cell === 'number' || undefined}>
                  {typeof cell === 'number' ? formatNumber(cell) : cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Design({ content }: { content: Of<'design'> }) {
  return (
    <span className="drive-design" aria-hidden="true">
      {content.frames.map((frame, index) => (
        <span key={index} className="drive-frame" data-frame={frame}>
          <span />
          <span />
          <span />
        </span>
      ))}
    </span>
  );
}

/* ---- 작은 그림 ---------------------------------------------------------------- */

export interface DriveThumbProps {
  entry: DriveEntry;
  className?: string;
}

/** 축소판 — 부모를 꽉 채운다. 장식이라 읽지 않는다(이름은 타일이 맡는다) */
export function DriveThumb({ entry, className }: DriveThumbProps) {
  const content = contentOf(entry);
  const uploaded = entry.url && entry.kind === 'image';
  return (
    <span className={['drive-thumb', className].filter(Boolean).join(' ')} data-kind={entry.kind} aria-hidden="true">
      {uploaded ? (
        <img src={entry.url} alt="" draggable={false} />
      ) : content?.type === 'doc' ? (
        <Paper content={content} />
      ) : content?.type === 'sheet' ? (
        <Sheet content={content} />
      ) : content?.type === 'text' ? (
        <pre className="drive-text">{content.text.slice(0, 600)}</pre>
      ) : content?.type === 'image' ? (
        <SocialArt art={content.art} />
      ) : content?.type === 'video' ? (
        <>
          <SceneArt art={content.art} t={2} className="drive-scene" />
          <span className="drive-thumb-time">{duration(content.seconds)}</span>
        </>
      ) : content?.type === 'design' ? (
        <Design content={content} />
      ) : (
        <Icon name={FILE_ICON[entry.kind]} size={32} className="drive-thumb-icon" />
      )}
    </span>
  );
}

/* ---- 크게 보기 ----------------------------------------------------------------- */

/** 확대/축소가 뜻이 있는 종류 */
export const canZoom = (entry: DriveEntry): boolean => {
  const type = contentOf(entry)?.type;
  return (entry.kind === 'image' && !!entry.url) || type === 'doc' || type === 'image' || type === 'design' || type === 'sheet' || type === 'text';
};

/** 예제 영상 — 장면 그림이 시간에 따라 움직인다(실제 영상 파일은 없다) */
function Video({ content, name }: { content: Of<'video'>; name: string }) {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const at = useRef(0);
  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      at.current = Math.min(content.seconds, at.current + (now - last) / 1000);
      last = now;
      setTime(at.current);
      if (at.current >= content.seconds) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, content.seconds]);
  const seek = (next: number) => {
    at.current = next;
    setTime(next);
  };
  return (
    <div className="drive-video">
      <div className="drive-video-screen" role="img" aria-label={`${name} 장면`}>
        <SceneArt art={content.art} t={time} className="drive-scene" />
      </div>
      <div className="drive-video-bar">
        <Button
          size="sm"
          variant="ghost"
          shape="circle"
          aria-label={playing ? '일시정지' : '재생'}
          onClick={() => {
            if (!playing && at.current >= content.seconds) seek(0);
            setPlaying(!playing);
          }}
        >
          <Icon name={playing ? 'pause' : 'play'} size={16} />
        </Button>
        <div className="drive-video-seek">
          <Range
            size="xs"
            min={0}
            max={content.seconds}
            step={1}
            value={Math.floor(time)}
            aria-label="재생 위치"
            aria-valuetext={`${duration(Math.floor(time))} / ${duration(content.seconds)}`}
            onChange={(event) => seek(Number(event.target.value))}
          />
        </div>
        <span className="drive-video-time">
          {duration(Math.floor(time))} / {duration(content.seconds)}
        </span>
      </div>
    </div>
  );
}

export interface DrivePreviewProps {
  entry: DriveEntry;
  /** 1 = 100% */
  zoom: number;
  onDownload: () => void;
}

/** 크게 보기의 본문 — 확대는 칸 폭 · 글자 크기로 해서 넘치면 스크롤된다 */
export function DrivePreview({ entry, zoom, onDownload }: DrivePreviewProps) {
  const content = contentOf(entry);
  const style = { '--drive-zoom': zoom } as CSSProperties;
  if (entry.url && entry.kind === 'image')
    return (
      <div className="drive-picture" data-real="" style={style}>
        <img src={entry.url} alt={entry.name} />
      </div>
    );
  if (entry.url && entry.kind === 'video') return <video className="drive-real-video" src={entry.url} controls aria-label={entry.name} />;
  switch (content?.type) {
    case 'doc':
      return (
        <div className="drive-sheet-of-paper" style={style}>
          <Paper content={content} />
        </div>
      );
    case 'sheet':
      return (
        <div className="drive-sheet-of-paper" data-wide="" style={style}>
          <Sheet content={content} />
        </div>
      );
    case 'text':
      return (
        <div className="drive-sheet-of-paper" style={style}>
          <pre className="drive-text">{content.text}</pre>
        </div>
      );
    case 'image':
      return (
        <div className="drive-picture" role="img" aria-label={entry.name} style={style}>
          <SocialArt art={content.art} />
        </div>
      );
    case 'design':
      return (
        <div className="drive-picture" data-board="" role="img" aria-label={`${entry.name} — 화면 ${content.frames.length}개`} style={style}>
          <Design content={content} />
        </div>
      );
    case 'video':
      return <Video key={entry.id} content={content} name={entry.name} />;
    case 'archive':
      return (
        <div className="drive-archive">
          <List
            title={`압축 파일 안 ${content.files.length}개`}
            items={content.files.map(([name, size]) => ({
              id: name,
              leading: <Icon name={FILE_ICON[fileKindOf(name)]} size={18} />,
              content: name,
              trailing: <span className="drive-muted">{fileSize(size)}</span>,
            }))}
          />
        </div>
      );
    default:
      return (
        <EmptyState
          icon={<Icon name={FILE_ICON[entry.kind]} size={28} />}
          title="미리볼 수 없는 파일이에요"
          description={`${FILE_KIND_LABEL[entry.kind]} · ${fileSize(entry.size)}`}
          actions={
            entry.url && (
              <Button variant="surface" leftIcon={<Icon name="download" size={16} />} onClick={onDownload}>
                내려받기
              </Button>
            )
          }
        />
      );
  }
}
