import { Icon } from './Icon';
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
