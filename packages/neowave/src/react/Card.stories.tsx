import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from './Card';
import type { CardVariant } from './Card';
import { Button } from './Button';
import { Badge } from './Badge';
import { Icon } from './Icon';
import { Input } from './Input';
import { Label } from './Fieldset';
import type { Size } from './utils';

const VARIANTS: CardVariant[] = ['normal', 'border', 'dash', 'ghost', 'tile'];
const SIZES: Size[] = ['xs', 'sm', 'md', 'lg', 'xl'];

/**
 * 데모용 커버.
 *
 * 색을 직접 박지 않고 테마 색으로 칠한다 — 툴바에서 테마를 바꾸면 함께 바뀐다.
 * `Card.Figure`는 이미지뿐 아니라 어떤 요소든 감쌀 수 있다.
 */
const Cover = ({ className = 'ex-h-40 ex-w-full', style }: { className?: string; style?: CSSProperties }) => (
  <div className={className} style={{ background: 'var(--nw-tone-2)', ...style }} />
);

const meta: Meta<typeof Card> = {
  title: 'Data Display/Card',
  component: Card,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        'Header · Body · Footer로 구성하는 카드. Header에는 제목과 보조 동작, Body에는 본문, Footer에는 취소·확인 등의 액션을 배치합니다. Header와 Footer는 각각 생략할 수 있습니다.',
      cssClass: 'nw-card',
      props: [
        { name: 'variant', type: 'normal | border | dash | ghost | tile', defaultValue: 'normal', description: 'tile: 격자 · 목록의 한 칸 — 얇은 선, 작은 모서리, 그림자 없음' },
        { name: 'selected', type: 'boolean', description: '고른 카드 — 선택 색 테두리와 옅은 바탕. as="button"이면 aria-pressed도' },
        { name: 'as', type: 'ElementType', defaultValue: "'div'", description: "카드 전체가 누르는 자리면 'button', 목록의 한 칸이면 'li'" },
        { name: 'size', type: 'xs | sm | md | lg | xl', defaultValue: 'md', description: '안쪽 여백' },
        { name: 'side', type: 'boolean', defaultValue: 'false', description: '이미지를 옆에 붙인다' },
        { name: 'zoom', type: 'boolean', defaultValue: 'false', description: '마우스를 올리면 커버 이미지가 살짝 커진다' },
        { name: 'Card.Header', type: 'ReactNode', description: '선택 영역. 제목·설명·닫기 버튼 등' },
        { name: 'Card.Body', type: 'ReactNode', description: '본문 영역. Header와 Footer의 형제로 배치' },
        { name: 'Card.Footer', type: 'ReactNode', description: '선택 영역. 취소·삭제·확인 등 하단 액션' },
        { name: 'Card.Footer.align', type: 'start | center | end | between', defaultValue: 'center' },
        { name: 'Card.Header.icon', type: 'ReactNode', description: '머리 끝의 장식 아이콘 — 흐린 색, 화면 낭독기에는 숨김' },
        { name: 'Card.Title.size', type: "'auto' | 'sm'", defaultValue: "'auto'", description: 'sm: 여백은 그대로 두고 제목만 본문 크기(14px) — 대시보드 패널' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: VARIANTS },
    size: { control: 'select', options: SIZES },
    side: { control: 'boolean' },
    zoom: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: '기본형 · Header + Body + Footer',
  render: function DefaultCard(args) {
    const [visible, setVisible] = useState(true);
    const [confirmed, setConfirmed] = useState(false);
    if (!visible)
      return (
        <Button variant="surface" onClick={() => setVisible(true)}>
          카드 다시 보기
        </Button>
      );
    return (
      <Card {...args} className="ex-max-md">
        <Card.Header>
          <Card.Title>프로젝트 검토</Card.Title>
          <Button
            variant="ghost"
            size="sm"
            shape="circle"
            aria-label="카드 닫기"
            onClick={() => setVisible(false)}
          >
            <Icon name="x" size={16} />
          </Button>
        </Card.Header>
        <Card.Body>
          <p>웹사이트 리뉴얼의 최종 시안을 확인하고 검토를 완료해 주세요.</p>
          <dl className="ex-text-sm" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 24, rowGap: 8 }}>
            <dt className="ex-muted">담당 팀</dt>
            <dd>디자인팀</dd>
            <dt className="ex-muted">검토 항목</dt>
            <dd>화면 12개 · 컴포넌트 8개</dd>
          </dl>
          {confirmed && (
            <p role="status" className="ex-text-sm">
              검토를 완료했습니다.
            </p>
          )}
        </Card.Body>
        <Card.Footer>
          <Button variant="surface" onClick={() => setConfirmed(false)}>
            취소
          </Button>
          <Button color="primary" onClick={() => setConfirmed(true)} disabled={confirmed}>
            확인
          </Button>
        </Card.Footer>
      </Card>
    );
  },
};

