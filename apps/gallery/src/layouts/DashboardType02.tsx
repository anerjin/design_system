import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chart,
  CountingNumber,
  DescriptionList,
  Icon,
  Input,
  Modal,
  Progress,
  RadialProgress,
  SectionHeading,
  Select,
  Status,
  Table,
  Toggle,
  type BadgeProps,
  type ChartProps,
  type TableColumn,
} from '@neowave/core';
import {
  commerceCampaigns,
  commerceChannels,
  commerceProducts,
  commerceReports,
  initialCommerceOrders,
  orderStatuses,
  type CommerceOrder,
  type CommercePeriod,
} from './dashboardCommerceData';
import './dashboard-commerce.css';
import { SectionMenu, stagger, useSectionNav } from './dashboardShared';
import { useTokenColors } from '../shared/tokens';
import { MetricCards } from './MetricCards';
import { formatNumber, signedPercent, won } from '../shared/format';

const SECTIONS = ['overview', 'orders', 'campaigns'] as const;

/** Order status: paid success, shipping on its way info, refunded error. */
const ORDER_BADGE: Record<CommerceOrder['status'], Pick<BadgeProps, 'color'>> = {
  paid: { color: 'success' },
  shipping: { color: 'info' },
  refunded: { color: 'error' },
};
/** Doughnut slices take each channel's category color; the previous period stays a quiet gray line. */
const CHANNEL_TOKENS = commerceChannels.map((channel) => channel.token);
const COMPARE_TOKENS = ['--nw-ink-subtle'] as const;

/** Static chart options (inline objects would update the charts on every keystroke in the order search). */
const REVENUE_OPTIONS: ChartProps['options'] = {
  interaction: { mode: 'index', intersect: false },
  plugins: {
    filler: { drawTime: 'beforeDatasetsDraw' },
    tooltip: { callbacks: { label: (context) => `${context.dataset.label}: ${context.formattedValue}만원` } },
  },
  scales: { y: { ticks: { callback: (value) => `${value}만` } } },
};
const CHANNEL_OPTIONS: ChartProps['options'] = {
  cutout: '74%',
  plugins: { tooltip: { callbacks: { label: (context) => `${context.label}: ${context.formattedValue}%` } } },
};

