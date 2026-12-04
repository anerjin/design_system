/**
 * 비디오 에디터 — 내보내기 모달과 단축키 모달. owner: agent-v.
 * 내보내기는 렌더링을 흉내 낸다(실제 파일을 만들지 않는다). 진행 중에 모달을 닫으면 상단 바에서 계속 보인다.
 */
import { Fragment, useId, type ReactNode } from 'react';
import { Button, Icon, Input, KbdGroup, Modal, Progress, Range, Select, SlidingNumber, Toggle } from '@neowave/core';
import { ASPECTS, formatDuration, type AspectRatio } from './video-editor-model';
import { formatNumber } from '../shared/format';

export type ExportFormat = 'mp4' | 'mov' | 'webm' | 'gif';
export type ExportResolution = '720' | '1080' | '2160';

export interface ExportSettings {
  fileName: string;
  format: ExportFormat;
  resolution: ExportResolution;
  fps: '24' | '30' | '60';
  quality: number; // 0–3
  audio: boolean;
}

export type ExportJob =
  | { phase: 'idle' }
  | { phase: 'running'; progress: number; settings: ExportSettings; startedAt: number }
  | { phase: 'done'; settings: ExportSettings; sizeMB: number };

const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'mp4', label: 'MP4 · H.264' },
  { value: 'mov', label: 'MOV · ProRes 422' },
  { value: 'webm', label: 'WebM · VP9' },
  { value: 'gif', label: 'GIF · 움직이는 이미지' },
];

const QUALITY = ['낮음', '보통', '높음', '최고'];

/** 해상도 짧은 변 기준 — 화면 비율에 맞춰 폭·높이를 낸다 */
export function exportSize(aspect: AspectRatio, resolution: ExportResolution) {
  const short = Number(resolution);
  const meta = ASPECTS[aspect];
  if (meta.ratio >= 1) return { w: Math.round((short * meta.ratio) / 2) * 2, h: short };
  return { w: short, h: Math.round(short / meta.ratio / 2) * 2 };
}

/** 대략적인 파일 크기(MB) */
export function estimateMB(s: ExportSettings, aspect: AspectRatio, seconds: number): number {
  const { w, h } = exportSize(aspect, s.resolution);
  const pixels = (w * h) / (1920 * 1080);
  const codec = { mp4: 1, mov: 7.5, webm: 0.8, gif: 3.2 }[s.format];
  const mbps = 8 * pixels * codec * (0.45 + s.quality * 0.35) * (Number(s.fps) / 30);
  const audio = s.audio && s.format !== 'gif' ? 0.32 : 0;
  return Math.max(1, Math.round(((mbps + audio) * seconds) / 8));
}

interface ExportModalProps {
  open: boolean;
  job: ExportJob;
  settings: ExportSettings;
  aspect: AspectRatio;
  duration: number;
  onSettings: (s: ExportSettings) => void;
  onStart: () => void;
  onCancel: () => void;
  onClose: () => void;
  onReset: () => void;
  onDownload: () => void;
}

