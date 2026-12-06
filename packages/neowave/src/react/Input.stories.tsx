import { Icon } from './Icon';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input, Textarea } from './Input';
import { Join } from './Join';
import { Button } from './Button';
import { Kbd } from './Kbd';
import type { FieldColor } from './Input';
import type { Size } from './utils';

const COLORS: FieldColor[] = [
  'neutral',
  'primary',
  'secondary',
  'accent',
  'info',
  'success',
  'warning',
  'error',
  'ghost',
];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const meta: Meta<typeof Input> = {
  title: 'Data Input/Input',
  component: Input,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '한 줄 텍스트 입력. 아이콘을 주면 label이 테두리를 가진 껍데기가 되고 안쪽 input이 남은 폭을 채운다.',
      cssClass: 'nw-input',
      props: [
        { name: 'color', type: 'neutral | … | error | ghost', description: '검증 결과 표시에도 쓴다' },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md' },
        { name: 'leftIcon', type: 'ReactNode', description: '필드 안쪽 왼쪽' },
        { name: 'rightIcon', type: 'ReactNode', description: '필드 안쪽 오른쪽' },
        { name: 'clearable', type: 'boolean', defaultValue: 'false', description: '값이 있을 때 ✕ — 비우고 필드로 포커스' },
        { name: 'onClear', type: '() => void', description: '지운 뒤' },
        { name: 'clearLabel', type: 'string', defaultValue: "'검색어 지우기'" },
        { name: 'revealable', type: 'boolean', defaultValue: 'false', description: 'type="password"에 보기 토글(aria-pressed)' },
        { name: 'revealLabel', type: 'string', defaultValue: "'비밀번호 표시'" },
        { name: 'showCount', type: 'boolean', defaultValue: 'false', description: 'Textarea — maxLength와 함께 "n / 최대"' },
        { name: 'countWarnAt', type: 'number', defaultValue: 'maxLength의 10%', description: 'Textarea — 남은 글자가 이 이하면 경고 톤' },
        { name: 'block', type: 'boolean', defaultValue: 'false', description: '부모 너비를 꽉 채운다(기본은 20rem까지) — Textarea · Select도 같다' },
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
  args: { placeholder: '입력하세요' },
};

export const Colors: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Input placeholder="default" />
      {COLORS.map((color) => (
        <Input key={color} color={color} placeholder={color} />
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2 ex-items-start">
      {SIZES.map((size) => (
        <Input key={size} size={size} placeholder={size} />
      ))}
    </div>
  ),
};

/** 아이콘을 주면 `<label class="nw-input">`이 껍데기가 된다 */
export const WithIcons: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Input leftIcon={<Icon name="search" size="1em" />} placeholder="검색" />
      <Input leftIcon={<Icon name="mail" size="1em" />} type="email" placeholder="이메일" />
      <Input rightIcon={<Kbd size="sm">⌘K</Kbd>} placeholder="명령 실행" />
      <Input
        leftIcon={<Icon name="banknote" size="1em" />}
        rightIcon="원"
        type="number"
        placeholder="0"
      />
    </div>
  ),
};

/** 지우기·보기 — 값이 있을 때만 ✕가 나타나고, 누르면 비운 뒤 필드로 포커스가 돌아온다. 비밀번호는 눈 버튼으로 보인다 */
export const ClearAndReveal: Story = {
  name: '지우기·보기',
  parameters: { layout: 'padded' },
  render: function ClearAndRevealStory() {
    const [query, setQuery] = useState('디자인 시스템');
    return (
      <div className="ex-stack ex-gap-2">
        <Input
          type="search"
          aria-label="검색"
          leftIcon={<Icon name="search" size="1em" />}
          placeholder="검색"
          clearable
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Input type="password" aria-label="비밀번호" placeholder="비밀번호" revealable defaultValue="neowave-1234" />
        <Input size="sm" aria-label="태그 거르기" placeholder="비제어도 됩니다" clearable clearLabel="거르기 지우기" />
      </div>
    );
  },
};

/** 검증 상태는 색상으로 표현한다 */
export const Validation: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Input color="success" defaultValue="사용 가능한 아이디" />
      <Input color="warning" defaultValue="보안이 약한 비밀번호" />
      <Input color="error" defaultValue="이미 사용 중인 이메일" />
    </div>
  ),
};

export const States: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-2">
      <Input placeholder="기본" />
      <Input placeholder="비활성" disabled />
      <Input defaultValue="읽기 전용" readOnly />
    </div>
  ),
};

/** 버튼·접두사를 붙일 때는 `Join`으로 감싼다 */
export const Joined: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Join>
        <Join.Item className="ex-note" style={{ background: 'var(--nw-elevated)', border: '1px solid var(--nw-line-strong)', paddingInline: '14px' }}>
          https://
        </Join.Item>
        <Input placeholder="example.com" />
      </Join>
      <Join>
        <Input placeholder="검색어" />
        <Button color="primary">검색</Button>
      </Join>
    </div>
  ),
};

export const TextareaSizes: StoryObj<typeof Textarea> = {
  name: 'Textarea',
  parameters: { layout: 'padded' },
  render: () => (
    <div className="ex-stack ex-gap-3">
      <Textarea placeholder="기본" rows={3} />
      <Textarea color="primary" placeholder="primary" rows={3} />
      <Textarea color="error" defaultValue="내용을 입력해주세요" rows={3} />
      <Textarea placeholder="비활성" rows={2} disabled />
    </div>
  ),
};

/** 글자 수 — maxLength와 showCount. 남은 글자가 10% 이하면 경고 톤 */
/** 제목 칸 — 필드 안 오른쪽에 글자 수, 남은 글자가 적으면 경고 톤 */
export const InputCount: Story = {
  name: '글자 수',
  parameters: { layout: 'padded' },
  render: function InputCountStory() {
    const [title, setTitle] = useState('게시글 제목은 100자까지 쓸 수 있습니다');
    return (
      <div className="ex-stack ex-gap-2">
        <Input aria-label="제목" maxLength={100} showCount value={title} onChange={(event) => setTitle(event.target.value)} />
        <Input aria-label="닉네임" size="sm" maxLength={12} showCount defaultValue="네오웨이브123" placeholder="비제어 — 12자까지" />
      </div>
    );
  },
};

export const TextareaCount: StoryObj<typeof Textarea> = {
  name: 'Textarea 글자 수',
  parameters: { layout: 'padded' },
  render: function TextareaCountStory() {
    const [text, setText] = useState('남은 글자가 적어지면 숫자가 경고 톤으로 바뀝니다.');
    return (
      <div className="ex-stack ex-gap-3">
        <Textarea aria-label="의견" rows={3} maxLength={40} showCount value={text} onChange={(event) => setText(event.target.value)} />
        <Textarea aria-label="자기소개" rows={3} maxLength={5000} showCount placeholder="비제어 — 5,000자까지" />
      </div>
    );
  },
};

/** block — 부모 너비를 꽉 채운다(모바일 화면 · 좁은 칸). 기본은 20rem에서 멈춘다. */
export const Block: Story = {
  render: () => (
    <div className="ex-stack ex-w-full">
      <Input aria-label="기본 폭" placeholder="기본 — 20rem까지" />
      <Input block aria-label="꽉 채움" placeholder="block — 부모 너비" leftIcon={<Icon name="search" size={16} />} clearable />
    </div>
  ),
};
