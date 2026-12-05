import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Icon } from './Icon';
import { Select } from './Select';
import { SettingRow } from './SettingRow';
import { Toggle } from './Toggle';

const meta: Meta<typeof SettingRow> = {
  title: 'Data Input/SettingRow',
  component: SettingRow,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '설정 한 줄: (아이콘) 이름 + 설명 | 컨트롤. 이름이 컨트롤의 label이 되어 눌러도 바뀌고, 설명은 aria-describedby로 함께 읽힌다. 좁으면 컨트롤이 다음 줄로 내려간다.',
      cssClass: 'nw-setting-row',
      props: [
        { name: 'label', type: 'ReactNode', description: '설정 이름 — 컨트롤의 label' },
        { name: 'description', type: 'ReactNode', description: '이름 아래 설명 — 컨트롤의 aria-describedby' },
        { name: 'icon', type: 'ReactNode', description: '앞쪽 타일 아이콘(장식)' },
        { name: 'htmlFor', type: 'string', description: '생략하면 자식 컨트롤의 id, 그것도 없으면 aria-labelledby' },
        { name: 'children', type: 'ReactNode', description: '컨트롤. 폼 컨트롤이면 이름·설명을 잇고, 버튼은 제 글이 이름(설명만)' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 알림 설정 — 이름을 눌러도 Toggle이 바뀐다 */
export const Default: Story = {
  render: () => {
    const [on, setOn] = useState({ mention: true, digest: false, product: true });
    const rows = [
      { key: 'mention', label: '멘션·답글', description: '누군가 나를 부르거나 답글을 달 때' },
      { key: 'digest', label: '주간 요약', description: '월요일 아침에 지난주 활동을 정리해 보냅니다' },
      { key: 'product', label: '제품 소식', description: '새로운 기능과 개선 안내' },
    ] as const;
    return (
      <div className="ex-stack" style={{ maxWidth: 440, gap: 16 }}>
        {rows.map((row) => (
          <SettingRow key={row.key} label={row.label} description={row.description}>
            <Toggle
              id={`story-setting-${row.key}`}
              size="sm"
              color="primary"
              checked={on[row.key]}
              onChange={(event) => setOn({ ...on, [row.key]: event.target.checked })}
            />
          </SettingRow>
        ))}
      </div>
    );
  },
};

/** 아이콘 타일, Select, 여러 요소(Badge + Toggle) — 여러 요소면 htmlFor로 이름을 잇는다 */
export const Variants: Story = {
  render: () => {
    const [twoFactor, setTwoFactor] = useState(false);
    return (
      <div
        className="ex-stack"
        style={{ maxWidth: 520, gap: 0, border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)' }}
      >
        <SettingRow
          style={{ padding: '14px 18px' }}
          icon={<Icon name="lock" size={18} />}
          label="2단계 인증"
          description="로그인할 때 인증 앱의 코드를 한 번 더 확인합니다."
          htmlFor="story-two-factor"
        >
          <Badge size="sm" variant="soft" color={twoFactor ? 'success' : 'warning'}>
            {twoFactor ? '켜짐' : '꺼짐'}
          </Badge>
          <Toggle id="story-two-factor" checked={twoFactor} onChange={(event) => setTwoFactor(event.target.checked)} />
        </SettingRow>
        <SettingRow
          style={{ padding: '14px 18px', borderTop: '1px solid var(--nw-line)' }}
          icon={<Icon name="clock" size={18} />}
          label="자동 로그아웃"
          description="이 기간 동안 활동이 없으면 로그아웃합니다."
        >
          <Select
            id="story-timeout"
            size="sm"
            defaultValue="7d"
            options={[
              { value: '1d', label: '1일' },
              { value: '7d', label: '7일' },
              { value: 'never', label: '안 함' },
            ]}
          />
        </SettingRow>
        <SettingRow
          style={{ padding: '14px 18px', borderTop: '1px solid var(--nw-line)' }}
          icon={<Icon name="bell" size={18} />}
          label="방해 금지"
          description="관리자가 끈 설정입니다."
        >
          <Toggle id="story-dnd" disabled />
        </SettingRow>
      </div>
    );
  },
};
