import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Icon } from './Icon';
import { SwipeActions } from './SwipeActions';

const meta: Meta<typeof SwipeActions> = {
  title: 'Data Display/SwipeActions',
  component: SwipeActions,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '목록 행을 옆으로 밀어 뒤에 숨은 동작(삭제 · 읽음 …)을 꺼낸다. 끝까지 밀면 첫 동작을 바로 실행한다. 키보드는 Tab으로 동작 버튼에 닿으면 그쪽이 열린다.',
      cssClass: 'nw-swipe',
      props: [
        { name: 'actions', type: 'SwipeAction[]', description: '왼쪽으로 밀면 나오는 동작(보통 삭제). 첫 항목이 가장 바깥' },
        { name: 'startActions', type: 'SwipeAction[]', description: '오른쪽으로 밀면 나오는 동작' },
        { name: 'fullSwipe', type: 'boolean', defaultValue: 'true', description: '끝까지 밀면 첫 동작 실행' },
        { name: 'disabled', type: 'boolean', defaultValue: 'false' },
        { name: 'contentClassName', type: 'string', description: '내용 칸 클래스(바탕은 --nw-swipe-bg)' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const MAIL = [
  { id: 'm1', from: '김서준', subject: '디자인 리뷰 일정 확인 부탁드려요' },
  { id: 'm2', from: '이하은', subject: '12월 배포 체크리스트' },
  { id: 'm3', from: '박도윤', subject: '회의록 공유합니다' },
  { id: 'm4', from: 'NEOWAVE', subject: '이번 주 사용 요약' },
];

/** 왼쪽으로 밀면 보관 · 삭제, 오른쪽으로 밀면 읽음. 끝까지 밀면 바로 실행 */
export const Default: Story = {
  render: function DefaultStory() {
    const [items, setItems] = useState(MAIL);
    const [read, setRead] = useState<string[]>([]);
    const [log, setLog] = useState('행을 옆으로 밀어 보세요.');
    return (
      <div className="ex-stack ex-gap-2 ex-max-md">
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-lg)', overflow: 'hidden' }}>
          {items.map((item) => (
            <li key={item.id} style={{ borderBottom: '1px solid var(--nw-line)' }}>
              <SwipeActions
                startActions={[
                  {
                    id: 'read',
                    label: read.includes(item.id) ? '안 읽음' : '읽음',
                    icon: <Icon name={read.includes(item.id) ? 'eye-off' : 'eye'} size={18} />,
                    color: 'primary',
                    onAction: () => {
                      setRead((list) => (list.includes(item.id) ? list.filter((id) => id !== item.id) : [...list, item.id]));
                      setLog(`${item.from}: 읽음 표시를 바꿨습니다.`);
                    },
                  },
                ]}
                actions={[
                  {
                    id: 'delete',
                    label: '삭제',
                    icon: <Icon name="trash-2" size={18} />,
                    color: 'error',
                    onAction: () => {
                      setItems((list) => list.filter((entry) => entry.id !== item.id));
                      setLog(`${item.from}: 삭제했습니다.`);
                    },
                  },
                  {
                    id: 'archive',
                    label: '보관',
                    icon: <Icon name="archive" size={18} />,
                    onAction: () => setLog(`${item.from}: 보관했습니다.`),
                  },
                ]}
              >
                <div style={{ display: 'grid', gap: 2, padding: '12px 16px', fontWeight: read.includes(item.id) ? 400 : 600 }}>
                  <span>{item.from}</span>
                  <span className="ex-caption">{item.subject}</span>
                </div>
              </SwipeActions>
            </li>
          ))}
        </ul>
        <p className="ex-caption" role="status">
          {log}
        </p>
      </div>
    );
  },
};
