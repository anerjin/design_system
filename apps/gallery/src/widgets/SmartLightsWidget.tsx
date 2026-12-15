import './wg-smart-lights.css';
import { useState, type CSSProperties } from 'react';
import { Button, Icon, IconTile, Range, Status, Toggle } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead } from './widget-parts';

export interface LightScene {
  id: string;
  label: string;
  /** 색온도(K) */
  kelvin: number;
  /** 밝기(%) */
  brightness: number;
  /** 장면 색 — 분류색 `var(--nw-cat-N)`, 장면마다 고정 */
  color: string;
}

export interface SmartLightsWidgetProps {
  /** 2 × 2 장면 */
  scenes?: readonly LightScene[];
  /** 처음 장면의 id */
  initialScene?: string;
  /** 처음에 켜져 있는지 */
  initialOn?: boolean;
}

const SCENES: LightScene[] = [
  { id: 'work', label: '작업', kelvin: 4200, brightness: 80, color: 'var(--nw-cat-1)' },
  { id: 'movie', label: '영화', kelvin: 2700, brightness: 25, color: 'var(--nw-cat-2)' },
  { id: 'rest', label: '휴식', kelvin: 3000, brightness: 45, color: 'var(--nw-cat-3)' },
  { id: 'focus', label: '집중', kelvin: 5500, brightness: 100, color: 'var(--nw-cat-4)' },
];

const kelvinText = (kelvin: number) => `${formatNumber(kelvin)}K`;

/**
 * 스마트 조명 — 전원 Toggle, 지금 장면(색온도 · 밝기)과 밝기만큼 번지는 전구, 장면 넷(작업 · 영화 · 휴식 · 집중),
 * 밝기 Range. 장면을 고르면 색온도와 밝기가 한 번에 바뀐다. 전원을 끄면 전구가 꺼지고 조작이 잠긴다.
 */
export function SmartLightsWidget({ scenes = SCENES, initialScene = 'work', initialOn = true }: SmartLightsWidgetProps) {
  const first = scenes.find((scene) => scene.id === initialScene) ?? scenes[0];
  const [on, setOn] = useState(initialOn);
  const [sceneId, setSceneId] = useState(first.id);
  const [brightness, setBrightness] = useState(first.brightness);
  const [announcement, announce] = useAnnouncer();
  const scene = scenes.find((item) => item.id === sceneId) ?? first;
  const level = on ? brightness / 100 : 0;

  const choose = (next: LightScene) => {
    setSceneId(next.id);
    setBrightness(next.brightness);
    announce(`${next.label} 장면, ${kelvinText(next.kelvin)}, 밝기 ${next.brightness}%`);
  };
  const power = (next: boolean) => {
    setOn(next);
    announce(next ? `조명을 켰습니다. ${scene.label} 장면, 밝기 ${brightness}%` : '조명을 껐습니다.');
  };

  return (
    <div className="wg-smart-lights" data-off={on ? undefined : ''}>
      <WidgetHead
        label="조명"
        icon="lamp"
        action={<Toggle size="sm" checked={on} aria-label="조명 전원" onChange={(event) => power(event.target.checked)} />}
      />
      <div className="wg-smart-lights-now">
        <IconTile
          shape="circle"
          size="lg"
          tone={on ? 'primary' : 'muted'}
          className="wg-smart-lights-bulb"
          style={{ '--_level': level } as CSSProperties}
        >
          <Icon key={on ? 'on' : 'off'} name={on ? 'lightbulb' : 'lightbulb-off'} />
        </IconTile>
        <p className="wg-smart-lights-scene">
          <span className="wg-smart-lights-name">{on ? scene.label : '꺼짐'}</span>
          <span className="widget-muted wg-smart-lights-detail">
            {on ? `${kelvinText(scene.kelvin)} · ${brightness}%` : `${scene.label} · ${kelvinText(scene.kelvin)}`}
          </span>
        </p>
      </div>
      <div className="wg-smart-lights-scenes" role="group" aria-label="장면">
        {scenes.map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant="surface"
            align="start"
            block
            pressed={item.id === scene.id}
            disabled={!on}
            className="wg-smart-lights-option"
            onClick={() => choose(item)}
          >
            <Status size="sm" fill={item.color} aria-hidden="true" />
            {item.label}
          </Button>
        ))}
      </div>
      <div className="wg-smart-lights-dimmer">
        <Icon name="sun" size={14} className="wg-smart-lights-dimmer-icon" />
        <Range
          size="sm"
          min={0}
          max={100}
          value={brightness}
          disabled={!on}
          aria-label="밝기"
          aria-valuetext={`${brightness}%`}
          onChange={(event) => setBrightness(Number(event.target.value))}
        />
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
