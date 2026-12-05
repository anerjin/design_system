import './video-tile.css';
import type { HTMLAttributes, ReactNode } from 'react';
import { Avatar, Icon, type AvatarSize } from '@neowave/core';

export type VideoTone = 0 | 1 | 2 | 3 | 4;

/** 타일 · 아바타에 쓰는 머리글자 — 이름의 두 번째 글자(성 다음), 한 글자 이름이면 그 글자, 비었으면 '나' */
export const initialsOf = (name: string) => {
  const trimmed = name.trim();
  if (!trimmed) return '나';
  return trimmed.length > 1 ? trimmed.slice(1, 2) : trimmed;
};

export interface VideoTileProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 이름표 */
  name: string;
  /** 카메라가 꺼졌을 때 · 가짜 화면에 보이는 머리글자 */
  initials: string;
  /** 가짜 화면의 바탕 색(0 = 회색, 1–4 = --nw-tone-*) */
  tone?: VideoTone;
  cameraOn: boolean;
  micOn: boolean;
  /** 말하는 중 — 테두리가 켜진다 */
  speaking?: boolean;
  /** 배경 흐림 */
  blur?: boolean;
  /** 손 듦 */
  hand?: boolean;
  /** 이름표 옆 보조 글(나 · 호스트 …) */
  tag?: string;
  /** 화면 가운데 안내(카메라를 찾을 수 없어요 …) — 주면 가짜 화면 대신 보인다 */
  notice?: ReactNode;
  /** 오른쪽 위 버튼들(고정 · 더 보기) */
  actions?: ReactNode;
  avatarSize?: AvatarSize;
  /** 이름표 자리 — 아래에 버튼을 겹쳐 둘 때 top @default 'bottom' */
  labelAt?: 'bottom' | 'top';
  children?: ReactNode;
}

/**
 * 화상 회의 타일 — 입장 전 기기 확인(NW-M-DEVICE-CHECK)과 회의 화면(NW-L-MEETING)이 같이 쓴다.
 * 실제 카메라를 열지 않는다: 카메라가 켜지면 색 바탕 + 큰 머리글자가 천천히 흔들리는 가짜 화면, 꺼지면 머리글자만.
 * 이름표에 마이크 상태, 말하는 중이면 테두리, 손 들면 왼쪽 위 표시.
 */
export function VideoTile({
  name,
  initials,
  tone = 0,
  cameraOn,
  micOn,
  speaking = false,
  blur = false,
  hand = false,
  tag,
  notice,
  actions,
  avatarSize = 'lg',
  labelAt = 'bottom',
  className,
  children,
  ...props
}: VideoTileProps) {
  return (
    <div
      className={className ? `video-tile ${className}` : 'video-tile'}
      data-camera={cameraOn && !notice ? 'on' : 'off'}
      data-speaking={speaking || undefined}
      data-blur={blur || undefined}
      data-tone={tone}
      data-label={labelAt}
      {...props}
    >
      <div className="video-tile-feed" aria-hidden="true">
        {notice ? (
          <div className="video-tile-notice">{notice}</div>
        ) : (
          <Avatar className="video-tile-avatar" size={avatarSize} initials={initials} />
        )}
      </div>
      {hand && (
        <span className="video-tile-hand">
          <Icon name="hand" size={14} />
          <span className="nw-sr-only">손 듦</span>
        </span>
      )}
      {actions && <div className="video-tile-actions">{actions}</div>}
      <div className="video-tile-name">
        <Icon name={micOn ? 'mic' : 'mic-off'} size={13} className="video-tile-mic" data-off={!micOn || undefined} />
        <span className="video-tile-label">{name}</span>
        {tag && <span className="video-tile-tag">{tag}</span>}
        <span className="nw-sr-only">
          {micOn ? '' : ', 마이크 꺼짐'}
          {cameraOn ? '' : ', 카메라 꺼짐'}
          {speaking ? ', 말하는 중' : ''}
        </span>
      </div>
      {children}
    </div>
  );
}
