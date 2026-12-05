import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { FilterBar } from './FilterBar';
import { Icon } from './Icon';
import { Input } from './Input';
import { Join } from './Join';
import { Select } from './Select';

const meta: Meta<typeof FilterBar> = {
  title: 'Layout/FilterBar',
  component: FilterBar,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '목록·표 위의 검색·거르기 줄. 검색 칸은 남는 폭을 쓰고, 거르기는 제 폭으로, 동작은 오른쪽 끝에. 좁으면 검색이 한 줄을 차지한다.',
      cssClass: 'nw-filter-bar',
      props: [
        { name: 'search', type: 'ReactNode', description: '검색 칸 — 16rem부터 남는 폭을 쓴다' },
        { name: 'children', type: 'ReactNode', description: '거르기 컨트롤(Select·Join·Toggle). Select는 10rem부터' },
        { name: 'actions', type: 'ReactNode', description: '오른쪽 끝 버튼·배지' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const search = (label: string, placeholder: string) => (
  <Input type="search" size="sm" aria-label={label} placeholder={placeholder} leftIcon={<Icon name="search" size={16} />} />
);

/** 검색 + 거르기 하나 + 동작 */
export const Default: Story = {
  render: () => (
    <FilterBar
      search={search('이름 또는 이메일 검색', '이름 또는 이메일 검색')}
      actions={
        <Button size="sm" color="primary" leftIcon={<Icon name="user-round-plus" size={16} />}>
          초대
        </Button>
      }
    >
      <Select
        size="sm"
        aria-label="역할"
        options={[
          { value: 'all', label: '모든 역할' },
          { value: 'admin', label: '관리자' },
          { value: 'member', label: '멤버' },
        ]}
      />
    </FilterBar>
  ),
};

/** 거르기 여럿 — 폭이 모자라면 줄을 바꾼다 */
export const ManyFilters: Story = {
  render: () => (
    <FilterBar
      search={search('사용자, 대상, IP 검색', '사용자, 대상, IP 검색')}
      actions={
        <Button size="sm" variant="outline" leftIcon={<Icon name="download" size={15} />}>
          내보내기
        </Button>
      }
    >
      <Select size="sm" aria-label="행동" options={[{ value: 'all', label: '모든 행동' }]} />
      <Join segmented role="group" aria-label="기간">
        <Button size="sm" aria-pressed>
          7일
        </Button>
        <Button size="sm" aria-pressed={false}>
          30일
        </Button>
        <Button size="sm" aria-pressed={false}>
          전체
        </Button>
      </Join>
    </FilterBar>
  ),
};

/** 좁은 칸 — 검색이 한 줄을 차지하고 나머지가 다음 줄을 나눈다 */
export const Narrow: Story = {
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <FilterBar
        search={search('주문 검색', '주문 번호·고객 검색')}
        actions={
          <Button size="sm" color="primary">
            새 주문
          </Button>
        }
      >
        <Select size="sm" aria-label="기간" options={[{ value: 'all', label: '전체 기간' }]} />
      </FilterBar>
    </div>
  ),
};
