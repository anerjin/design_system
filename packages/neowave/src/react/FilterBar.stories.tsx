import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { FilterBar, FilterChips, type FilterChip } from './FilterBar';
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
        { name: 'chips', type: 'ReactNode', description: '바 아래 한 줄 — 적용한 거르기(FilterChips)' },
        {
          name: 'sticky',
          type: 'boolean',
          defaultValue: 'false',
          description: '스크롤 영역 위에 붙는다. 페이지 바탕, 스크롤하면 아래 선',
        },
        {
          name: 'FilterChips',
          type: '{ items, onClearAll?, clearAllLabel?, size?, focusFallback? }',
          description: '✕ 칩 + 모두 지우기. 누른 칩이 사라지면 같은 자리 칩으로, 다 사라지면 focusFallback으로 포커스',
        },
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

const AREAS = [
  { value: '', label: '모든 지역' },
  { value: 'seoul', label: '서울' },
  { value: 'busan', label: '부산' },
];
const AREA_LABEL: Record<string, string> = { seoul: '서울', busan: '부산' };

/** `chips` + `FilterChips` — 적용한 거르기를 바 아래에. ✕로 하나씩, '모두 지우기'로 한 번에 */
export const Applied: Story = {
  render: function AppliedStory() {
    const [area, setArea] = useState('seoul');
    const [free, setFree] = useState(true);
    const [rating, setRating] = useState(true);
    const countRef = useRef<HTMLParagraphElement>(null);
    const items: FilterChip[] = [
      area && { key: 'area', label: AREA_LABEL[area], onRemove: () => setArea('') },
      free && { key: 'free', label: '무료 배송', onRemove: () => setFree(false) },
      rating && { key: 'rating', label: '4점 이상', onRemove: () => setRating(false) },
    ].filter(Boolean) as FilterChip[];
    const reset = () => {
      setArea('');
      setFree(false);
      setRating(false);
    };
    return (
      <div className="ex-stack ex-gap-3">
        <FilterBar
          search={search('상품 검색', '상품 검색')}
          chips={<FilterChips items={items} onClearAll={reset} focusFallback={() => countRef.current} />}
        >
          <Select size="sm" aria-label="지역" options={AREAS} value={area} onChange={(event) => setArea(event.target.value)} />
        </FilterBar>
        <p ref={countRef} tabIndex={-1} className="ex-caption">
          결과 {120 - items.length * 30}개
        </p>
      </div>
    );
  },
};

/** `sticky` — 긴 목록 위에 붙는다. 스크롤하기 시작하면 아래 선이 생긴다 */
export const Sticky: Story = {
  render: () => (
    <div style={{ height: 320, overflowY: 'auto', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-box)' }}>
      <div style={{ paddingInline: 16 }}>
        <FilterBar sticky search={search('주문 검색', '주문 번호 검색')}>
          <Select size="sm" aria-label="상태" options={[{ value: 'all', label: '모든 상태' }]} />
        </FilterBar>
        <ul className="ex-stack ex-gap-3" style={{ listStyle: 'none', margin: 0, padding: '8px 0 16px' }}>
          {Array.from({ length: 20 }, (_, index) => (
            <li key={index} className="ex-row" style={{ justifyContent: 'space-between' }}>
              <span>주문 #{2041 + index}</span>
              <span className="ex-caption">결제 완료</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  ),
};

/** FilterChips 혼자 — 표 위나 검색 결과 머리에. `size="sm"` */
export const ChipsOnly: Story = {
  render: function ChipsOnlyStory() {
    const [tags, setTags] = useState(['디자인', '프론트엔드', '원격 가능']);
    return (
      <FilterChips
        size="sm"
        aria-label="고른 태그"
        items={tags.map((tag) => ({ key: tag, label: tag, onRemove: () => setTags((list) => list.filter((item) => item !== tag)) }))}
        onClearAll={() => setTags([])}
      />
    );
  },
};

