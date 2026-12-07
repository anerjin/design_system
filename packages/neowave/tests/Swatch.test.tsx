import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Swatch, SwatchGroup } from '../src/react/Swatch';

function Controlled({ onPick }: { onPick?: (v: string) => void }) {
  const [value, setValue] = useState('red');
  return (
    <SwatchGroup
      label="브랜드 색"
      value={value}
      size="lg"
      shape="square"
      onChange={(e) => {
        setValue(e.target.value);
        onPick?.(e.target.value);
      }}
    >
      <Swatch value="red" color="#dc2626" label="빨강" />
      <Swatch value="blue" color="#2563eb" label="파랑" />
      <Swatch value="theme" color={['#fff', '#111', '#cc3333']} label="스위스" />
    </SwatchGroup>
  );
}

describe('Swatch', () => {
  it('색 이름이 라디오의 접근 이름이고, 그룹이 legend로 묶는다', () => {
    render(<Controlled />);
    expect(screen.getByRole('group', { name: '브랜드 색' })).toBeTruthy();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.getAttribute('aria-label'))).toEqual(['빨강', '파랑', '스위스']);
    expect(screen.getByRole('radio', { name: '빨강' })).toHaveProperty('checked', true);
  });

  it('고르면 onChange로 value가 넘어가고 선택이 옮겨 간다', () => {
    const onPick = vi.fn();
    render(<Controlled onPick={onPick} />);
    fireEvent.click(screen.getByRole('radio', { name: '파랑' }));
    expect(onPick).toHaveBeenCalledWith('blue');
    expect(screen.getByRole('radio', { name: '파랑' })).toHaveProperty('checked', true);
    expect(screen.getByRole('radio', { name: '빨강' })).toHaveProperty('checked', false);
  });

  it('그룹이 name을 하나로 묶는다(주지 않으면 그룹마다 다른 이름) — 방향키 이동은 이 이름으로 된다', () => {
    render(
      <>
        <Controlled />
        <Controlled />
      </>,
    );
    const names = screen.getAllByRole('radio').map((r) => r.getAttribute('name'));
    expect(new Set(names.slice(0, 3)).size).toBe(1);
    expect(new Set(names.slice(3)).size).toBe(1);
    expect(names[0]).not.toBe(names[3]);
    expect(names[0]).toBeTruthy();
  });

  it('그룹의 크기·모양을 따르고, 색은 칩의 --_swatch로, 여러 색은 conic-gradient로 그린다', () => {
    const { container } = render(<Controlled />);
    const labels = container.querySelectorAll('.nw-swatch');
    expect(labels[0].className).toContain('nw-swatch--lg');
    expect(labels[0].className).toContain('nw-swatch--square');
    expect(labels[0].getAttribute('title')).toBe('빨강');
    const chips = container.querySelectorAll<HTMLElement>('.nw-swatch__chip');
    expect(chips[0].style.getPropertyValue('--_swatch')).toBe('#dc2626');
    expect(chips[2].style.getPropertyValue('--_swatch')).toMatch(/^conic-gradient\(from -45deg, #fff 0\.000% 32\.933%, #111 33\.733% 66\.267%, #cc3333 67\.067% 100\.000%\)$/);
    expect(chips[0].getAttribute('aria-hidden')).toBe('true');
  });

  it('비활성은 고를 수 없다', () => {
    const onChange = vi.fn();
    render(
      <SwatchGroup aria-label="색" onChange={onChange}>
        <Swatch value="a" color="#000" label="검정" disabled />
      </SwatchGroup>,
    );
    const radio = screen.getByRole('radio', { name: '검정' });
    expect(radio).toHaveProperty('disabled', true);
  });

  it('ref는 input을 가리킨다', () => {
    let el: HTMLInputElement | null = null;
    render(<Swatch ref={(node) => { el = node; }} value="a" color="#000" label="검정" readOnly />);
    expect(el).toBeInstanceOf(HTMLInputElement);
  });
});

describe('Swatch 형태', () => {
  it('showValue는 제목 뒤에 고른 Swatch의 label을 붙인다(그룹 이름에 함께 읽힌다)', () => {
    render(
      <SwatchGroup label="색상" showValue value="charcoal" onChange={() => {}}>
        <Swatch value="black" color="black" label="블랙" />
        <Swatch value="charcoal" color="gray" label="차콜" />
      </SwatchGroup>,
    );
    expect(screen.getByRole('group', { name: '색상 차콜' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: '차콜' })).toHaveProperty('checked', true);
  });

  it('indicator="check"는 그룹에서 내려오고 체크를 그린다, crossed는 사선 클래스', () => {
    const { container } = render(
      <SwatchGroup aria-label="색" indicator="check" value="a" onChange={() => {}}>
        <Swatch value="a" color="red" label="빨강" />
        <Swatch value="b" color="blue" label="파랑 (품절)" crossed />
      </SwatchGroup>,
    );
    const swatches = container.querySelectorAll('.nw-swatch');
    expect(swatches[0].className).toContain('nw-swatch--check');
    expect(swatches[0].querySelector('.nw-swatch__check svg')).not.toBeNull();
    expect(swatches[1].className).toContain('nw-swatch--crossed');
    expect(screen.getByRole('radio', { name: '파랑 (품절)' })).toHaveProperty('disabled', false);
  });

  it('기본(ring)에는 체크가 없다', () => {
    const { container } = render(<Swatch value="a" color="red" label="빨강" />);
    expect(container.querySelector('.nw-swatch__check')).toBeNull();
  });
});
