import { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BottomSheet } from '../src/react/BottomSheet';

// jsdom에는 showModal/close · PointerEvent · 레이아웃이 없다(Modal · useSwipeDismiss 테스트와 같은 흉내).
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

let clock = 1000;
function pointer(type: string, target: Element, y: number, advance = 40) {
  clock += advance;
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: 0, clientY: y, button: 0 });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    pointerType: { value: 'mouse' },
    timeStamp: { value: clock },
  });
  act(() => {
    target.dispatchEvent(event);
  });
}
function dragDown(target: Element, distance: number) {
  pointer('pointerdown', target, 0, 0);
  for (let i = 1; i <= 5; i += 1) pointer('pointermove', target, (distance * i) / 5);
  pointer('pointerup', target, distance);
}

function Harness({ honor = true, onClose }: { honor?: boolean; onClose: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <BottomSheet
      open={open}
      title="정렬"
      height="half"
      onClose={() => {
        onClose();
        if (honor) setOpen(false);
      }}
    >
      본문
    </BottomSheet>
  );
}

const dialog = () => document.querySelector('dialog')!;
const box = () => document.querySelector<HTMLElement>('.nw-modal__box')!;
const header = () => document.querySelector<HTMLElement>('.nw-modal__header')!;

describe('BottomSheet', () => {
  it('아래 시트 Modal — 제목이 이름, 높이 수정자, 손잡이', () => {
    render(<Harness onClose={() => undefined} />);
    const sheet = dialog();
    expect(sheet.open).toBe(true);
    expect(sheet.classList.contains('nw-bottom-sheet')).toBe(true);
    expect(sheet.classList.contains('nw-modal--bottom')).toBe(true);
    expect(sheet.classList.contains('nw-bottom-sheet--half')).toBe(true);
    expect(screen.getByRole('dialog', { name: '정렬' })).toBe(sheet);
    expect(document.querySelector('.nw-bottom-sheet__handle')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('제목이 없으면 aria-label(기본 "시트"), 손잡이만 있는 머리', () => {
    const { rerender } = render(
      <BottomSheet open closable={false}>
        본문
      </BottomSheet>,
    );
    expect(dialog().hasAttribute('aria-labelledby')).toBe(false);
    expect(dialog().getAttribute('aria-label')).toBe('시트');
    expect(dialog().classList.contains('nw-bottom-sheet--bare')).toBe(true);
    rerender(
      <BottomSheet open closable={false} aria-label="공유">
        본문
      </BottomSheet>,
    );
    expect(dialog().getAttribute('aria-label')).toBe('공유');
  });

  it('닫기 버튼 · ESC는 onClose', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} honor={false} />);
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    const cancel = new Event('cancel', { cancelable: true });
    act(() => {
      dialog().dispatchEvent(cancel);
    });
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(dialog().open).toBe(true);
  });

  it('머리를 시트 높이의 25% 넘게 아래로 끌면 onClose', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    Object.defineProperty(box(), 'offsetHeight', { configurable: true, value: 400 });
    dragDown(header(), 160);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(false);
  });

  it('조금만 끌면 제자리로 — 닫지 않는다', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    Object.defineProperty(box(), 'offsetHeight', { configurable: true, value: 400 });
    pointer('pointerdown', header(), 0, 0);
    for (let i = 1; i <= 5; i += 1) pointer('pointermove', header(), (40 * i) / 5, 200);
    pointer('pointerup', header(), 40, 200);
    expect(onClose).not.toHaveBeenCalled();
    expect(box().style.getPropertyValue('--_swipe-y')).toBe('0px');
  });

  it('본문에서는 끌기가 시작되지 않는다', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    Object.defineProperty(box(), 'offsetHeight', { configurable: true, value: 400 });
    dragDown(screen.getByText('본문'), 300);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('dragToClose={false}면 끌어도 닫히지 않고 손잡이도 없다', () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open title="안내" dragToClose={false} onClose={onClose}>
        본문
      </BottomSheet>,
    );
    Object.defineProperty(box(), 'offsetHeight', { configurable: true, value: 400 });
    dragDown(header(), 300);
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('.nw-bottom-sheet__handle')).toBeNull();
  });

  it('variant · footerLayout은 시트 수정자로 붙고 기본은 attached · end', () => {
    const { rerender } = render(
      <BottomSheet open title="확인" footer={<button type="button">확인</button>}>
        본문
      </BottomSheet>,
    );
    const dialog = document.querySelector('dialog')!;
    expect(dialog.classList.contains('nw-bottom-sheet--attached')).toBe(true);
    expect(dialog.classList.contains('nw-bottom-sheet--footer-end')).toBe(true);
    rerender(
      <BottomSheet open title="확인" variant="floating" footerLayout="stack" footer={<button type="button">확인</button>}>
        본문
      </BottomSheet>,
    );
    expect(dialog.classList.contains('nw-bottom-sheet--floating')).toBe(true);
    expect(dialog.classList.contains('nw-bottom-sheet--footer-stack')).toBe(true);
    expect(dialog.querySelector('.nw-modal__footer button')?.textContent).toBe('확인');
  });
});
