import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { CopyButton, CopyField } from '../src/react/CopyButton';

afterEach(() => {
  vi.useRealTimers();
});

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

describe('CopyButton', () => {
  it('누르면 값을 복사하고 복사됨으로 바뀐 뒤 resetAfter가 지나면 돌아온다', async () => {
    vi.useFakeTimers();
    const copy = vi.fn(async () => true);
    const onCopy = vi.fn();
    render(<CopyButton value="secret-key" copy={copy} onCopy={onCopy} resetAfter={1000} />);
    const button = screen.getByRole('button');
    expect(button.dataset.status).toBe('idle');

    await click(button);
    expect(copy).toHaveBeenCalledWith('secret-key');
    expect(onCopy).toHaveBeenCalledWith('secret-key');
    expect(button.dataset.status).toBe('copied');
    expect(screen.getByRole('status').textContent).toBe('복사됨');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(button.dataset.status).toBe('idle');
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('값이 함수면 누를 때 부른다', async () => {
    const copy = vi.fn(async () => true);
    let current = 'a';
    render(<CopyButton value={() => current} copy={copy} />);
    current = 'b';
    await click(screen.getByRole('button'));
    expect(copy).toHaveBeenCalledWith('b');
  });

  it('실패하면 다시 시도로 바뀌고 성공으로 알리지 않는다', async () => {
    const onCopy = vi.fn();
    const onError = vi.fn();
    render(<CopyButton value="x" copy={async () => false} onCopy={onCopy} onError={onError} />);
    const button = screen.getByRole('button');
    await click(button);
    expect(button.dataset.status).toBe('failed');
    expect(onCopy).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith('x');
    expect(screen.getByRole('status').textContent).toContain('복사하지 못했습니다');
  });

  it('iconOnly는 label이 이름이 되고, 복사되면 이름도 바뀐다', async () => {
    render(<CopyButton value="x" iconOnly label="코드 복사" copy={async () => true} />);
    const button = screen.getByRole('button', { name: '코드 복사' });
    expect(button.className).toContain('nw-button--square');
    await click(button);
    expect(button.getAttribute('aria-label')).toBe('복사됨');
  });

  it('onClick에서 preventDefault하면 복사하지 않는다', async () => {
    const copy = vi.fn(async () => true);
    render(<CopyButton value="x" copy={copy} onClick={(event) => event.preventDefault()} />);
    await click(screen.getByRole('button'));
    expect(copy).not.toHaveBeenCalled();
  });
});

describe('CopyButton — showValue · bubble', () => {
  it('값을 버튼에 보이고 이름은 "<값> <label>", 복사하면 말풍선', async () => {
    render(<CopyButton value="NW-7F3A" showValue feedback="bubble" copy={async () => true} />);
    const button = screen.getByRole('button', { name: 'NW-7F3A 복사' });
    expect(button.className).toContain('nw-copy-button--value');
    expect(button.querySelector('.nw-copy-button__labels')).toBeNull();
    expect(button.querySelector('.nw-copy-button__bubble')).toBeNull();
    await click(button);
    expect(button.querySelector('.nw-copy-button__bubble')?.textContent).toBe('복사됨');
  });
});

describe('CopyField', () => {
  it('id · aria는 칸에, 복사하지 못하면 칸의 글을 선택해 둔다', async () => {
    const onError = vi.fn();
    render(<CopyField id="link" aria-label="공유 링크" value="https://x.kr/a" copy={async () => false} onError={onError} />);
    const field = screen.getByRole('textbox', { name: '공유 링크' }) as HTMLInputElement;
    expect(field.id).toBe('link');
    expect(field.readOnly).toBe(true);
    await click(screen.getByRole('button'));
    expect(onError).toHaveBeenCalledWith('https://x.kr/a');
    expect(document.activeElement).toBe(field);
    expect(field.selectionEnd! - field.selectionStart!).toBe('https://x.kr/a'.length);
  });

  it('multiline은 Textarea, 기본 고정폭', () => {
    const { container } = render(<CopyField aria-label="삽입 코드" value="<iframe />" multiline />);
    expect(container.querySelector('textarea')).not.toBeNull();
    expect(container.firstElementChild?.className).toBe('nw-copy-field nw-copy-field--multiline nw-copy-field--mono');
  });
});

