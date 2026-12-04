/**
 * 비디오 에디터 — 미디어 라이브러리(왼쪽 패널). owner: agent-v.
 * 자산을 끌어 타임라인 트랙에 놓거나(포인터) + 버튼(키보드·클릭)으로 재생 헤드 위치에 추가한다.
 */
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { Button, Icon, Progress, Tabs, type IconName } from '@neowave/core';
import { SceneArt } from './video-editor-art';
import {
  FILTER_PRESETS,
  KIND_LABEL,
  cssFilter,
  formatShort,
  type Asset,
  type AssetCategory,
  type Clip,
  type Filters,
  type TransitionKind,
} from './video-editor-model';

export type EffectAction =
  | { type: 'filter'; key: string; label: string; filters: Filters }
  | { type: 'transition'; edge: 'in' | 'out'; kind: TransitionKind; label: string };

const KIND_ICON: Record<Asset['kind'], IconName> = { video: 'monitor', image: 'image', text: 'type', audio: 'sliders-horizontal' };

const TRANSITIONS: { edge: 'in' | 'out'; kind: TransitionKind; label: string; hint: string }[] = [
  { edge: 'in', kind: 'fade', label: '페이드 인', hint: '검은 화면에서 서서히' },
  { edge: 'out', kind: 'fade', label: '페이드 아웃', hint: '검은 화면으로 서서히' },
  { edge: 'in', kind: 'slide', label: '슬라이드 인', hint: '왼쪽에서 밀려 들어옴' },
  { edge: 'out', kind: 'slide', label: '슬라이드 아웃', hint: '오른쪽으로 밀려 나감' },
];

interface MediaBinProps {
  assets: Asset[];
  tab: AssetCategory | 'effects';
  selected: Clip | null;
  onTab: (key: AssetCategory | 'effects') => void;
  onAdd: (asset: Asset) => void;
  onDragStart: (asset: Asset, event: ReactPointerEvent<HTMLElement>) => void;
  onImport: (category: AssetCategory) => void;
  onEffect: (effect: EffectAction) => void;
}

function AssetCard({ asset, row, onAdd, onDragStart }: { asset: Asset; row?: boolean } & Pick<MediaBinProps, 'onAdd' | 'onDragStart'>) {
  const pending = asset.progress !== undefined;
  return (
    <li className={row ? 'video-editor-asset video-editor-asset--row' : 'video-editor-asset'} data-pending={pending || undefined}>
      <div
        className="video-editor-asset__thumb"
        onPointerDown={pending ? undefined : (e) => onDragStart(asset, e)}
        onDoubleClick={pending ? undefined : () => onAdd(asset)}
        title={pending ? undefined : '끌어서 트랙에 놓기 · 두 번 눌러 추가'}
      >
        <SceneArt art={asset.art} t={asset.duration * 0.3} />
        {!pending && (
          <span className="video-editor-asset__kind" aria-hidden="true">
            <Icon name={KIND_ICON[asset.kind]} size={12} />
          </span>
        )}
        {!pending && asset.kind !== 'text' && asset.kind !== 'image' && (
          <span className="video-editor-asset__dur" aria-hidden="true">
            {formatShort(asset.duration)}
          </span>
        )}
      </div>
      <div className="video-editor-asset__meta">
        <span className="video-editor-asset__name" title={asset.name}>
          {asset.name}
        </span>
        {pending ? (
          <Progress size="xs" value={asset.progress} aria-label={`${asset.name} 가져오는 중`} className="video-editor-asset__progress" />
        ) : (
          <span className="video-editor-asset__sub">
            {KIND_LABEL[asset.kind]}
            {asset.kind === 'video' || asset.kind === 'audio' ? ` · ${formatShort(asset.duration)}` : ` · 기본 ${asset.duration}초`}
          </span>
        )}
      </div>
      {!pending && (
        <Button
          size="xs"
          shape="circle"
          color="primary"
          className="video-editor-asset__add"
          aria-label={`${asset.name} 타임라인에 추가`}
          title="재생 헤드 위치에 추가"
          onClick={() => onAdd(asset)}
        >
          <Icon name="plus" size={14} />
        </Button>
      )}
    </li>
  );
}

