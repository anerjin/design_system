import './wg-quick-toggles.css';
import { useState, type CSSProperties } from 'react';
import { Button, Icon, type IconName } from '@neowave/core';
import { josa } from '../shared/josa';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead } from './widget-parts';

export interface QuickToggle {
  id: string;
  /** 버튼 아래 이름 — 버튼의 이름(aria-label)도 이것 */
  label: string;
  /** 켜졌을 때 아이콘(켜지면 core가 채운다) */
  icon: IconName;
  /** 꺼졌을 때 아이콘. 없으면 icon */
  offIcon?: IconName;
}

export interface QuickTogglesWidgetProps {
  /** 네 칸(2 × 2) */
  toggles?: readonly QuickToggle[];
  /** 처음 켜져 있는 칸의 id */
  initialOn?: readonly string[];
}

const TOGGLES: QuickToggle[] = [
  { id: 'wifi', label: 'Wi-Fi', icon: 'wifi', offIcon: 'wifi-off' },
  { id: 'bluetooth', label: '블루투스', icon: 'bluetooth', offIcon: 'bluetooth-off' },
  { id: 'flashlight', label: '손전등', icon: 'flashlight', offIcon: 'flashlight-off' },
  { id: 'focus', label: '방해 금지', icon: 'moon' },
];

/**
 * 빠른 설정 — 둥근 버튼 네 개(Wi-Fi · 블루투스 · 손전등 · 방해 금지). 누르는 대로 켜고 끈다.
 * 켜지면 primary로 칠해지고 아이콘이 채워지며, 끄면 꺼진 아이콘(빗금)으로 바뀐다.
 */
export function QuickTogglesWidget({ toggles = TOGGLES, initialOn = ['wifi', 'focus'] }: QuickTogglesWidgetProps) {
  const [on, setOn] = useState<ReadonlySet<string>>(() => new Set(initialOn));
  const [announcement, announce] = useAnnouncer();
  const flip = (toggle: QuickToggle) => {
    const next = new Set(on);
    const turnOn = !next.has(toggle.id);
    if (turnOn) next.add(toggle.id);
    else next.delete(toggle.id);
    setOn(next);
    announce(`${josa(toggle.label, '을/를')} ${turnOn ? '켰습니다' : '껐습니다'}.`);
  };
  return (
    <div className="wg-quick-toggles">
      <WidgetHead label="빠른 설정" action={<span className="widget-muted wg-quick-toggles-count">{on.size}개 켜짐</span>} />
      <ul className="wg-quick-toggles-grid">
        {toggles.map((toggle, index) => {
          const pressed = on.has(toggle.id);
          return (
            <li
              key={toggle.id}
              className="wg-quick-toggles-item"
              data-on={pressed ? '' : undefined}
              style={{ '--i': index } as CSSProperties}
            >
              <Button
                shape="circle"
                size="xl"
                color="primary"
                pressed={pressed}
                aria-label={toggle.label}
                className="wg-quick-toggles-button"
                onClick={() => flip(toggle)}
              >
                {/* key: 아이콘이 바뀔 때 새로 그려, 꺼진 아이콘도 켜질 때처럼 튀게 */}
                <Icon key={pressed ? 'on' : 'off'} name={pressed ? toggle.icon : (toggle.offIcon ?? toggle.icon)} size={22} />
              </Button>
              <span className="wg-quick-toggles-name" aria-hidden="true">
                {toggle.label}
              </span>
            </li>
          );
        })}
      </ul>
      <LiveRegion message={announcement} />
    </div>
  );
}
