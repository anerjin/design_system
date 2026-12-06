import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

describe('Stat — bare / delta', () => {
  it('bare는 리터럴 클래스이고 그림자를 끈다', () => {
    const { container } = render(<Stat bare items={[{ id: 'a', title: '주문', value: '1' }]} />);
    const stat = container.querySelector('.nw-stat')!;
    expect(stat.classList.contains('nw-stat--bare')).toBe(true);
    expect(stat.classList.contains('nw-stat--shadow')).toBe(false);
  });

  it('delta는 부호·단위가 붙은 글자와 읽을 문장, 좋고 나쁨 색을 그린다', () => {
    const { container } = render(
      <Stat
        items={[
          { id: 'up', title: '매출', value: '1', delta: { value: 12.43, label: '지난달 대비' }, description: '설명' },
          { id: 'down', title: '이탈률', value: '2', delta: { value: -0.4, format: 'point', goodWhen: 'down' } },
          { id: 'bad', title: '전환', value: '3', delta: { value: -3, format: 'number' } },
          { id: 'flat', title: '만족도', value: '4', delta: { value: 0.04, format: 'number', digits: 1 } },
        ]}
      />,
    );
    const deltas = Array.from(container.querySelectorAll('.nw-stat__delta'));
    expect(deltas.map((d) => d.querySelector('[aria-hidden="true"]:not(svg)')?.textContent)).toEqual(['+12.4%', '−0.4%p', '−3', '0.0']);
    expect(deltas.map((d) => d.className.split(' ')[1])).toEqual([
      'nw-stat__delta--good',
      'nw-stat__delta--good',
      'nw-stat__delta--bad',
      'nw-stat__delta--flat',
    ]);
    expect(deltas.map((d) => d.querySelector('.nw-sr-only')?.textContent)).toEqual([
      '지난달 대비 12.4퍼센트 증가, 개선',
      '이전 대비 0.4퍼센트포인트 감소, 개선',
      '이전 대비 3 감소, 악화',
      '이전 대비 변동 없음',
    ]);
    // delta는 설명 줄 앞에 놓인다
    expect(deltas[0].parentElement?.className).toBe('nw-stat__desc');
    expect(deltas[0].parentElement?.textContent).toContain('설명');
  });
});

describe('Stat — size', () => {
  it('기본(md)은 크기 클래스가 없고, size="sm"이면 nw-stat--sm이 붙는다', () => {
    const items = [{ id: 'a', title: '매출', value: '₩12,480,000' }];
    const { container, rerender } = render(<Stat bare items={items} />);
    expect(container.querySelector('.nw-stat')!.className).toBe('nw-stat nw-stat--horizontal nw-stat--bare');
    rerender(<Stat bare size="sm" items={items} />);
    expect(container.querySelector('.nw-stat')!.className).toBe('nw-stat nw-stat--horizontal nw-stat--sm nw-stat--bare');
  });
});

describe('Stat — 누르는 칸', () => {
  it('onClick이면 칸이 버튼이 되고 안쪽은 span, actions는 그리지 않는다', () => {
    let clicked = 0;
    const { container } = render(
      <Stat
        items={[
          { id: 'a', title: '팔로워', value: '864', label: '팔로워 864명 보기', onClick: () => (clicked += 1), actions: <button type="button">x</button> },
          { id: 'b', title: '게시물', value: '37' },
        ]}
      />,
    );
    const button = screen.getByRole('button', { name: '팔로워 864명 보기' });
    expect(button.classList.contains('nw-stat__item')).toBe(true);
    expect(button.classList.contains('nw-stat__item--action')).toBe(true);
    expect(button.querySelector('div')).toBeNull();
    expect(button.querySelector('.nw-stat__actions')).toBeNull();
    fireEvent.click(button);
    expect(clicked).toBe(1);
    expect(container.querySelectorAll('div.nw-stat__item')).toHaveLength(1);
  });

  it('href면 링크가 된다', () => {
    render(<Stat items={[{ id: 'r', title: '매출', value: '₩128M', href: '#report' }]} />);
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('#report');
    expect(link.classList.contains('nw-stat__item--action')).toBe(true);
  });
});
