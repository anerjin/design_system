import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { List } from './List';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Badge } from './Badge';
import { Toggle } from './Toggle';

const meta: Meta<typeof List> = {
  title: 'Data Display/List',
  component: List,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '한 줄에 여러 칸을 배치하는 목록. 남는 폭은 지정한 칸이 차지한다.',
      cssClass: 'nw-list',
      props: [
        { name: 'items', type: 'ListItem[]', description: 'leading · content · wrapped · trailing' },
        { name: 'items[].onClick / href', type: 'handler / string', description: '행 전체를 버튼 · 링크로. 행 안에 다른 컨트롤이 있으면 쓰지 않는다' },
        { name: 'items[].chevron', type: 'boolean', description: '오른쪽 끝 꺾쇠(다음 화면으로)' },
        { name: 'items[].tone', type: "'default' | 'error'", description: '위험한 동작의 행(로그아웃 · 삭제)' },
        { name: 'title', type: 'ReactNode', description: '목록 위 제목' },
        { name: 'variant', type: "'card' | 'plain'", default: "'card'", description: 'plain: 상자 없이 폭 그대로(모바일 화면 구역)' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <List
      className="ex-w-full ex-max-sm"
      title="최근 재생"
      items={[
        {
          id: '1',
          leading: <Avatar initials="DL" color="primary" size="xs" shape="squircle" />,
          content: (
            <>
              <div className="ex-strong">Dio Lupa</div>
              <div className="ex-caption">Remaining Reason</div>
            </>
          ),
          trailing: (
            <Button variant="ghost" shape="circle" size="sm" aria-label="재생">
              <Icon name="play" size="1em" />
            </Button>
          ),
        },
        {
          id: '2',
          leading: <Avatar initials="EW" color="accent" size="xs" shape="squircle" />,
          content: (
            <>
              <div className="ex-strong">Ellie Beilish</div>
              <div className="ex-caption">Bears of a fever</div>
            </>
          ),
          trailing: (
            <Button variant="ghost" shape="circle" size="sm" aria-label="재생">
              <Icon name="play" size="1em" />
            </Button>
          ),
        },
      ]}
    />
  ),
};

/** `wrapped`는 다음 줄로 넘어간다 */
export const WithWrappedContent: Story = {
  render: () => (
    <List
      className="ex-w-full ex-max-sm"
      items={[
        {
          id: '1',
          leading: <span style={{ fontSize: 'var(--nw-text-4xl)', lineHeight: 'var(--nw-text-4xl-leading)', fontWeight: 100, opacity: 0.3, fontVariantNumeric: 'tabular-nums' }}>01</span>,
          content: (
            <>
              <div className="ex-strong">배포 실패</div>
              <div className="ex-caption" style={{ textTransform: 'uppercase' }}>3분 전</div>
            </>
          ),
          wrapped: '빌드 단계에서 타입 오류가 발생했습니다. 로그를 확인하세요.',
          trailing: (
            <Button variant="ghost" shape="circle" size="sm" aria-label="자세히">
              <Icon name="chevron-right" size="1em" />
            </Button>
          ),
        },
      ]}
    />
  ),
};

export const WithBadges: Story = {
  render: () => (
    <List
      className="ex-w-full ex-max-sm"
      title="팀 멤버"
      items={[
        {
          id: '1',
          leading: <Avatar initials="서준" color="primary" size="xs" />,
          content: <div className="ex-strong">김서준</div>,
          trailing: (
            <Badge color="success" variant="soft" size="sm">
              활성
            </Badge>
          ),
        },
        {
          id: '2',
          leading: <Avatar initials="하윤" color="secondary" size="xs" />,
          content: <div className="ex-strong">이하윤</div>,
          trailing: (
            <Badge color="warning" variant="soft" size="sm">
              초대됨
            </Badge>
          ),
        },
      ]}
    />
  ),
};

/** `items` 대신 직접 `li`를 작성할 수도 있다. `nw-list__row` · `nw-list__grow` 클래스를 붙인다 */
export const CustomChildren: Story = {
  render: () => (
    <List className="ex-w-full ex-max-sm">
      <li className="nw-list__title">직접 작성</li>
      <li className="nw-list__row">
        <Icon name="folder" size="1em" className="ex-text-2xl" style={{ color: 'var(--nw-accent-strong)' }} />
        <div className="nw-list__grow">문서</div>
        <span className="ex-caption">12개</span>
      </li>
      <li className="nw-list__row">
        <Icon name="image" size="1em" className="ex-text-2xl" style={{ color: 'var(--nw-accent-strong)' }} />
        <div className="nw-list__grow">사진</div>
        <span className="ex-caption">340개</span>
      </li>
    </List>
  ),
};

/** 행 전체를 누르는 목록 — 모바일 설정 · 계좌 목록. 컨트롤이 있는 행(알림 받기)은 onClick 없이. */
export const Pressable: Story = {
  render: () => (
    <div className="ex-stack ex-w-full ex-max-sm">
      <List
        title="내 계좌"
        items={[
          {
            id: 'daily',
            leading: <Icon name="landmark" size={20} />,
            content: (
              <>
                <span style={{ display: 'block' }}>생활비 통장</span>
                <span className="ex-caption">110-482-337120</span>
              </>
            ),
            trailing: <strong>1,240,500원</strong>,
            chevron: true,
            onClick: () => undefined,
          },
          {
            id: 'saving',
            leading: <Icon name="piggy-bank" size={20} />,
            content: (
              <>
                <span style={{ display: 'block' }}>비상금</span>
                <span className="ex-caption">자유 적금</span>
              </>
            ),
            trailing: <strong>5,800,000원</strong>,
            chevron: true,
            onClick: () => undefined,
          },
          { id: 'closed', leading: <Icon name="wallet" size={20} />, content: '해지한 계좌', trailing: <Badge size="sm" variant="soft">해지</Badge>, chevron: true, disabled: true, onClick: () => undefined },
        ]}
      />
      <List
        variant="plain"
        title="설정"
        items={[
          { id: 'notice', leading: <Icon name="bell" size={20} />, content: '입출금 알림', trailing: <Toggle aria-label="입출금 알림" defaultChecked size="sm" /> },
          { id: 'security', leading: <Icon name="shield-check" size={20} />, content: '보안 · 인증', chevron: true, href: '#security' },
          { id: 'logout', leading: <Icon name="log-out" size={20} />, content: '로그아웃', tone: 'error', onClick: () => undefined },
        ]}
      />
    </div>
  ),
};
