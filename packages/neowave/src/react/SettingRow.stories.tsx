import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Button } from './Button';
import { CopyButton } from './CopyButton';
import { Icon } from './Icon';
import { Input } from './Input';
import { Join } from './Join';
import { Range } from './Range';
import { Select } from './Select';
import { SettingGroup, SettingRow } from './SettingRow';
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
        {
          name: 'layout',
          type: "'inline' | 'stacked'",
          defaultValue: "'inline'",
          description: 'stacked는 컨트롤이 이름 아래로 내려가 폭을 채운다(슬라이더 · 나눔 버튼 · 긴 입력칸)',
        },
        { name: 'detail', type: 'ReactNode', description: '줄 아래 덧붙는 내용 — 바뀌면 높이가 열리고 닫힌다(detail={on && …})' },
        { name: 'htmlFor', type: 'string', description: '생략하면 자식 컨트롤의 id, 그것도 없으면 aria-labelledby' },
        { name: 'children', type: 'ReactNode', description: '컨트롤. 폼 컨트롤이면 이름·설명을 잇고, 버튼은 제 글이 이름(설명만)' },
        {
          name: 'SettingGroup variant',
          type: "'plain' | 'card'",
          defaultValue: "'plain'",
          description: '줄 묶음(구분선) — 놓인 카드 여백에 붙음 · 제 테두리와 안쪽 여백',
        },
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

/** 아이콘 타일, Select, 여러 요소(Badge + Toggle) — 여러 요소면 htmlFor로 이름을 잇는다. `SettingGroup variant="card"`로 묶었다 */
export const Variants: Story = {
  render: () => {
    const [twoFactor, setTwoFactor] = useState(false);
    return (
      <SettingGroup variant="card" aria-label="보안" style={{ maxWidth: 520 }}>
        <SettingRow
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
        <SettingRow icon={<Icon name="clock" size={18} />} label="자동 로그아웃" description="이 기간 동안 활동이 없으면 로그아웃합니다.">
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
        <SettingRow icon={<Icon name="bell" size={18} />} label="방해 금지" description="관리자가 끈 설정입니다.">
          <Toggle id="story-dnd" disabled />
        </SettingRow>
      </SettingGroup>
    );
  },
};

const DENSITY = [
  { value: 'compact', label: '촘촘하게' },
  { value: 'normal', label: '보통' },
  { value: 'relaxed', label: '넉넉하게' },
];

/** `layout="stacked"` — 컨트롤이 이름 아래로 내려가 폭을 채운다. 슬라이더 · 나눔 버튼 · 긴 입력칸 */
export const Stacked: Story = {
  render: () => {
    const [volume, setVolume] = useState(60);
    const [density, setDensity] = useState('normal');
    return (
      <SettingGroup variant="card" style={{ maxWidth: 380 }}>
        <SettingRow layout="stacked" icon={<Icon name="volume-2" size={18} />} label="알림 소리" description={`${volume}%`}>
          <Range id="story-volume" size="sm" min={0} max={100} value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
        </SettingRow>
        <SettingRow layout="stacked" label="목록 간격" description="한 화면에 보이는 줄 수가 달라집니다.">
          <Join segmented fill role="group">
            {DENSITY.map((item) => (
              <Button key={item.value} size="sm" aria-pressed={density === item.value} onClick={() => setDensity(item.value)}>
                {item.label}
              </Button>
            ))}
          </Join>
        </SettingRow>
        <SettingRow layout="stacked" label="자동 응답" description="휴가 중에 받은 메일에 이 글로 답합니다.">
          <Input id="story-auto-reply" size="sm" placeholder="1월 2일까지 휴가입니다." />
        </SettingRow>
      </SettingGroup>
    );
  },
};

/** `detail` — 켜면 줄 아래에 링크 · 세부 설정이 열린다(높이가 부드럽게). 아이콘이 있으면 글자 줄에 맞춰 들여 쓴다 */
export const Detail: Story = {
  render: () => {
    const [invite, setInvite] = useState(true);
    const [domain, setDomain] = useState(false);
    return (
      <SettingGroup variant="card" style={{ maxWidth: 480 }}>
        <SettingRow
          icon={<Icon name="link" size={18} />}
          label="초대 링크"
          description="링크를 가진 누구나 참여를 요청할 수 있습니다."
          detail={
            invite && (
              <div className="ex-row ex-gap-2">
                <code className="ex-caption">neowave.app/join/design</code>
                <CopyButton value="https://neowave.app/join/design" label="링크 복사" size="xs" variant="surface" />
              </div>
            )
          }
        >
          <Toggle id="story-invite" color="primary" checked={invite} onChange={(event) => setInvite(event.target.checked)} />
        </SettingRow>
        <SettingRow
          icon={<Icon name="at-sign" size={18} />}
          label="도메인 자동 가입"
          description="이 도메인 이메일로 가입하면 승인 없이 들어옵니다."
          detail={domain && <Input size="sm" aria-label="도메인" placeholder="neowave.app" />}
        >
          <Toggle id="story-domain" color="primary" checked={domain} onChange={(event) => setDomain(event.target.checked)} />
        </SettingRow>
      </SettingGroup>
    );
  },
};

/** `SettingGroup` plain — 카드 · 패널 안에서 그 여백에 붙는다(첫 줄 위 · 끝 줄 아래 여백 없음) */
export const Group: Story = {
  render: () => (
    <div style={{ maxWidth: 480, padding: 20, border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)' }}>
      <h3 id="story-setting-privacy" style={{ margin: '0 0 12px', fontSize: 'var(--nw-text-base)' }}>
        공개 범위
      </h3>
      <SettingGroup aria-labelledby="story-setting-privacy">
        <SettingRow label="프로필 공개" description="워크스페이스 밖의 사람도 이름과 사진을 볼 수 있습니다.">
          <Toggle id="story-public" color="primary" defaultChecked />
        </SettingRow>
        <SettingRow label="활동 상태 표시" description="접속해 있으면 사진 옆에 초록 점이 보입니다.">
          <Toggle id="story-status" color="primary" />
        </SettingRow>
        <SettingRow label="데이터 내보내기" description="내 활동 기록을 파일로 받습니다.">
          <Button size="sm" variant="outline">
            내보내기
          </Button>
        </SettingRow>
      </SettingGroup>
    </div>
  ),
};
