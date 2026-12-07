import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type CSSProperties } from 'react';
import { Button } from './Button';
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
        { name: 'variant', type: 'fill | rounded', defaultValue: 'fill', description: 'fill = 행 높이를 채운 색 칸, rounded = 틈을 둔 둥근 버튼(카드 행)' },
        { name: 'showLabels', type: 'boolean', defaultValue: 'true', description: 'false면 아이콘만(글자는 스크린 리더 이름으로)' },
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

const LIST: CSSProperties = { margin: 0, padding: 0, listStyle: 'none', border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-lg)', overflow: 'hidden' };
const ROW: CSSProperties = { display: 'grid', gap: 2, padding: '12px 16px' };

/** rounded — 카드 행 사이에 틈이 있는 모바일 목록. 버튼도 둘레에 틈을 둔 둥근 칸 */
export const Rounded: Story = {
  render: function RoundedStory() {
    const [items, setItems] = useState(MAIL);
    const [pinned, setPinned] = useState<string[]>([]);
    return (
      <ul className="ex-stack ex-gap-2 ex-max-md" style={{ margin: 0, padding: 12, listStyle: 'none', borderRadius: 'var(--nw-radius-lg)', background: 'var(--nw-surface)' }}>
        {items.map((item) => (
          <li key={item.id}>
            <SwipeActions
              variant="rounded"
              style={{ borderRadius: 'var(--nw-radius-lg)' }}
              startActions={[
                {
                  id: 'pin',
                  label: pinned.includes(item.id) ? '고정 풀기' : '고정',
                  icon: <Icon name={pinned.includes(item.id) ? 'pin-off' : 'pin'} size={18} />,
                  color: 'primary',
                  onAction: () => setPinned((list) => (list.includes(item.id) ? list.filter((id) => id !== item.id) : [...list, item.id])),
                },
              ]}
              actions={[
                { id: 'delete', label: '삭제', icon: <Icon name="trash-2" size={18} />, color: 'error', onAction: () => setItems((list) => list.filter((entry) => entry.id !== item.id)) },
                { id: 'archive', label: '보관', icon: <Icon name="archive" size={18} />, onAction: () => {} },
              ]}
            >
              <div style={{ ...ROW, borderRadius: 'var(--nw-radius-lg)' }}>
                <span style={{ fontWeight: 600 }}>
                  {pinned.includes(item.id) && <Icon name="pin" size={12} />} {item.from}
                </span>
                <span className="ex-caption">{item.subject}</span>
              </div>
            </SwipeActions>
          </li>
        ))}
      </ul>
    );
  },
};

/** 아이콘만 — 버튼이 여럿이라 좁을 때. 글자는 스크린 리더 이름으로 남는다 */
export const IconOnly: Story = {
  render: function IconOnlyStory() {
    const [log, setLog] = useState('왼쪽으로 밀어 보세요.');
    return (
      <div className="ex-stack ex-gap-2 ex-max-md">
        <ul style={LIST}>
          {MAIL.slice(0, 3).map((item) => (
            <li key={item.id} style={{ borderBottom: '1px solid var(--nw-line)' }}>
              <SwipeActions
                showLabels={false}
                actions={[
                  { id: 'delete', label: '삭제', icon: <Icon name="trash-2" size={20} />, color: 'error', onAction: () => setLog(`${item.from}: 삭제`) },
                  { id: 'flag', label: '깃발', icon: <Icon name="flag" size={20} />, color: 'warning', onAction: () => setLog(`${item.from}: 깃발`) },
                  { id: 'more', label: '더보기', icon: <Icon name="ellipsis" size={20} />, onAction: () => setLog(`${item.from}: 더보기`) },
                ]}
              >
                <div style={ROW}>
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

/** 끝까지 밀기 — 버튼보다 더 밀면 버튼이 늘어나고, 실행 지점을 넘으면 첫 동작이 한쪽을 다 차지한다. 놓으면 실행 */
export const FullSwipe: Story = {
  render: function FullSwipeStory() {
    const [items, setItems] = useState(MAIL);
    return (
      <div className="ex-stack ex-gap-2 ex-max-md">
        <ul style={LIST}>
          {items.map((item) => (
            <li key={item.id} style={{ borderBottom: '1px solid var(--nw-line)' }}>
              <SwipeActions
                actions={[
                  { id: 'delete', label: '삭제', icon: <Icon name="trash-2" size={18} />, color: 'error', onAction: () => setItems((list) => list.filter((entry) => entry.id !== item.id)) },
                  { id: 'snooze', label: '나중에', icon: <Icon name="clock" size={18} />, color: 'info', onAction: () => {} },
                ]}
              >
                <div style={ROW}>
                  <span>{item.from}</span>
                  <span className="ex-caption">{item.subject}</span>
                </div>
              </SwipeActions>
            </li>
          ))}
        </ul>
        <Button size="sm" variant="surface" disabled={items.length === MAIL.length} onClick={() => setItems(MAIL)}>
          되돌리기
        </Button>
      </div>
    );
  },
};

/** 끝까지 밀어도 실행하지 않기(fullSwipe=false) — 되돌릴 수 없는 일은 버튼을 한 번 더 누르게 한다. disabled면 밀리지 않는다 */
export const Careful: Story = {
  render: function CarefulStory() {
    const [log, setLog] = useState('나가기는 밀어서 나온 버튼을 눌러야 해요.');
    return (
      <div className="ex-stack ex-gap-2 ex-max-md">
        <ul style={LIST}>
          <li style={{ borderBottom: '1px solid var(--nw-line)' }}>
            <SwipeActions
              fullSwipe={false}
              actions={[{ id: 'leave', label: '나가기', icon: <Icon name="log-out" size={18} />, color: 'error', onAction: () => setLog('디자인팀 채팅방에서 나갔습니다.') }]}
            >
              <div style={ROW}>
                <span>디자인팀</span>
                <span className="ex-caption">끝까지 밀어도 바로 나가지 않아요</span>
              </div>
            </SwipeActions>
          </li>
          <li>
            <SwipeActions disabled actions={[{ id: 'leave', label: '나가기', color: 'error', onAction: () => {} }]}>
              <div style={ROW}>
                <span>공지 채널</span>
                <span className="ex-caption">disabled — 밀리지 않아요</span>
              </div>
            </SwipeActions>
          </li>
        </ul>
        <p className="ex-caption" role="status">
          {log}
        </p>
      </div>
    );
  },
};
