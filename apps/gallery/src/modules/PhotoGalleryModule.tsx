import './photo-gallery.css';
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { flushSync } from 'react-dom';
import {
  Badge,
  Button,
  Checkbox,
  Highlight,
  Icon,
  Kbd,
  Modal,
  Progress,
  SlidingNumber,
} from '@neowave/core';
import { notify } from '../shared/toast';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { fileSize } from '../shared/format';
import { prefersReducedMotion, scrollBehavior } from '../shared/motion';

/* ---- Data ------------------------------------------------------------ */

type AlbumId = 'all' | 'travel' | 'daily' | 'food' | 'architecture' | 'favorites';
type Shape = 'tall' | 'wide' | 'square';
type Photo = {
  id: string;
  title: string;
  album: Exclude<AlbumId, 'all' | 'favorites'>;
  place: string;
  date: string;
  scene: string;
  shape: Shape;
  size: number; // MB
};

const ALBUMS: { id: AlbumId; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'travel', label: '여행' },
  { id: 'daily', label: '일상' },
  { id: 'food', label: '음식' },
  { id: 'architecture', label: '건축' },
  { id: 'favorites', label: '즐겨찾기' },
];
const PHOTOS: Photo[] = [
  { id: 'g1', title: '우도 해안 도로', album: 'travel', place: '제주 우도', date: '2026년 10월 12일', scene: 'sea', shape: 'wide', size: 4.2 },
  { id: 'g2', title: '설악산 울산바위', album: 'travel', place: '강원 속초', date: '2026년 10월 3일', scene: 'mountain', shape: 'tall', size: 5.1 },
  { id: 'g3', title: '을지로 골목 야경', album: 'architecture', place: '서울 중구', date: '2026년 9월 27일', scene: 'city', shape: 'square', size: 3.8 },
  { id: 'g4', title: '성수동 브런치', album: 'food', place: '서울 성동구', date: '2026년 9월 21일', scene: 'plate', shape: 'square', size: 2.6 },
  { id: 'g5', title: '창가의 몬스테라', album: 'daily', place: '우리 집 거실', date: '2026년 9월 14일', scene: 'window', shape: 'tall', size: 3.1 },
  { id: 'g6', title: 'DDP의 곡선', album: 'architecture', place: '서울 동대문', date: '2026년 9월 6일', scene: 'curve', shape: 'wide', size: 4.7 },
  { id: 'g7', title: '대릉원 산책', album: 'travel', place: '경북 경주', date: '2026년 8월 30일', scene: 'hills', shape: 'square', size: 3.4 },
  { id: 'g8', title: '비 오는 출근길', album: 'daily', place: '서울 마포구', date: '2026년 8월 18일', scene: 'rain', shape: 'square', size: 2.9 },
  { id: 'g9', title: '광장시장 빈대떡', album: 'food', place: '서울 종로구', date: '2026년 8월 9일', scene: 'pan', shape: 'square', size: 2.4 },
  { id: 'g10', title: '남해 다랭이마을', album: 'travel', place: '경남 남해', date: '2026년 7월 26일', scene: 'terrace', shape: 'tall', size: 5.6 },
  { id: 'g11', title: '주말 홈카페', album: 'food', place: '우리 집 부엌', date: '2026년 7월 19일', scene: 'cup', shape: 'square', size: 2.2 },
  { id: 'g12', title: '퇴근길 한강 노을', album: 'daily', place: '서울 여의도', date: '2026년 7월 4일', scene: 'sunset', shape: 'wide', size: 4.4 },
];
const byId = new Map(PHOTOS.map((photo) => [photo.id, photo]));
const RATIO: Record<Shape, string> = { tall: '3 / 4', square: '1 / 1', wide: '4 / 3' };
/** Photo sizes in the data are megabytes */
const mb = (value: number) => fileSize(value * 1024 * 1024);

/* ---- View Transition helper (local) ----------------------------------- */

type TransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};
const HERO = 'photo-gallery-hero';
const canTransition = () =>
  typeof document !== 'undefined' &&
  !!(document as TransitionDocument).startViewTransition &&
  !prefersReducedMotion();

