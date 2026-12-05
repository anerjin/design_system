import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SettingRow } from '../src/react/SettingRow';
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
});
