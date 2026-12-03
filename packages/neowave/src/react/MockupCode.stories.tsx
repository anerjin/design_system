import type { Meta, StoryObj } from '@storybook/react-vite';
import { MockupCode } from './Mockup';

const meta: Meta<typeof MockupCode> = {
  title: 'Mockup/Code',
  component: MockupCode,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '터미널 출력이나 코드 조각. 줄마다 접두사와 색을 줄 수 있다.',
      cssClass: 'nw-mockup--code',
      props: [
        { name: 'lines', type: 'MockupCodeLine[]', description: 'prefix · content · className' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[{ prefix: '$', content: 'npm i @neowave/core' }]}
    />
  ),
};

/** 줄마다 색을 줄 수 있다 */
export const Terminal: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[
        { prefix: '$', content: 'npm i @neowave/core' },
        { prefix: '>', content: '의존성 해결 중…', className: 'nw-mockup__line--warning' },
        { prefix: '>', content: '패키지 1개 설치됨', className: 'nw-mockup__line--success' },
        { prefix: '$', content: 'npm run build' },
      ]}
    />
  ),
};

/** 줄 번호를 붙인다 */
export const WithLineNumbers: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[
        { prefix: '1', content: 'import { Button } from "@neowave/core";' },
        { prefix: '2', content: 'import "@neowave/core/styles";' },
        { prefix: '3', content: '' },
        { prefix: '4', content: 'export default function App() {' },
        { prefix: '5', content: '  return <Button color="primary">저장</Button>;' },
        { prefix: '6', content: '}' },
      ]}
    />
  ),
};

/** 한 줄을 강조한다 */
export const HighlightedLine: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[
        { prefix: '1', content: '/* app.css */' },
        { prefix: '2', content: '@import "@neowave/core/styles";' },
        {
          prefix: '3',
          content: '.panel { background: var(--nw-card); }',
          className: 'nw-mockup__line--highlight',
        },
        { prefix: '4', content: '' },
        { prefix: '5', content: '/* 앱 스타일 */' },
      ]}
    />
  ),
};

export const WithoutPrefix: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[
        { content: '접두사 없이 코드만 보여줄 수도 있습니다.' },
        { content: 'prefix를 생략하면 됩니다.' },
      ]}
    />
  ),
};
