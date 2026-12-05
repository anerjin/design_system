import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FieldsetHint } from '../src/react/Fieldset';

const hint = (container: HTMLElement) => container.firstElementChild as HTMLElement;

describe('FieldsetHint', () => {
  it('색 없이는 예전 그대로: p.nw-fieldset__hint, 아이콘 없음', () => {
    const { container } = render(<FieldsetHint id="h">설명</FieldsetHint>);
    expect(hint(container).tagName).toBe('P');
    expect(hint(container).className).toBe('nw-fieldset__hint');
    expect(hint(container).querySelector('svg')).toBeNull();
  });

  it('color는 상태 수정자, icon이 true면 색에 맞는 기본 아이콘(장식)', () => {
    const { container } = render(
      <FieldsetHint color="error" icon className="mine">
        형식이 아닙니다
      </FieldsetHint>,
    );
    expect(hint(container).className).toBe('nw-fieldset__hint nw-fieldset__hint--error nw-fieldset__hint--icon mine');
    const svg = hint(container).querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(hint(container).textContent).toBe('형식이 아닙니다');
  });

  it('icon에 노드를 주면 그것을 앞에 둔다. 색이 없어도 된다', () => {
    const { container } = render(<FieldsetHint icon={<span data-testid="mark">★</span>}>안내</FieldsetHint>);
    expect(hint(container).firstElementChild?.getAttribute('data-testid')).toBe('mark');
    expect(hint(container).classList.contains('nw-fieldset__hint--icon')).toBe(true);
  });

  it('색 없이 icon만 true면 그릴 아이콘이 없다', () => {
    const { container } = render(<FieldsetHint icon>안내</FieldsetHint>);
    expect(hint(container).querySelector('svg')).toBeNull();
    expect(hint(container).classList.contains('nw-fieldset__hint--icon')).toBe(false);
  });
});