/** Card.Header를 생략하면 Body부터 시작합니다. */
export const WithoutHeader: Story = {
  name: 'Header 없음 · Body + Footer',
  render: function WithoutHeaderCard() {
    const [saved, setSaved] = useState(false);
    return (
      <Card className="ex-max-md">
        <Card.Body>
          <div className="ex-center" style={{ width: '2.5rem', height: '2.5rem', borderRadius: 'var(--nw-radius-pill)', background: 'var(--nw-elevated)' }}>
            <Icon name="folder" size={20} />
          </div>
          <Card.Title>새 프로젝트를 시작하세요</Card.Title>
          <p className="ex-muted">작업과 파일을 한곳에 모으고 팀원과 함께 진행할 수 있습니다.</p>
          {saved && <p role="status">예제 프로젝트가 생성되었습니다.</p>}
        </Card.Body>
        <Card.Footer>
          <Button variant="surface" onClick={() => setSaved(false)}>
            취소
          </Button>
          <Button color="primary" onClick={() => setSaved(true)} disabled={saved}>
            프로젝트 만들기
          </Button>
        </Card.Footer>
      </Card>
    );
  },
};

/** Card.Footer가 없으면 하단 구분선과 액션 영역도 없습니다. */
export const WithoutFooter: Story = {
  name: 'Footer 없음 · Header + Body',
  render: () => (
    <Card className="ex-max-md">
      <Card.Header>
        <Card.Title>프로젝트 정보</Card.Title>
        <Badge variant="outline" size="sm">
          진행 중
        </Badge>
      </Card.Header>
      <Card.Body>
        <dl className="ex-text-sm" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 24, rowGap: 12 }}>
          <dt className="ex-muted">프로젝트</dt>
          <dd>웹사이트 리뉴얼</dd>
          <dt className="ex-muted">담당 팀</dt>
          <dd>디자인팀</dd>
          <dt className="ex-muted">참여 인원</dt>
          <dd>4명</dd>
        </dl>
      </Card.Body>
    </Card>
  ),
};

export const BodyOnly: Story = {
  name: 'Body만 사용',
  render: () => (
    <Card className="ex-max-sm">
      <Card.Body>
        <div className="ex-row ex-nowrap ex-justify-between">
          <span className="ex-note">이번 달 완료한 작업</span>
          <Icon name="check" size={18} />
        </div>
        <strong className="ex-text-3xl ex-strong" style={{ letterSpacing: 'var(--nw-tracking-tight)' }}>
          128<span className="ex-note" style={{ marginLeft: 4, fontWeight: 400 }}>개</span>
        </strong>
        <p className="ex-note">지난달보다 24개 더 완료했습니다.</p>
      </Card.Body>
    </Card>
  ),
};