export function DashboardType02() {
  const id = useId();
  const nav = useSectionNav(SECTIONS);
  const channelChart = useRef<HTMLDivElement>(null);
  const channelColors = useTokenColors(channelChart, CHANNEL_TOKENS);
  const [compareColor] = useTokenColors(channelChart, COMPARE_TOKENS);
  const [period, setPeriod] = useState<CommercePeriod>('week');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [orders, setOrders] = useState(initialCommerceOrders);
  const [campaigns, setCampaigns] = useState(commerceCampaigns);
  const [selected, setSelected] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const report = commerceReports[period];
  const revenue = report.revenue.reduce((sum, value) => sum + value, 0);
  const previous = report.previous.reduce((sum, value) => sum + value, 0);
  const growth = (revenue / previous - 1) * 100;
  const growthText = signedPercent(growth);
  const goal = Math.round((revenue / report.target) * 100);
  const remaining = Math.max(0, report.target - revenue);
  const chosenOrder = orders.find((order) => order.id === selected);
  const filtered = orders.filter(
    (order) =>
      (status === 'all' || order.status === status) &&
      `${order.id} ${order.name} ${order.product}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const revenueDatasets = useMemo(
    () => [
      { label: '선택 기간', data: report.revenue, fill: true },
      {
        label: '이전 기간',
        data: report.previous,
        fill: false,
        borderColor: compareColor || undefined,
        backgroundColor: compareColor || undefined,
      },
    ],
    [report, compareColor],
  );
  const channels = useMemo(
    () =>
      commerceChannels.map((channel, index) => ({
        label: channel.name,
        value: report.channels[index],
        color: channelColors[index] || undefined,
      })),
    [report, channelColors],
  );
  const topChannel = channels.reduce((top, channel) => (channel.value > top.value ? channel : top));
  const runningCampaigns = campaigns.filter((campaign) => campaign.active).length;

  useEffect(() => {
    if (!flashId) return;
    const timer = window.setTimeout(() => setFlashId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [flashId]);

  function shipOrder() {
    if (!chosenOrder || chosenOrder.status !== 'paid') return;
    setOrders((current) =>
      current.map((order) => (order.id === selected ? { ...order, status: 'shipping' } : order)),
    );
    setFlashId(chosenOrder.id);
    setNotice(`${chosenOrder.id} 주문을 배송 중으로 변경했습니다.`);
    setDetailOpen(false);
  }
  const columns: TableColumn<CommerceOrder>[] = [
    {
      key: 'id',
      label: '주문 / 상품',
      render: (_, order) => (
        <div className="commerce-order-name">
          <Button
            variant="link"
            inline
            onClick={() => {
              setSelected(order.id);
              setDetailOpen(true);
            }}
          >
            {order.id}
          </Button>
          <span>{order.product}</span>
        </div>
      ),
    },
    { key: 'name', label: '고객' },
    {
      key: 'amount',
      label: '결제 금액',
      sortable: true,
      render: (_, order) => won(order.amount),
    },
    {
      key: 'status',
      label: '상태',
      render: (_, order) => (
        <Badge variant="soft" size="sm" {...ORDER_BADGE[order.status]}>
          {orderStatuses[order.status]}
        </Badge>
      ),
    },
  ];
  const metrics = [
    {
      id: 'revenue',
      title: '총 매출',
      value: won(revenue * 10000),
      description: `이전 기간 대비 ${growthText}`,
      icon: 'credit-card' as const,
    },
    {
      id: 'orders',
      title: '주문 수',
      value: formatNumber(report.orders),
      description: '선택 기간 접수 주문',
      icon: 'shopping-bag' as const,
    },
    {
      id: 'customers',
      title: '신규 고객',
      value: formatNumber(report.customers),
      description: '스토어를 처음 만난 고객',
      icon: 'users' as const,
    },
    {
      id: 'conversion',
      title: '구매 전환율',
      value: `${report.conversion}%`,
      description: '방문 대비 구매 비율',
      icon: 'arrow-up-right' as const,
    },
  ];

  return (
    <div className="commerce-shell">
      <aside className="commerce-sidebar" aria-label="스토어 사이드바">
        <div className="commerce-sidebar-inner">
          <div className="commerce-brand">
            <span className="commerce-brand-mark" aria-hidden="true">
              <Icon name="shopping-bag" size={19} />
            </span>
            <strong className="commerce-brand-name">
              NEOWAVE <span>COMMERCE</span>
            </strong>
          </div>
          <div className="commerce-store">
            <Icon name="package" size={18} />
            <div>
              <strong>NEOWAVE 라이프 스토어</strong>
              <small>데모 워크스페이스</small>
            </div>
          </div>
          <p className="commerce-menu-label" aria-hidden="true">
            WORKSPACE
          </p>
          <SectionMenu
            label="커머스 대시보드 메뉴"
            active={nav.active}
            onSelect={nav.go}
            items={[
              { key: 'overview', label: '오버뷰', icon: 'layout-grid' },
              { key: 'orders', label: '주문 관리', icon: 'shopping-bag' },
              { key: 'campaigns', label: '캠페인', icon: 'flag' },
            ]}
          />
          <div className="commerce-account">
            <Avatar size="xs" initials="DO" />
            <div>
              <strong>스토어 관리자</strong>
              <small>NEOWAVE COMMERCE</small>
            </div>
          </div>
        </div>
      </aside>

      <div className="commerce-content">
        <section ref={nav.refs.overview} className="commerce-section" aria-labelledby={`${id}-overview`}>
          <SectionHeading
            variant="page"
            className="commerce-heading"
            eyebrow="STORE ANALYTICS"
            title="스토어의 성장을 한눈에."
            description="매출부터 고객의 다음 구매까지, 오늘의 흐름을 확인하세요."
            titleProps={{ id: `${id}-overview`, tabIndex: -1, 'data-section-heading': true }}
            actions={
              <Select
                className="commerce-period"
                size="sm"
                aria-label="커머스 조회 기간"
                value={period}
                onChange={(event) => {
                  const next = event.target.value as CommercePeriod;
                  setPeriod(next);
                  setNotice(`${commerceReports[next].label} 기준으로 지표와 차트를 갱신했습니다.`);
                }}
                options={Object.entries(commerceReports).map(([value, item]) => ({ value, label: item.label }))}
              />
            }
          />
          <MetricCards
            label="스토어 지표"
            variant="normal"
            figurePosition="top"
            items={metrics.map((metric, index) => ({ ...metric, figureTile: index === 0 ? 'solid' : 'soft' }))}
          />
          <div className="commerce-chart-grid">
            <Card className="commerce-panel" style={stagger(4)}>
              <Card.Header>
                <Card.Title level="h3">매출 흐름</Card.Title>
                <Badge size="sm" variant="soft" color={growth >= 0 ? 'success' : 'error'}>
                  {growthText}
                </Badge>
              </Card.Header>
              <Card.Body>
                <div className="commerce-chart-summary">
                  <strong>
                    <CountingNumber value={revenue} locale="en-US" />
                    <small>만원</small>
                  </strong>
                  <span>{report.label} · 이전 기간 비교</span>
                </div>
                <Chart
                  title="기간별 매출 흐름"
                  className="commerce-chart"
                  hideTitle
                  type="area"
                  labels={report.labels}
                  datasets={revenueDatasets}
                  height={236}
                  options={REVENUE_OPTIONS}
                />
              </Card.Body>
            </Card>
            <Card className="commerce-panel" style={stagger(5)}>
              <Card.Header>
                <Card.Title level="h3">방문 채널</Card.Title>
                <Icon name="users" size={16} />
              </Card.Header>
              <Card.Body className="commerce-channel-body">
                <div className="commerce-channel">
                  <div ref={channelChart} className="commerce-channel-chart">
                    <Chart
                      title="방문 채널 비중"
                      className="commerce-chart"
                      hideTitle
                      type="doughnut"
                      data={channels}
                      height={184}
                      showLegend={false}
                      options={CHANNEL_OPTIONS}
                    />
                    <span aria-hidden="true">
                      <strong>
                        <CountingNumber value={topChannel.value} />
                        <small>%</small>
                      </strong>
                      <small>{topChannel.label}</small>
                    </span>
                  </div>
                  <ul className="commerce-channel-list">
                    {channels.map((channel, index) => (
                      <li key={channel.label}>
                        <span>
                          <i style={{ background: commerceChannels[index].color }} aria-hidden="true" />
                          {channel.label}
                        </span>
                        <strong>{channel.value}%</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card.Body>
            </Card>
          </div>
        </section>

        <section ref={nav.refs.orders} className="commerce-section" aria-labelledby={`${id}-orders`}>
          <Card className="commerce-panel" style={stagger(6)}>
            <Card.Header>
              <Card.Title level="h3" id={`${id}-orders`} tabIndex={-1} data-section-heading>
                최근 주문
              </Card.Title>
              <Badge variant="outline" size="sm">
                {orders.length}건 샘플
              </Badge>
            </Card.Header>
            <Card.Body className="commerce-table-body">
              <div className="commerce-order-tools">
                <Input
                  type="search"
                  size="sm"
                  aria-label="주문 검색"
                  placeholder="주문번호, 고객, 상품 검색"
                  leftIcon={<Icon name="search" size={15} />}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Select
                  size="sm"
                  aria-label="주문 상태 필터"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  options={[
                    { value: 'all', label: '모든 상태' },
                    ...Object.entries(orderStatuses).map(([value, label]) => ({ value, label })),
                  ]}
                />
              </div>
              <Table
                columns={columns}
                data={filtered}
                rowKey={(order) => order.id}
                rowClassName={(order) => (order.id === flashId ? 'commerce-row-flash' : '')}
                size="sm"
                hoverable
                animateSort
                aria-label="스토어 최근 주문"
                emptyText="조건에 맞는 주문이 없습니다."
              />
              <p className="commerce-table-note" aria-live="polite">
                최근 주문 {filtered.length}건 · 주문번호를 눌러 상세 내용을 확인하세요.
              </p>
            </Card.Body>
          </Card>
        </section>
      </div>

      <aside className="commerce-widgets" aria-labelledby={`${id}-widgets`}>
        <div className="commerce-widget-heading">
          <h2 id={`${id}-widgets`}>위젯</h2>
          <Icon name="layout-grid" size={16} />
        </div>
        <Card className="commerce-panel commerce-goal" style={stagger(7)}>
          <Card.Header>
            <Card.Title level="h3">매출 목표</Card.Title>
            <Icon name="flag" size={16} />
          </Card.Header>
          <Card.Body>
            <div className="commerce-goal-ring">
              <RadialProgress
                value={goal}
                size="148px"
                thickness="10px"
                color="secondary"
                aria-label="커머스 매출 목표 달성률"
              >
                <strong>
                  <CountingNumber value={goal} />
                  <small>%</small>
                </strong>
              </RadialProgress>
            </div>
            <h4>{remaining > 0 ? '목표에 한 걸음 더 가까이' : '이번 기간 목표 달성'}</h4>
            <p>
              {remaining > 0
                ? `${formatNumber(remaining)}만원을 더 달성하면 이번 기간 목표를 채울 수 있어요.`
                : '선택 기간의 매출 목표를 모두 채웠어요.'}
            </p>
            <div className="commerce-goal-total">
              <span>목표 매출</span>
              <strong>{formatNumber(report.target)}만원</strong>
            </div>
          </Card.Body>
        </Card>
        <Card className="commerce-panel" style={stagger(8)}>
          <Card.Header>
            <Card.Title level="h3">인기 상품</Card.Title>
            <span className="commerce-muted">판매 비중</span>
          </Card.Header>
          <Card.Body>
            <ol className="commerce-products">
              {commerceProducts.map((product, index) => (
                <li key={product.name}>
                  <span className="commerce-product-icon" aria-hidden="true">
                    <Icon name="package" size={18} />
                  </span>
                  <div>
                    <div>
                      <strong>{product.name}</strong>
                      <span>{product.share}%</span>
                    </div>
                    <Progress
                      value={product.share}
                      max={100}
                      size="xs"
                      color="primary"
                      aria-label={`${product.name} 판매 비중`}
                    />
                    <small>
                      {String(index + 1).padStart(2, '0')} · {product.category}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          </Card.Body>
        </Card>
        <section ref={nav.refs.campaigns} className="commerce-section" aria-labelledby={`${id}-campaigns`}>
          <Card className="commerce-panel" style={stagger(9)}>
            <Card.Header>
              <Card.Title level="h3" id={`${id}-campaigns`} tabIndex={-1} data-section-heading>
                캠페인
              </Card.Title>
              <Badge variant="soft" color={runningCampaigns > 0 ? 'success' : undefined} size="sm">
                {runningCampaigns}개 운영 중
              </Badge>
            </Card.Header>
            <Card.Body>
              <ul className="commerce-campaigns">
                {campaigns.map((campaign) => (
                  <li key={campaign.id} data-active={campaign.active}>
                    <Status
                      color="success"
                      fill={campaign.active ? undefined : 'var(--nw-ink-muted)'}
                      variant={campaign.active ? 'solid' : 'outline'}
                      aria-hidden="true"
                    />
                    <div>
                      <strong>{campaign.name}</strong>
                      <small>
                        {campaign.audience} · {campaign.active ? '운영 중' : '일시 중지'}
                      </small>
                    </div>
                    <Toggle
                      size="sm"
                      color="secondary"
                      aria-label={`${campaign.name} 운영`}
                      checked={campaign.active}
                      onChange={(event) => {
                        const active = event.target.checked;
                        setCampaigns((current) =>
                          current.map((item) => (item.id === campaign.id ? { ...item, active } : item)),
                        );
                        setNotice(`${campaign.name} 캠페인을 ${active ? '시작' : '일시 중지'}했습니다.`);
                      }}
                    />
                  </li>
                ))}
              </ul>
            </Card.Body>
          </Card>
        </section>
      </aside>

      <footer className="commerce-footer">
        <span>NEOWAVE COMMERCE · Sample workspace</span>
        <span role="status">{notice || '샘플 데이터 · 주문과 캠페인 변경은 이 화면에서만 유지됩니다.'}</span>
      </footer>

      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={chosenOrder ? `주문 ${chosenOrder.id}` : '주문 상세'}
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setDetailOpen(false)}>
              닫기
            </Button>
            {chosenOrder?.status === 'paid' && (
              <Button color="primary" onClick={shipOrder}>
                배송 처리
              </Button>
            )}
          </>
        }
      >
        {chosenOrder && (
          <DescriptionList
            layout="row"
            divided
            items={[
              { key: 'name', label: '고객', value: chosenOrder.name },
              { key: 'product', label: '상품', value: chosenOrder.product },
              { key: 'amount', label: '결제 금액', value: won(chosenOrder.amount) },
              {
                key: 'status',
                label: '주문 상태',
                value: (
                  <Badge variant="soft" size="sm" {...ORDER_BADGE[chosenOrder.status]}>
                    {orderStatuses[chosenOrder.status]}
                  </Badge>
                ),
              },
            ]}
          />
        )}
      </Modal>
    </div>
  );
}
