import { useState } from 'react';
import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stat } from './Stat';
import { Button } from './Button';
import { Card } from './Card';
import { RadialProgress } from './RadialProgress';

const meta: Meta<typeof Stat> = {
  title: 'Data Display/Stat',
  component: Stat,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '숫자 지표를 나란히 보여준다. 아이콘과 액션을 곁들일 수 있다.',
      cssClass: 'nw-stat',
      props: [
        { name: 'items', type: 'StatItem[]', description: 'title · value · description · figure · actions · onClick · href · label(누르는 칸)' },
        { name: 'direction', type: 'horizontal | vertical', defaultValue: 'horizontal' },
        { name: 'shadow', type: 'boolean', defaultValue: 'true' },
        {
          name: 'countUp',
          type: 'boolean',
          defaultValue: 'false',
          description: '보이면 숫자 값을 세어 올린다 (항목별 item.countUp으로 덮어쓴다)',
        },
        { name: 'bare', type: 'boolean', defaultValue: 'false', description: '테두리·바탕·그림자 없이 — 카드 안에 넣을 때' },
        {
          name: 'size',
          type: "'sm' | 'md'",
          defaultValue: "'md'",
          description: 'sm = 작은 카드 하나에 지표 하나. 값이 상자 폭을 따라 줄고(₩ 금액도 잘리지 않게) 설명은 줄을 바꾼다',
        },
        {
          name: 'items[].delta',
          type: "{ value, format?: 'percent' | 'point' | 'number', digits?, goodWhen?: 'up' | 'down', label? }",
          description: '이전 대비 변화 — 추세 아이콘·부호·좋고 나쁨 색·읽을 문장',
        },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'select', options: ['horizontal', 'vertical'] },
    shadow: { control: 'boolean' },
    countUp: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    items: [
      { id: 'v', title: '방문자', value: '31.4K', description: '지난달 대비 +12%' },
      { id: 'o', title: '주문', value: '4,200', description: '오늘 +38건' },
      { id: 'r', title: '환불', value: '1.2%', description: '지난달 대비 -0.3%' },
    ],
  },
};

/**
 * `items[].delta` — 이전 대비 변화. 부호와 추세 아이콘을 붙이고, `goodWhen`에 따라 좋으면 초록·나쁘면 빨강.
 * 스크린리더는 "지난달 대비 12.4퍼센트 증가, 개선"처럼 읽는다
 */
export const Delta: Story = {
  render: () => (
    <Stat
      items={[
        { id: 'rev', title: '매출', value: '₩128.4M', delta: { value: 12.4, label: '지난달 대비' }, description: '지난달 대비' },
        { id: 'churn', title: '이탈률', value: '3.1%', delta: { value: 0.4, format: 'point', goodWhen: 'down', label: '지난달 대비' }, description: '지난달 대비' },
        { id: 'csat', title: '만족도', value: '4.8', delta: { value: 0, format: 'number', digits: 1 }, description: '변동 없음' },
      ]}
    />
  ),
};