function EffectsPanel({ selected, onEffect }: Pick<MediaBinProps, 'selected' | 'onEffect'>) {
  const canApply = !!selected && selected.kind !== 'audio';
  return (
    <div className="video-editor-effects">
      <p className="video-editor-media__hint" id="video-editor-effects-hint">
        {canApply ? (
          <>
            <strong>{selected!.name}</strong>에 적용합니다
          </>
        ) : (
          '타임라인에서 비디오·이미지·텍스트 클립을 선택하면 적용할 수 있습니다'
        )}
      </p>
      <h3 className="video-editor-media__heading">필터</h3>
      <ul className="video-editor-effects__grid">
        {FILTER_PRESETS.map((p) => (
          <li key={p.key}>
            <button
              type="button"
              className="video-editor-effect"
              disabled={!canApply}
              aria-describedby="video-editor-effects-hint"
              onClick={() => onEffect({ type: 'filter', key: p.key, label: p.label, filters: p.filters })}
            >
              <span className="video-editor-effect__swatch" style={{ filter: cssFilter(p.filters, 0.4) } as CSSProperties}>
                <SceneArt art="mountain" t={6} />
                {p.filters.vignette > 0 && <span className="video-editor-effect__vignette" style={{ opacity: p.filters.vignette / 100 }} />}
              </span>
              <span className="video-editor-effect__label">{p.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className="video-editor-media__heading">전환</h3>
      <ul className="video-editor-effects__list">
        {TRANSITIONS.map((tr) => (
          <li key={`${tr.edge}-${tr.kind}`}>
            <button
              type="button"
              className="video-editor-transition"
              disabled={!canApply}
              aria-describedby="video-editor-effects-hint"
              onClick={() => onEffect({ type: 'transition', edge: tr.edge, kind: tr.kind, label: tr.label })}
            >
              <span className="video-editor-transition__demo" data-kind={tr.kind} data-edge={tr.edge} aria-hidden="true">
                <span />
              </span>
              <span className="video-editor-transition__text">
                <span className="video-editor-transition__label">{tr.label}</span>
                <span className="video-editor-transition__hint">{tr.hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MediaBin({ assets, tab, selected, onTab, onAdd, onDragStart, onImport, onEffect }: MediaBinProps) {
  const list = (category: AssetCategory, row = false) => {
    const items = assets.filter((a) => a.category === category);
    return (
      <ul className={row ? 'video-editor-assets video-editor-assets--rows' : 'video-editor-assets'} aria-label={`${category === 'media' ? '미디어' : category === 'audio' ? '오디오' : '텍스트'} 자산`}>
        {items.map((asset) => (
          <AssetCard key={asset.id} asset={asset} row={row} onAdd={onAdd} onDragStart={onDragStart} />
        ))}
      </ul>
    );
  };
  const importButton = (category: AssetCategory) => (
    <Button
      size="sm"
      variant="dash"
      block
      leftIcon={<Icon name="upload" size={15} />}
      onClick={() => onImport(category)}
      className="video-editor-media__import"
    >
      {category === 'audio' ? '오디오 가져오기' : '파일 가져오기'}
    </Button>
  );

  return (
    <div className="video-editor-media__inner">
      <Tabs
        size="sm"
        justified
        activeKey={tab}
        onChange={(key) => onTab(key as AssetCategory | 'effects')}
        className="video-editor-media__tabs"
        contentClassName="video-editor-media__panel"
        items={[
          {
            key: 'media',
            label: '미디어',
            content: (
              <>
                {importButton('media')}
                {list('media')}
              </>
            ),
          },
          {
            key: 'audio',
            label: '오디오',
            content: (
              <>
                {importButton('audio')}
                {list('audio', true)}
              </>
            ),
          },
          { key: 'text', label: '텍스트', content: list('text') },
          { key: 'effects', label: '효과', content: <EffectsPanel selected={selected} onEffect={onEffect} /> },
        ]}
      />
    </div>
  );
}
