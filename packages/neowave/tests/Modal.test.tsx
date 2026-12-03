import { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from '../src/react/Modal';

// jsdom에는 showModal/close가 없다. 열림 속성과 close 이벤트만 흉내 낸다.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

/** 브라우저의 ESC: 막히지 않으면 dialog를 닫는다 */
function pressEscape(dialog: HTMLDialogElement, cancelable = true) {
  const event = new Event('cancel', { cancelable });
  act(() => {
    dialog.dispatchEvent(event);
    if (!event.defaultPrevented) dialog.close();
  });
}

function Harness({ honor, onClose }: { honor: boolean; onClose: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        열기
      </button>
      <Modal
        open={open}
        title="제목"
        onClose={() => {
          onClose();
          if (honor) setOpen(false);
        }}
        footer={
          <button type="button" onClick={() => setOpen(false)}>
            완료
          </button>
        }
      >
        본문
      </Modal>
    </>
  );
}

const dialog = () => document.querySelector('dialog')!;
const backdrop = () => screen.getByRole('button', { name: '배경을 눌러 닫기', hidden: true });

describe('Modal — open prop만 dialog를 열고 닫는다 (audit #10)', () => {
  it('부모가 onClose를 무시하면 ESC·X·배경 클릭 뒤에도 열려 있다', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness honor={false} onClose={onClose} />);
    expect(dialog().open).toBe(true);

    pressEscape(dialog());
    expect(dialog().open).toBe(true);

    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(dialog().open).toBe(true);

    await user.click(backdrop());
    expect(dialog().open).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('브라우저가 강제로 닫아도(막을 수 없는 ESC) open이 true면 다시 연다', () => {
    const onClose = vi.fn();
    render(<Harness honor={false} onClose={onClose} />);
    pressEscape(dialog(), false);
    expect(dialog().open).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['ESC', () => pressEscape(dialog())],
    ['X', () => fireEvent.click(screen.getByRole('button', { name: '닫기' }))],
    ['배경', () => fireEvent.click(backdrop())],
  ])('부모가 onClose에서 닫으면 %s로 닫히고 다시 열 수 있다 (onClose 1회)', async (_name, close) => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness honor onClose={onClose} />);

    close();
    expect(dialog().open).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: '열기' }));
    expect(dialog().open).toBe(true);
  });

  it('부모가 open을 직접 false로 바꾸면 닫히고 onClose는 불리지 않는다', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness honor onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: '완료', hidden: true }));
    expect(dialog().open).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('disableEscapeKeyDown이면 막을 수 없는 ESC 뒤에도 열려 있고 onClose를 부르지 않는다', () => {
    const onClose = vi.fn();
    render(
      <Modal open disableEscapeKeyDown onClose={onClose} title="제목">
        본문
      </Modal>,
    );
    pressEscape(dialog());
    pressEscape(dialog(), false);
    expect(dialog().open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });
});