export function ExportModal({ open, job, settings, aspect, duration, onSettings, onStart, onCancel, onClose, onReset, onDownload }: ExportModalProps) {
  const id = useId();
  const set = (patch: Partial<ExportSettings>) => onSettings({ ...settings, ...patch });
  const size = exportSize(aspect, settings.resolution);
  const mb = estimateMB(settings, aspect, duration);
  const fileValid = settings.fileName.trim().length > 0;

  let body: ReactNode;
  let footer: ReactNode;
  let title = '동영상 내보내기';

  if (job.phase === 'running') {
    const pct = Math.floor(job.progress);
    const frames = Math.round(duration * Number(job.settings.fps));
    const done = Math.round((frames * job.progress) / 100);
    const elapsed = (Date.now() - job.startedAt) / 1000;
    const remain = job.progress > 3 ? Math.max(0, Math.round((elapsed / job.progress) * (100 - job.progress))) : null;
    title = '내보내는 중';
    body = (
      <div className="video-editor-export__running" aria-busy="true">
        <p className="video-editor-export__pct" aria-hidden="true">
          <SlidingNumber value={pct} />
          <span>%</span>
        </p>
        <Progress value={job.progress} size="md" aria-label="내보내기 진행률" className="video-editor-export__bar" />
        <dl className="video-editor-export__stats">
          <div>
            <dt>단계</dt>
            <dd>{job.progress < 88 ? '프레임 렌더링' : job.progress < 97 ? '오디오 믹싱' : '파일 마무리'}</dd>
          </div>
          <div>
            <dt>프레임</dt>
            <dd>
              {formatNumber(done)} / {formatNumber(frames)}
            </dd>
          </div>
          <div>
            <dt>남은 시간</dt>
            <dd>{remain === null ? '계산 중…' : `약 ${remain}초`}</dd>
          </div>
        </dl>
        <p className="video-editor-export__file">
          <Icon name="file" size={14} />
          {job.settings.fileName}.{job.settings.format}
        </p>
      </div>
    );
    // 단계마다 key를 달리해 버튼 DOM을 재사용하지 않는다 — 취소를 누른 순간 같은 자리의 버튼이
    // 제출 버튼으로 바뀌면 클릭의 기본 동작(제출)이 이어서 실행된다
    footer = (
      <Fragment key="running">
        <Button variant="surface" onClick={onClose}>
          백그라운드에서 계속
        </Button>
        <Button
          variant="soft"
          color="error"
          onClick={(e) => {
            e.preventDefault();
            onCancel();
          }}
        >
          내보내기 취소
        </Button>
      </Fragment>
    );
  } else if (job.phase === 'done') {
    const s = exportSize(aspect, job.settings.resolution);
    title = '내보내기 완료';
    body = (
      <div className="video-editor-export__done">
        <span className="video-editor-export__check" aria-hidden="true">
          <Icon name="circle-check" size={40} />
        </span>
        <p className="video-editor-export__done-title">
          {job.settings.fileName}.{job.settings.format}
        </p>
        <p className="video-editor-export__done-sub">
          {s.w}×{s.h} · {job.settings.fps}fps · {formatDuration(duration)} · {formatNumber(job.sizeMB)}MB
        </p>
      </div>
    );
    footer = (
      <Fragment key="done">
        <Button
          variant="surface"
          onClick={(e) => {
            e.preventDefault();
            onReset();
          }}
        >
          설정 바꿔 다시 내보내기
        </Button>
        <Button color="primary" leftIcon={<Icon name="download" size={16} />} onClick={onDownload}>
          다운로드
        </Button>
      </Fragment>
    );
  } else {
    body = (
      <form
        className="video-editor-export__form"
        id={`${id}-form`}
        onSubmit={(e) => {
          e.preventDefault();
          if (fileValid) onStart();
        }}
      >
        <div className="video-editor-export__field video-editor-export__field--wide">
          <label htmlFor={`${id}-name`}>파일 이름</label>
          <Input
            id={`${id}-name`}
            value={settings.fileName}
            color={fileValid ? undefined : 'error'}
            aria-invalid={!fileValid}
            aria-describedby={fileValid ? undefined : `${id}-name-err`}
            rightIcon={<span className="video-editor-unit">.{settings.format}</span>}
            onChange={(e) => set({ fileName: e.target.value })}
          />
          {!fileValid && (
            <span id={`${id}-name-err`} className="video-editor-export__error">
              파일 이름을 입력하세요
            </span>
          )}
        </div>
        <div className="video-editor-export__field">
          <label htmlFor={`${id}-format`}>형식</label>
          <Select id={`${id}-format`} value={settings.format} options={FORMATS} onChange={(e) => set({ format: e.target.value as ExportFormat })} />
        </div>
        <div className="video-editor-export__field">
          <label htmlFor={`${id}-res`}>해상도</label>
          <Select
            id={`${id}-res`}
            value={settings.resolution}
            onChange={(e) => set({ resolution: e.target.value as ExportResolution })}
            options={(['720', '1080', '2160'] as ExportResolution[]).map((r) => {
              const d = exportSize(aspect, r);
              return { value: r, label: `${r === '2160' ? '4K' : `${r}p`} · ${d.w}×${d.h}` };
            })}
          />
        </div>
        <div className="video-editor-export__field">
          <label htmlFor={`${id}-fps`}>프레임 속도</label>
          <Select
            id={`${id}-fps`}
            value={settings.fps}
            onChange={(e) => set({ fps: e.target.value as ExportSettings['fps'] })}
            options={[
              { value: '24', label: '24fps · 영화' },
              { value: '30', label: '30fps · 표준' },
              { value: '60', label: '60fps · 부드럽게' },
            ]}
          />
        </div>
        <div className="video-editor-export__field">
          <span className="video-editor-export__label">오디오</span>
          <Toggle
            label={settings.format === 'gif' ? 'GIF는 소리 없음' : '오디오 포함'}
            checked={settings.audio && settings.format !== 'gif'}
            disabled={settings.format === 'gif'}
            onChange={(e) => set({ audio: e.target.checked })}
          />
        </div>
        <div className="video-editor-export__field video-editor-export__field--wide">
          <label htmlFor={`${id}-q`}>품질</label>
          <Range
            id={`${id}-q`}
            min={0}
            max={3}
            step={1}
            showTicks
            tickLabels={QUALITY}
            value={settings.quality}
            aria-valuetext={QUALITY[settings.quality]}
            onChange={(e) => set({ quality: Number(e.target.value) })}
          />
        </div>
        <div className="video-editor-export__summary video-editor-export__field--wide">
          <span>
            {size.w}×{size.h} · {formatDuration(duration)}
          </span>
          <span className="video-editor-export__size">
            예상 크기 약 <SlidingNumber value={mb} locale="ko-KR" />
            MB
          </span>
        </div>
      </form>
    );
    footer = (
      <Fragment key="idle">
        <Button variant="surface" onClick={onClose}>
          취소
        </Button>
        <Button color="primary" type="submit" form={`${id}-form`} disabled={!fileValid} leftIcon={<Icon name="download" size={16} />}>
          내보내기
        </Button>
      </Fragment>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title={title} size="md" footer={footer} boxClassName="video-editor-export" data-phase={job.phase}>
      {body}
    </Modal>
  );
}

const SHORTCUTS: { group: string; items: { keys: string[][]; label: string }[] }[] = [
  {
    group: '재생',
    items: [
      { keys: [['Space']], label: '재생 / 일시정지' },
      { keys: [['J'], ['K'], ['L']], label: '뒤로 · 정지 · 앞으로 (누를수록 빠르게)' },
      { keys: [['←'], ['→']], label: '1프레임 이동' },
      { keys: [['Shift', '←'], ['Shift', '→']], label: '1초 이동' },
      { keys: [['↑'], ['↓']], label: '이전 · 다음 편집점' },
      { keys: [['Home'], ['End']], label: '처음 · 끝으로' },
    ],
  },
  {
    group: '편집',
    items: [
      { keys: [['S']], label: '재생 헤드에서 분할' },
      { keys: [['Delete']], label: '선택한 클립 삭제' },
      { keys: [['Shift', 'Delete']], label: '리플 삭제(빈자리 메우기)' },
      { keys: [['Ctrl', 'D']], label: '복제' },
      { keys: [['Ctrl', 'Z']], label: '실행 취소' },
      { keys: [['Ctrl', 'Shift', 'Z']], label: '다시 실행' },
      { keys: [['Ctrl', 'A']], label: '모든 클립 선택' },
      { keys: [['Esc']], label: '선택 해제' },
      { keys: [['M']], label: '마커 추가 · 제거' },
      { keys: [['N']], label: '스냅 켜기 · 끄기' },
    ],
  },
  {
    group: '클립에 포커스가 있을 때',
    items: [
      { keys: [['Enter']], label: '선택하고 속성 열기 (Shift: 선택 추가)' },
      { keys: [['←'], ['→']], label: '1프레임 옮기기 (Ctrl: 1초)' },
      { keys: [['Shift', '←'], ['Shift', '→']], label: '끝 다듬기' },
      { keys: [['Alt', 'Shift', '←']], label: '시작 다듬기' },
      { keys: [['↑'], ['↓']], label: '위 · 아래 트랙으로' },
      { keys: [['Shift', 'F10']], label: '클립 메뉴' },
    ],
  },
  {
    group: '보기',
    items: [
      { keys: [['+'], ['−']], label: '타임라인 확대 · 축소' },
      { keys: [['Ctrl', '휠']], label: '포인터 위치 기준 확대' },
      { keys: [['\\']], label: '전체 보기' },
      { keys: [['?']], label: '이 도움말' },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="키보드 단축키"
      size="lg"
      boxClassName="video-editor-shortcuts"
      footer={
        <Button variant="surface" onClick={onClose}>
          닫기
        </Button>
      }
    >
      <div className="video-editor-shortcuts__grid">
        {SHORTCUTS.map((g) => (
          <section key={g.group} className="video-editor-shortcuts__group" aria-label={g.group}>
            <h3>{g.group}</h3>
            <dl>
              {g.items.map((item) => (
                <div key={item.label} className="video-editor-shortcuts__row">
                  <dt>{item.label}</dt>
                  <dd>
                    {item.keys.map((combo, i) => (
                      <KbdGroup key={i} keys={combo} size="sm" />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}
