import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Filter } from './Filter';

const frameworks = [
  { value: 'svelte', label: 'Svelte' },
  { value: 'vue', label: 'Vue' },
  { value: 'react', label: 'React' },
  { value: 'solid', label: 'Solid' },
];

const meta: Meta<typeof Filter> = {
  title: 'Data Input/Filter',
  component: Filter,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '하나를 고르면 나머지가 접히는 선택지. 라디오라 JS 없이도 동작한다. 접지 않고 모두 남길 수 있고(collapse false), 칩 뒤 개수(count)와 큰 칩(size md)이 있다.',
      cssClass: 'nw-filter',
      props: [
        { name: 'options', type: 'FilterOption[]', description: 'value · label' },
        { name: 'value', type: 'string', description: '제어 컴포넌트로 쓸 때' },
        { name: 'onChange', type: '(value: string) => void', description: '해제하면 빈 문자열' },
        { name: 'resetLabel', type: 'string', defaultValue: "'×'" },
        { name: 'collapse', type: 'boolean', defaultValue: 'true', description: 'false면 고른 뒤에도 모든 칩이 남는다(분류 칩 줄)' },
        { name: 'size', type: "'sm' | 'md'", defaultValue: "'sm'", description: 'md = 모바일 · 넓은 도구 막대' },
        { name: 'options[].count', type: 'number', description: '글자 뒤 흐린 개수 — "한식 12"' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 하나를 고르면 나머지가 접히고 해제 버튼만 남는다 */
export const Default: Story = {
  args: { options: frameworks },
};

export const Preselected: Story = {
  args: { options: frameworks, defaultValue: 'react', name: 'preselected' },
};

export const Controlled: Story = {
  render: function ControlledStory() {
    const [value, setValue] = useState('');

    return (
      <div className="ex-stack">
        <Filter options={frameworks} value={value} onChange={setValue} name="controlled" />
        <p className="ex-note">선택: {value || '없음'}</p>
      </div>
    );
  },
};

export const ManyOptions: Story = {
  args: {
    name: 'many',
    options: [
      { value: 'all', label: '전체' },
      { value: 'design', label: '디자인' },
      { value: 'frontend', label: '프론트엔드' },
      { value: 'backend', label: '백엔드' },
      { value: 'devops', label: 'DevOps' },
      { value: 'data', label: '데이터' },
    ],
  },
};

const CUISINES = [
  { value: 'korean', label: '한식', count: 128 },
  { value: 'chinese', label: '중식', count: 42 },
  { value: 'japanese', label: '일식', count: 57 },
  { value: 'western', label: '양식', count: 33 },
];

/** 개수 — 칩 글자 뒤에 흐린 개수. 스크린리더는 "한식 128개" */
export const Counts: Story = {
  render: () => <Filter name="story-cuisine" options={CUISINES} />,
};

/** 모두 남기기 — 고른 뒤에도 다른 칩이 그대로라 바로 옮겨 간다(분류 칩 줄) */
export const KeepAll: Story = {
  render: function KeepAllStory() {
    const [value, setValue] = useState('korean');
    return (
      <div className="ex-stack ex-gap-2">
        <Filter name="story-keep" collapse={false} options={CUISINES} value={value} onChange={setValue} />
        <p className="ex-caption">고른 것: {value || '없음'}</p>
      </div>
    );
  },
};

/** 큰 칩 — 모바일 · 넓은 도구 막대 */
export const Large: Story = {
  render: () => (
    <Filter name="story-large" size="md" collapse={false} options={CUISINES.map(({ value, label }) => ({ value, label }))} defaultValue="japanese" />
  ),
};
