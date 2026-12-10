import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ZoomControl } from '../src/react/ZoomControl';

describe('ZoomControl', () => {
  it('축소 · 확대는 step만큼, 숫자는 처음 배율로', () => {
    const onZoomChange = vi.fn();
    render(<ZoomControl zoom={2} step={2} onZoomChange={onZoomChange} />);
    fireEvent.click(screen.getByRole('button', { name: '축소' }));
    expect(onZoomChange).toHaveBeenLastCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: '확대' }));
    expect(onZoomChange).toHaveBeenLastCalledWith(3);
    fireEvent.click(screen.getByRole('button', { name: '지금 200% — 100%로' }));
    expect(onZoomChange).toHaveBeenLastCalledWith(1);
  });

  it('끝 배율에서는 눌러도 그대로, 버튼은 포커스할 수 있다', () => {
    const onZoomChange = vi.fn();
    render(<ZoomControl zoom={3} onZoomChange={onZoomChange} />);
    const zoomIn = screen.getByRole('button', { name: '확대' });
    expect(zoomIn.getAttribute('aria-disabled')).toBe('true');
    zoomIn.focus();
    expect(document.activeElement).toBe(zoomIn);
    fireEvent.click(zoomIn);
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('onFit이 있을 때만 모두 보기 버튼', () => {
    const onFit = vi.fn();
    const { rerender } = render(<ZoomControl zoom={1} onZoomChange={() => undefined} />);
    expect(screen.queryByRole('button', { name: '모두 보기' })).toBeNull();
    rerender(<ZoomControl zoom={1} onZoomChange={() => undefined} onFit={onFit} fitLabel="화면에 맞추기" />);
    fireEvent.click(screen.getByRole('button', { name: '화면에 맞추기' }));
    expect(onFit).toHaveBeenCalledOnce();
  });
});
