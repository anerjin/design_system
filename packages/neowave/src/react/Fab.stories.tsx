import { useState } from 'react';
import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fab } from './Fab';

const meta: Meta<typeof Fab> = {
  title: 'Actions/Fab',
  component: Fab,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '화면 모서리에 떠 있는 실행 버튼. 포커스가 들어오면 하위 동작이 펼쳐진다.',
      cssClass: 'nw-fab',
      props: [
        { name: 'icon', type: 'ReactNode', description: '접혀 있을 때 보이는 아이콘' },
        { name: 'actions', type: 'FabAction[]', description: '펼쳤을 때 나오는 버튼들' },
        { name: 'closeIcon', type: 'ReactNode', description: '펼친 상태의 닫기 버튼' },
        { name: 'flower', type: 'boolean', defaultValue: 'false', description: '부채꼴로 펼친다' },
        {
          name: 'actions 없음 + onClick',
          type: '—',
          description: '한 가지 동작만 하는 진짜 <button>. onClick · aria-haspopup · aria-expanded · aria-controls가 버튼에 붙는다',
        },
        { name: 'text', type: 'ReactNode', description: "글자가 붙은 넓은 FAB('새 글') — 글자가 버튼 이름" },
        { name: 'collapsed', type: 'boolean', defaultValue: 'false', description: 'text를 접어 동그란 버튼만(목록을 내릴 때)' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    flower: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 버튼을 눌러(포커스를 줘) 펼친다. 위치는 `className`으로 잡는다 */
export const Default: Story = {
  render: () => (
    <div className="ex-box ex-relative" style={{ padding: 0, height: '288px' }}>
      <Fab
        className="ex-absolute" style={{ bottom: '24px', insetInlineEnd: '24px' }}
        label="빠른 작업"
        icon={<Icon name="plus" size="1em" className="ex-text-2xl" />}
        actions={[
          { id: 'note', icon: <Icon name="sticky-note" size="1em" className="ex-text-xl" />, label: '메모' },
          { id: 'photo', icon: <Icon name="image" size="1em" className="ex-text-xl" />, label: '사진' },
          { id: 'file', icon: <Icon name="file" size="1em" className="ex-text-xl" />, label: '파일' },
        ]}
      />
    </div>
  ),
};

/** 펼쳤을 때 메인 버튼 자리에 닫기 버튼을 둔다 */
export const WithCloseButton: Story = {
  render: () => (
    <div className="ex-box ex-relative" style={{ padding: 0, height: '288px' }}>
      <Fab
        className="ex-absolute" style={{ bottom: '24px', insetInlineEnd: '24px' }}
        label="빠른 작업"
        icon={<Icon name="plus" size="1em" className="ex-text-2xl" />}
        closeIcon={<Icon name="x" size="1em" className="ex-text-2xl" />}
        actions={[
          { id: 'note', icon: <Icon name="sticky-note" size="1em" className="ex-text-xl" />, label: '메모' },
          { id: 'photo', icon: <Icon name="image" size="1em" className="ex-text-xl" />, label: '사진' },
        ]}
      />
    </div>
  ),
};

/** 펼쳤을 때 주요 동작을 그 자리에서 바로 실행한다 */
export const WithMainAction: Story = {
  render: () => (
    <div className="ex-box ex-relative" style={{ padding: 0, height: '288px' }}>
      <Fab
        className="ex-absolute" style={{ bottom: '24px', insetInlineEnd: '24px' }}
        label="글쓰기"
        icon={<Icon name="pencil" size="1em" className="ex-text-2xl" />}
        mainAction={{
          id: 'write',
          icon: <Icon name="check" size="1em" className="ex-text-2xl" />,
          label: '작성',
        }}
        actions={[
          { id: 'draft', icon: <Icon name="save" size="1em" className="ex-text-xl" />, label: '임시 저장' },
          { id: 'discard', icon: <Icon name="trash-2" size="1em" className="ex-text-xl" />, label: '버리기' },
        ]}
      />
    </div>
  ),
};

/** 부채꼴로 펼친다 */
export const Flower: Story = {
  render: () => (
    <div className="ex-box ex-relative" style={{ padding: 0, height: '288px' }}>
      <Fab
        flower
        className="ex-absolute" style={{ bottom: '24px', insetInlineEnd: '24px' }}
        label="공유"
        icon={<Icon name="share-2" size="1em" className="ex-text-2xl" />}
        actions={[
          { id: 'a', icon: <Icon name="link" size="1em" className="ex-text-xl" /> },
          { id: 'b', icon: <Icon name="mail" size="1em" className="ex-text-xl" /> },
          { id: 'c', icon: <Icon name="message-circle" size="1em" className="ex-text-xl" /> },
        ]}
      />
    </div>
  ),
};

/** 한 가지 동작 — `actions` 없이 `onClick`. 진짜 버튼이라 Enter · Space로 눌린다 */
export const Single: Story = {
  render: function SingleStory() {
    const [count, setCount] = useState(0);
    return (
      <div className="ex-box ex-relative" style={{ padding: 16, height: '200px' }}>
        <p className="ex-note">할 일 {count}개를 더했어요.</p>
        <Fab
          className="ex-absolute"
          style={{ bottom: '24px', insetInlineEnd: '24px' }}
          label="할 일 추가"
          icon={<Icon name="plus" size={24} />}
          onClick={() => setCount((value) => value + 1)}
        />
      </div>
    );
  },
};

/** `text` · `collapsed` — 글자가 붙은 넓은 버튼. 목록을 내리면 글자를 접는다 */
export const Extended: Story = {
  render: function ExtendedStory() {
    const [collapsed, setCollapsed] = useState(false);
    return (
      <div className="ex-box ex-relative" style={{ padding: 0, height: '240px', overflow: 'hidden' }}>
        <div
          style={{ height: '100%', overflowY: 'auto', padding: 16 }}
          onScroll={(event) => setCollapsed(event.currentTarget.scrollTop > 24)}
        >
          {Array.from({ length: 14 }, (_, index) => (
            <p key={index} className="ex-note" style={{ margin: '0 0 12px' }}>
              게시물 {index + 1} — 내리면 버튼 글자가 접힙니다.
            </p>
          ))}
        </div>
        <Fab
          className="ex-absolute"
          style={{ bottom: '20px', insetInlineEnd: '20px' }}
          icon={<Icon name="square-pen" size={20} />}
          text="새 글"
          collapsed={collapsed}
        />
      </div>
    );
  },
};

