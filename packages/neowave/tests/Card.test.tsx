import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card } from '../src/react/Card';
import { Icon } from '../src/react/Icon';

describe('Card — 패널 머리', () => {
  it('Card.Title size sm은 리터럴 클래스, Header icon은 끝에 숨긴 장식으로', () => {
    const { container } = render(
      <Card>
        <Card.Header icon={<Icon name="users" size={16} />}>
          <Card.Title size="sm">팀</Card.Title>
        </Card.Header>
      </Card>,
    );
    expect(screen.getByRole('heading', { name: '팀' }).className).toBe('nw-card__title nw-card__title--sm');
    const icon = container.querySelector('.nw-card__header > :last-child');
    expect(icon?.className).toBe('nw-card__header-icon');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('기본 제목에는 크기 클래스가 없고, icon이 없으면 칸도 없다', () => {
    const { container } = render(
      <Card>
        <Card.Header>
          <Card.Title>팀</Card.Title>
        </Card.Header>
      </Card>,
    );
    expect(screen.getByRole('heading', { name: '팀' }).className).toBe('nw-card__title');
    expect(container.querySelector('.nw-card__header-icon')).toBeNull();
  });
});

describe('Card — 고른 카드', () => {
  it('selected는 is-selected, as="button"이면 type과 aria-pressed가 붙는다', () => {
    const { rerender } = render(
      <Card as="button" variant="tile" selected={false}>
        디자인
      </Card>,
    );
    const card = screen.getByRole('button', { name: '디자인' });
    expect(card.getAttribute('type')).toBe('button');
    expect(card.getAttribute('aria-pressed')).toBe('false');
    expect(card.classList.contains('nw-card--tile')).toBe(true);
    rerender(
      <Card as="button" variant="tile" selected>
        디자인
      </Card>,
    );
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(card.classList.contains('is-selected')).toBe(true);
  });

  it('버튼이 아니거나 aria-current를 주면 aria-pressed를 붙이지 않는다', () => {
    const { container } = render(
      <>
        <Card selected>칸</Card>
        <Card as="button" selected aria-current="true">
          지금
        </Card>
      </>,
    );
    expect(container.firstElementChild?.hasAttribute('aria-pressed')).toBe(false);
    expect(container.firstElementChild?.hasAttribute('type')).toBe(false);
    expect(screen.getByRole('button', { name: '지금' }).hasAttribute('aria-pressed')).toBe(false);
  });
});