/** Body의 폼과 Footer의 제출 버튼을 form 속성으로 연결합니다. */
export const EditForm: Story = {
  name: '입력 폼 · 취소와 저장',
  render: function EditCard() {
    const formId = useId();
    const inputId = useId();
    const [saved, setSaved] = useState('웹사이트 리뉴얼');
    const [name, setName] = useState(saved);
    const [message, setMessage] = useState('');
    return (
      <Card className="ex-max-md">
        <Card.Header>
          <Card.Title>프로젝트 설정</Card.Title>
        </Card.Header>
        <Card.Body>
          <form
            id={formId}
            className="ex-grid ex-gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim()) return;
              setSaved(name.trim());
              setName(name.trim());
              setMessage('프로젝트 이름을 저장했습니다.');
            }}
          >
            <Label htmlFor={inputId}>프로젝트 이름</Label>
            <Input
              id={inputId}
              className="ex-w-full"
              required
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setMessage('');
              }}
            />
            <p className="ex-note">팀원에게 표시되는 이름입니다.</p>
            {message && (
              <p role="status" className="ex-text-sm">
                {message}
              </p>
            )}
          </form>
        </Card.Body>
        <Card.Footer>
          <Button
            variant="surface"
            onClick={() => {
              setName(saved);
              setMessage('변경사항을 취소했습니다.');
            }}
          >
            취소
          </Button>
          <Button color="primary" type="submit" form={formId} disabled={!name.trim()}>
            저장
          </Button>
        </Card.Footer>
      </Card>
    );
  },
};

