import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { DescriptionList } from '../src/react/DescriptionList';

describe('DescriptionList', () => {
  it('항목마다 dt·dd 한 쌍을 그리고 배치 클래스를 붙인다', () => {
    const { container, rerender } = render(
      <DescriptionList items={[{ label: '팀', value: '플랫폼' }, { key: 'joined', label: '가입일', value: '3월 2일' }]} />,
    );
    const list = container.querySelector('dl')!;
    expect(list.className).toBe('nw-description-list nw-description-list--side');
    expect([...list.querySelectorAll('dt')].map((node) => node.textContent)).toEqual(['팀', '가입일']);
    expect([...list.querySelectorAll('dd')].map((node) => node.textContent)).toEqual(['플랫폼', '3월 2일']);
    expect((list.children[1] as HTMLElement).style.getPropertyValue('--_i')).toBe('1');

    rerender(<DescriptionList layout="row" divided items={[{ label: '합계', value: '₩1,000' }]} />);
    expect(container.querySelector('dl')!.className).toBe(
      'nw-description-list nw-description-list--row nw-description-list--divided',
    );
  });

  it('size="sm"은 작은 크기 클래스를, emphasis 줄은 강조 클래스를 붙인다', () => {
    const { container } = render(
      <DescriptionList
        size="sm"
        layout="row"
        items={[{ label: '배송비', value: '무료' }, { label: '합계', value: '₩1,000', emphasis: true }]}
      />,
    );
    const list = container.querySelector('dl')!;
    expect(list.className).toBe('nw-description-list nw-description-list--row nw-description-list--sm');
    expect(list.children[0].className).toBe('nw-description-list__item');
    expect(list.children[1].className).toBe('nw-description-list__item nw-description-list__item--emphasis');
  });
});
