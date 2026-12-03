import { describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { toast } from '../src/react/Toast';

describe('toast — 토스트마다 onClose는 한 번 (audit #20)', () => {
  it('자동으로 닫힌 뒤 handle.close()나 closeAll()을 불러도 onClose가 다시 불리지 않는다', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    let handle!: ReturnType<typeof toast.show>;
    await act(async () => {
      handle = toast.show({ description: '저장했습니다', autoClose: 100, onClose });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => handle.close());
    act(() => toast.closeAll());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closeAll은 떠 있는 토스트마다 onClose를 한 번씩 부른다', async () => {
    const first = vi.fn();
    const second = vi.fn();
    await act(async () => {
      toast.info('하나', { autoClose: 0, onClose: first });
      toast.error('둘', { autoClose: 0, onClose: second, placement: 'top-center' });
    });

    act(() => toast.closeAll());
    act(() => toast.closeAll());
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });
});
