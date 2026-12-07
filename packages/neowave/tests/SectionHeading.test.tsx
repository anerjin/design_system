import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SectionHeading } from '../src/react/SectionHeading';

describe('SectionHeading', () => {
  it('머리글·제목·설명·버튼을 차례로, 제목은 기본 h2', () => {
    const { container } = render(
      <SectionHeading eyebrow="기능" title="모든 것" description="설명" actions={<button type="button">보기</button>} />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName).toBe('HEADER');
    expect(root.className).toContain('nw-section-heading--md');
    expect(root.className).toContain('nw-section-heading--start');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('모든 것');
    expect(container.querySelector('.nw-section-heading__eyebrow')?.textContent).toBe('기능');
    expect(container.querySelector('.nw-section-heading__description')?.textContent).toBe('설명');
    expect(screen.getByRole('button', { name: '보기' }).closest('.nw-section-heading__actions')).not.toBeNull();
  });

  it('titleAs·titleProps로 제목 요소와 id를 정하고, size·align·as를 고른다', () => {
    const { container } = render(
      <SectionHeading as="div" size="lg" align="center" titleAs="h3" title="요금제" titleProps={{ id: 'pricing', tabIndex: -1 }} />,
    );
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading.id).toBe('pricing');
    expect(heading.getAttribute('tabindex')).toBe('-1');
    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.className).toContain('nw-section-heading--lg');
    expect(root.className).toContain('nw-section-heading--center');
  });

  it('머리글이 요소면 오버라인 모양 없이 그대로 놓는다', () => {
    const { container } = render(<SectionHeading eyebrow={<span className="chip">새 기능</span>} title="제목" />);
    const slot = container.querySelector('.nw-section-heading__eyebrow');
    expect(slot?.className).toContain('nw-section-heading__eyebrow--slot');
    expect(slot?.querySelector('.chip')).not.toBeNull();
  });

  it('없는 줄은 그리지 않는다', () => {
    const { container } = render(<SectionHeading title="제목만" />);
    expect(container.querySelector('.nw-section-heading__eyebrow')).toBeNull();
    expect(container.querySelector('.nw-section-heading__description')).toBeNull();
    expect(container.querySelector('.nw-section-heading__actions')).toBeNull();
  });
  it('variant=page면 nw-section-heading--page(기본 display는 붙지 않는다)', () => {
    const { container, rerender } = render(<SectionHeading title="매출" />);
    expect(container.firstElementChild?.classList.contains('nw-section-heading--page')).toBe(false);
    rerender(<SectionHeading variant="page" title="매출" />);
    expect(container.firstElementChild?.classList.contains('nw-section-heading--page')).toBe(true);
  });
});

describe('SectionHeading 형태', () => {
  it('count · icon · divider — 개수는 제목 안에서 함께 읽히고 아이콘은 숨긴다', () => {
    const { container } = render(<SectionHeading title="팀원" count={12} icon={<svg />} divider />);
    expect(screen.getByRole('heading', { name: '팀원 12' })).toBeTruthy();
    expect(container.querySelector('.nw-section-heading__icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.firstElementChild?.classList.contains('nw-section-heading--divider')).toBe(true);
  });

  it('center 정렬에서는 아이콘 타일을 그리지 않는다', () => {
    const { container } = render(<SectionHeading title="요금제" align="center" icon={<svg />} />);
    expect(container.querySelector('.nw-section-heading__icon')).toBeNull();
  });
});
