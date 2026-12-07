import type { Meta, StoryObj } from '@storybook/react-vite';
import { Validator } from './Validator';
import { Input } from './Input';
import { Select } from './Select';
import { Fieldset, Label } from './Fieldset';
import { Button } from './Button';

const meta: Meta<typeof Validator> = {
  title: 'Data Input/Validator',
  component: Validator,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '브라우저 기본 폼 검증에 기대는 안내. 별도 상태가 없다. 늘 보이는 도움말(help)이 오류(hint) · 확인(success) 글로 같은 자리에서 바뀌고, 상태 아이콘(icon)을 붙일 수 있다.',
      cssClass: 'nw-validator',
      props: [
        { name: 'hint', type: 'ReactNode', description: '검증 실패 시 보여줄 안내' },
        { name: 'reserveSpace', type: 'boolean', defaultValue: 'true', description: '안내 자리를 미리 비워 둔다' },
        { name: 'help', type: 'ReactNode', description: '늘 보이는 도움말 — 오류면 hint, 통과면 success가 그 자리를 대신한다' },
        { name: 'success', type: 'ReactNode', description: '통과했을 때의 확인 글(초록)' },
        { name: 'icon', type: 'boolean', defaultValue: 'false', description: '오류 · 확인 글 앞 상태 아이콘' },
        { name: 'helpId / hintId', type: 'string', description: '입력의 aria-describedby로 이을 id' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    reserveSpace: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * 브라우저 기본 검증(HTML5)에 기댄다. 입력하고 포커스를 옮기면 안내가 뜬다.
 * 안쪽 입력에 따로 클래스를 붙일 필요는 없다.
 */
export const Default: Story = {
  render: () => (
    <div className="ex-max-xs">
      <Validator hint="올바른 이메일을 입력하세요">
        <Input type="email" required placeholder="me@example.com" />
      </Validator>
    </div>
  ),
};

export const Types: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-xs">
      <Validator hint="올바른 이메일을 입력하세요">
        <Input type="email" required placeholder="이메일" />
      </Validator>

      <Validator hint="https:// 로 시작하는 주소를 입력하세요">
        <Input type="url" required placeholder="https://example.com" />
      </Validator>

      <Validator hint="1에서 10 사이의 숫자를 입력하세요">
        <Input type="number" min={1} max={10} required placeholder="1-10" />
      </Validator>

      <Validator hint="영문 소문자와 숫자만, 3~16자">
        <Input pattern="[a-z0-9]{3,16}" required placeholder="아이디" />
      </Validator>
    </div>
  ),
};

/** `reserveSpace`를 끄면 오류일 때만 자리를 차지한다 */
export const SpaceReservation: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-xs">
      <div className="ex-p-3" style={{ border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-lg)' }}>
        <p className="ex-caption" style={{ marginBottom: '8px' }}>
          reserveSpace (기본) — 자리를 미리 비워 둔다
        </p>
        <Validator hint="올바른 이메일을 입력하세요">
          <Input type="email" required placeholder="이메일" />
        </Validator>
      </div>

      <div className="ex-p-3" style={{ border: '1px solid var(--nw-line)', borderRadius: 'var(--nw-radius-lg)' }}>
        <p className="ex-caption" style={{ marginBottom: '8px' }}>
          reserveSpace 끔 — 오류일 때만 나타난다
        </p>
        <Validator reserveSpace={false} hint="올바른 이메일을 입력하세요">
          <Input type="email" required placeholder="이메일" />
        </Validator>
      </div>
    </div>
  ),
};

export const InForm: Story = {
  render: () => (
    <form className="ex-max-xs" onSubmit={(e) => e.preventDefault()}>
      <Fieldset bordered legend="가입">
        <Label required>이메일</Label>
        <Validator hint="올바른 이메일을 입력하세요">
          <Input type="email" required placeholder="me@example.com" />
        </Validator>

        <Label required>비밀번호</Label>
        <Validator hint="8자 이상, 영문과 숫자를 섞어주세요">
          <Input type="password" required minLength={8} pattern="(?=.*\d)(?=.*[a-zA-Z]).{8,}" placeholder="********" />
        </Validator>

        <Label required>국가</Label>
        <Validator hint="국가를 선택하세요">
          <Select
            required
            placeholder="선택하세요"
            options={[
              { value: 'kr', label: '대한민국' },
              { value: 'jp', label: '일본' },
            ]}
          />
        </Validator>

        <Button type="submit" color="primary" style={{ marginTop: '8px' }}>
          가입
        </Button>
      </Fieldset>
    </form>
  ),
};

/** 도움말 → 오류 — 늘 보이던 도움말이 틀리면 같은 자리에서 오류 글로 바뀐다(높이 그대로) */
export const Help: Story = {
  render: () => (
    <div className="ex-stack ex-gap-1 ex-max-xs">
      <Label htmlFor="story-new-pw">새 비밀번호</Label>
      <Validator help="8자 이상, 숫자를 하나 넣어 주세요" hint="8자 이상이고 숫자가 있어야 해요" helpId="story-new-pw-help" hintId="story-new-pw-hint" icon>
        <Input id="story-new-pw" type="password" required minLength={8} pattern="(?=.*[0-9]).{8,}" aria-describedby="story-new-pw-help story-new-pw-hint" />
      </Validator>
    </div>
  ),
};

/** 확인 — 통과하면 초록 확인 글. 아이디 · 닉네임처럼 "쓸 수 있다"를 알려 줄 때 */
export const Success: Story = {
  render: () => (
    <div className="ex-stack ex-gap-1 ex-max-xs">
      <Label htmlFor="story-handle">아이디</Label>
      <Validator help="영문 소문자 · 숫자 4–12자" hint="영문 소문자와 숫자로 4–12자를 적어 주세요" success="쓸 수 있는 아이디예요" icon>
        <Input id="story-handle" required pattern="[a-z0-9]{4,12}" placeholder="neowave" />
      </Validator>
    </div>
  ),
};
