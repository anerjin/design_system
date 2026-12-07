import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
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
      description:
        '한 줄에 여러 칸을 배치하는 목록. 남는 폭은 지정한 칸이 차지한다. 이름 아래 흐린 한 줄(description), 지금 보고 있는 행(selected), 좁은 패널용 작은 크기(size sm)가 있다.',
      cssClass: 'nw-list',
      props: [
        { name: 'items', type: 'ListItem[]', description: 'leading · content · wrapped · trailing' },
        { name: 'items[].onClick / href', type: 'handler / string', description: '행 전체를 버튼 · 링크로. 행 안에 다른 컨트롤이 있으면 쓰지 않는다' },
        { name: 'items[].chevron', type: 'boolean', description: '오른쪽 끝 꺾쇠(다음 화면으로)' },
        { name: 'items[].tone', type: "'default' | 'error'", description: '위험한 동작의 행(로그아웃 · 삭제)' },
        { name: 'items[].description', type: 'ReactNode', description: '이름 아래 흐린 한 줄(넘치면 말줄임). 주면 본문이 이름 줄이 된다' },
        { name: 'items[].selected', type: 'boolean', description: '지금 보고 있는 행 — 선택색 바탕, aria-current' },
        { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'sm: 낮은 줄 · 작은 글자(사이드바 · 팝오버)' },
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
          leading: (
            <span
              style={{
                fontSize: 'var(--nw-text-4xl)',
                lineHeight: 'var(--nw-text-4xl-leading)',
                fontWeight: 100,
                opacity: 0.3,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              01
            </span>
          ),
          content: (
            <>
              <div className="ex-strong">배포 실패</div>
              <div className="ex-caption" style={{ textTransform: 'uppercase' }}>
                3분 전
              </div>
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
          {
            id: 'closed',
            leading: <Icon name="wallet" size={20} />,
            content: '해지한 계좌',
            trailing: (
              <Badge size="sm" variant="soft">
                해지
              </Badge>
            ),
            chevron: true,
            disabled: true,
            onClick: () => undefined,
          },
        ]}
      />
      <List
        variant="plain"
        title="설정"
        items={[
          {
            id: 'notice',
            leading: <Icon name="bell" size={20} />,
            content: '입출금 알림',
            trailing: <Toggle aria-label="입출금 알림" defaultChecked size="sm" />,
          },
          { id: 'security', leading: <Icon name="shield-check" size={20} />, content: '보안 · 인증', chevron: true, href: '#security' },
          { id: 'logout', leading: <Icon name="log-out" size={20} />, content: '로그아웃', tone: 'error', onClick: () => undefined },
        ]}
      />
    </div>
  ),
};

/** 이름 + 설명 줄 — 계좌 · 대화 · 설정처럼 이름 아래 흐린 한 줄. 넘치면 말줄임 */
export const Descriptions: Story = {
  render: () => (
    <div className="ex-max-sm">
      <List
        title="내 계좌"
        items={[
          {
            id: 'main',
            leading: <Avatar size="sm" initials="입" />,
            content: '입출금 통장',
            description: '국민 123-45-678901',
            trailing: <strong>1,284,500원</strong>,
            onClick: () => {},
            chevron: true,
          },
          {
            id: 'save',
            leading: <Avatar size="sm" initials="적" />,
            content: '여행 적금',
            description: '매달 25일 300,000원 자동 이체 · 만기 2027년 6월',
            trailing: <strong>2,700,000원</strong>,
            onClick: () => {},
            chevron: true,
          },
        ]}
      />
    </div>
  ),
};

/** 지금 보고 있는 행 — 목록-상세 · 설정 메뉴. 누르면 그 행이 선택된다 */
export const Selected: Story = {
  render: function SelectedStory() {
    const [current, setCurrent] = useState('profile');
    const menu = [
      { id: 'profile', icon: 'user-round', label: '프로필', hint: '이름 · 사진 · 소개' },
      { id: 'alerts', icon: 'bell', label: '알림', hint: '푸시 · 메일 · 방해 금지' },
      { id: 'security', icon: 'lock', label: '보안', hint: '비밀번호 · 2단계 인증' },
    ] as const;
    return (
      <div className="ex-max-xs">
        <List
          items={menu.map((entry) => ({
            id: entry.id,
            leading: <Icon name={entry.icon} size={18} />,
            content: entry.label,
            description: entry.hint,
            selected: current === entry.id,
            onClick: () => setCurrent(entry.id),
          }))}
        />
      </div>
    );
  },
};

/** 작게 — 사이드바 · 팝오버 · 좁은 패널 */
export const Compact: Story = {
  render: () => (
    <div style={{ width: 240 }}>
      <List
        size="sm"
        title="최근 파일"
        items={[
          { id: 'a', leading: <Icon name="file" size={14} />, content: '분기 보고서.pdf', trailing: <span className="ex-caption">2분 전</span> },
          { id: 'b', leading: <Icon name="file" size={14} />, content: '디자인 토큰 정리.md', trailing: <span className="ex-caption">어제</span> },
          {
            id: 'c',
            leading: <Icon name="file" size={14} />,
            content: '배포 체크리스트',
            trailing: <span className="ex-caption">3일 전</span>,
            selected: true,
          },
        ]}
      />
    </div>
  ),
};
