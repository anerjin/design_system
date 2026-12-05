import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Attachment } from '../src/react/Attachment';

describe('Attachment', () => {
  it('이름·크기를 보이고, onRemove가 있으면 "이름 첨부 취소" 버튼을 단다', () => {
    const onRemove = vi.fn();
    render(<Attachment size="sm" name="회의록.pdf" meta="182 KB" onRemove={onRemove} />);
    expect(screen.getByText('회의록.pdf').getAttribute('title')).toBe('회의록.pdf');
    expect(screen.getByText('182 KB')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '회의록.pdf 첨부 취소' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('progress가 100 미만이면 meta 대신 진행 막대, 100이면 meta', () => {
    const { rerender } = render(<Attachment name="a.mp4" meta="18 MB" progress={40} />);
    expect(screen.getByRole('progressbar', { name: 'a.mp4 업로드 40%' })).toBeTruthy();
    expect(screen.queryByText('18 MB')).toBeNull();
    rerender(<Attachment name="a.mp4" meta="18 MB" progress={100} />);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByText('18 MB')).toBeTruthy();
  });

  it('error가 있으면 오류를 알리고 is-error, 진행 막대는 그리지 않는다', () => {
    const { container } = render(<Attachment name="b.fig" progress={30} error="너무 큽니다" />);
    expect(screen.getByRole('alert').textContent).toBe('너무 큽니다');
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(container.firstElementChild?.classList.contains('is-error')).toBe(true);
  });
});
