import type { Meta, StoryObj } from '@storybook/react-vite';
import { MockupBrowser } from './Mockup';
import { Navbar } from './Navbar';
import { Hero } from './Hero';
import { Button } from './Button';
import { Typography } from './Typography';

const meta: Meta<typeof MockupBrowser> = {
  title: 'Mockup/Browser',
  component: MockupBrowser,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '브라우저 창 틀. 안에 실제 화면을 넣어 스크린샷처럼 보여준다.',
      cssClass: 'nw-mockup--browser',
      props: [
        { name: 'url', type: 'string', description: '주소 표시줄 내용' },
        { name: 'bordered', type: 'boolean', defaultValue: 'true' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    bordered: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <MockupBrowser url="https://neowave.example.com" className="ex-w-full ex-max-2xl">
      <div className="ex-grid ex-gap-0 ex-h-64" style={{ background: 'var(--nw-elevated)', placeContent: 'center' }}>안녕하세요</div>
    </MockupBrowser>
  ),
};

export const WithoutUrl: Story = {
  render: () => (
    <MockupBrowser className="ex-w-full ex-max-2xl">
      <div className="ex-grid ex-gap-0 ex-h-64" style={{ background: 'var(--nw-elevated)', placeContent: 'center' }}>주소 표시줄 없음</div>
    </MockupBrowser>
  ),
};

/** 실제 컴포넌트를 안에 넣어 화면을 보여준다 */
export const WithContent: Story = {
  render: () => (
    <MockupBrowser url="https://neowave.example.com" className="ex-w-full ex-max-3xl">
      <Navbar
        brand={
          <>
            NEO<em>WAVE</em>
          </>
        }
        collapsible={false}
        items={[
          { id: 'home', label: '홈', href: '#', active: true },
          { id: 'docs', label: '문서', href: '#' },
        ]}
        actions={<Button size="sm" color="primary">시작하기</Button>}
      />
      <Hero style={{ background: 'var(--nw-elevated)', minHeight: '224px' }}>
        <div className="ex-max-md">
          <Typography variant="h3" gutterBottom>흰색과 검은색의 디자인 시스템</Typography>
          <Button color="primary" size="sm">둘러보기</Button>
        </div>
      </Hero>
    </MockupBrowser>
  ),
};
