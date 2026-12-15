import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { TagInput } from './TagInput';

const meta: Meta<typeof TagInput> = {
  title: 'Data Input/TagInput',
  component: TagInput,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '글을 쳐서 태그를 더하고 ✕로 빼는 칸. Enter나 쉼표로 더하고, 빈 칸에서 Backspace로 마지막 태그를 뺍니다. 정해진 보기에서만 고르면 Checkbox의 chip을 씁니다.',
      cssClass: 'nw-tag-input',
      props: [
        { name: 'value', type: 'string[]', description: '태그(제어). 없으면 defaultValue로 비제어' },
        { name: 'onChange', type: '(tags: string[]) => void', description: '더하거나 뺀 뒤의 목록 전체' },
        { name: 'variant', type: "'field' | 'plain'", defaultValue: "'field'", description: 'plain: 상자 없이 글 줄에' },
        { name: 'size', type: "'sm' | 'md'", defaultValue: "'md'" },
        { name: 'delimiter', type: 'RegExp', defaultValue: '/[,\\n]/', description: '태그를 끊는 글자. 띄어쓰기도 끊으려면 /[,\\s]/' },
        { name: 'normalize', type: '(raw: string) => string', description: '넣기 전에 다듬기(앞의 # 떼기, 길이)' },
        { name: 'tagPrefix', type: 'string', description: "태그 앞에 보이는 글자 — '#'" },
        { name: 'listLabel', type: 'string', defaultValue: "'태그'" },
        { name: 'removeLabel', type: '(tag: string) => string', description: '빼기 버튼 이름' },
        { name: 'readOnly', type: 'boolean', description: '보기만' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function TagInputStory() {
    const [tags, setTags] = useState(['온보딩', '의견']);
    return (
      <div className="ex-stack" style={{ width: 'min(22rem, 90vw)' }}>
        <TagInput aria-label="태그 추가" placeholder="태그 추가" value={tags} onChange={setTags} />
        <span className="ex-caption">태그 {tags.length}개</span>
      </div>
    );
  },
};

/** 문서 제목 아래처럼 상자 없이. 띄어쓰기로도 끊고 앞에 #을 보인다 */
export const Plain: Story = {
  render: () => (
    <TagInput
      variant="plain"
      size="sm"
      tagPrefix="#"
      delimiter={/[,\s]/}
      normalize={(raw) => raw.replace(/^#+/, '').trim()}
      aria-label="태그 추가"
      placeholder="태그 추가"
      defaultValue={['회의', '디자인']}
    />
  ),
};

export const States: Story = {
  render: () => (
    <div className="ex-stack" style={{ width: 'min(22rem, 90vw)' }}>
      <TagInput size="sm" aria-label="작은 칸" placeholder="태그 추가" defaultValue={['작게']} />
      <TagInput aria-label="오류" aria-invalid placeholder="태그 추가" defaultValue={['오류']} />
      <TagInput aria-label="비활성" disabled defaultValue={['비활성']} />
      <TagInput readOnly listLabel="보기만 하는 태그" defaultValue={['보기만', '수정 안 됨']} />
    </div>
  ),
};
