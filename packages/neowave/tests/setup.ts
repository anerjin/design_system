import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom에는 ResizeObserver가 없다. 팝업 위치 보정(usePopupBounds)이 만들기만 하므로 빈 구현이면 된다.
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// globals를 켜지 않았으므로 Testing Library의 자동 정리가 걸리지 않는다. 직접 정리한다.
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
