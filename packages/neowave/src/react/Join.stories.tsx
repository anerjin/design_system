import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Join } from './Join';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';

const meta: Meta<typeof Join> = {
  title: 'Layout/Join',
  component: Join,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '여러 요소를 붙여 한 덩어리로 보이게 한다. 직접 자식은 모두 이어 붙고, 바깥 모서리만 둥글다.',
      cssClass: 'nw-join',
      props: [
        { name: 'direction', type: 'horizontal | vertical', defaultValue: 'horizontal' },
        { name: 'segmented', type: 'boolean', defaultValue: 'false', description: '하나를 고르는 토글 그룹 모양' },
        { name: 'fill', type: 'boolean', defaultValue: 'false', description: '부모 폭을 채우고 같은 폭으로 나눔. 버튼 좌우 여백은 4px로 줄어 좁은 칸에도 글이 들어간다' },
        { name: 'children', type: 'ReactNode', description: '이어 붙일 요소. 임의 내용은 Join.Item으로 감싼다' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'select', options: ['horizontal', 'vertical'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 직접 자식의 안쪽 모서리는 각지고, 바깥 모서리만 둥글게 남는다 */
export const Default: Story = {
  render: () => (
    <Join>
      <Button>이전</Button>
      <Button>1</Button>
      <Button color="primary">
        2
      </Button>
      <Button>3</Button>
      <Button>다음</Button>
    </Join>
  ),
};

export const Vertical: Story = {
  render: () => (
    <Join direction="vertical">
      <Button>위</Button>
      <Button>가운데</Button>
      <Button>아래</Button>
    </Join>
  ),
};

/** 검색창처럼 입력과 버튼을 붙이는 것이 가장 흔한 쓰임이다 */
export const SearchBar: Story = {
  render: () => (
    <Join>
      <Input placeholder="검색어" />
      <Button color="primary">
        검색
      </Button>
    </Join>
  ),
};

export const MixedControls: Story = {
  render: () => (
    <Join>
      <Select
       
        options={[
          { value: 'all', label: '전체' },
          { value: 'name', label: '이름' },
        ]}
      />
      <Input placeholder="검색어" />
      <Button color="primary" shape="square" aria-label="검색">
        <Icon name="search" size="1em" />
      </Button>
    </Join>
  ),
};

/** `Join.Item`으로 임의 요소를 감쌀 수 있다 */
export const WithJoinItem: Story = {
  render: () => (
    <Join>
      <Join.Item style={{ border: '1px solid var(--nw-line-strong)', background: 'var(--nw-elevated)', paddingInline: 14, fontSize: 'var(--nw-text-sm)', color: 'var(--nw-ink-muted)' }}>https://</Join.Item>
      <Input placeholder="example.com" />
    </Join>
  ),
};

/**
 * 세그먼트 컨트롤 — `segmented`. 하나를 고르는 토글 그룹(기간·보기·정렬)의 표준 모양이다.
 * 바깥은 입력란과 같은 테두리, 안쪽 칸은 둥글게 들어가고 hover도 같은 모양, 선택은 미끄러지는 하이라이트.
 * `fill`은 부모 폭을 채우고 칸을 같은 폭으로 나눈다. 높이는 같은 size의 Select와 같다.
 */
export const Segmented: Story = {
  render: function SegmentedStory() {
    const periods = ['7일', '30일', '90일', '12개월'];
    const [period, setPeriod] = useState('30일');
    const [align, setAlign] = useState('왼쪽');
    const [view, setView] = useState('보드');
    return (
      <div className="ex-stack ex-gap-4" style={{ maxWidth: 360 }}>
        <Join segmented aria-label="기간">
          {periods.map((p) => (
            <Button key={p} size="sm" aria-pressed={period === p} onClick={() => setPeriod(p)}>
              {p}
            </Button>
          ))}
        </Join>
        <div className="ex-row ex-gap-2">
          <Select size="sm" aria-label="줄 간격" defaultValue="1.8" options={[{ value: '1.8', label: '기본 · 1.8' }]} />
        </div>
        <Join segmented fill aria-label="텍스트 정렬">
          {['왼쪽', '가운데', '오른쪽'].map((label) => (
            <Button key={label} size="sm" aria-pressed={align === label} onClick={() => setAlign(label)}>
              {label}
            </Button>
          ))}
        </Join>
        <Join segmented aria-label="보기">
          {[
            { label: '보드', icon: 'layout-grid' as const },
            { label: '목록', icon: 'list' as const },
          ].map((item) => (
            <Button key={item.label} aria-pressed={view === item.label} onClick={() => setView(item.label)}>
              <Icon name={item.icon} size={16} />
              {item.label}
            </Button>
          ))}
        </Join>
      </div>
    );
  },
};

/** 토글 그룹 — 선택된 자식(`aria-pressed`·`aria-selected`·체크된 radio)의 뒤로 하이라이트가 미끄러진다 */
export const ToggleGroup: Story = {
  render: function ToggleGroupStory() {
    const views = [
      { id: 'day', label: '일' },
      { id: 'week', label: '주' },
      { id: 'month', label: '월' },
      { id: 'year', label: '연' },
    ];
    const [view, setView] = useState('week');
    const [sort, setSort] = useState('최신순');
    return (
      <div className="ex-stack ex-gap-4">
        <Join segmented aria-label="보기 단위">
          {views.map((v) => (
            <Button key={v.id} aria-pressed={view === v.id} onClick={() => setView(v.id)}>
              {v.label}
            </Button>
          ))}
        </Join>
        <Join direction="vertical" aria-label="정렬">
          {['최신순', '인기순', '이름순'].map((label) => (
            <Button key={label} variant="ghost" aria-pressed={sort === label} onClick={() => setSort(label)}>
              {label}
            </Button>
          ))}
        </Join>
      </div>
    );
  },
};
