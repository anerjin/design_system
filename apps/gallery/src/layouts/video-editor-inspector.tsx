/**
 * 비디오 에디터 — 속성 패널(오른쪽). owner: agent-v.
 * 선택한 클립의 종류에 따라 변형·필터·전환·텍스트·오디오 속성을 보여 준다. 값은 즉시 미리보기에 반영된다.
 */
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Badge, Button, Icon, Input, Join, Range, Select, type IconName } from '@neowave/core';
import { Glyph } from './video-editor-art';
import {
  ASPECTS,
  DEFAULT_FILTERS,
  FILTER_PRESETS,
  KIND_LABEL,
  clipEnd,
  formatDuration,
  formatTimecode,
  matchPreset,
  type AspectRatio,
  type Clip,
  type Doc,
  type Filters,
  type TextAlign,
  type TextStyle,
  type TransitionKind,
} from './video-editor-model';

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4];

const KIND_ICON: Record<Clip['kind'], IconName> = { video: 'monitor', image: 'image', text: 'type', audio: 'sliders-horizontal' };

interface InspectorProps {
  doc: Doc;
  selection: string[];
  aspect: AspectRatio;
  end: number;
  onPatch: (id: string, patch: Partial<Clip>, label: string, field: string) => void;
  onTiming: (id: string, timing: { start?: number; duration?: number }) => void;
  onSpeed: (ids: string[], speed: number) => void;
  onAction: (action: 'split' | 'duplicate' | 'delete') => void;
  onSelect: (ids: string[]) => void;
}

function Field({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="video-editor-field">
      <div className="video-editor-field__head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="video-editor-field__value">
          {display}
        </output>
      </div>
      <Range
        id={id}
        size="xs"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={display}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="video-editor-insp__section" aria-labelledby={id}>
      <header className="video-editor-insp__section-head">
        <h3 id={id}>{title}</h3>
        {action}
      </header>
      <div className="video-editor-insp__section-body">{children}</div>
    </section>
  );
}

/** 초 단위 숫자 입력 — Enter·포커스 아웃에서 확정, Esc로 되돌린다 */
function SecondsInput({ label, value, min, onCommit, disabled }: { label: string; value: number; min: number; onCommit: (v: number) => void; disabled?: boolean }) {
  const id = useId();
  const [draft, setDraft] = useState(value.toFixed(2));
  useEffect(() => setDraft(value.toFixed(2)), [value]);
  const commit = () => {
    const n = Number(draft);
    if (Number.isFinite(n) && n >= min) onCommit(n);
    else setDraft(value.toFixed(2));
  };
  return (
    <div className="video-editor-timing__cell">
      <label htmlFor={id}>{label}</label>
      <Input
        id={id}
        size="sm"
        type="number"
        inputMode="decimal"
        step={0.1}
        min={min}
        value={draft}
        disabled={disabled}
        rightIcon={<span className="video-editor-unit">초</span>}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.stopPropagation();
            setDraft(value.toFixed(2));
          }
        }}
      />
      <span className="video-editor-timing__tc">{formatTimecode(value)}</span>
    </div>
  );
}

function TextContent({ clip, onPatch, disabled }: { clip: Clip; onPatch: InspectorProps['onPatch']; disabled: boolean }) {
  const id = useId();
  const text = clip.text!;
  return (
    <div className="video-editor-field">
      <div className="video-editor-field__head">
        <label htmlFor={id}>내용</label>
      </div>
      <Input
        id={id}
        size="sm"
        value={text.content}
        disabled={disabled}
        maxLength={60}
        onChange={(e) => onPatch(clip.id, { text: { ...text, content: e.target.value } }, '텍스트 편집', 'text')}
      />
    </div>
  );
}

const ALIGNS: { value: TextAlign; label: string }[] = [
  { value: 'left', label: '왼쪽' },
  { value: 'center', label: '가운데' },
  { value: 'right', label: '오른쪽' },
];

const STYLES: { value: TextStyle; label: string }[] = [
  { value: 'title', label: '큰 제목' },
  { value: 'lower', label: '하단 자막' },
  { value: 'credits', label: '크레딧' },
];

const TRANSITIONS: { value: TransitionKind; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'fade', label: '페이드' },
  { value: 'slide', label: '슬라이드' },
];

