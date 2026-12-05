import './device-check.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Progress,
  Select,
  Skeleton,
  Status,
  Toggle,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { notify } from '../shared/toast';
import { VideoTile, type VideoTone } from './video-tile';

export interface DeviceOption {
  value: string;
  label: string;
  /** 고를 수는 있지만 찾지 못한 기기(연결이 끊긴 외부 카메라 …) — 다시 찾기 한 번에 연결된다 */
  missing?: boolean;
}

export interface DeviceSettings {
  name: string;
  camera: string;
  mic: string;
  speaker: string;
  cameraOn: boolean;
  micOn: boolean;
  blur: boolean;
}

export const DEFAULT_DEVICE_SETTINGS: DeviceSettings = {
  name: '',
  camera: 'built-in',
  mic: 'default',
  speaker: 'default',
  cameraOn: true,
  micOn: true,
  blur: false,
};

const CAMERAS: DeviceOption[] = [
  { value: 'built-in', label: '내장 카메라' },
  { value: 'usb', label: 'USB 웹캠' },
  { value: 'external', label: '외부 카메라', missing: true },
];
const MICS: DeviceOption[] = [
  { value: 'default', label: '시스템 기본값 (내장 마이크)' },
  { value: 'headset', label: '헤드셋 마이크' },
  { value: 'usb', label: 'USB 마이크' },
];
const SPEAKERS: DeviceOption[] = [
  { value: 'default', label: '시스템 기본값 (내장 스피커)' },
  { value: 'headset', label: '헤드셋' },
];

export interface DeviceCheckModuleProps {
  /** join: 들어가기 전 확인(이름 + 참여하기) · settings: 회의 중 기기 설정(저장 · 취소) @default 'join' */
  mode?: 'join' | 'settings';
  meetingTitle?: string;
  /** 이미 들어와 있는 사람 이름 */
  attendees?: string[];
  defaultSettings?: Partial<DeviceSettings>;
  cameras?: DeviceOption[];
  mics?: DeviceOption[];
  speakers?: DeviceOption[];
  /** 내 가짜 화면 색 */
  tone?: VideoTone;
  onSubmit?: (settings: DeviceSettings) => void;
  onCancel?: () => void;
}

type SpeakerTest = 'idle' | 'playing' | 'ask' | 'heard' | 'silent';

/** 이름의 두 번째 글자(성 다음) — 한 글자 이름이면 그 글자 */
export const initialsOf = (name: string) => {
  const trimmed = name.trim();
  if (!trimmed) return '나';
  return trimmed.length > 1 ? trimmed.slice(1, 2) : trimmed;
};

/**
 * NW-M-DEVICE-CHECK — 화상 회의에 들어가기 전 카메라 · 마이크 · 스피커 확인.
 * 실제 기기를 열지 않는다: 카메라는 가짜 화면(VideoTile), 마이크는 말하는 것처럼 오르내리는 입력 막대, 스피커는 소리 테스트 흐름.
 * 기기를 찾는 중(뼈대) · 찾지 못한 카메라(다시 찾기) · 이름 확인 · 배경 흐림. 회의 레이아웃(NW-L-MEETING)은 입장 화면과 설정 창에 그대로 쓴다.
 */
