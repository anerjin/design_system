import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { render, screen } from '@testing-library/react';
import { measureUnscaled, usePopupBounds } from '../src/react/usePopupBounds';

// 팝업은 --nw-scale-menu(.9)에서 커지며 열린다. 열리는 도중에 재도 화면 가장자리 보정이 모자라지 않아야 한다.

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const asRect = ({ left, top, width, height }: Box) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }) as DOMRect;

/** jsdom은 레이아웃이 없으므로 팝업(data-popup)의 화면 상자와 레이아웃 크기를 지정한다 */
function stubPopupBox(rect: Box, layout: { width: number; height: number }) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.hasAttribute('data-popup') ? asRect(rect) : asRect({ left: 0, top: 0, width: 0, height: 0 });
  });
  const descriptor = (value: number) => ({
    configurable: true,
    get(this: HTMLElement) {
      return this.hasAttribute('data-popup') ? value : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', descriptor(layout.width));
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', descriptor(layout.height));
}

const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
const originalClientWidth = Object.getOwnPropertyDescriptor(document.documentElement, 'clientWidth');

beforeEach(() => {
  Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 300 });
});

afterEach(() => {
  if (originalOffsetWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth);
  if (originalOffsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
  if (originalClientWidth) Object.defineProperty(document.documentElement, 'clientWidth', originalClientWidth);
  else delete (document.documentElement as { clientWidth?: number }).clientWidth;
});

function popupWithOrigin(origin: string) {
  const popup = document.createElement('div');
  popup.setAttribute('data-popup', '');
  popup.style.transformOrigin = origin;
  document.body.append(popup);
  return popup;
}

describe('measureUnscaled', () => {
  it('왼쪽 위 원점에서 scale .9로 그려진 상자를 레이아웃 크기로 되돌린다', () => {
    const popup = popupWithOrigin('0px 0px');
    stubPopupBox({ left: 100, top: 50, width: 180, height: 90 }, { width: 200, height: 100 });

    expect(measureUnscaled(popup)).toMatchObject({ left: 100, top: 50, right: 300, bottom: 150, width: 200, height: 100 });
    popup.remove();
  });

  it('원점을 읽을 수 없으면 기본값(가운데)으로 되돌린다', () => {
    const popup = popupWithOrigin('');
    stubPopupBox({ left: 110, top: 55, width: 180, height: 90 }, { width: 200, height: 100 });

    expect(measureUnscaled(popup)).toMatchObject({ left: 100, top: 50, right: 300, width: 200 });
    popup.remove();
  });

  it('scale이 없거나 크기가 0이면 화면 상자를 그대로 쓴다', () => {
    const popup = popupWithOrigin('0px 0px');
    stubPopupBox({ left: 100, top: 50, width: 199.6, height: 100 }, { width: 200, height: 100 });
    expect(measureUnscaled(popup)).toMatchObject({ left: 100, width: 199.6 });

    stubPopupBox({ left: 100, top: 50, width: 180, height: 90 }, { width: 0, height: 0 });
    expect(measureUnscaled(popup)).toMatchObject({ left: 100, width: 180 });
    popup.remove();
  });
});

describe('usePopupBounds', () => {
  function Harness() {
    const ref = useRef<HTMLDivElement>(null);
    usePopupBounds(ref);
    return (
      <div>
        <div ref={ref} data-popup="" data-testid="popup" style={{ transformOrigin: '0px 0px' }} />
      </div>
    );
  }

  it('아직 커지는 중인 팝업도 화면 안으로 끝까지 밀어 넣는다', () => {
    // 레이아웃 폭 200px, 지금은 .9배(180px)로 그려짐. 실제 오른쪽 끝은 300px = 화면 폭 → 12px 여백만큼 당긴다.
    // scale을 되돌리지 않으면 오른쪽 끝을 280px로 읽어 밀지 않는다(translate(0px, 0px)).
    stubPopupBox({ left: 100, top: 50, width: 180, height: 90 }, { width: 200, height: 100 });

    render(<Harness />);

    expect(screen.getByTestId('popup').style.transform).toBe('translate(-12px, 0px)');
  });
});
