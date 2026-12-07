import { useId, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fieldset, FieldsetHint, Label } from './Fieldset';
import { Input, Textarea } from './Input';
import { Select } from './Select';
import { Checkbox } from './Checkbox';

const meta: Meta<typeof Fieldset> = {
  title: 'Data Input/Fieldset',
  component: Fieldset,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '라벨·입력·설명을 한 묶음으로 감싼다. 폼 필드에 라벨을 붙이는 표준 방식이다. 여러 필드는 nw-fieldset__field로 나눈다. 제목 아래 설명(description)과 필드를 나란히 두는 칸(columns)이 있다.',
      cssClass: 'nw-fieldset',
      props: [
        { name: 'legend', type: 'ReactNode', description: '묶음 제목' },
        { name: 'hint', type: 'ReactNode', description: '아래쪽 보조 설명' },
        { name: 'bordered', type: 'boolean', defaultValue: 'false', description: '테두리와 배경' },
        { name: 'description', type: 'ReactNode', description: '제목 아래 설명 — 묶음의 aria-describedby' },
        {
          name: 'columns',
          type: 'number',
          defaultValue: '1',
          description: '필드를 나란히(최대 칸 수, 칸은 10rem 아래로 줄지 않고 넘치면 줄을 바꾼다). 필드마다 nw-fieldset__field',
        },
        { name: 'FieldsetHint color', type: 'info | success | warning | error', description: '오류·주의·확인 글자(역할색 -strong), 나타날 때 떠오름' },
        { name: 'FieldsetHint icon', type: 'boolean | ReactNode', defaultValue: 'false', description: 'true면 색에 맞는 기본 아이콘' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    bordered: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 제목, 입력 라벨, 보조 설명의 위계를 갖춘 계정 입력 예제 */
export const Default: Story = {
  args: { bordered: true },
  render: function AccountStory(args) {
    const id = useId();
    return (
      <Fieldset {...args} className="ex-max-lg" legend="계정">
        <Label htmlFor={id + '-email'} required>
          이메일
        </Label>
        <Input id={id + '-email'} name="email" type="email" autoComplete="email" required placeholder="me@example.com" aria-describedby={id + '-hint'} />
        <Fieldset.Hint id={id + '-hint'}>로그인과 계정 알림에 사용됩니다.</Fieldset.Hint>
      </Fieldset>
    );
  },
};

export const Bordered: Story = {
  render: function ProfileStory() {
    const id = useId();
    return (
      <Fieldset bordered className="ex-max-lg" legend="프로필">
        <div className="nw-fieldset__field">
          <Label htmlFor={id + '-name'}>이름</Label>
          <Input id={id + '-name'} name="name" autoComplete="name" placeholder="홍길동" />
        </div>
        <div className="nw-fieldset__field">
          <Label htmlFor={id + '-bio'}>소개</Label>
          <Textarea id={id + '-bio'} name="bio" placeholder="간단한 소개를 작성해 주세요." rows={3} aria-describedby={id + '-hint'} />
          <Fieldset.Hint id={id + '-hint'}>공개 프로필에 표시됩니다.</Fieldset.Hint>
        </div>
      </Fieldset>
    );
  },
};

export const FullForm: Story = {
  render: function ShippingStory() {
    const id = useId();
    return (
      <form className="ex-stack ex-gap-6 ex-max-lg" onSubmit={(event) => event.preventDefault()}>
        <Fieldset bordered legend="배송 정보">
          <div className="nw-fieldset__field">
            <Label htmlFor={id + '-name'} required>
              받는 분
            </Label>
            <Input id={id + '-name'} name="recipient" autoComplete="shipping name" required placeholder="이름" />
          </div>
          <div className="nw-fieldset__field">
            <Label htmlFor={id + '-phone'} required>
              연락처
            </Label>
            <Input id={id + '-phone'} name="phone" autoComplete="shipping tel" required type="tel" placeholder="010-0000-0000" />
          </div>
          <div className="nw-fieldset__field">
            <Label htmlFor={id + '-method'}>배송 방법</Label>
            <Select
              id={id + '-method'}
              name="delivery"
              placeholder="선택하세요"
              options={[
                { value: 'std', label: '일반 배송' },
                { value: 'exp', label: '빠른 배송' },
              ]}
            />
          </div>
        </Fieldset>

        <Fieldset bordered legend="동의">
          <Checkbox name="terms" required label="이용약관에 동의합니다 (필수)" aria-describedby={id + '-terms-hint'} />
          <Checkbox name="marketing" label="마케팅 정보 수신에 동의합니다 (선택)" />
          <Fieldset.Hint id={id + '-terms-hint'}>마케팅 수신 동의는 선택 사항입니다.</Fieldset.Hint>
        </Fieldset>
      </form>
    );
  },
};

export const WithoutLegend: Story = {
  parameters: { gallery: { description: '제목과 박스 없이 라벨과 입력만 묶는 기본형입니다.' } },
  render: function SearchStory() {
    const id = useId();
    return (
      <Fieldset className="ex-max-lg">
        <Label htmlFor={id}>검색어</Label>
        <Input id={id} name="query" type="search" placeholder="무엇을 찾으시나요?" />
      </Fieldset>
    );
  },
};

/** 입력 아래 상태 글자 — FieldsetHint color(+ icon). 오류는 aria-invalid·aria-describedby와 함께 */
export const HintColors: Story = {
  name: '상태 글자',
  render: function HintColorsStory() {
    const id = useId();
    const [email, setEmail] = useState('neowave@');
    const error = email && !/^[^@s]+@[^@s]+.[^@s]+$/.test(email) ? '이메일 형식이 아닙니다. 예: name@example.com' : '';
    return (
      <Fieldset className="ex-max-lg">
        <Label htmlFor={id}>이메일</Label>
        <Input
          id={id}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint`}
        />
        {error ? (
          <FieldsetHint key="error" id={`${id}-hint`} color="error" icon>
            {error}
          </FieldsetHint>
        ) : (
          <FieldsetHint key="ok" id={`${id}-hint`} color="success" icon>
            사용할 수 있는 이메일입니다.
          </FieldsetHint>
        )}
        <FieldsetHint color="warning" icon>
          Caps Lock이 켜져 있습니다.
        </FieldsetHint>
        <FieldsetHint color="info" icon>
          인증 메일은 5분 안에 도착합니다.
        </FieldsetHint>
        <FieldsetHint>아이콘·색 없는 기본 설명</FieldsetHint>
      </Fieldset>
    );
  },
};

/** 설명 — 제목 아래 한두 줄. 묶음 전체의 설명으로 읽힌다 */
export const Description: Story = {
  render: () => (
    <div className="ex-max-md">
      <Fieldset legend="알림" description="새 댓글 · 멘션 · 주간 요약을 어디로 받을지 고릅니다. 나중에 언제든 바꿀 수 있어요." bordered>
        <Checkbox label="새 댓글" defaultChecked />
        <Checkbox label="나를 멘션" defaultChecked />
        <Checkbox label="주간 요약 메일" />
      </Fieldset>
    </div>
  ),
};

/** 나란히 — 성 · 이름, 시 · 구처럼 짧은 필드를 두 칸으로. 좁아지면 저절로 한 칸 */
export const Columns: Story = {
  render: function ColumnsStory() {
    const id = useId();
    return (
      <div className="ex-max-lg">
        <Fieldset legend="받는 분" columns={2} bordered>
          <div className="nw-fieldset__field">
            <Label htmlFor={`${id}-last`} required>
              성
            </Label>
            <Input id={`${id}-last`} autoComplete="family-name" />
          </div>
          <div className="nw-fieldset__field">
            <Label htmlFor={`${id}-first`} required>
              이름
            </Label>
            <Input id={`${id}-first`} autoComplete="given-name" />
          </div>
          <div className="nw-fieldset__field">
            <Label htmlFor={`${id}-city`}>시 · 도</Label>
            <Select
              id={`${id}-city`}
              options={[
                { value: 'seoul', label: '서울' },
                { value: 'busan', label: '부산' },
              ]}
            />
          </div>
          <div className="nw-fieldset__field">
            <Label htmlFor={`${id}-zip`} optional>
              우편번호
            </Label>
            <Input id={`${id}-zip`} inputMode="numeric" autoComplete="postal-code" />
          </div>
        </Fieldset>
      </div>
    );
  },
};
