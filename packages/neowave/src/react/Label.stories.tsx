import type { Meta, StoryObj } from '@storybook/react-vite';
import { Label, FloatingLabel } from './Fieldset';
import { Input } from './Input';
import { Select } from './Select';

const meta: Meta<typeof Label> = {
  title: 'Data Input/Label',
  component: Label,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '입력 필드의 이름. 값이 들어가면 떠오르는 FloatingLabel도 함께 제공한다.',
      cssClass: 'nw-label',
      props: [
        { name: 'required', type: 'boolean', defaultValue: 'false', description: '필수 표시(*)' },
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
      <Label htmlFor="email" required>이메일</Label>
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
