import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Popover, PopoverTrigger, PopoverContent, PopoverDescription, PopoverDetail } from '../src/react/Popover';

describe('Popover', () => {
  it('트리거로 열고, 제목이 대화 상자 이름 · 보조 줄이 설명이 되며, Esc로 닫으면 트리거로 포커스가 돌아온다', async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>미리보기</PopoverTrigger>
        <PopoverContent title="디자인 리뷰">
          <PopoverDescription>오후 2:00–3:00</PopoverDescription>
        </PopoverContent>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: '미리보기' });
    await user.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: '디자인 리뷰' });
    expect(dialog.classList.contains('nw-popover')).toBe(true);
    expect(dialog.classList.contains('nw-popover--md')).toBe(true);
    expect(dialog.getAttribute('aria-describedby')).toBe(screen.getByText('오후 2:00–3:00').id);
    expect(screen.getByRole('button', { name: '닫기' })).toBeTruthy();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('머리줄 닫기 버튼으로 닫힌다 · closeLabel={false}면 버튼이 없다', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Popover defaultOpen>
        <PopoverContent title="제목" closeLabel="창 닫기" size="sm" />
      </Popover>,
    );
    const dialog = await screen.findByRole('dialog');
    expect(dialog.classList.contains('nw-popover--sm')).toBe(true);
    await user.click(screen.getByRole('button', { name: '창 닫기' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    rerender(
      <Popover defaultOpen key="again">
        <PopoverContent title="제목" closeLabel={false} />
      </Popover>,
    );
    await screen.findByRole('dialog');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('트리거 없이 anchor에 붙여 open으로 열고 initialFocus로 안쪽 필드에 포커스한다', async () => {
    function Anchored() {
      const [open, setOpen] = useState(true);
      const slot = useRef<HTMLDivElement>(null);
      const field = useRef<HTMLInputElement>(null);
      return (
        <>
          <div ref={slot}>빈 칸</div>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverContent anchor={slot} title="새 일정" initialFocus={field}>
              <input ref={field} aria-label="제목" />
            </PopoverContent>
          </Popover>
        </>
      );
    }
    render(<Anchored />);
    const field = await screen.findByLabelText('제목');
    await waitFor(() => expect(document.activeElement).toBe(field));
  });
});

describe('PopoverContent — leading · footer · PopoverDetail', () => {
  it('제목 앞 표시는 이름에 들어가지 않고, 덧붙임 줄은 설명에 들어가지 않는다', async () => {
    render(
      <Popover open>
        <PopoverContent
          title="주간 회의"
          leading={<span>●</span>}
          footer={<button type="button">수정</button>}
        >
          <PopoverDescription>오전 10:00</PopoverDescription>
          <PopoverDetail icon={<svg />}>3층 회의실</PopoverDetail>
        </PopoverContent>
      </Popover>,
    );
    const dialog = await screen.findByRole('dialog', { name: '주간 회의' });
    expect(dialog.querySelector('.nw-popover__leading')?.getAttribute('aria-hidden')).toBe('true');
    const describedBy = dialog.getAttribute('aria-describedby') ?? '';
    const described = describedBy.split(' ').map((id) => document.getElementById(id)?.textContent).join(' ');
    expect(described).toContain('오전 10:00');
    expect(described).not.toContain('3층 회의실');
    expect(dialog.querySelector('.nw-popover__footer')?.textContent).toBe('수정');
    expect(dialog.querySelector('.nw-popover__detail-icon')?.getAttribute('aria-hidden')).toBe('true');
  });
});