/**
 * Other named elements on the page (the gallery shell names <main> and its nav pills) get their own
 * transition groups, which paint above the root snapshot — and so above the lightbox dialog while it
 * opens or closes. Unname them for the duration of the morph; returns the undo.
 */
function unnameOthers() {
  const touched: [HTMLElement, string][] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node as HTMLElement;
    if (getComputedStyle(element).viewTransitionName === 'none') continue;
    touched.push([element, element.style.getPropertyValue('view-transition-name')]);
    element.style.setProperty('view-transition-name', 'none');
  }
  return () =>
    touched.forEach(([element, previous]) =>
      previous
        ? element.style.setProperty('view-transition-name', previous)
        : element.style.removeProperty('view-transition-name'),
    );
}

/**
 * Shared-element morph: `from` carries the hero name in the old snapshot, `to()` (found after the update)
 * carries it in the new one, so the browser flies the photo between them. Without View Transitions
 * (or under reduced motion) the update just runs and the Modal's own fade/scale plays.
 */
function morph(update: () => void, from: HTMLElement | null | undefined, to: () => HTMLElement | null | undefined) {
  if (!canTransition() || !from) {
    update();
    return;
  }
  let target: HTMLElement | null | undefined = null;
  const restore = unnameOthers();
  const root = document.documentElement;
  root.classList.add('photo-gallery-morph'); // root swaps without a cross-fade; the dialog animates itself
  from.style.setProperty('view-transition-name', HERO);
  const transition = (document as TransitionDocument).startViewTransition!(() => {
    from.style.removeProperty('view-transition-name');
    flushSync(update);
    target = to();
    target?.style.setProperty('view-transition-name', HERO);
  });
  transition.finished.finally(() => {
    from.style.removeProperty('view-transition-name');
    target?.style.removeProperty('view-transition-name');
    root.classList.remove('photo-gallery-morph');
    restore();
  });
}

/* ---- Pieces ---------------------------------------------------------- */

/** A drawn grayscale "photo" — light-scoped so it looks the same in both themes */
const PhotoArt = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement> & { scene: string }>(
  ({ scene, className, ...props }, ref) => (
    <span
      ref={ref}
      className={className ? `photo-gallery-art ${className}` : 'photo-gallery-art'}
      data-scene={scene}
      data-nw-palette="neutral"
      data-nw-mode="light"
      aria-hidden="true"
      {...props}
    />
  ),
);
PhotoArt.displayName = 'PhotoArt';

/* ---- Module ---------------------------------------------------------- */

