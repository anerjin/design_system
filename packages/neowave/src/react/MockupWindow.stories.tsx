import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MockupWindow } from './Mockup';
import { Menu } from './Menu';
import { Table } from './Table';
import type { TableColumn } from './Table';

const meta: Meta<typeof MockupWindow> = {
  title: 'Mockup/Window',
  component: MockupWindow,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '데스크톱 창 틀. 주소 표시줄이 없는 앱 화면에 쓴다. 창 이름과 창 버튼 모양(mac · windows · 없음)을 고른다.',
      cssClass: 'nw-mockup--window',
      props: [
        { name: 'bordered', type: 'boolean', defaultValue: 'true' },
        { name: 'title', type: 'ReactNode', description: '창 이름 — mac은 가운데, windows는 왼쪽' },
        { name: 'buttons', type: "'mac' | 'windows' | 'none'", defaultValue: 'mac', description: '창 버튼 — 왼쪽 점 세 개 · 오른쪽 끝 최소화 · 최대화 · 닫기 · 없음' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    bordered: { control: 'boolean' },
    buttons: { control: 'inline-radio', options: ['mac', 'windows', 'none'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <MockupWindow className="ex-max-2xl">
      <div className="ex-center ex-h-64" style={{ background: 'var(--nw-elevated)' }}>창 안의 내용</div>
    </MockupWindow>
  ),
};

export const Borderless: Story = {
  render: () => (
    <MockupWindow bordered={false} className="ex-max-2xl" style={{ background: 'var(--nw-elevated)' }}>
      <div className="ex-center ex-h-64">테두리 없음</div>
    </MockupWindow>
  ),
};

/** 창 이름 — mac 창은 가운데에 */
export const Title: Story = {
  render: () => (
    <MockupWindow title="메모 — 회의록.md" className="ex-max-2xl">
      <div className="ex-center ex-h-40" style={{ background: 'var(--nw-elevated)' }}>문서 내용</div>
    </MockupWindow>
  ),
};

/** windows 창 — 이름은 왼쪽, 최소화 · 최대화 · 닫기는 오른쪽 끝. none은 버튼 없이 */
export const WindowButtons: Story = {
  render: () => (
    <div className="ex-stack ex-max-2xl">
      <MockupWindow title="NEOWAVE 설정" buttons="windows">
        <div className="ex-center ex-h-40" style={{ background: 'var(--nw-elevated)' }}>buttons=&quot;windows&quot;</div>
      </MockupWindow>
      <MockupWindow title="버튼 없는 창" buttons="none">
        <div className="ex-center ex-h-40" style={{ background: 'var(--nw-elevated)' }}>buttons=&quot;none&quot;</div>
      </MockupWindow>
    </div>
  ),
};

/** 데스크톱 앱 화면을 표현한다 */
export const AppLayout: Story = {
  render: () => (
    <MockupWindow title="파일" className="ex-max-3xl">
      <div className="ex-row ex-nowrap ex-items-stretch ex-gap-0" style={{ height: '18rem' }}>
        <Menu
          size="sm"
          className="ex-shrink-0"
          style={{ width: '11rem', borderRadius: 0, background: 'var(--nw-elevated)' }}
          items={[
            { id: 'all', label: '전체', href: '#', active: true, icon: <Icon name="list" size="1em" /> },
            { id: 'mine', label: '내 항목', href: '#', icon: <Icon name="user-round" size="1em" /> },
            { id: 'trash', label: '휴지통', href: '#', icon: <Icon name="trash-2" size="1em" /> },
          ]}
        />
        <div className="ex-grow ex-p-4" style={{ overflow: 'auto' }}>
          <Table
            size="sm"
            zebra
            columns={
              [
                { key: 'name', label: '이름' },
                { key: 'size', label: '크기', align: 'right' },
              ] as TableColumn[]
            }
            data={[
              { name: 'report.pdf', size: '2.4MB' },
              { name: 'design.fig', size: '18MB' },
              { name: 'notes.md', size: '4KB' },
            ]}
          />
        </div>
      </div>
    </MockupWindow>
  ),
};
