import { Fragment, useMemo, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Icon,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipShortcut,
  type IconName,
} from '@neowave/core';
import { newId } from '../shared/ids';
import { useReorder } from '../shared/reorder';
import { CanvasBar } from './canvas-bar';
import { SlideView } from './presentation-slide';
import { ARTS, CHARTS, SHAPES, TEMPLATES, buildTemplate, slideTitle, type ChartKind, type Deck, type ShapeKind, type Slide, type SlideArt, type TemplateId } from './presentation-model';
import { SceneArt } from './video-editor-art';

/*
 * 프레젠테이션의 슬라이드 목록(왼쪽, 좁으면 아래 가로 줄)과 넣기 막대(캔버스 아래 가운데).
 */

/** 버튼을 누르면 고르는 상자가 열리고, 고르면 닫힌다 */
function PickPopover({ title, size = 'auto', side, trigger, children }: { title: string; size?: 'auto' | 'md'; side: 'top' | 'bottom' | 'right'; trigger: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      {trigger}
      <PopoverContent side={side} size={size} title={title}>
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}

export const slideDomId = (prefix: string, id: string) => `${prefix}-slide-${id}`;

export interface SlideListProps {
  deck: Deck;
  current: string;
  /** 가로 줄(좁은 화면) — 끌어 옮기기 대신 메뉴로 순서를 바꾼다 */
  strip: boolean;
  idPrefix: string;
  listRef: RefObject<HTMLOListElement>;
  onPick: (id: string) => void;
  onAdd: (template: TemplateId) => void;
  onMove: (id: string, to: number) => void;
  onDuplicate: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onDelete: (id: string) => void;
  /** 목록에서 Enter — 캔버스로 들어간다 */
  onEnter: () => void;
  onAnnounce: (message: string) => void;
}

export function PresentationSlides({ deck, current, strip, idPrefix, listRef, onPick, onAdd, onMove, onDuplicate, onToggleHidden, onDelete, onEnter, onAnnounce }: SlideListProps) {
  const ids = deck.slides.map((slide) => slide.id);
  const nameOf = (id: string) => {
    const index = ids.indexOf(id);
    return slideTitle(deck.slides[index]) || `${index + 1}번째 슬라이드`;
  };
  const reorder = useReorder({ ids, onMove, name: nameOf, announce: onAnnounce });
  const templates = useMemo(() => TEMPLATES.map((item) => ({ ...item, slide: buildTemplate(item.id, newId) })), []);
  const move = (id: string, to: number) => {
    onMove(id, to);
    onAnnounce(`${to + 1}번째로 옮겼어요. 전체 ${ids.length}장.`);
  };
  const focus = (id: string) => requestAnimationFrame(() => document.getElementById(slideDomId(idPrefix, id))?.focus());

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, id: string) => {
    if (event.nativeEvent.isComposing) return;
    const index = ids.indexOf(id);
    const step = event.key === (strip ? 'ArrowLeft' : 'ArrowUp') ? -1 : event.key === (strip ? 'ArrowRight' : 'ArrowDown') ? 1 : 0;
    if (step) {
      event.preventDefault();
      event.stopPropagation();
      const to = index + step;
      if (to < 0 || to >= ids.length) return;
      if (event.ctrlKey || event.metaKey) {
        move(id, to);
        focus(id);
      } else {
        onPick(ids[to]);
        focus(ids[to]);
      }
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const target = event.key === 'Home' ? ids[0] : ids[ids.length - 1];
      onPick(target);
      focus(target);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      event.stopPropagation();
      onDelete(id);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      event.stopPropagation();
      onDuplicate(id);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      onPick(id);
      onEnter();
    }
  };

  return (
    <nav className="presentation-slides" data-strip={strip ? '' : undefined} aria-label="슬라이드">
      <PickPopover
        title="새 슬라이드"
        size="md"
        side={strip ? 'top' : 'right'}
        trigger={
          <PopoverTrigger
            render={
              <Button size="sm" variant="outline" shape={strip ? 'square' : undefined} className="presentation-add" aria-label={strip ? '새 슬라이드' : undefined} leftIcon={strip ? undefined : <Icon name="plus" size={15} />}>
                {strip ? <Icon name="plus" size={16} /> : '새 슬라이드'}
              </Button>
            }
          />
        }
      >
        {(close) => (
          <div className="presentation-templates">
            {templates.map((item) => (
              <button
                key={item.id}
                type="button"
                className="presentation-pick"
                onClick={() => {
                  onAdd(item.id);
                  close();
                }}
              >
                <SlideView slide={item.slide} mode={deck.mode} width={108} className="presentation-pick-art" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </PickPopover>

      <ol ref={listRef} className="presentation-slide-list">
        {deck.slides.map((slide, index) => {
          const { onKeyDown: _keys, ...handle } = reorder.handleProps(slide.id);
          const active = slide.id === current;
          const title = slideTitle(slide);
          return (
            <li key={slide.id} className="presentation-slide-row" {...reorder.rowProps(slide.id)}>
              <ContextMenu>
                <ContextMenuTrigger tabIndex={-1} className="presentation-slide-menu">
                  <span className="presentation-slide-number" aria-hidden="true">
                    {index + 1}
                    {slide.hidden && <Icon name="eye-off" size={13} />}
                  </span>
                  <button
                    type="button"
                    id={slideDomId(idPrefix, slide.id)}
                    className="presentation-thumb"
                    data-hidden={slide.hidden ? '' : undefined}
                    tabIndex={active ? 0 : -1}
                    aria-current={active ? 'true' : undefined}
                    aria-label={`${index + 1}번째${title ? ` — ${title}` : ''}${slide.hidden ? ', 발표할 때 숨김' : ''}`}
                    {...(strip ? {} : handle)}
                    aria-keyshortcuts={strip ? 'Control+ArrowLeft Control+ArrowRight' : 'Control+ArrowUp Control+ArrowDown'}
                    onClick={(event) => {
                      onPick(slide.id);
                      event.currentTarget.focus({ preventScroll: true });
                    }}
                    onKeyDown={(event) => onKeyDown(event, slide.id)}
                  >
                    <SlideView slide={slide} mode={deck.mode} width={strip ? 112 : 152} />
                  </button>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onClick={() => onDuplicate(slide.id)}>복제</ContextMenuItem>
                  <ContextMenuItem onClick={() => onToggleHidden(slide.id)}>{slide.hidden ? '발표할 때 보이기' : '발표할 때 숨기기'}</ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem disabled={index === 0} onClick={() => move(slide.id, index - 1)}>
                    앞으로 옮기기
                  </ContextMenuItem>
                  <ContextMenuItem disabled={index === ids.length - 1} onClick={() => move(slide.id, index + 1)}>
                    뒤로 옮기기
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem variant="destructive" disabled={ids.length === 1} onClick={() => onDelete(slide.id)}>
                    지우기
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ---- 넣기 막대 ------------------------------------------------------------------- */

export interface InsertBarProps {
  onText: () => void;
  onShape: (shape: ShapeKind) => void;
  onImage: (art: SlideArt) => void;
  onChart: (chart: ChartKind) => void;
}

function InsertMenu({ label, icon, title, children }: { label: string; icon: IconName; title: string; children: (close: () => void) => ReactNode }) {
  return (
    <PickPopover
      title={title}
      side="top"
      trigger={
        <PopoverTrigger
          render={
            <Button size="sm" variant="ghost" leftIcon={<Icon name={icon} size={16} />}>
              {label}
            </Button>
          }
        />
      }
    >
      {children}
    </PickPopover>
  );
}

export function PresentationInsertBar({ onText, onShape, onImage, onChart }: InsertBarProps) {
  const pick = (act: () => void, close: () => void) => () => {
    act();
    close();
  };
  return (
    <CanvasBar label="넣기" dock="bottom">
      <Tooltip placement="top" content={<TooltipShortcut label="글상자" keys={['T']} />}>
        <Button size="sm" variant="ghost" aria-keyshortcuts="T" leftIcon={<Icon name="type" size={16} />} onClick={onText}>
          글
        </Button>
      </Tooltip>
      <InsertMenu label="도형" icon="shapes" title="도형">
        {(close) => (
          <div className="presentation-picks">
            {SHAPES.map((item) => (
              <button key={item.shape} type="button" className="presentation-pick" onClick={pick(() => onShape(item.shape), close)}>
                <span className="presentation-pick-icon">
                  <Icon name={item.icon} size={22} />
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </InsertMenu>
      <InsertMenu label="그림" icon="image" title="그림">
        {(close) => (
          <div className="presentation-picks">
            {ARTS.map((item) => (
              <button key={item.art} type="button" className="presentation-pick" onClick={pick(() => onImage(item.art), close)}>
                <span className="presentation-pick-scene">
                  <SceneArt art={item.art} />
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </InsertMenu>
      <InsertMenu label="차트" icon="chart-column" title="차트">
        {(close) => (
          <div className="presentation-picks">
            {CHARTS.map((item) => (
              <button key={item.chart} type="button" className="presentation-pick" onClick={pick(() => onChart(item.chart), close)}>
                <span className="presentation-pick-icon">
                  <Icon name={item.icon} size={22} />
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </InsertMenu>
    </CanvasBar>
  );
}

/* ---- 발표자 메모 ------------------------------------------------------------------ */

export function NotesText({ slide }: { slide: Slide }) {
  return slide.notes.trim() ? (
    <>
      {slide.notes.split('\n').map((line, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  ) : (
    <span className="presentation-muted">이 슬라이드에는 메모가 없어요.</span>
  );
}
