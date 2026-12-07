import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Toast, toast } from './Toast';
import type { ToastPlacement } from './Toast';
import { Alert } from './Alert';
import { Button } from './Button';

const PLACEMENTS: ToastPlacement[] = [
  'top-start', 'top-center', 'top-end',
  'middle-start', 'middle-center', 'middle-end',
  'bottom-start', 'bottom-center', 'bottom-end',
];

const meta: Meta<typeof Toast> = {
  title: 'Feedback/Toast',
  component: Toast,
  parameters: {
    layout: 'fullscreen',
    gallery: {
      description: '화면 모서리에 잠깐 뜨는 알림. 컴포넌트와 명령형 헬퍼를 모두 제공한다.',
      cssClass: 'nw-toast',
      props: [
        { name: 'placement', type: 'top-start … bottom-end', defaultValue: 'bottom-end', description: '9방향' },
        { name: 'toast.show', type: '(options) => handle', description: '명령형으로 띄운다' },
        { name: 'toast.success', type: '(message, options?) => handle' },
        { name: 'toast.closeAll', type: '() => void' },
        { name: 'action', type: '{ label; onClick }', description: '버튼 하나(되돌리기). 누르면 onClick 뒤 토스트가 닫힌다' },
        {
          name: 'toast.promise',
          type: '(task, { loading, success, error }, options?) => handle',
          description: '기다리는 동안 “…하는 중”, 끝나면 같은 토스트가 성공 · 실패로 바뀐다',
        },
        { name: 'handle.update', type: '(options) => void', description: '떠 있는 토스트의 글 · 색 · 자동 닫힘을 바꾼다' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    placement: { control: 'select', options: PLACEMENTS },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 컨테이너로 직접 배치하는 방식 */
export const Default: Story = {
  args: { placement: 'bottom-end' },
  render: (args) => (
    <div className="ex-relative ex-w-full" style={{ height: '18rem' }}>
      <Toast {...args} style={{ position: 'absolute' }}>
        <Alert color="info" description="새 메시지가 도착했습니다" />
      </Toast>
    </div>
  ),
};

export const Placements: Story = {
  render: () => (
    <div className="ex-relative ex-h-96 ex-w-full" style={{ background: 'var(--nw-elevated)' }}>
      {PLACEMENTS.map((placement) => (
        <Toast key={placement} placement={placement} style={{ position: 'absolute' }}>
          <Alert color="info" variant="soft" description={placement} />
        </Toast>
      ))}
    </div>
  ),
};

/** 명령형 헬퍼로 띄우기 — 버튼을 눌러 확인한다 */
export const Imperative: Story = {
  render: () => (
    <div className="ex-row ex-gap-2 ex-p-6">
      <Button color="info" onClick={() => toast.info('정보 메시지입니다')}>info</Button>
      <Button color="success" onClick={() => toast.success('저장했습니다')}>success</Button>
      <Button color="warning" onClick={() => toast.warning('용량이 얼마 남지 않았습니다')}>warning</Button>
      <Button color="error" onClick={() => toast.error('업로드에 실패했습니다')}>error</Button>
      <Button
        variant="outline"
        onClick={() => toast.show({
          color: 'success',
          title: '배포 완료',
          description: 'main 브랜치가 배포되었습니다.',
          placement: 'top-center',
          autoClose: 0,
        })}
      >
        상단 중앙 · 자동 닫기 없음
      </Button>
      <Button variant="surface" onClick={() => toast.closeAll()}>모두 닫기</Button>
    </div>
  ),
};

/** `action` — 버튼 하나(되돌리기). 누르면 할 일을 하고 토스트가 저절로 닫힌다 */
export const Action: Story = {
  render: function ActionStory() {
    const [files, setFiles] = useState(['기획서.pdf', '회의록.md', '예산.xlsx']);
    const remove = (name: string) => {
      const at = files.indexOf(name);
      setFiles((list) => list.filter((item) => item !== name));
      toast.info(`‘${name}’을 삭제했습니다.`, {
        placement: 'bottom-center',
        autoClose: 6000,
        action: { label: '되돌리기', onClick: () => setFiles((list) => [...list.slice(0, at), name, ...list.slice(at)]) },
      });
    };
    return (
      <div className="ex-relative ex-w-full" style={{ height: '18rem' }}>
        <div className="ex-stack ex-gap-2 ex-p-6" style={{ maxWidth: 320 }}>
          {files.map((name) => (
            <div key={name} className="ex-row" style={{ justifyContent: 'space-between' }}>
              <span>{name}</span>
              <Button size="xs" variant="ghost" color="error" onClick={() => remove(name)}>
                삭제
              </Button>
            </div>
          ))}
        </div>
        <Toast placement="bottom-end" style={{ position: 'absolute' }}>
          <Alert
            color="info"
            description="‘디자인 시안.fig’을 삭제했습니다."
            actions={
              <Button size="xs" variant="ghost">
                되돌리기
              </Button>
            }
          />
        </Toast>
      </div>
    );
  },
};

const wait = (ms: number, fail = false) =>
  new Promise<number>((resolve, reject) => window.setTimeout(() => (fail ? reject(new Error('네트워크')) : resolve(3)), ms));

/** `toast.promise` — 기다리는 동안 “…하는 중”(닫기 없음), 끝나면 같은 토스트가 성공 · 실패로 바뀐다 */
export const Async: Story = {
  render: () => (
    <div className="ex-relative ex-w-full" style={{ height: '14rem' }}>
      <div className="ex-row ex-gap-2 ex-p-6">
        <Button
          color="primary"
          onClick={() =>
            toast.promise(wait(1600), { loading: '사진을 올리는 중…', success: (n) => `사진 ${n}장을 올렸습니다.`, error: '올리지 못했습니다.' })
          }
        >
          올리기(성공)
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.promise(wait(1600, true), {
              loading: '사진을 올리는 중…',
              success: '올렸습니다.',
              error: (reason) => `올리지 못했습니다(${reason instanceof Error ? reason.message : '알 수 없음'}). 다시 시도해 주세요.`,
            })
          }
        >
          올리기(실패)
        </Button>
      </div>
      <Toast placement="bottom-end" style={{ position: 'absolute' }}>
        <Alert icon={<span className="nw-loading nw-loading--spinner nw-loading--xs" />} description="사진을 올리는 중…" />
        <Alert color="success" description="사진 3장을 올렸습니다." dismissible />
      </Toast>
    </div>
  ),
};

/** 쌓기 — 넷 이상이면 오래된 것이 뒤로 접히고, 가리키거나 포커스하면 펼쳐진다 */
export const Stack: Story = {
  render: () => (
    <div className="ex-relative ex-w-full" style={{ height: '20rem', background: 'var(--nw-elevated)' }}>
      <Toast placement="bottom-end" style={{ position: 'absolute' }}>
        <Alert color="info" description="김서준 님이 문서를 공유했습니다." />
        <Alert color="info" description="이하윤 님이 댓글을 남겼습니다." />
        <Alert color="warning" description="저장 공간이 90% 찼습니다." />
        <Alert color="success" title="배포 완료" description="main 브랜치가 배포되었습니다." />
        <Alert color="success" description="설정을 저장했습니다." dismissible />
      </Toast>
    </div>
  ),
};
