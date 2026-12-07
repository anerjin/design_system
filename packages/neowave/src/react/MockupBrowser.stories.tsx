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
      description: '브라우저 창 틀. 안에 실제 화면을 넣어 스크린샷처럼 보여준다. 탭 줄 · 이동 버튼 · 창 버튼 모양(mac · windows · 없음)을 고른다.',
      cssClass: 'nw-mockup--browser',
      props: [
        { name: 'url', type: 'string', description: '주소 표시줄 내용' },
        { name: 'bordered', type: 'boolean', defaultValue: 'true' },
        { name: 'buttons', type: "'mac' | 'windows' | 'none'", defaultValue: 'mac', description: '창 버튼 — 왼쪽 점 세 개 · 오른쪽 끝 최소화 · 최대화 · 닫기 · 없음' },
        { name: 'navigation', type: 'boolean', defaultValue: 'false', description: '주소 앞 뒤로 · 앞으로 · 새로고침(장식)' },
        { name: 'tabs / activeTab', type: 'string[] · number', defaultValue: '— · 0', description: '위 탭 줄. 주면 주소는 탭 줄 아래 줄로 내려가 폭을 채운다' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    bordered: { control: 'boolean' },
    navigation: { control: 'boolean' },
    buttons: { control: 'inline-radio', options: ['mac', 'windows', 'none'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const screen = (text: string) => (
  <div className="ex-grid ex-gap-0 ex-h-64" style={{ background: 'var(--nw-elevated)', placeContent: 'center' }}>
    {text}
  </div>
);

export const Default: Story = {
  render: () => (
    <MockupBrowser url="https://neowave.example.com" className="ex-w-full ex-max-2xl">
      {screen('안녕하세요')}
    </MockupBrowser>
  ),
};

export const WithoutUrl: Story = {
  render: () => (
    <MockupBrowser className="ex-w-full ex-max-2xl">
      {screen('주소 표시줄 없음')}
    </MockupBrowser>
  ),
};

/** 뒤로 · 앞으로 · 새로고침 — 주소 앞의 이동 버튼(장식) */
export const Navigation: Story = {
  render: () => (
    <MockupBrowser url="https://neowave.example.com/docs" navigation className="ex-w-full ex-max-2xl">
      {screen('문서 화면')}
    </MockupBrowser>
  ),
};

/** 탭 줄 — 지금 탭이 아래 주소 줄과 이어지고, 주소는 줄을 채운다 */
export const Tabs: Story = {
  render: () => (
    <MockupBrowser
      url="https://neowave.example.com/pricing"
      navigation
      tabs={['NEOWAVE — 요금제', '시작하기 · 문서', '새 탭']}
      className="ex-w-full ex-max-2xl"
    >
      {screen('요금제 화면')}
    </MockupBrowser>
  ),
};

/** 창 버튼 모양 — windows는 오른쪽 끝, none은 없음 */
export const WindowButtons: Story = {
  render: () => (
    <div className="ex-stack ex-w-full ex-max-2xl">
      <MockupBrowser url="https://neowave.example.com" buttons="windows" navigation>
        <div className="ex-grid ex-gap-0 ex-h-40" style={{ background: 'var(--nw-elevated)', placeContent: 'center' }}>buttons=&quot;windows&quot;</div>
      </MockupBrowser>
      <MockupBrowser url="https://neowave.example.com" buttons="none">
        <div className="ex-grid ex-gap-0 ex-h-40" style={{ background: 'var(--nw-elevated)', placeContent: 'center' }}>buttons=&quot;none&quot;</div>
      </MockupBrowser>
    </div>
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
