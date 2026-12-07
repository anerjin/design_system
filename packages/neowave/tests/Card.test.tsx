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
