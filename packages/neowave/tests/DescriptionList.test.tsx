import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { DescriptionList } from '../src/react/DescriptionList';

describe('DescriptionList', () => {
  it('항목마다 dt·dd 한 쌍을 그리고 배치 클래스를 붙인다', () => {
    const { container, rerender } = render(
      <DescriptionList
        items={[
          { label: '팀', value: '플랫폼' },
          { key: 'joined', label: '가입일', value: '3월 2일' },
        ]}
      />,
    );
    const list = container.querySelector('dl')!;
    expect(list.className).toBe('nw-description-list nw-description-list--side');
    expect([...list.querySelectorAll('dt')].map((node) => node.textContent)).toEqual(['팀', '가입일']);
    expect([...list.querySelectorAll('dd')].map((node) => node.textContent)).toEqual(['플랫폼', '3월 2일']);
    expect((list.children[1] as HTMLElement).style.getPropertyValue('--_i')).toBe('1');

    rerender(<DescriptionList layout="row" divided items={[{ label: '합계', value: '₩1,000' }]} />);
    expect(container.querySelector('dl')!.className).toBe('nw-description-list nw-description-list--row nw-description-list--divided');
  });

  it('size="sm"은 작은 크기 클래스를, emphasis 줄은 강조 클래스를 붙인다', () => {
    const { container } = render(
      <DescriptionList
        size="sm"
        layout="row"
        items={[
          { label: '배송비', value: '무료' },
          { label: '합계', value: '₩1,000', emphasis: true },
        ]}
      />,
    );
    const list = container.querySelector('dl')!;
    expect(list.className).toBe('nw-description-list nw-description-list--row nw-description-list--sm');
    expect(list.children[0].className).toBe('nw-description-list__item');
    expect(list.children[1].className).toBe('nw-description-list__item nw-description-list__item--emphasis');
  });

  it('grid + columns는 --_cols, tiles · tone은 클래스(기본은 style 없음)', () => {
    const { container, rerender } = render(<DescriptionList items={[{ label: '팀', value: '플랫폼' }]} />);
    const dl = container.querySelector('dl')!;
    expect(dl.getAttribute('style')).toBeNull();
    rerender(
      <DescriptionList
        layout="grid"
        columns={3}
        variant="tiles"
        style={{ marginTop: 4 }}
        items={[
          { label: '들어온 돈', value: '+320만 원', tone: 'success' },
          { label: '나간 돈', value: '180만 원' },
        ]}
      />,
    );
    expect(dl.classList.contains('nw-description-list--grid')).toBe(true);
    expect(dl.classList.contains('nw-description-list--columns')).toBe(true);
    expect(dl.classList.contains('nw-description-list--tiles')).toBe(true);
    expect(dl.style.getPropertyValue('--_cols')).toBe('3');
    expect(dl.style.marginTop).toBe('4px');
    const [income, spend] = Array.from(dl.children);
    expect(income.classList.contains('nw-description-list__item--success')).toBe(true);
    expect(spend.className).toBe('nw-description-list__item');
  });
});