function SingleClip({ clip, doc, aspect, onPatch, onTiming, onSpeed, onAction }: Omit<InspectorProps, 'selection' | 'end' | 'onSelect'> & { clip: Clip }) {
  const track = doc.tracks.find((t) => t.id === clip.trackId)!;
  const locked = track.locked;
  const visual = clip.kind !== 'audio';
  const meta = ASPECTS[aspect];
  const nameId = useId();
  const patch = (p: Partial<Clip>, label: string, field: string) => onPatch(clip.id, p, label, field);
  const setFilter = (key: keyof Filters, v: number) => patch({ filters: { ...clip.filters, [key]: v } }, '필터 조정', `filter-${key}`);
  const preset = matchPreset(clip.filters);
  const transformChanged = clip.x !== 0 || clip.y !== 0 || clip.scale !== 100 || clip.rotation !== 0;

  return (
    <fieldset className="video-editor-insp__fields" disabled={locked}>
      <legend className="nw-sr-only">{clip.name} 속성</legend>
      <div className="video-editor-insp__identity">
        <span className="video-editor-insp__kind" data-kind={clip.kind} aria-hidden="true">
          <Icon name={KIND_ICON[clip.kind]} size={16} />
        </span>
        <div className="video-editor-insp__name">
          <label htmlFor={nameId} className="nw-sr-only">
            클립 이름
          </label>
          <Input id={nameId} size="sm" value={clip.name} maxLength={40} onChange={(e) => patch({ name: e.target.value }, '이름 변경', 'name')} />
          <span className="video-editor-insp__sub">
            {KIND_LABEL[clip.kind]} · {track.id} {track.name}
          </span>
        </div>
        {clip.speed !== 1 && (
          <Badge size="sm" variant="soft">
            {clip.speed}×
          </Badge>
        )}
      </div>

      {locked && (
        <p className="video-editor-insp__locked" role="note">
          <Icon name="lock" size={14} /> {track.id} 트랙이 잠겨 있어 편집할 수 없습니다
        </p>
      )}

      <Section title="타이밍">
        <div className="video-editor-timing">
          <SecondsInput label="시작" value={clip.start} min={0} disabled={locked} onCommit={(v) => onTiming(clip.id, { start: v })} />
          <SecondsInput label="길이" value={clip.duration} min={0.5} disabled={locked} onCommit={(v) => onTiming(clip.id, { duration: v })} />
        </div>
        {clip.kind !== 'text' && clip.kind !== 'image' && (
          <div className="video-editor-field video-editor-field--inline">
            <label htmlFor={`${nameId}-speed`}>속도</label>
            <Select
              id={`${nameId}-speed`}
              size="sm"
              value={String(clip.speed)}
              onChange={(e) => onSpeed([clip.id], Number(e.target.value))}
              options={SPEEDS.map((s) => ({ value: String(s), label: `${s}×${s === 1 ? ' (원래 속도)' : ''}` }))}
            />
          </div>
        )}
      </Section>

      {clip.kind === 'text' && clip.text && (
        <Section title="텍스트">
          <TextContent clip={clip} onPatch={onPatch} disabled={locked} />
          <div className="video-editor-field video-editor-field--inline">
            <label htmlFor={`${nameId}-style`}>스타일</label>
            <Select
              id={`${nameId}-style`}
              size="sm"
              value={clip.text.style}
              onChange={(e) => patch({ text: { ...clip.text!, style: e.target.value as TextStyle } }, '텍스트 스타일', 'text-style')}
              options={STYLES}
            />
          </div>
          <Field
            label="크기"
            value={clip.text.size}
            min={24}
            max={200}
            display={`${clip.text.size}px`}
            disabled={locked}
            onChange={(v) => patch({ text: { ...clip.text!, size: v } }, '텍스트 크기', 'text-size')}
          />
          <div className="video-editor-field">
            <div className="video-editor-field__head">
              <span id={`${nameId}-align`}>정렬</span>
            </div>
            <Join aria-labelledby={`${nameId}-align`} className="video-editor-align">
              {ALIGNS.map((a) => (
                <Button
                  key={a.value}
                  size="xs"
                  variant="outline"
                  aria-pressed={clip.text!.align === a.value}
                  onClick={() => patch({ text: { ...clip.text!, align: a.value } }, '텍스트 정렬', 'text-align')}
                >
                  {a.label}
                </Button>
              ))}
            </Join>
          </div>
        </Section>
      )}

      {visual && (
        <Section
          title="변형"
          action={
            <Button
              size="xs"
              variant="ghost"
              disabled={!transformChanged || locked}
              onClick={() => patch({ x: 0, y: 0, scale: 100, rotation: 0 }, '변형 초기화', 'transform-reset')}
            >
              초기화
            </Button>
          }
        >
          <div className="video-editor-insp__pair">
            <Field
              label="위치 X"
              value={Math.round(clip.x * meta.w)}
              min={-meta.w / 2}
              max={meta.w / 2}
              display={`${Math.round(clip.x * meta.w)}px`}
              onChange={(v) => patch({ x: v / meta.w }, '위치 이동', 'x')}
            />
            <Field
              label="위치 Y"
              value={Math.round(clip.y * meta.h)}
              min={-meta.h / 2}
              max={meta.h / 2}
              display={`${Math.round(clip.y * meta.h)}px`}
              onChange={(v) => patch({ y: v / meta.h }, '위치 이동', 'y')}
            />
          </div>
          <div className="video-editor-insp__pair">
            <Field label="크기" value={clip.scale} min={10} max={300} display={`${clip.scale}%`} onChange={(v) => patch({ scale: v }, '크기 조정', 'scale')} />
            <Field label="회전" value={clip.rotation} min={-180} max={180} display={`${clip.rotation}°`} onChange={(v) => patch({ rotation: v }, '회전', 'rotation')} />
          </div>
          <Field label="불투명도" value={clip.opacity} min={0} max={100} display={`${clip.opacity}%`} onChange={(v) => patch({ opacity: v }, '불투명도', 'opacity')} />
        </Section>
      )}

      {visual && (
        <Section
          title="필터"
          action={
            <Button size="xs" variant="ghost" disabled={preset === 'none' || locked} onClick={() => patch({ filters: DEFAULT_FILTERS }, '필터 초기화', 'filter-reset')}>
              초기화
            </Button>
          }
        >
          <div className="video-editor-presets" role="group" aria-label="필터 프리셋">
            {FILTER_PRESETS.map((p) => (
              <Button
                key={p.key}
                size="xs"
                variant={preset === p.key ? 'solid' : 'outline'}
                color={preset === p.key ? 'primary' : undefined}
                aria-pressed={preset === p.key}
                onClick={() => patch({ filters: p.filters }, `필터 ${p.label}`, 'filter-preset')}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <div className="video-editor-insp__pair">
            <Field label="흑백" value={clip.filters.grayscale} min={0} max={100} display={`${clip.filters.grayscale}%`} onChange={(v) => setFilter('grayscale', v)} />
            <Field label="대비" value={clip.filters.contrast} min={50} max={200} display={`${clip.filters.contrast}%`} onChange={(v) => setFilter('contrast', v)} />
          </div>
          <div className="video-editor-insp__pair">
            <Field label="밝기" value={clip.filters.brightness} min={50} max={150} display={`${clip.filters.brightness}%`} onChange={(v) => setFilter('brightness', v)} />
            <Field label="블러" value={clip.filters.blur} min={0} max={10} step={0.5} display={`${clip.filters.blur}px`} onChange={(v) => setFilter('blur', v)} />
          </div>
          <div className="video-editor-insp__pair">
            <Field label="반전" value={clip.filters.invert} min={0} max={100} display={`${clip.filters.invert}%`} onChange={(v) => setFilter('invert', v)} />
            <Field label="비네트" value={clip.filters.vignette} min={0} max={100} display={`${clip.filters.vignette}%`} onChange={(v) => setFilter('vignette', v)} />
          </div>
        </Section>
      )}

      {visual && (
        <Section title="전환">
          {(['in', 'out'] as const).map((edge) => {
            const kind = edge === 'in' ? clip.inT : clip.outT;
            const dur = edge === 'in' ? clip.inDur : clip.outDur;
            const label = edge === 'in' ? '시작' : '끝';
            return (
              <div key={edge} className="video-editor-insp__transition">
                <div className="video-editor-field video-editor-field--inline">
                  <label htmlFor={`${nameId}-${edge}`}>{label}</label>
                  <Select
                    id={`${nameId}-${edge}`}
                    size="sm"
                    value={kind}
                    options={TRANSITIONS}
                    onChange={(e) =>
                      patch(edge === 'in' ? { inT: e.target.value as TransitionKind } : { outT: e.target.value as TransitionKind }, `${label} 전환`, `${edge}T`)
                    }
                  />
                </div>
                {kind !== 'none' && (
                  <Field
                    label={`${label} 전환 길이`}
                    value={dur}
                    min={0.2}
                    max={Math.min(3, clip.duration / 2)}
                    step={0.1}
                    display={`${dur.toFixed(1)}초`}
                    onChange={(v) => patch(edge === 'in' ? { inDur: v } : { outDur: v }, `${label} 전환 길이`, `${edge}Dur`)}
                  />
                )}
              </div>
            );
          })}
        </Section>
      )}

      {clip.kind === 'audio' && (
        <Section title="오디오">
          <Field label="볼륨" value={clip.volume} min={0} max={200} display={`${clip.volume}%`} onChange={(v) => patch({ volume: v }, '볼륨', 'volume')} />
          <div className="video-editor-insp__pair">
            <Field
              label="페이드 인"
              value={clip.fadeIn}
              min={0}
              max={Math.min(5, clip.duration / 2)}
              step={0.1}
              display={`${clip.fadeIn.toFixed(1)}초`}
              onChange={(v) => patch({ fadeIn: v }, '페이드 인', 'fadeIn')}
            />
            <Field
              label="페이드 아웃"
              value={clip.fadeOut}
              min={0}
              max={Math.min(5, clip.duration / 2)}
              step={0.1}
              display={`${clip.fadeOut.toFixed(1)}초`}
              onChange={(v) => patch({ fadeOut: v }, '페이드 아웃', 'fadeOut')}
            />
          </div>
        </Section>
      )}

      <div className="video-editor-insp__actions">
        <Button size="sm" variant="surface" leftIcon={<Glyph name="split" />} onClick={() => onAction('split')}>
          분할
        </Button>
        <Button size="sm" variant="surface" leftIcon={<Icon name="copy" size={15} />} onClick={() => onAction('duplicate')}>
          복제
        </Button>
        <Button size="sm" variant="soft" color="error" leftIcon={<Icon name="trash-2" size={15} />} onClick={() => onAction('delete')}>
          삭제
        </Button>
      </div>
    </fieldset>
  );
}

export function Inspector(props: InspectorProps) {
  const { doc, selection, aspect, end, onAction, onSelect, onSpeed } = props;
  const clips = selection.map((id) => doc.clips.find((c) => c.id === id)).filter((c): c is Clip => !!c);

  if (clips.length === 1) return <SingleClip {...props} clip={clips[0]} />;

  if (clips.length > 1) {
    const total = clips.reduce((s, c) => s + c.duration, 0);
    const first = Math.min(...clips.map((c) => c.start));
    const last = Math.max(...clips.map(clipEnd));
    const timed = clips.filter((c) => c.kind === 'video' || c.kind === 'audio');
    return (
      <div className="video-editor-insp__multi">
        <div className="video-editor-insp__empty-head">
          <span className="video-editor-insp__count">{clips.length}</span>
          <div>
            <p className="video-editor-insp__title">클립 {clips.length}개 선택됨</p>
            <p className="video-editor-insp__sub">
              {formatTimecode(first)} – {formatTimecode(last)} · 합계 {formatDuration(total)}
            </p>
          </div>
        </div>
        <ul className="video-editor-insp__picks">
          {clips.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onSelect([c.id])}>
                <Icon name={KIND_ICON[c.kind]} size={14} />
                <span>{c.name}</span>
                <span className="video-editor-insp__picks-time">{c.trackId}</span>
              </button>
            </li>
          ))}
        </ul>
        {timed.length > 0 && (
          <div className="video-editor-field video-editor-field--inline">
            <label htmlFor="video-editor-multi-speed">속도 일괄 변경</label>
            <Select
              id="video-editor-multi-speed"
              size="sm"
              placeholder="선택"
              value=""
              onChange={(e) => onSpeed(timed.map((c) => c.id), Number(e.target.value))}
              options={SPEEDS.map((s) => ({ value: String(s), label: `${s}×` }))}
            />
          </div>
        )}
        <div className="video-editor-insp__actions">
          <Button size="sm" variant="surface" leftIcon={<Glyph name="split" />} onClick={() => onAction('split')}>
            분할
          </Button>
          <Button size="sm" variant="surface" leftIcon={<Icon name="copy" size={15} />} onClick={() => onAction('duplicate')}>
            복제
          </Button>
          <Button size="sm" variant="soft" color="error" leftIcon={<Icon name="trash-2" size={15} />} onClick={() => onAction('delete')}>
            삭제
          </Button>
        </div>
      </div>
    );
  }

  const counts = { video: 0, image: 0, text: 0, audio: 0 };
  doc.clips.forEach((c) => (counts[c.kind] += 1));
  return (
    <div className="video-editor-insp__empty">
      <span className="video-editor-insp__empty-icon" aria-hidden="true">
        <Icon name="mouse-pointer-2" size={22} />
      </span>
      <p className="video-editor-insp__title">선택한 클립이 없습니다</p>
      <p className="video-editor-insp__sub">타임라인에서 클립을 누르거나, Tab으로 클립에 이동해 속성을 편집하세요.</p>
      <dl className="video-editor-insp__summary">
        <div>
          <dt>전체 길이</dt>
          <dd>{formatTimecode(end)}</dd>
        </div>
        <div>
          <dt>화면</dt>
          <dd>
            {aspect} · {ASPECTS[aspect].w}×{ASPECTS[aspect].h}
          </dd>
        </div>
        <div>
          <dt>클립</dt>
          <dd>
            비디오 {counts.video} · 이미지 {counts.image} · 텍스트 {counts.text} · 오디오 {counts.audio}
          </dd>
        </div>
        <div>
          <dt>마커</dt>
          <dd>{doc.markers.length}개</dd>
        </div>
      </dl>
    </div>
  );
}
