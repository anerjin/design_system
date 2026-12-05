import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { HighlightText, splitHighlight } from '../src/react/HighlightText';

const marks = (container: HTMLElement) => Array.from(container.querySelectorAll('mark')).map((m) => m.textContent);

describe('HighlightText', () => {
  it('대소문자를 가리지 않고 겹치는 곳을 모두 감싸며 원문 글자는 그대로 둔다', () => {
    const { container } = render(<HighlightText text="Kim and KIM and kimchi" query="kim" />);
    expect(marks(container)).toEqual(['Kim', 'KIM', 'kim']);
    expect(container.textContent).toBe('Kim and KIM and kimchi');
  });

  it('정규식 문자를 글자 그대로 찾는다', () => {
    const { container } = render(<HighlightText text="a+b (c) [d] a.b" query="(c)" />);
    expect(marks(container)).toEqual(['(c)']);
    expect(splitHighlight('a.b axb', '.')).toEqual(['a', '.', 'b axb']);
  });

  it('배열이면 각 말을 따로, 긴 말을 먼저 강조한다', () => {
    const { container } = render(<HighlightText text="디자인 시스템과 디자인" query={['디자인', '디자인 시스템']} />);
    expect(marks(container)).toEqual(['디자인 시스템', '디자인']);
  });

  it('찾는 말이 비었거나 없으면 mark 없이 원문만 그린다', () => {
    for (const query of [undefined, '', '   ', [], ['  ']]) {
      const { container, unmount } = render(<HighlightText text="원문" query={query} />);
      expect(container.querySelector('mark')).toBeNull();
      expect(container.textContent).toBe('원문');
      unmount();
    }
    expect(splitHighlight('원문', '없음')).toBeNull();
  });

  it('className은 루트에, markClassName은 각 mark에 붙는다', () => {
    const { container } = render(<HighlightText className="x" markClassName="y" text="가나다" query="나" />);
    expect(container.firstElementChild?.className).toBe('nw-highlight-text x');
    expect(container.querySelector('mark')?.className).toBe('nw-highlight-text__mark y');
  });
});
