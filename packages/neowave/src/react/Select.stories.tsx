import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Select, Option, OptGroup } from './Select';
import type { FieldColor } from './Input';
import type { Size } from './utils';

const COLORS: FieldColor[] = ['neutral', 'primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error', 'ghost'];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const countries = [
  { value: 'kr', label: '대한민국' },
  { value: 'jp', label: '일본' },
  { value: 'us', label: '미국' },
  { value: 'de', label: '독일', disabled: true },
];

const meta: Meta<typeof Select> = {
  title: 'Data Input/Select',
  component: Select,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '네이티브 선택 기능을 유지하며 목록이 부드럽게 나타난다. options 배열이나 자식으로 작성할 수 있다. 펼침 애니메이션은 커스텀 선택창을 지원하는 브라우저에서 적용되며, 모션 감소 설정에서는 생략된다. 도구 막대에서는 글자 폭만큼(fit), 필터 칩 줄에서는 알약 모양(shape pill).',
      cssClass: 'nw-select',
      props: [
        { name: 'options', type: 'SelectOption[]', description: 'value · label · disabled' },
        { name: 'placeholder', type: 'string', description: '비활성 안내 옵션' },
        { name: 'color', type: 'neutral | … | error | ghost' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'block', type: 'boolean', defaultValue: 'false', description: '부모 폭을 다 채운다(기본은 20rem까지)' },
        { name: 'fit', type: 'boolean', defaultValue: 'false', description: '고른 글자 폭만큼 — 도구 막대의 정렬 · 범위' },
        { name: 'shape', type: 'default | pill', defaultValue: 'default', description: 'pill = 양끝이 둥근 알약(필터 칩 줄)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    color: { control: 'select', options: COLORS },
    size: { control: 'select', options: SIZES },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { placeholder: '국가를 선택하세요', options: countries },
};

export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Select placeholder="default" options={countries} />
      {COLORS.map((color) => (
        <Select key={color} color={color} placeholder={color} options={countries} />
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2 ex-items-start">
      {SIZES.map((size) => (
        <Select key={size} size={size} placeholder={size} options={countries} />
      ))}
    </div>
  ),
};

/** `options` 대신 자식으로 직접 작성할 수도 있다 */
export const WithOptGroups: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Select placeholder="도시를 선택하세요">
      <OptGroup label="한국">
        <Option value="seoul">서울</Option>
        <Option value="busan">부산</Option>
      </OptGroup>
      <OptGroup label="일본">
        <Option value="tokyo">도쿄</Option>
        <Option value="osaka">오사카</Option>
      </OptGroup>
    </Select>
  ),
};

export const States: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Select options={countries} defaultValue="kr" />
      <Select options={countries} placeholder="비활성" disabled />
      <Select options={countries} color="error" placeholder="선택이 필요합니다" />
    </div>
  ),
};

/** 도구 막대 — 개수 글자 옆에 글자 폭만큼(fit). 정렬 · 범위 고르기 */
export const Toolbar: Story = {
  parameters: { layout: 'padded' },
  render: function ToolbarStory() {
    const [sort, setSort] = useState('recent');
    return (
      <div className="ex-row ex-justify-between ex-items-center ex-max-md">
        <span className="ex-caption">수강평 128개</span>
        <Select
          size="sm"
          fit
          aria-label="수강평 정렬"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          options={[
            { value: 'recent', label: '최신순' },
            { value: 'helpful', label: '도움 많은 순' },
            { value: 'high', label: '높은 점수' },
          ]}
        />
      </div>
    );
  },
};

/** 알약 — 필터 칩 줄. 글자 폭만큼(fit)과 함께 쓴다 */
export const Pill: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-row ex-gap-2 ex-items-center" role="group" aria-label="숙소 필터">
      <Select
        size="sm"
        shape="pill"
        fit
        aria-label="정렬"
        options={[
          { value: 'rec', label: '추천순' },
          { value: 'low', label: '낮은 가격순' },
          { value: 'rating', label: '평점순' },
        ]}
      />
      <Select
        size="sm"
        shape="pill"
        fit
        aria-label="인원"
        options={[
          { value: '2', label: '성인 2' },
          { value: '3', label: '성인 3' },
          { value: '4', label: '성인 4' },
        ]}
      />
      <Select
        size="sm"
        shape="pill"
        fit
        aria-label="숙소 유형"
        placeholder="숙소 유형"
        options={[
          { value: 'hotel', label: '호텔' },
          { value: 'pension', label: '펜션' },
        ]}
      />
    </div>
  ),
};