export const Variants: Story = {
  name: '표면과 테두리',
  render: () => (
    <div className="ex-row ex-items-stretch ex-gap-4">
      {VARIANTS.map((variant) => (
        <Card key={variant} variant={variant} style={{ width: '16rem' }}>
          <Card.Header>
            <Card.Title>{variant}</Card.Title>
          </Card.Header>
          <Card.Body>
            <p className="ex-note">variant=&quot;{variant}&quot;</p>
          </Card.Body>
          <Card.Footer>
            <Badge variant="outline" size="sm">
              {variant}
            </Badge>
          </Card.Footer>
        </Card>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  name: '영역별 여백',
  render: () => (
    <div className="ex-row ex-items-start ex-gap-4">
      {SIZES.map((size) => (
        <Card key={size} variant="border" size={size} style={{ width: '13rem' }}>
          <Card.Header>
            <Card.Title>{size}</Card.Title>
          </Card.Header>
          <Card.Body>
            <p>여백이 달라집니다.</p>
          </Card.Body>
          <Card.Footer>
            <span className="ex-caption">{size} 여백</span>
          </Card.Footer>
        </Card>
      ))}
    </div>
  ),
};

export const WithImage: Story = {
  name: '커버와 세 영역',
  render: () => (
    <Card className="ex-max-sm">
      <Card.Figure>
        <Cover />
      </Card.Figure>
      <Card.Header>
        <Card.Title>
          신제품 출시
          <Badge color="secondary" size="sm">
            NEW
          </Badge>
        </Card.Title>
      </Card.Header>
      <Card.Body>
        <p>이미지는 Card.Figure로 감쌉니다.</p>
      </Card.Body>
      <Card.Footer>
        <Button color="primary">자세히</Button>
      </Card.Footer>
    </Card>
  ),
};

/**
 * 클릭할 수 있는 카드(role="link" · role="button" · tabIndex)는 마우스를 올리면 떠오르고 누르면 살짝 눌린다.
 * `zoom`을 켜면 커버 이미지가 카드 안에서 살짝 커진다.
 */
export const Clickable: Story = {
  name: '클릭할 수 있는 카드 · zoom',
  render: function ClickableCards() {
    const [opened, setOpened] = useState<string | null>(null);
    return (
      <div className="ex-stack">
        <div className="ex-row ex-items-stretch ex-gap-4">
          {(['기본', 'zoom'] as const).map((name) => (
            <Card
              key={name}
              zoom={name === 'zoom'}
              role="link"
              tabIndex={0}
              aria-label={`${name} 카드 열기`}
              style={{ width: '16rem' }}
              onClick={() => setOpened(name)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setOpened(name);
              }}
            >
              <Card.Figure>
                <Cover />
              </Card.Figure>
              <Card.Body>
                <Card.Title>{name}</Card.Title>
                <p className="ex-note">{name === 'zoom' ? 'zoom · 이미지가 커진다' : '떠오르고 눌린다'}</p>
              </Card.Body>
            </Card>
          ))}
        </div>
        <p role="status" className="ex-text-sm">
          {opened ? `${opened} 카드를 열었습니다.` : '카드를 눌러 보세요.'}
        </p>
      </div>
    );
  },
};

/**
 * `selected` — 고른 카드. 카드 전체가 누르는 자리면 `as="button"`(`aria-pressed`가 함께 붙는다), 격자의 작은 칸은 `variant="tile"`.
 * 안의 버튼 하나가 카드를 대표하면 그 버튼에 `data-card-focus`를 준다.
 */
export const Selected: Story = {
  name: '고른 카드 · selected · tile',
  render: function SelectedCards() {
    const [kind, setKind] = useState('design');
    const [open, setOpen] = useState(true);
    const kinds = [
      { id: 'design', label: '디자인', icon: 'palette' as const },
      { id: 'code', label: '개발', icon: 'code-xml' as const },
      { id: 'video', label: '영상', icon: 'video' as const },
    ];
    return (
      <div className="ex-stack ex-gap-4" style={{ width: 'min(26rem, 90vw)' }}>
        <div className="ex-grid ex-gap-2" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }} role="group" aria-label="분류">
          {kinds.map((item) => (
            <Card
              key={item.id}
              as="button"
              variant="tile"
              selected={kind === item.id}
              style={{ alignItems: 'center', gap: 6, padding: '14px 8px 12px' }}
              onClick={() => setKind(item.id)}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </Card>
          ))}
        </div>
        <Card size="sm" selected={open}>
          <Card.Body>
            <Card.Title>분기 보고서</Card.Title>
            <div className="ex-row">
              <Button size="sm" variant="surface" data-card-focus="" aria-pressed={open} onClick={() => setOpen((on) => !on)}>
                {open ? '고름' : '고르기'}
              </Button>
            </div>
          </Card.Body>
        </Card>
      </div>
    );
  },
};

/** 이미지를 옆에 붙이는 가로 배치 */
export const Side: Story = {
  name: '가로 배치',
  render: () => (
    <Card side variant="border" className="ex-max-lg">
      <Card.Figure>
        <Cover className="ex-h-full ex-w-16 ex-sm-w-32" />
      </Card.Figure>
      <div className="ex-stack ex-grow ex-gap-0">
        <Card.Header>
          <Card.Title>가로 배치</Card.Title>
        </Card.Header>
        <Card.Body>
          <p>커버 옆에 Header · Body · Footer를 배치합니다.</p>
        </Card.Body>
        <Card.Footer>
          <Badge variant="outline" size="sm">
            디자인 가이드
          </Badge>
        </Card.Footer>
      </div>
    </Card>
  ),
};

export const ActionAlignment: Story = {
  name: 'Footer 액션 정렬',
  render: () => (
    <div className="ex-row ex-items-stretch ex-gap-4">
      {(['start', 'center', 'end', 'between'] as const).map((align) => (
        <Card key={align} variant="border" style={{ width: '16rem' }}>
          <Card.Header>
            <Card.Title>{align}</Card.Title>
          </Card.Header>
          <Card.Body>
            <p className="ex-note">Footer 버튼 정렬</p>
          </Card.Body>
          <Card.Footer align={align}>
            <Button size="sm" variant="surface">
              취소
            </Button>
            <Button size="sm" color="primary">
              확인
            </Button>
          </Card.Footer>
        </Card>
      ))}
    </div>
  ),
};

/** 대시보드 패널 — `Card.Title size="sm"`(여백은 그대로, 제목만 작게) + `Card.Header icon`(끝에 흐린 아이콘) */
export const DashboardPanel: Story = {
  render: () => (
    <div className="ex-grid ex-gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))', maxWidth: '40rem' }}>
      <Card variant="border">
        <Card.Header icon={<Icon name="chart-line" size={16} />}>
          <Card.Title level="h3" size="sm">
            작업 완료 추이
          </Card.Title>
        </Card.Header>
        <Card.Body>
          <p className="ex-text-sm">이번 주 176개 완료 · 지난주보다 28% 늘었습니다.</p>
        </Card.Body>
      </Card>
      <Card variant="border">
        <Card.Header icon={<Icon name="users" size={16} />}>
          <Card.Title level="h3" size="sm">
            팀 업무 분포
          </Card.Title>
        </Card.Header>
        <Card.Body>
          <p className="ex-text-sm">멤버 4명이 프로젝트 4개를 맡고 있습니다.</p>
        </Card.Body>
      </Card>
    </div>
  ),
};
