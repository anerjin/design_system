import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Stack } from '../src/react/Stack';

describe('Stack', () => {
  it('기본은 pile · bottom, variant · expanded마다 리터럴 클래스 하나', () => {
    const { container, rerender } = render(
      <Stack>
        <div>앞</div>
        <div>뒤</div>
      </Stack>,
    );
    expect(container.firstElementChild?.className).toBe('nw-stack nw-stack--bottom nw-stack--pile');
    rerender(
      <Stack variant="scatter" expanded className="x">
        <div>앞</div>
        <div>뒤</div>
      </Stack>,
    );
    expect(container.firstElementChild?.className).toBe('nw-stack nw-stack--bottom nw-stack--scatter nw-stack--expanded x');
  });
});
