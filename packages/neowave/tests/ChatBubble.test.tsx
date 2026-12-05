import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ChatBubble } from '../src/react/ChatBubble';

const root = (container: HTMLElement) => container.firstElementChild as HTMLElement;

describe('ChatBubble', () => {
  it('기본은 수정자 없이 start 쪽 말풍선', () => {
    const { container } = render(<ChatBubble>안녕하세요</ChatBubble>);
    const el = root(container);
    expect(el.className).toBe('nw-chat-bubble nw-chat-bubble--start');
    expect(el.querySelector('.nw-chat-bubble__message')?.textContent).toBe('안녕하세요');
  });

  it('size·variant·position·status 수정자', () => {
    const { container } = render(
      <ChatBubble size="sm" variant="plain" position="middle" status="failed">
        내용
      </ChatBubble>,
    );
    const el = root(container);
    for (const cls of ['nw-chat-bubble--sm', 'nw-chat-bubble--plain', 'nw-chat-bubble--middle', 'nw-chat-bubble--failed']) {
      expect(el.classList.contains(cls)).toBe(true);
    }
  });

  it('position="first"·"last", status="sending"', () => {
    const { container, rerender } = render(<ChatBubble position="first" status="sending">a</ChatBubble>);
    expect(root(container).classList.contains('nw-chat-bubble--first')).toBe(true);
    expect(root(container).classList.contains('nw-chat-bubble--sending')).toBe(true);
    rerender(<ChatBubble position="last">a</ChatBubble>);
    expect(root(container).classList.contains('nw-chat-bubble--last')).toBe(true);
    expect(root(container).classList.contains('nw-chat-bubble--sending')).toBe(false);
  });

  it('first에서도 아바타 자리는 그려 둔다(열 폭 유지, CSS가 숨김)', () => {
    const { container } = render(
      <ChatBubble position="first" avatar={<span>A</span>}>
        a
      </ChatBubble>,
    );
    expect(root(container).querySelector('.nw-chat-bubble__avatar')).not.toBeNull();
  });
});
