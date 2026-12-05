import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ActionBar } from './ActionBar';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Icon } from './Icon';

const PEOPLE = ['김서준', '이하윤', '박지우', '최유진', '정민서', '한도윤', '강민재', '윤서연', '오세훈', '임채원'];

const meta: Meta<typeof ActionBar> = {
  title: 'Actions/ActionBar',
  component: ActionBar,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '고른 항목의 일괄 작업이나 저장하지 않은 변경을 담는 막대. 개수 알약이 굴러가며 바뀌고, ←→로 버튼 사이를 오가며, Escape가 선택을 지운다. 열 때 떠오르고 닫을 때 바로 사라진다.',
      cssClass: 'nw-action-bar',
      props: [
        { name: 'open', type: 'boolean', description: '보이기(닫으면 포커스·보조기기에서 빠진다)' },
        { name: 'count', type: 'number', description: '숫자 알약 — 닫히는 동안 마지막 개수' },
        { name: 'label', type: 'ReactNode', description: '개수 뒤의 글. 개수와 함께 막대 이름이 된다' },
        { name: 'actions', type: 'ReactNode', description: '끝으로 밀린 버튼들' },
        { name: 'onClear / clearLabel', type: '() => void / string', defaultValue: "'선택 해제'", description: '✕ 버튼과 Escape' },
        { name: 'saved / savedLabel', type: 'boolean / ReactNode', defaultValue: "'저장했습니다'", description: '저장 바의 저장 완료 — 버튼이 비켜나고 성공 아이콘과 글, aria-live로 알림' },
        { name: 'position', type: "'sticky-bottom' | 'inline'", defaultValue: "'sticky-bottom'" },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 목록에서 고르면 스크롤 영역 아래에 떠오른다 */
export const Default: Story = {
  render: () => {
    const [selected, setSelected] = useState<string[]>(['박지우']);
    const toggle = (name: string, on: boolean) =>
      setSelected((list) => (on ? [...list, name] : list.filter((item) => item !== name)));
    return (
      <div
        style={{
          maxWidth: 480,
          height: 280,
          overflow: 'auto',
          padding: 12,
          border: '1px solid var(--nw-line)',
          borderRadius: 'var(--nw-radius-box)',
        }}
      >
        <div className="ex-stack" style={{ gap: 10, paddingBottom: 8 }}>
          {PEOPLE.map((name) => (
            <Checkbox
              key={name}
              label={name}
              checked={selected.includes(name)}
              onChange={(event) => toggle(name, event.target.checked)}
            />
          ))}
        </div>
        <ActionBar
          open={selected.length > 0}
          count={selected.length}
          label="명 선택됨"
          onClear={() => setSelected([])}
          actions={
            <>
              <Button size="sm" variant="ghost" leftIcon={<Icon name="user-round" size={16} />}>
                역할 변경
              </Button>
              <Button size="sm" variant="soft" color="error" leftIcon={<Icon name="trash-2" size={16} />}>
                삭제
              </Button>
            </>
          }
        />
      </div>
    );
  },
};

/** `position="inline"` — 제자리에서 높이를 열며 내려온다(목록 위 도구 줄) */
export const Inline: Story = {
  render: () => {
    const [selected, setSelected] = useState<string[]>([]);
    return (
      <div className="ex-stack" style={{ maxWidth: 480 }}>
        <ActionBar
          position="inline"
          open={selected.length > 0}
          count={selected.length}
          label="개 선택됨"
          onClear={() => setSelected([])}
          actions={
            <Button size="sm" variant="ghost" color="error" leftIcon={<Icon name="trash-2" size={14} />}>
              삭제
            </Button>
          }
        />
        {['디자인 시안.fig', '회의록.md', '예산.xlsx'].map((file) => (
          <Checkbox
            key={file}
            label={file}
            checked={selected.includes(file)}
            onChange={(event) =>
              setSelected((list) => (event.target.checked ? [...list, file] : list.filter((item) => item !== file)))
            }
          />
        ))}
      </div>
    );
  },
};

/** 저장 바 — 개수 없이 요약 글과 되돌리기·저장. 저장하면 `saved`로 성공 글을 잠깐 보이고 닫힌다 */
export const SaveBar: Story = {
  render: () => {
    const [dirty, setDirty] = useState(2);
    const [saved, setSaved] = useState(false);
    const changeRef = useRef<HTMLButtonElement>(null);
    const save = () => {
      changeRef.current?.focus(); // 버튼이 비켜나니 포커스를 막대 밖으로
      setDirty(0);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1600);
    };
    return (
      <div className="ex-stack" style={{ maxWidth: 480 }}>
        <Button
          ref={changeRef}
          size="sm"
          variant="outline"
          onClick={() => {
            setSaved(false);
            setDirty((n) => n + 1);
          }}
        >
          설정 바꾸기
        </Button>
        <ActionBar
          open={dirty > 0 || saved}
          saved={saved}
          label={`저장하지 않은 변경 ${dirty}개`}
          actions={
            <>
              <Button size="sm" variant="ghost" onClick={() => setDirty(0)}>
                되돌리기
              </Button>
              <Button size="sm" color="primary" onClick={save}>
                저장
              </Button>
            </>
          }
        />
      </div>
    );
  },
};
