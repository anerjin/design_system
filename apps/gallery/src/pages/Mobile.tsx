import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Button, Icon, Join, MockupPhone, Tabs } from '@neowave/core';
import { PageIdentity } from '../components/PageIdentity';
import { findMobile, mobileInTab, mobileTabs, type MobileTab } from '../mobile/catalog';
import { mobileHref, mobileScreenHref } from '../router';
import '../layouts/layouts.css';
import '../mobile/mobile-page.css';

/** 휴대폰 크기(CSS px). 화면은 이 크기의 iframe에서 돈다 */
const DEVICES = [
  { id: 'sm', label: '360', name: '작은 휴대폰 360 × 780', width: 360, height: 780 },
  { id: 'md', label: '390', name: '보통 휴대폰 390 × 844', width: 390, height: 844 },
  { id: 'lg', label: '430', name: '큰 휴대폰 430 × 932', width: 430, height: 932 },
] as const;
type DeviceId = (typeof DEVICES)[number]['id'];

const DEVICE_KEY = 'nw-mobile-device';
/** 휴대폰 틀 두께(테두리 5 + 안쪽 6, 양쪽) · 위 상태 표시줄 · 아래 홈 막대 */
const BEZEL = 22;
const STATUS_BAR = 44;
const HOME_BAR = 20;
const STAGE_PAD = 24;

function savedDevice(): DeviceId {
  try {
    const value = localStorage.getItem(DEVICE_KEY);
    return DEVICES.some((device) => device.id === value) ? (value as DeviceId) : 'md';
  } catch {
    return 'md';
  }
}

export function Mobile({ screenId }: { screenId?: string }) {
  const entry = findMobile(screenId);
  const [deviceId, setDeviceId] = useState<DeviceId>(savedDevice);
  const [reloads, setReloads] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const device = DEVICES.find((item) => item.id === deviceId) ?? DEVICES[1];

  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => setRoom({ width: node.clientWidth, height: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const outerWidth = device.width + BEZEL;
  const outerHeight = device.height + BEZEL;
  // 휴대폰 틀이 들어갈 폭이 없으면(휴대폰으로 볼 때) 틀 없이 화면을 그대로 채운다
  const bare = room.width > 0 && room.width < outerWidth + STAGE_PAD;
  const scale = room.height
    ? Math.min(1, (room.height - STAGE_PAD * 2) / outerHeight, (room.width - STAGE_PAD * 2) / outerWidth)
    : 1;
  const src = `${window.location.pathname}${window.location.search}${mobileScreenHref(entry.pageId)}`;
  const frame = (
    <iframe
      key={`${entry.pageId}-${reloads}`}
      className="mobile-frame"
      src={src}
      title={`${entry.title} 화면`}
    />
  );

  return (
    <section className="layout-page layout-library mobile-library" aria-label="모바일">
      <header className="layout-page-toolbar">
        {/* 탭을 바꾸면 그 종류의 첫 화면으로 간다 — 주소가 곧 탭이다 */}
        <Tabs
          className="layout-page-tabs"
          variant="box"
          size="sm"
          listLabel="모바일 종류"
          panels={false}
          controls={entry.pageId}
          activeKey={entry.tab}
          items={mobileTabs.map((tab) => ({
            key: tab.id,
            label: tab.label,
            title: tab.description,
            count: mobileInTab(tab.id).length,
          }))}
          onChange={(key) => {
            const first = mobileInTab(key as MobileTab)[0];
            if (first) window.location.hash = `${mobileHref}?screen=${first.pageId}`;
          }}
        />
        <h1>{entry.title}</h1>
        <PageIdentity key={entry.pageId} pageId={entry.pageId} compact />
      </header>
      <div className="mobile-tools">
        <p className="mobile-tools-description">{entry.description}</p>
        <Join segmented aria-label="휴대폰 크기" className="mobile-tools-devices">
          {DEVICES.map((item) => (
            <Button
              key={item.id}
              size="sm"
              aria-pressed={item.id === deviceId}
              title={item.name}
              aria-label={item.name}
              onClick={() => {
                setDeviceId(item.id);
                try {
                  localStorage.setItem(DEVICE_KEY, item.id);
                } catch {
                  /* 저장 못 해도 이번에는 바뀐다 */
                }
              }}
            >
              {item.label}
            </Button>
          ))}
        </Join>
        <Button
          size="sm"
          variant="ghost"
          shape="square"
          aria-label="화면 처음부터 다시"
          title="화면 처음부터 다시"
          onClick={() => setReloads((count) => count + 1)}
        >
          <Icon name="refresh-cw" size={16} />
        </Button>
        <Button
          as="a"
          href={src}
          target="_blank"
          rel="noopener"
          size="sm"
          variant="ghost"
          leftIcon={<Icon name="external-link" size={16} />}
        >
          새 탭
        </Button>
      </div>
      <div
        ref={stage}
        className={'mobile-stage' + (bare ? ' is-bare' : '')}
        id={entry.pageId}
        data-page-id={entry.pageId}
      >
        {bare ? (
          frame
        ) : (
          <div
            className="mobile-device"
            style={
              {
                '--mobile-w': `${device.width}px`,
                '--mobile-h': `${device.height}px`,
                '--mobile-scale': scale,
                '--mobile-status': `${STATUS_BAR}px`,
                '--mobile-home': `${HOME_BAR}px`,
                width: outerWidth * scale,
                height: outerHeight * scale,
              } as CSSProperties
            }
          >
            <MockupPhone className="mobile-phone">
              <div className="mobile-screen">
                <div className="mobile-status" aria-hidden="true">
                  <span>9:41</span>
                  <span className="mobile-status-icons">
                    <Icon name="signal" size={15} />
                    <Icon name="wifi" size={15} />
                    <Icon name="battery-full" size={18} />
                  </span>
                </div>
                {frame}
                <div className="mobile-home" aria-hidden="true" />
              </div>
            </MockupPhone>
          </div>
        )}
      </div>
    </section>
  );
}
