import type { Meta, StoryObj } from '@storybook/react-vite';
import { Label, FloatingLabel } from './Fieldset';
import { Input } from './Input';
import { Select } from './Select';
import { Link } from './Link';
import { Textarea } from './Input';

const meta: Meta<typeof Label> = {
  title: 'Data Input/Label',
  component: Label,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '입력 필드의 이름. 값이 들어가면 떠오르는 FloatingLabel도 함께 제공한다. 선택 칸 표시(optional), 줄 끝 링크 · 값 풀이(extra), 작은 크기(size sm)가 있다.',
      cssClass: 'nw-label',
      props: [
        { name: 'required', type: 'boolean', defaultValue: 'false', description: '필수 표시(*)' },
        { name: 'optional', type: 'boolean | ReactNode', defaultValue: 'false', description: '이름 뒤 흐린 "(선택)" — 글자를 주면 그 글자' },
        { name: 'extra', type: 'ReactNode', description: '라벨 줄 끝(링크 · 글자 수 · 값 풀이), 라벨과 한 줄' },
        { name: 'size', type: "'sm' | 'md'", defaultValue: "'md'", description: 'sm = 칸이 많은 폼 · 좁은 패널' },
        { name: 'label', type: 'ReactNode', description: 'FloatingLabel에서 떠오르는 글자' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    required: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: '이메일' },
};

export const Required: Story = {
  render: () => (
    <div className="ex-stack ex-gap-1 ex-max-xs">
      <Label htmlFor="email" required>
        이메일
      </Label>
      <Input id="email" type="email" placeholder="me@example.com" />
    </div>
  ),
};

/** 입력 안쪽의 접두·접미 글자는 Input의 `leftIcon` / `rightIcon`에 넣는다 */
export const InsideInput: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3 ex-max-xs">
      <Input className="ex-w-full" leftIcon="https://" placeholder="example.com" aria-label="웹사이트" />
      <Input className="ex-w-full" rightIcon="원" type="number" placeholder="0" aria-label="금액" />
    </div>
  ),
};

/** 값이 들어가면 라벨이 위로 떠오른다 */
export const Floating: StoryObj<typeof FloatingLabel> = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-xs">
      <FloatingLabel label="이름">
        <Input placeholder="이름" />
      </FloatingLabel>

      <FloatingLabel label="이메일">
        <Input type="email" placeholder="이메일" defaultValue="me@example.com" />
      </FloatingLabel>

      <FloatingLabel label="국가">
        <Select
          placeholder="국가"
          options={[
            { value: 'kr', label: '대한민국' },
            { value: 'jp', label: '일본' },
          ]}
        />
      </FloatingLabel>
    </div>
  ),
};

/** 선택 칸 — 이름 뒤 흐린 "(선택)" */
export const Optional: Story = {
  render: () => (
    <div className="ex-stack ex-gap-1 ex-max-xs">
      <Label htmlFor="story-review" optional>
        후기
      </Label>
      <Textarea id="story-review" rows={3} placeholder="느낀 점을 자유롭게 적어 주세요" />
    </div>
  ),
};

/** 줄 끝 — 비밀번호 찾기 링크, 지금 값 풀이. 라벨과 한 줄에 놓인다 */
export const Extra: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-xs">
      <div className="ex-stack ex-gap-1">
        <Label htmlFor="story-pw" required extra={<Link href="#reset">비밀번호를 잊으셨나요?</Link>}>
          비밀번호
        </Label>
        <Input id="story-pw" type="password" />
      </div>
      <div className="ex-stack ex-gap-1">
        <Label htmlFor="story-amount" size="sm" extra="3천만 원">
          대출 금액
        </Label>
        <Input id="story-amount" size="sm" defaultValue="30,000,000" />
      </div>
    </div>
  ),
};