/** `bare` — 이미 카드 안에 있을 때. 테두리·바탕·그림자와 바깥 여백이 없고 구분선만 남는다 */
export const Bare: Story = {
  render: () => (
    <div style={{ padding: 20, border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)', background: 'var(--nw-card)' }}>
      <p className="ex-caption" style={{ margin: '0 0 12px' }}>이번 분기</p>
      <Stat
        bare
        countUp
        items={[
          { id: 'users', title: '활성 사용자', value: '128,450', delta: { value: 9.4 } },
          { id: 'req', title: '처리 요청', value: '15.2M', delta: { value: 12.8 } },
          { id: 'p95', title: '응답 시간 p95', value: '182ms', delta: { value: -6, format: 'number', goodWhen: 'down' } },
        ]}
      />
    </div>
  ),
};

export const Vertical: Story = {
  args: {
    direction: 'vertical',
    items: [
      { id: 'a', title: '다운로드', value: '31K' },
      { id: 'b', title: '신규 사용자', value: '4,200' },
      { id: 'c', title: '신규 등록', value: '1,200' },
    ],
  },
};

export const WithFigure: Story = {
  render: () => (
    <Stat
      items={[
        {
          id: 'likes',
          figure: <Icon name="heart" size="1em" className="ex-text-3xl" style={{ color: 'var(--nw-tone-1)' }} />,
          title: '좋아요',
          value: '25.6K',
          description: '지난주 대비 +21%',
        },
        {
          id: 'views',
          figure: <Icon name="eye" size="1em" className="ex-text-3xl" style={{ color: 'var(--nw-accent-strong)' }} />,
          title: '조회수',
          value: '2.6M',
          description: '지난주 대비 +8%',
        },
        {
          id: 'tasks',
          figure: <RadialProgress value={86} size="3rem" color="accent" />,
          title: '완료율',
          value: '86%',
          description: '31개 중 27개',
        },
      ]}
    />
  ),
};

/**
 * KPI 카드 — `figurePosition="top"`은 아이콘을 제목 위에, 항목의 `figureTile`은 아이콘을 둥근 네모 가운데에 담는다.
 * `solid`는 대표 지표 하나에, 나머지는 `soft`. 카드마다 따로 꾸미지 말고 이 옵션을 쓴다.
 */
export const IconTiles: Story = {
  render: () => (
    <Stat
      figurePosition="top"
      countUp
      items={[
        { id: 'sales', figure: <Icon name="credit-card" size={20} />, figureTile: 'solid', title: '총 매출', value: '₩7,850,000', description: '이전 기간 대비 +16.5%' },
        { id: 'orders', figure: <Icon name="shopping-bag" size={20} />, figureTile: 'soft', title: '주문 수', value: '428', description: '선택 기간 접수 주문' },
        { id: 'users', figure: <Icon name="users" size={20} />, figureTile: 'soft', title: '신규 고객', value: '96', description: '스토어를 처음 만난 고객' },
      ]}
    />
  ),
};

export const WithActions: Story = {
  render: () => (
    <Stat
      items={[
        {
          id: 'download',
          title: '이번 달 사용량',
          value: '86GB',
          description: '한도 100GB',
          actions: (
            <Button size="sm" color="primary">
              요금제 변경
            </Button>
          ),
        },
        {
          id: 'invite',
          title: '남은 초대권',
          value: '3장',
          actions: (
            <div className="ex-row ex-gap-2 ex-nowrap ex-items-stretch">
              <Button size="sm" variant="outline">
                보기
              </Button>
              <Button size="sm" color="primary">
                초대
              </Button>
            </div>
          ),
        },
      ]}
    />
  ),
};

/** 칸 전체를 누르기 — 항목에 `onClick`(버튼)이나 `href`(링크). 팔로워 수 → 팔로워 목록처럼 넘어갈 때. */
export const Pressable: Story = {
  render: function Render() {
    const [opened, setOpened] = useState('아직 누르지 않았어요');
    return (
      <div className="ex-stack">
        <Stat
          bare
          items={[
            { id: 'posts', title: '게시물', value: '248' },
            { id: 'followers', title: '팔로워', value: '12,480', label: '팔로워 12,480명 보기', onClick: () => setOpened('팔로워 목록을 열었어요') },
            { id: 'following', title: '팔로잉', value: '312', label: '팔로잉 312명 보기', onClick: () => setOpened('팔로잉 목록을 열었어요') },
          ]}
        />
        <Stat
          items={[
            { id: 'sales', title: '이번 달 매출', value: '₩128M', delta: { value: 12.4 }, description: '지난달 대비', href: '#report' },
            { id: 'orders', title: '주문', value: '4,200', description: '오늘 +38', href: '#orders' },
          ]}
        />
        <p className="ex-caption" aria-live="polite">{opened}</p>
      </div>
    );
  },
};

export const SingleValue: Story = {
  args: {
    items: [{ id: 'only', title: '총 매출', value: '₩128,400,000' }],
  },
};

const PERIODS = {
  week: [
    { id: 'revenue', title: '총 매출', value: '₩28,400,000', description: '이번 주 합계' },
    { id: 'orders', title: '주문', value: '148건', description: '하루 평균 21건' },
    { id: 'conversion', title: '전환율', value: '3.2%', description: '지난주 대비 +0.4%p' },
    { id: 'done', title: '처리', value: '31개 중 27개', description: '숫자가 둘이면 세지 않는다' },
  ],
  month: [
    { id: 'revenue', title: '총 매출', value: '₩128,400,000', description: '이번 달 합계' },
    { id: 'orders', title: '주문', value: '624건', description: '하루 평균 20건' },
    { id: 'conversion', title: '전환율', value: '2.8%', description: '지난달 대비 -0.4%p' },
    { id: 'done', title: '처리', value: '120개 중 113개', description: '숫자가 둘이면 세지 않는다' },
  ],
};

/**
 * `countUp` — 값이 화면에 보이면 0부터 세어 올라가고, 값이 바뀌면 지금 값에서 새 값까지 센다.
 * 다 센 모습은 원래 표기와 같고, 셀 수 없는 값("31개 중 27개")은 그대로 둔다. 화면 낭독기는 최종값만 읽는다.
 * reduced motion에서는 바로 최종값.
 */
export const CountUp: Story = {
  render: function CountUpStory() {
    const [period, setPeriod] = useState<keyof typeof PERIODS>('week');
    return (
      <div className="ex-stack ex-gap-4">
        <div className="ex-row ex-gap-2">
          <Button size="sm" variant={period === 'week' ? 'solid' : 'outline'} onClick={() => setPeriod('week')}>
            이번 주
          </Button>
          <Button size="sm" variant={period === 'month' ? 'solid' : 'outline'} onClick={() => setPeriod('month')}>
            이번 달
          </Button>
        </div>
        <Stat countUp items={PERIODS[period]} />
      </div>
    );
  },
};

/** 작은 카드 — 값이 카드 폭을 따라 줄어 긴 금액도 잘리지 않는다(카드 폭을 바꿔 보세요) */
export const SmallCards: Story = {
  render: () => (
    <div className="ex-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', maxWidth: 720 }}>
      {[
        { id: 'revenue', title: '총 매출', value: '₩12,480,000', description: '이전 기간 대비 +8.2%' },
        { id: 'orders', title: '주문 수', value: '1,284', description: '선택 기간 접수 주문' },
        { id: 'conversion', title: '구매 전환율', value: '3.4%', description: '방문 대비 결제를 마친 비율' },
      ].map((item) => (
        <Card key={item.id} variant="border" size="sm">
          <Card.Body>
            <Stat bare size="sm" items={[{ ...item, figure: <Icon name="chart-column" size={17} /> }]} />
          </Card.Body>
        </Card>
      ))}
    </div>
  ),
};
