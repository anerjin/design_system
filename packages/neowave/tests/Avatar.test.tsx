import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Avatar, AvatarGroup, AvatarLabel, avatarInitials } from '../src/react/Avatar';

describe('avatarInitials', () => {
  it('한글 이름은 끝 두 글자', () => {
    expect(avatarInitials('김서준')).toBe('서준');
    expect(avatarInitials('남궁민수')).toBe('민수');
    expect(avatarInitials('이안')).toBe('이안');
  });

  it('라틴 이름은 두 단어면 각 첫 글자, 한 단어면 첫 두 글자(대문자)', () => {
    expect(avatarInitials('Jane Doe')).toBe('JD');
    expect(avatarInitials('neowave')).toBe('NE');
  });

  it('빈 이름은 빈 문자열', () => {
    expect(avatarInitials('  ')).toBe('');
  });
});

describe('Avatar', () => {
  it('name으로 이니셜을 그린다', () => {
    const { container } = render(<Avatar name="김서준" />);
    expect(container.querySelector('.nw-avatar__initials')?.textContent).toBe('서준');
  });

  it('initials가 name보다 우선한다', () => {
    const { container } = render(<Avatar name="김서준" initials="KS" />);
    expect(container.querySelector('.nw-avatar__initials')?.textContent).toBe('KS');
  });

  it('이미지 대체 텍스트가 없으면 name을 쓴다', () => {
    render(<Avatar src="/a.png" name="김서준" />);
    expect(screen.getByRole('img').getAttribute('alt')).toBe('김서준');
  });

  it('size="2xs" 클래스', () => {
    const { container } = render(<Avatar size="2xs" name="이하윤" />);
    expect(container.firstElementChild?.classList.contains('nw-avatar--2xs')).toBe(true);
  });

  it('AvatarGroup의 size가 2xs도 받는다', () => {
    const { container } = render(
      <AvatarGroup size="2xs">
        <Avatar name="김서준" />
        <Avatar name="이하윤" />
      </AvatarGroup>,
    );
    expect(container.querySelectorAll('.nw-avatar--2xs')).toHaveLength(2);
  });
});

describe('AvatarLabel', () => {
  it('아바타·이름·설명을 그린다(루트는 span)', () => {
    const { container } = render(
      <AvatarLabel avatar={<Avatar size="xs" name="김서준" />} title="김서준" description="프로덕트 매니저" />,
    );
    const root = container.firstElementChild!;
    expect(root.tagName).toBe('SPAN');
    expect(root.classList.contains('nw-avatar-label')).toBe(true);
    expect(root.querySelector('.nw-avatar-label__title')?.textContent).toBe('김서준');
    expect(root.querySelector('.nw-avatar-label__description')?.textContent).toBe('프로덕트 매니저');
  });

  it('설명이 없으면 설명 줄이 없고, align="start"면 수정자', () => {
    const { container } = render(<AvatarLabel align="start" avatar={<Avatar name="이안" />} title="이안" />);
    const root = container.firstElementChild!;
    expect(root.querySelector('.nw-avatar-label__description')).toBeNull();
    expect(root.classList.contains('nw-avatar-label--start')).toBe(true);
  });
});

describe('Avatar 형태', () => {
  it('status away · busy는 각자 상태 점 클래스를 단다', () => {
    const { container } = render(
      <>
        <Avatar initials="민지" status="away" />
        <Avatar initials="도윤" status="busy" />
      </>,
    );
    const [away, busy] = container.querySelectorAll('.nw-avatar');
    expect(away.className).toContain('nw-avatar--away');
    expect(busy.className).toContain('nw-avatar--busy');
  });

  it('ring은 true면 선택색, 숫자면 분류색 클래스를 더한다', () => {
    const { container } = render(
      <>
        <Avatar initials="서준" ring />
        <Avatar initials="하윤" ring={3} />
        <Avatar initials="지우" />
      </>,
    );
    const [plain, cat, none] = container.querySelectorAll('.nw-avatar');
    expect(plain.className).toContain('nw-avatar--ring');
    expect(plain.className).not.toContain('nw-avatar--ring-cat');
    expect(cat.className).toContain('nw-avatar--ring-cat-3');
    expect(none.className).not.toContain('nw-avatar--ring');
  });
});
