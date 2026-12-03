import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../src/react/Button';
import { Dropdown } from '../src/react/Dropdown';

describe('Button as="a" — 비활성 링크 (audit #4)', () => {
  it.each([
    ['disabled', { disabled: true }],
    ['loading', { loading: true }],
  ])('%s면 href가 없고 탭 순서에서 빠지며 클릭이 막힌다', async (_name, state) => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <input aria-label="앞" />
        <Button as="a" href="/docs" onClick={onClick} {...state}>
          문서
        </Button>
        <input aria-label="뒤" />
      </>,
    );

    const link = screen.getByRole('link', { name: '문서' });
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).toBe('-1');

    await user.click(screen.getByLabelText('앞'));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('뒤'));

    link.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('직접 준 tabIndex는 그대로 둔다', () => {
    render(
      <Button as="a" href="/docs" disabled tabIndex={0}>
        문서
      </Button>,
    );
    expect(screen.getByRole('link', { name: '문서' }).getAttribute('tabindex')).toBe('0');
  });

  it('활성 링크는 그대로다', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Button as="a" href="/docs" onClick={onClick}>
        문서
      </Button>,
    );
    const link = screen.getByRole('link', { name: '문서' });
    expect(link.getAttribute('href')).toBe('/docs');
    expect(link.hasAttribute('aria-disabled')).toBe(false);
    await user.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Dropdown — 비활성 링크 항목 (audit #4)', () => {
  it('disabled 링크 항목은 href·탭 순서·onClick이 막힌다', () => {
    const onClick = vi.fn();
    render(
      <Dropdown
        label="메뉴"
        open
        items={[
          { key: 'on', label: '열림', href: '/on' },
          { key: 'off', label: '닫힘', href: '/off', disabled: true, onClick },
        ]}
      />,
    );

    const enabled = screen.getByRole('link', { name: '열림' });
    expect(enabled.getAttribute('href')).toBe('/on');

    const disabled = screen.getByRole('link', { name: '닫힘' });
    expect(disabled.hasAttribute('href')).toBe(false);
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    expect(disabled.getAttribute('tabindex')).toBe('-1');

    disabled.click();
    expect(onClick).not.toHaveBeenCalled();
  });
});