export function PhotoGalleryModule() {
  const gridRef = useRef<HTMLUListElement>(null);
  const fullRef = useRef<HTMLSpanElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const [album, setAlbum] = useState<AlbumId>('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [download, setDownload] = useState<number | null>(null); // progress 0–100 while zipping
  // dir: how the big photo enters — slide (next/prev), fade-scale (open without View Transitions) or none (morph)
  const [viewer, setViewer] = useState<{ ids: string[]; pos: number; dir: 'next' | 'prev' | 'open' | null } | null>(
    null,
  );
  const [zoom, setZoom] = useState<{ on: boolean; x: number; y: number }>({ on: false, x: 50, y: 50 });
  const [announcement, announce] = useAnnouncer();

  useEffect(() => () => window.clearInterval(timer.current), []);

  const shown = PHOTOS.filter((photo) =>
    album === 'all' ? true : album === 'favorites' ? favorites.includes(photo.id) : photo.album === album,
  );
  const count = (id: AlbumId) =>
    id === 'all'
      ? PHOTOS.length
      : id === 'favorites'
        ? favorites.length
        : PHOTOS.filter((photo) => photo.album === id).length;
  const current = viewer ? byId.get(viewer.ids[viewer.pos])! : null;

  /* -- Filter: tiles glide to their new places (View Transition), else new tiles rise in -- */
  const changeAlbum = (next: AlbumId) => {
    if (next === album) return;
    const grid = gridRef.current;
    if (!canTransition() || !grid) {
      setAlbum(next);
      return;
    }
    grid.setAttribute('data-vt', '');
    const transition = (document as TransitionDocument).startViewTransition!(() => flushSync(() => setAlbum(next)));
    transition.finished.finally(() => gridRef.current?.removeAttribute('data-vt'));
  };

  /* -- Lightbox ---------------------------------------------------------- */
  const tileArt = (id: string) =>
    gridRef.current?.querySelector<HTMLElement>(`[data-photo-id="${id}"] .photo-gallery-art`);

  const open = (index: number) => {
    const ids = shown.map((photo) => photo.id);
    const dir = canTransition() ? null : 'open';
    morph(
      () => {
        setZoom({ on: false, x: 50, y: 50 });
        setViewer({ ids, pos: index, dir });
      },
      tileArt(ids[index]),
      () => fullRef.current,
    );
  };
  const close = () => {
    if (!viewer) return;
    const id = viewer.ids[viewer.pos];
    morph(
      () => {
        flushSync(() => setViewer(null));
        // Back on the photo that was showing (it may not be the one that was opened)
        gridRef.current?.querySelector<HTMLElement>(`[data-photo-id="${id}"] .photo-gallery-hit`)?.focus();
      },
      fullRef.current,
      () => tileArt(id),
    );
  };
  const move = (pos: number, dir: 'next' | 'prev') => {
    if (!viewer) return;
    const total = viewer.ids.length;
    setZoom({ on: false, x: 50, y: 50 });
    setViewer({ ...viewer, pos: (pos + total) % total, dir });
  };

  // Keep the current thumbnail in view
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !thumb) return;
    strip.scrollTo({
      left: thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2,
      behavior: scrollBehavior(),
    });
  }, [viewer]);

  const onLightboxKey = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (!viewer) return;
    if (event.key === 'ArrowRight') move(viewer.pos + 1, 'next');
    else if (event.key === 'ArrowLeft') move(viewer.pos - 1, 'prev');
    else if (event.key === 'Home') move(0, 'prev');
    else if (event.key === 'End') move(viewer.ids.length - 1, 'next');
    else return;
    event.preventDefault();
  };

  const zoomAt = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setZoom((value) => ({ on: !value.on, x, y }));
  };
  const pan = (event: PointerEvent<HTMLDivElement>) => {
    if (!zoom.on || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    setZoom({
      on: true,
      x: Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100)),
    });
  };

  const toggleFavorite = (id: string) => {
    const on = !favorites.includes(id);
    setFavorites((list) => (on ? [...list, id] : list.filter((item) => item !== id)));
    announce(on ? '즐겨찾기에 추가했어요' : '즐겨찾기에서 뺐어요');
  };

  /* -- Selection + bulk download (demo) ---------------------------------- */
  const toggleSelected = (id: string) =>
    setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const allShownSelected = shown.length > 0 && shown.every((photo) => selected.includes(photo.id));
  const exitSelecting = () => {
    window.clearInterval(timer.current);
    setSelecting(false);
    setSelected([]);
    setDownload(null);
  };
  const startDownload = () => {
    setDownload(0);
    announce(`사진 ${selected.length}장을 압축하고 있어요`);
    window.clearInterval(timer.current);
    timer.current = window.setInterval(
      () => setDownload((value) => (value === null ? value : Math.min(100, value + 9 + Math.random() * 14))),
      160,
    );
  };
  // Zipped: announce, then leave selection mode
  useEffect(() => {
    if (download === null || download < 100) return;
    window.clearInterval(timer.current);
    const count = selected.length;
    const total = selected.reduce((sum, id) => sum + (byId.get(id)?.size ?? 0), 0);
    const done = window.setTimeout(() => {
      notify.success(`사진 ${count}장 · ${mb(total)}를 내려받았어요`, { title: '다운로드 완료' });
      announce(`사진 ${count}장을 내려받았어요`);
      setSelecting(false);
      setSelected([]);
      setDownload(null);
    }, 250);
    return () => window.clearTimeout(done);
  }, [download, selected]);
  const selectedSize = selected.reduce((sum, id) => sum + (byId.get(id)?.size ?? 0), 0);

  return (
    <div
      className="photo-gallery"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && selecting && download === null) {
          event.stopPropagation();
          exitSelecting();
        }
      }}
    >
      <div className="photo-gallery-toolbar">
        <Highlight className="photo-gallery-albums" role="group" aria-label="앨범" itemSelector=".photo-gallery-chip">
          {ALBUMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="photo-gallery-chip"
              aria-pressed={album === item.id}
              data-active={album === item.id ? '' : undefined}
              onClick={() => changeAlbum(item.id)}
            >
              {item.id === 'favorites' && <Icon name="heart" size={13} />}
              {item.label}
              <span className="photo-gallery-chip-count">
                <SlidingNumber value={count(item.id)} />
              </span>
            </button>
          ))}
        </Highlight>

        <div className="photo-gallery-actions" data-mode={selecting ? 'select' : 'browse'}>
          {selecting ? (
            <div key="select" className="photo-gallery-bulk">
              <span className="photo-gallery-selected" aria-live="polite">
                <SlidingNumber value={selected.length} />장 선택
                {selected.length > 0 && <span className="module-small"> · {mb(selectedSize)}</span>}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={shown.length === 0 || download !== null}
                onClick={() =>
                  setSelected(allShownSelected ? [] : Array.from(new Set([...selected, ...shown.map((p) => p.id)])))
                }
              >
                {allShownSelected ? '선택 해제' : '모두 선택'}
              </Button>
              <Button
                size="sm"
                color="primary"
                leftIcon={<Icon name="download" size={14} />}
                disabled={selected.length === 0}
                loading={download !== null}
                onClick={startDownload}
              >
                {download !== null ? '압축 중…' : '다운로드'}
              </Button>
              <Button size="sm" variant="surface" disabled={download !== null} onClick={exitSelecting}>
                취소
              </Button>
            </div>
          ) : (
            <div key="browse" className="photo-gallery-bulk">
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Icon name="square-check" size={14} />}
                disabled={shown.length === 0}
                onClick={() => setSelecting(true)}
              >
                선택
              </Button>
            </div>
          )}
        </div>
      </div>

      {download !== null && (
        <Progress className="photo-gallery-progress" value={download} size="xs" aria-label="압축 진행률" />
      )}

      {shown.length === 0 ? (
        <div className="photo-gallery-empty" role="status">
          <span className="photo-gallery-empty-icon">
            <Icon name="heart" size={20} />
          </span>
          <strong>아직 즐겨찾기한 사진이 없어요</strong>
          <p className="module-small">사진을 크게 열고 하트를 눌러 이 앨범에 모아 보세요.</p>
          <Button size="sm" variant="outline" onClick={() => changeAlbum('all')}>
            전체 사진 보기
          </Button>
        </div>
      ) : (
        <ul
          ref={gridRef}
          className="photo-gallery-grid"
          data-selecting={selecting ? '' : undefined}
          aria-label={`${ALBUMS.find((item) => item.id === album)!.label} 사진 ${shown.length}장`}
        >
          {shown.map((photo, index) => {
            const isSelected = selected.includes(photo.id);
            return (
              <li
                key={photo.id}
                className="photo-gallery-item"
                data-shape={photo.shape}
                data-photo-id={photo.id}
                data-selected={isSelected ? '' : undefined}
                style={{ '--i': index, '--photo-gallery-vt': `photo-gallery-${photo.id}` } as CSSProperties}
              >
                <PhotoArt scene={photo.scene} />
                <span className="photo-gallery-caption" data-nw-palette="neutral" data-nw-mode="light" aria-hidden="true">
                  <strong>{photo.title}</strong>
                  <span>{photo.place}</span>
                </span>
                {favorites.includes(photo.id) && (
                  <span className="photo-gallery-fav" data-nw-palette="neutral" data-nw-mode="light" aria-hidden="true">
                    <Icon name="heart" size={12} />
                  </span>
                )}
                {selecting ? (
                  <label className="photo-gallery-hit photo-gallery-select">
                    <Checkbox
                      className="photo-gallery-check"
                      checked={isSelected}
                      disabled={download !== null}
                      onChange={() => toggleSelected(photo.id)}
                      aria-label={`${photo.title} 선택`}
                    />
                  </label>
                ) : (
                  <button
                    type="button"
                    className="photo-gallery-hit"
                    aria-label={`${photo.title}, ${photo.place} — 크게 보기`}
                    onClick={() => open(index)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      <LiveRegion message={announcement} />

      <Modal
        open={viewer !== null}
        onClose={close}
        size="xl"
        className="photo-gallery-modal"
        boxClassName="photo-gallery-box"
        onKeyDown={onLightboxKey}
        header={
          current && (
            <div className="photo-gallery-head">
              <strong className="photo-gallery-title">
                {current.title}
                <Badge size="sm" variant="outline">
                  {ALBUMS.find((item) => item.id === current.album)!.label}
                </Badge>
              </strong>
              <span className="module-small">
                {current.place} · {current.date} · {mb(current.size)}
              </span>
            </div>
          )
        }
        footer={
          current && (
            <div className="photo-gallery-foot">
              <span className="photo-gallery-keys module-small">
                <Kbd size="xs">←</Kbd>
                <Kbd size="xs">→</Kbd> 이동 <Kbd size="xs">Esc</Kbd> 닫기
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="photo-gallery-like"
                aria-pressed={favorites.includes(current.id)}
                leftIcon={<Icon name="heart" size={14} />}
                onClick={() => toggleFavorite(current.id)}
              >
                즐겨찾기
              </Button>
              <Button
                size="sm"
                variant="surface"
                leftIcon={<Icon name="download" size={14} />}
                onClick={() => notify.success(`${current.title} · ${mb(current.size)}를 내려받았어요`, { title: '다운로드 완료' })}
              >
                원본 다운로드
              </Button>
            </div>
          )
        }
      >
        {current && viewer && (
          <div className="photo-gallery-viewer">
            <div className="photo-gallery-stage">
              <div
                className="photo-gallery-frame"
                data-zoomed={zoom.on ? '' : undefined}
                style={{ '--photo-gallery-ratio': RATIO[current.shape] } as CSSProperties}
                onClick={zoomAt}
                onPointerMove={pan}
              >
                <PhotoArt
                  key={current.id}
                  ref={fullRef}
                  scene={current.scene}
                  className="photo-gallery-full"
                  data-dir={viewer.dir ?? undefined}
                  style={{ '--photo-gallery-origin': `${zoom.x}% ${zoom.y}%` } as CSSProperties}
                />
                <span className="photo-gallery-counter" data-nw-palette="neutral" data-nw-mode="light" aria-hidden="true">
                  <SlidingNumber value={viewer.pos + 1} /> / {viewer.ids.length}
                </span>
              </div>
              <Button
                shape="circle"
                variant="surface"
                className="photo-gallery-nav photo-gallery-prev"
                aria-label="이전 사진"
                onClick={() => move(viewer.pos - 1, 'prev')}
              >
                <Icon name="chevron-left" size={18} />
              </Button>
              <Button
                shape="circle"
                variant="surface"
                className="photo-gallery-nav photo-gallery-next"
                aria-label="다음 사진"
                onClick={() => move(viewer.pos + 1, 'next')}
              >
                <Icon name="chevron-right" size={18} />
              </Button>
              <Button
                size="sm"
                shape="circle"
                variant="surface"
                className="photo-gallery-zoom"
                aria-pressed={zoom.on}
                aria-label={zoom.on ? '축소' : '확대'}
                onClick={() => setZoom((value) => ({ on: !value.on, x: 50, y: 50 }))}
              >
                <Icon name={zoom.on ? 'zoom-out' : 'zoom-in'} size={16} />
              </Button>
            </div>

            <div ref={stripRef} className="photo-gallery-strip" role="group" aria-label="사진 목록">
              {viewer.ids.map((id, pos) => {
                const photo = byId.get(id)!;
                return (
                  <button
                    key={id}
                    type="button"
                    className="photo-gallery-thumb"
                    aria-current={pos === viewer.pos ? 'true' : undefined}
                    aria-label={`${pos + 1}번째 사진: ${photo.title}`}
                    onClick={() => pos !== viewer.pos && move(pos, pos > viewer.pos ? 'next' : 'prev')}
                  >
                    <PhotoArt scene={photo.scene} />
                  </button>
                );
              })}
            </div>
            <LiveRegion
              message={`${viewer.ids.length}장 중 ${viewer.pos + 1}번째: ${current.title}${zoom.on ? ', 확대됨' : ''}`}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
