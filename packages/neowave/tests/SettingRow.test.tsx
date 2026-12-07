import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SettingGroup, SettingRow } from '../src/react/SettingRow';
import { Join } from '../src/react/Join';
import { Button } from '../src/react/Button';
import { Toggle } from '../src/react/Toggle';

describe('SettingRow', () => {
  it('컨트롤 id로 label을 잇고, 설명을 aria-describedby에 더한다(이미 있던 것은 둔다)', () => {
    render(
      <SettingRow label="주간 요약" description="월요일 아침에 보냅니다">
        <Toggle id="digest" aria-describedby="extra" />
      </SettingRow>,
    );
    const toggle = screen.getByRole('checkbox', { name: '주간 요약' }) as HTMLInputElement;
    const [extra, desc] = toggle.getAttribute('aria-describedby')!.split(' ');
    expect(extra).toBe('extra');
    expect(document.getElementById(desc)?.textContent).toBe('월요일 아침에 보냅니다');
    fireEvent.click(screen.getByText('주간 요약'));
    expect(toggle.checked).toBe(true);
  });

  it('id가 없으면 aria-labelledby로, aria-label이 있으면 건드리지 않는다', () => {
    render(
      <>
        <SettingRow label="멘션">
          <Toggle />
        </SettingRow>
        <SettingRow label="연결">
          <Toggle aria-label="슬랙 연결" />
        </SettingRow>
      </>,
    );
    expect(screen.getByRole('checkbox', { name: '멘션' }).hasAttribute('aria-labelledby')).toBe(true);
    expect(screen.getByRole('checkbox', { name: '슬랙 연결' }).hasAttribute('aria-labelledby')).toBe(false);
    expect(screen.getByText('멘션').tagName).toBe('SPAN');
  });

  it('여러 요소면 htmlFor로 잇고 아이콘은 장식 타일', () => {
    const { container } = render(
      <SettingRow label="2단계 인증" htmlFor="tf" icon={<svg />}>
        <span>꺼짐</span>
        <Toggle id="tf" />
      </SettingRow>,
    );
    expect(screen.getByRole('checkbox', { name: '2단계 인증' }).id).toBe('tf');
    expect(container.querySelector('.nw-setting-row__icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('버튼은 제 글이 이름이고(id가 있어도) 설명만 잇는다', () => {
    render(
      <SettingRow label="비밀번호" description="마지막 변경 3개월 전">
        <Button id="pw">비밀번호 변경</Button>
      </SettingRow>,
    );
    const button = screen.getByRole('button', { name: '비밀번호 변경' });
    expect(button.hasAttribute('aria-labelledby')).toBe(false);
    expect(document.getElementById(button.getAttribute('aria-describedby')!)?.textContent).toBe('마지막 변경 3개월 전');
    expect(screen.getByText('비밀번호').tagName).toBe('SPAN');
  });

  it('stacked의 Join(나눔 버튼)은 이름에 aria-labelledby로 이어진다', () => {
    render(
      <SettingRow layout="stacked" label="목록 간격">
        <Join segmented role="group">
          <button type="button">보통</button>
        </Join>
      </SettingRow>,
    );
    expect(screen.getByRole('group', { name: '목록 간격' })).toBeTruthy();
  });

  it('detail은 값이 있을 때만 본문을 그린다', () => {
    const { container, rerender } = render(
      <SettingRow label="초대 링크" detail={false}>
        <Toggle id="invite" />
      </SettingRow>,
    );
    expect(container.querySelector('.nw-setting-row__detail')).toBeTruthy();
    expect(container.querySelector('.nw-setting-row__detail-body')).toBeNull();
    rerender(
      <SettingRow label="초대 링크" detail={<code>neowave.app/join</code>}>
        <Toggle id="invite" />
      </SettingRow>,
    );
    expect(container.querySelector('.nw-setting-row__detail-body')?.textContent).toBe('neowave.app/join');
  });

  it('SettingGroup은 이름이 있을 때만 role="group"', () => {
    const { container } = render(
      <>
        <SettingGroup aria-label="알림">
          <SettingRow label="멘션">
            <Toggle id="m" />
          </SettingRow>
        </SettingGroup>
        <SettingGroup variant="card">
          <SettingRow label="요약">
            <Toggle id="d" />
          </SettingRow>
        </SettingGroup>
      </>,
    );
    expect(screen.getByRole('group', { name: '알림' }).className).toContain('nw-setting-group--plain');
    expect(container.querySelector('.nw-setting-group--card')?.getAttribute('role')).toBeNull();
  });
});
