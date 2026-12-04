import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Stat } from '../src/react/Stat';

describe('Stat — figurePosition / figureTile', () => {
  it('기본은 아이콘이 오른쪽이고 타일이 없다', () => {
    const { container } = render(<Stat items={[{ id: 'a', title: '주문', value: '428', figure: <span>i</span> }]} />);
    const stat = container.querySelector('.nw-stat')!;
    const figure = container.querySelector('.nw-stat__figure')!;
    expect(stat.classList.contains('nw-stat--figure-top')).toBe(false);
    expect(figure.classList.contains('nw-stat__figure--tile')).toBe(false);
  });

  it('figurePosition="top"과 figureTile이 클래스로 붙는다', () => {
    const { container } = render(
      <Stat
        figurePosition="top"
        items={[
          { id: 'a', title: '매출', value: '1', figure: <span>i</span>, figureTile: 'solid' },
          { id: 'b', title: '주문', value: '2', figure: <span>i</span>, figureTile: 'soft' },
          { id: 'c', title: '환불', value: '3', figure: <span>i</span> },
        ]}
      />,
    );
    expect(container.querySelector('.nw-stat')!.classList.contains('nw-stat--figure-top')).toBe(true);
    const [solid, soft, plain] = Array.from(container.querySelectorAll('.nw-stat__figure'));
    expect(solid.className).toBe('nw-stat__figure nw-stat__figure--tile nw-stat__figure--solid');
    expect(soft.className).toBe('nw-stat__figure nw-stat__figure--tile nw-stat__figure--soft');
    expect(plain.className).toBe('nw-stat__figure');
  });
});
