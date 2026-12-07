import type { Meta, StoryObj } from '@storybook/react-vite';
import { CopyButton, CopyField } from './CopyButton';
import { Label } from './Fieldset';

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
        { name: 'showValue', type: 'boolean', defaultValue: 'false', description: '복사할 글 자체를 버튼에(고정폭) — 주문 번호 · 오류 ID · 쿠폰' },
        { name: 'feedback', type: "'label' | 'bubble'", defaultValue: "'label'", description: 'bubble은 버튼 위 ‘복사됨’ 말풍선(아이콘만 · 값 버튼)' },
        {
          name: 'CopyField',
          type: 'value · multiline · rows · mono · size · copyLabel · iconOnly …',
          description: '읽기 전용 칸 + 복사 버튼. 복사하지 못하면 칸의 글을 선택해 둔다. id · aria-*는 칸에',
        },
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

/** `showValue` · `feedback="bubble"` — 주문 번호 · 오류 ID처럼 값 자체를 누르면 복사 */
export const ShowValue: Story = {
  render: () => (
    <div className="ex-stack">
      <div className="ex-row">
        <span className="ex-note">주문 번호</span>
        <CopyButton value="NW-240318-7F3A" showValue feedback="bubble" variant="surface" size="xs" />
      </div>
      <div className="ex-row">
        <span className="ex-note">쿠폰</span>
        <CopyButton value="SPRING25" showValue feedback="bubble" variant="outline" size="sm" label="쿠폰 코드 복사" />
      </div>
      <div className="ex-row">
        <code>110-482-937215</code>
        <CopyButton value="110482937215" iconOnly feedback="bubble" variant="ghost" size="xs" label="계좌번호 복사" copiedLabel="복사했어요" />
      </div>
    </div>
  ),
};

/** `CopyField` — 공유 링크 · 삽입 코드. 복사하지 못하면 칸의 글을 선택해 둔다 */
export const Field: Story = {
  render: () => (
    <div className="ex-stack ex-max-sm">
      <div className="ex-stack ex-gap-1">
        <Label htmlFor="copy-field-link">공유 링크</Label>
        <CopyField id="copy-field-link" value="https://neowave.app/f/7f3a9c2e" size="sm" />
      </div>
      <div className="ex-stack ex-gap-1">
        <Label htmlFor="copy-field-embed">웹페이지에 넣기</Label>
        <CopyField
          id="copy-field-embed"
          multiline
          size="sm"
          copyLabel="코드 복사"
          value={'<iframe src="https://neowave.app/f/7f3a9c2e" width="100%" height="600"></iframe>'}
        />
      </div>
      <div className="ex-stack ex-gap-1">
        <Label htmlFor="copy-field-failed">복사가 막힌 곳</Label>
        <CopyField id="copy-field-failed" value="nw_live_7f3a9c2e" mono size="sm" iconOnly copyLabel="키 복사" copy={async () => false} />
      </div>
    </div>
  ),
};

