import type { Meta, StoryObj } from '@storybook/react-vite';
import { CopyButton } from './CopyButton';

const meta: Meta<typeof CopyButton> = {
  title: 'Actions/CopyButton',
  component: CopyButton,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '누르면 글을 클립보드에 복사하고 아이콘이 체크로 튀며 ‘복사됨’으로 바뀌었다가 돌아온다. 실패하면 ‘다시 시도’와 함께 스크린리더에 알린다. 복사·복사됨을 한 칸에 겹쳐 폭이 흔들리지 않는다. Button의 variant·size·color를 그대로 받는다.',
      cssClass: 'nw-copy-button',
      props: [
        { name: 'value', type: 'string | () => string' },
        { name: 'label', type: 'ReactNode', defaultValue: "'복사'" },
        { name: 'copiedLabel', type: 'ReactNode', defaultValue: "'복사됨'" },
        { name: 'failedLabel', type: 'ReactNode', defaultValue: "'다시 시도'" },
        { name: 'iconOnly', type: 'boolean', defaultValue: 'false' },
        { name: 'resetAfter', type: 'number', defaultValue: '2000' },
        { name: 'onCopy', type: '(text) => void' },
        { name: 'onError', type: '(text) => void' },
        { name: 'copy', type: '(text) => Promise<boolean>', defaultValue: 'copyToClipboard' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 키·주소처럼 한 줄 값 옆에 */
export const Default: Story = {
  render: () => (
    <div className="ex-row">
      <code>nw_live_7f3a9c2e</code>
      <CopyButton value="nw_live_7f3a9c2e" size="sm" variant="surface" />
    </div>
  ),
};

/** 코드 블록 머리 — 아이콘만, 이름은 label */
export const IconOnly: Story = {
  render: () => (
    <div className="ex-row">
      <CopyButton value="npm install @neowave/core" iconOnly label="설치 명령 복사" variant="ghost" size="sm" />
      <CopyButton value="npm install @neowave/core" iconOnly label="설치 명령 복사" variant="surface" size="md" shape="circle" />
    </div>
  ),
};

/** Button의 variant·size를 그대로 */
export const Variants: Story = {
  render: () => (
    <div className="ex-stack">
      <div className="ex-row">
        <CopyButton value="복사할 글" size="xs" variant="soft" />
        <CopyButton value="복사할 글" size="sm" variant="outline" />
        <CopyButton value="복사할 글" color="primary" />
        <CopyButton value="복사할 글" size="lg" variant="ghost" label="링크 복사" copiedLabel="링크를 복사했어요" />
      </div>
    </div>
  ),
};

/** 복사하지 못하면(권한 거부 등) ‘다시 시도’와 함께 알린다 — 여기서는 copy가 늘 실패한다 */
export const Failed: Story = {
  render: () => <CopyButton value="복사할 글" variant="surface" size="sm" copy={async () => false} />,
};