export function DeviceCheckModule({
  mode = 'join',
  meetingTitle = '주간 제품 회의',
  attendees = ['김지훈', '박서연', '이도윤'],
  defaultSettings,
  cameras = CAMERAS,
  mics = MICS,
  speakers = SPEAKERS,
  tone = 2,
  onSubmit,
  onCancel,
}: DeviceCheckModuleProps) {
  const uid = useId();
  const [settings, setSettings] = useState<DeviceSettings>({ ...DEFAULT_DEVICE_SETTINGS, ...defaultSettings });
  const [searching, setSearching] = useState(true);
  const [found, setFound] = useState<string[]>([]);
  const [level, setLevel] = useState(0);
  const [speakerTest, setSpeakerTest] = useState<SpeakerTest>('idle');
  const [nameError, setNameError] = useState('');
  const [announcement, announce] = useAnnouncer();
  const nameRef = useRef<HTMLInputElement>(null);
  const searchTimer = useRef(0);

  const camera = cameras.find((option) => option.value === settings.camera);
  const cameraMissing = !!camera?.missing && !found.includes(camera.value);
  const set = <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]) =>
    setSettings((current) => ({ ...current, [key]: value }));

  const search = (delay: number, then?: () => void) => {
    window.clearTimeout(searchTimer.current);
    setSearching(true);
    searchTimer.current = window.setTimeout(() => {
      setSearching(false);
      then?.();
    }, delay);
  };

  useEffect(() => {
    search(700);
    return () => window.clearTimeout(searchTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 마이크 입력 막대 — 1.6초 말하고 1초 쉬는 것처럼 오르내린다
  const micLive = settings.micOn && !searching;
  useEffect(() => {
    if (!micLive) {
      setLevel(0);
      return undefined;
    }
    const started = performance.now();
    const timer = window.setInterval(() => {
      const t = (performance.now() - started) % 2600;
      const talking = t < 1600;
      setLevel((current) => {
        const target = talking ? 35 + Math.random() * 55 : Math.random() * 8;
        return Math.round(current + (target - current) * 0.6);
      });
    }, 120);
    return () => window.clearInterval(timer);
  }, [micLive]);

  useEffect(() => {
    if (speakerTest !== 'playing') return undefined;
    const timer = window.setTimeout(() => setSpeakerTest('ask'), 2400);
    return () => window.clearTimeout(timer);
  }, [speakerTest]);

  const toggleMic = () => {
    const next = !settings.micOn;
    set('micOn', next);
    announce(next ? '마이크를 켰습니다.' : '마이크를 껐습니다.');
  };
  const toggleCamera = () => {
    const next = !settings.cameraOn;
    set('cameraOn', next);
    announce(next ? '카메라를 켰습니다.' : '카메라를 껐습니다.');
  };

  const pickCamera = (value: string) => {
    set('camera', value);
    const option = cameras.find((item) => item.value === value);
    if (option?.missing && !found.includes(value)) {
      search(500, () => announce(`${option.label}를 찾을 수 없습니다.`));
    }
  };

  const retryCamera = () => {
    if (!camera) return;
    search(900, () => {
      setFound((current) => [...current, camera.value]);
      announce(`${camera.label}를 연결했습니다.`);
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const name = settings.name.trim();
    if (mode === 'join' && !name) {
      setNameError('회의에서 보일 이름을 적어 주세요.');
      nameRef.current?.focus();
      return;
    }
    if (mode === 'join' && name.length > 20) {
      setNameError('이름은 20자까지 쓸 수 있어요.');
      nameRef.current?.focus();
      return;
    }
    const result = { ...settings, name, cameraOn: settings.cameraOn && !cameraMissing };
    if (onSubmit) onSubmit(result);
    else if (mode === 'join') notify.success(`${name} 님, ‘${meetingTitle}’에 참여합니다.`);
    else notify.success('기기 설정을 저장했어요.');
  };

  const displayName = settings.name.trim() || (mode === 'join' ? '이름을 적어 주세요' : '나');
  const micText = !settings.micOn
    ? '마이크가 꺼져 있어요'
    : searching
      ? '마이크를 찾는 중…'
      : level > 25
        ? '잘 들려요'
        : '말해 보세요 — 막대가 움직이면 잘 들려요';

  return (
    <form className="device-check" onSubmit={submit} noValidate aria-labelledby={`${uid}-title`}>
      <div className="device-check-body">
      <div className="device-check-preview">
        <VideoTile
          name={displayName}
          initials={initialsOf(settings.name)}
          tone={tone}
          cameraOn={settings.cameraOn && !searching}
          micOn={settings.micOn}
          speaking={settings.micOn && level > 25}
          blur={settings.blur}
          tag={mode === 'settings' ? '나' : undefined}
          avatarSize="xl"
          labelAt="top"
          notice={
            searching ? (
              <>
                <Skeleton className="device-check-skeleton" />
                <span>기기를 찾는 중…</span>
              </>
            ) : cameraMissing && settings.cameraOn ? (
              <>
                <Icon name="video-off" size={24} />
                <span>{camera?.label}를 찾을 수 없어요</span>
              </>
            ) : !settings.cameraOn ? (
              <>
                <Avatar size="lg" initials={initialsOf(settings.name)} />
                <span>카메라가 꺼져 있어요</span>
              </>
            ) : undefined
          }
        />
        <div className="device-check-toggles">
          <Button
            type="button"
            shape="circle"
            variant={settings.micOn ? 'surface' : 'solid'}
            color={settings.micOn ? undefined : 'error'}
            pressed={!settings.micOn}
            aria-label="마이크 끄기"
            onClick={toggleMic}
          >
            <Icon name={settings.micOn ? 'mic' : 'mic-off'} size={18} />
          </Button>
          <Button
            type="button"
            shape="circle"
            variant={settings.cameraOn ? 'surface' : 'solid'}
            color={settings.cameraOn ? undefined : 'error'}
            pressed={!settings.cameraOn}
            aria-label="카메라 끄기"
            onClick={toggleCamera}
          >
            <Icon name={settings.cameraOn ? 'video' : 'video-off'} size={18} />
          </Button>
        </div>
      </div>

      <div className="device-check-side">
        <div className="device-check-head">
          <p className="device-check-kicker">{mode === 'join' ? '참여 전 확인' : '기기 설정'}</p>
          <h3 id={`${uid}-title`} className="device-check-title">
            {meetingTitle}
          </h3>
          {mode === 'join' && attendees.length > 0 && (
            <div className="device-check-attendees">
              <AvatarGroup size="xs" max={3}>
                {attendees.map((person) => (
                  <Avatar key={person} initials={initialsOf(person)} title={person} />
                ))}
              </AvatarGroup>
              <span className="module-small">
                {attendees[0]} 님{attendees.length > 1 ? ` 외 ${attendees.length - 1}명` : ''}이 참여 중
              </span>
            </div>
          )}
        </div>

        {mode === 'join' && (
          <div className="module-field">
            <Label htmlFor={`${uid}-name`} required>
              회의에서 보일 이름
            </Label>
            <Input
              ref={nameRef}
              id={`${uid}-name`}
              autoComplete="name"
              placeholder="홍길동"
              maxLength={30}
              value={settings.name}
              onChange={(event) => {
                set('name', event.target.value);
                if (nameError) setNameError('');
              }}
              aria-describedby={nameError ? `${uid}-name-hint` : undefined}
              {...(nameError ? { 'aria-invalid': true as const, color: 'error' as const } : {})}
            />
            {nameError && (
              <FieldsetHint id={`${uid}-name-hint`} color="error" icon>
                {nameError}
              </FieldsetHint>
            )}
          </div>
        )}

        <div className="device-check-devices" aria-busy={searching || undefined}>
          <div className="module-field">
            <Label htmlFor={`${uid}-camera`}>카메라</Label>
            {searching ? (
              <Skeleton className="device-check-select-skeleton" />
            ) : (
              <Select
                id={`${uid}-camera`}
                size="sm"
                value={settings.camera}
                onChange={(event) => pickCamera(event.target.value)}
                options={cameras.map(({ value, label }) => ({ value, label }))}
              />
            )}
            {cameraMissing && !searching && (
              <Alert
                color="error"
                className="device-check-alert"
                title={`${camera?.label}를 찾을 수 없어요`}
                description="케이블이 꽂혀 있는지, 다른 앱이 카메라를 쓰고 있지 않은지 확인하세요."
                actions={
                  <Button type="button" size="xs" variant="surface" onClick={retryCamera}>
                    다시 찾기
                  </Button>
                }
              />
            )}
          </div>

          <div className="module-field">
            <Label htmlFor={`${uid}-mic`}>마이크</Label>
            {searching ? (
              <Skeleton className="device-check-select-skeleton" />
            ) : (
              <Select
                id={`${uid}-mic`}
                size="sm"
                value={settings.mic}
                onChange={(event) => set('mic', event.target.value)}
                options={mics.map(({ value, label }) => ({ value, label }))}
              />
            )}
            <Progress
              size="xs"
              value={level}
              max={100}
              color={level > 25 ? 'success' : undefined}
              aria-label="마이크 입력 크기"
              aria-valuetext={micText}
            />
            <p className="module-small device-check-meter-text">{micText}</p>
          </div>

          <div className="module-field">
            <Label htmlFor={`${uid}-speaker`}>스피커</Label>
            <div className="device-check-speaker">
              {searching ? (
                <Skeleton className="device-check-select-skeleton" />
              ) : (
                <Select
                  id={`${uid}-speaker`}
                  size="sm"
                  value={settings.speaker}
                  onChange={(event) => {
                    set('speaker', event.target.value);
                    setSpeakerTest('idle');
                  }}
                  options={speakers.map(({ value, label }) => ({ value, label }))}
                />
              )}
              <Button
                type="button"
                size="sm"
                variant="surface"
                leftIcon={<Icon name="volume-2" size={14} />}
                loading={speakerTest === 'playing'}
                disabled={searching}
                onClick={() => {
                  setSpeakerTest('playing');
                  announce('소리 테스트를 재생합니다.');
                }}
              >
                소리 테스트
              </Button>
            </div>
            {speakerTest === 'playing' && <p className="module-small">재생 중… 띵동 소리가 두 번 들려요.</p>}
            {speakerTest === 'ask' && (
              <div className="device-check-ask" role="group" aria-label="소리가 들렸나요?">
                <span className="module-small">소리가 들렸나요?</span>
                <Button type="button" size="xs" variant="surface" onClick={() => setSpeakerTest('heard')} autoFocus>
                  들려요
                </Button>
                <Button type="button" size="xs" variant="ghost" onClick={() => setSpeakerTest('silent')}>
                  안 들려요
                </Button>
              </div>
            )}
            {speakerTest === 'heard' && (
              <Badge color="success" variant="soft" className="device-check-ok">
                <Icon name="check" size={12} />
                스피커 확인됨
              </Badge>
            )}
            {speakerTest === 'silent' && (
              <Alert
                color="info"
                className="device-check-alert"
                description="기기 음량을 올리거나 다른 스피커를 골라 다시 테스트해 보세요."
              />
            )}
          </div>

          <Toggle
            size="sm"
            label="배경 흐리게"
            checked={settings.blur}
            onChange={(event) => {
              set('blur', event.target.checked);
              announce(event.target.checked ? '배경을 흐리게 했습니다.' : '배경 흐림을 껐습니다.');
            }}
          />
        </div>

        <div className="device-check-foot">
          <span className="device-check-network">
            <Status color="success" size="sm" aria-hidden="true" />
            연결 상태 좋음
          </span>
          <div className="device-check-actions">
            {mode === 'settings' && (
              <Button type="button" variant="surface" onClick={onCancel}>
                취소
              </Button>
            )}
            <Button type="submit" color="primary" disabled={searching}>
              {mode === 'join' ? '참여하기' : '저장'}
            </Button>
          </div>
        </div>
      </div>
      </div>
      <LiveRegion message={announcement} />
    </form>
  );
}
