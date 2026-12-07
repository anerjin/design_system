import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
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

describe('toast — action · update · promise', () => {
  it('action: 버튼을 누르면 onClick 뒤에 토스트가 닫힌다(onClose 한 번)', async () => {
    const undo = vi.fn();
    const onClose = vi.fn();
    await act(async () => {
      toast.info('파일을 삭제했습니다', { autoClose: 0, onClose, action: { label: '되돌리기', onClick: undo } });
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '되돌리기' }));
    });
    expect(undo).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => toast.closeAll());
  });

  it('update: 떠 있는 토스트의 글을 바꾸고, 닫힌 뒤에는 아무 일도 없다', async () => {
    let handle!: ReturnType<typeof toast.show>;
    await act(async () => {
      handle = toast.show({ description: '올리는 중', autoClose: 0 });
    });
    await act(async () => handle.update({ description: '올렸습니다', color: 'success' }));
    expect(screen.getByText('올렸습니다')).toBeTruthy();
    act(() => handle.close());
    act(() => handle.update({ description: '다시' }));
    expect(screen.queryByText('다시')).toBeNull();
  });

  it('promise: 기다리는 동안은 닫기 버튼 없이 loading, 끝나면 같은 토스트가 success로 바뀐다', async () => {
    let finish!: (value: number) => void;
    const task = new Promise<number>((resolve) => (finish = resolve));
    await act(async () => {
      toast.promise(task, { loading: '저장하는 중', success: (n) => `${n}개를 저장했습니다`, error: '실패' }, { autoClose: 0 });
    });
    const alert = screen.getByText('저장하는 중').closest('.nw-alert')!;
    expect(alert.querySelector('.nw-loading')).toBeTruthy();
    expect(alert.querySelector('.nw-alert__close')).toBeNull();
    await act(async () => {
      finish(3);
      await task;
    });
    expect(screen.getByText('3개를 저장했습니다').closest('.nw-alert')).toBe(alert);
    expect(alert.className).toContain('nw-alert--success');
    expect(alert.querySelector('.nw-alert__close')).toBeTruthy();
    act(() => toast.closeAll());
  });
});
