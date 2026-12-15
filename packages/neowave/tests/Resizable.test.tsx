import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '../src/react/Resizable';

const Example = ({ collapsed = false }: { collapsed?: boolean }) => (
  <ResizablePanelGroup>
    <ResizablePanel id="side" collapsible collapsed={collapsed}>
      옆
    </ResizablePanel>
    <ResizableHandle id="handle" variant="gap" withHandle collapsed={collapsed} aria-label="옆 칸 폭 조절" />
    <ResizablePanel id="main">본문</ResizablePanel>
  </ResizablePanelGroup>
);

describe('ResizablePanel', () => {
  it('이미 떠 있는 그룹에 접힘을 제어하는 패널이 나중에 들어와도 오류가 없다', () => {
    const Late = ({ side, collapsed }: { side: boolean; collapsed: boolean }) => (
      <ResizablePanelGroup>
        {side && (
          <ResizablePanel key="side" id="side" collapsible collapsed={collapsed} onCollapsedChange={() => {}}>
            옆
          </ResizablePanel>
        )}
        <ResizablePanel key="main" id="main">
          본문
        </ResizablePanel>
      </ResizablePanelGroup>
    );
    const { rerender } = render(<Late side={false} collapsed={false} />);
    expect(() => rerender(<Late side collapsed={false} />)).not.toThrow();
    expect(screen.getByText('옆')).toBeTruthy();
    rerender(<Late side={false} collapsed />);
    expect(() => rerender(<Late side collapsed />)).not.toThrow();
    expect(screen.getByText('옆')).toBeTruthy();
  });
});

describe('ResizableHandle', () => {
  it('gap: 카드 사이 손잡이 — 알약 없이 이름과 포커스를 가진다', () => {
    render(<Example />);
    const handle = screen.getByRole('separator', { name: '옆 칸 폭 조절' });
    expect(handle.classList.contains('nw-resizable__handle--gap')).toBe(true);
    expect(handle.classList.contains('is-collapsed')).toBe(false);
    expect(handle.getAttribute('tabindex')).toBe('0');
    expect(handle.querySelector('.nw-resizable__grip')).toBeNull();
  });

  it('collapsed: 끌기와 Tab에서 빠졌다가 펼치면 돌아온다(같은 요소)', () => {
    const { rerender, container } = render(<Example collapsed />);
    const handle = container.querySelector('[data-separator]')!;
    expect(handle.classList.contains('is-collapsed')).toBe(true);
    expect(handle.getAttribute('aria-disabled')).toBe('true');
    expect(handle.hasAttribute('tabindex')).toBe(false);
    rerender(<Example />);
    expect(container.querySelector('[data-separator]')).toBe(handle);
    expect(handle.hasAttribute('aria-disabled')).toBe(false);
    expect(handle.getAttribute('tabindex')).toBe('0');
  });
});
