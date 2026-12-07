import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { Input } from './Input';

const meta: Meta<typeof EmptyState> = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '목록·검색·패널이 비었을 때의 안내. 아이콘 → 제목 → 설명 → 버튼 순서이고, 점선 상자·옅은 바탕·크기 세 단계·왼쪽 정렬을 고른다. 검색 결과처럼 바뀌는 빈 상태에는 role="status"를 넘긴다.',
      cssClass: 'nw-empty-state',
      props: [
        { name: 'icon', type: 'ReactNode' },
        { name: 'title', type: 'ReactNode' },
        { name: 'titleAs', type: "'p' | 'h2' | 'h3' | 'h4'", defaultValue: 'p' },
        { name: 'description', type: 'ReactNode' },
        { name: 'actions', type: 'ReactNode' },
        { name: 'variant', type: 'plain | dashed | soft | card', defaultValue: 'plain', description: 'card는 캔버스 · 지도 위에 뜬 카드' },
        { name: 'fill', type: 'boolean', defaultValue: 'false', description: '부모 높이를 채우고 가운데에 — 빈 편집 칸 · 대화 칸' },
        { name: 'size', type: 'sm | md | lg', defaultValue: 'md' },
        { name: 'align', type: 'center | start', defaultValue: 'center' },
        { name: 'color', type: 'info | success | warning | error' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const NOTES = ['회의록 정리', '디자인 리뷰 메모', '출시 체크리스트'];

/** 검색 결과 — 검색어를 지우면 목록이 돌아온다. 빈 상태는 role="status"로 알린다 */
export const Default: Story = {
  render: () => {
    const [query, setQuery] = useState('예산');
    const found = NOTES.filter((note) => note.includes(query.trim()));
    return (
      <div className="ex-stack" style={{ maxWidth: 420 }}>
        <Input size="sm" type="search" aria-label="노트 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
        {found.length ? (
          <ul>
            {found.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : (
          <EmptyState
            role="status"
            variant="dashed"
            icon={<Icon name="search" />}
            title={`‘${query.trim()}’와 맞는 노트가 없습니다`}
            description="다른 낱말로 찾거나 검색어를 지워 보세요."
            actions={
              <Button size="sm" variant="surface" onClick={() => setQuery('')}>
                검색어 지우기
              </Button>
            }
          />
        )}
      </div>
    );
  },
};

/** 테두리·배경 — plain(기본) · dashed · soft */
export const Variants: Story = {
  render: () => (
    <div className="ex-grid">
      {(['plain', 'dashed', 'soft', 'card'] as const).map((variant) => (
        <EmptyState
          key={variant}
          variant={variant}
          icon={<Icon name="mail" />}
          title="받은 메일이 없습니다"
          description={`variant="${variant}"`}
        />
      ))}
    </div>
  ),
};

/** 크기 — sm은 사이드바·패널, lg는 화면 한가운데 */
export const Sizes: Story = {
  render: () => (
    <div className="ex-grid">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <EmptyState
          key={size}
          size={size}
          variant="dashed"
          icon={<Icon name="sticky-note" />}
          title="아직 노트가 없습니다"
          description="중요한 장면에서 노트를 남겨 보세요."
          actions={
            <Button size={size === 'lg' ? 'md' : 'sm'} color="primary" leftIcon={<Icon name="plus" size={14} />}>
              노트 추가
            </Button>
          }
        />
      ))}
    </div>
  ),
};

/** 결과 화면 — 같은 모양에 color로 아이콘 타일을 칠한다 */
export const Results: Story = {
  render: () => (
    <div className="ex-grid">
      <EmptyState
        color="success"
        icon={<Icon name="check" />}
        title="가입을 마쳤습니다"
        description="환영 메일을 보냈습니다. 메일함을 확인해 주세요."
        actions={<Button size="sm" color="primary">시작하기</Button>}
      />
      <EmptyState
        color="error"
        icon={<Icon name="x" />}
        title="연결하지 못했습니다"
        description="잠시 뒤 다시 시도해 주세요."
        actions={<Button size="sm" variant="surface">다시 시도</Button>}
      />
    </div>
  ),
};

/** 왼쪽 정렬 — 목록 안에 한 줄처럼 놓일 때 */
export const Start: Story = {
  render: () => (
    <EmptyState
      align="start"
      size="sm"
      variant="soft"
      icon={<Icon name="lock" />}
      title="발급한 키가 없습니다"
      description="연동을 시작하려면 새 키를 발급하세요."
      actions={
        <Button size="xs" variant="surface">
          새 키 발급
        </Button>
      }
      style={{ maxWidth: 420 }}
    />
  ),
};

/** `variant="card"` — 캔버스 · 지도 위에 떠 있는 안내 카드(배경 격자 위) */
export const OverCanvas: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        placeItems: 'center',
        height: 320,
        padding: 24,
        borderRadius: 'var(--nw-radius-box)',
        backgroundColor: 'var(--nw-surface)',
        backgroundImage: 'radial-gradient(var(--nw-line-strong) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <EmptyState
        variant="card"
        size="sm"
        style={{ maxWidth: 340 }}
        icon={<Icon name="sticky-note" />}
        title="빈 보드예요"
        description="포스트잇이나 도형을 놓아 생각을 펼쳐 보세요."
        actions={
          <Button size="sm" color="primary">
            포스트잇 놓기
          </Button>
        }
      />
    </div>
  ),
};

/** `fill` — 고른 것이 없는 편집 칸. 칸 높이를 채우고 가운데에 놓인다 */
export const FillPane: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '180px minmax(0, 1fr)',
        height: 300,
        border: '1px solid var(--nw-line)',
        borderRadius: 'var(--nw-radius-box)',
        overflow: 'hidden',
      }}
    >
      <div className="ex-p-4 ex-note" style={{ borderInlineEnd: '1px solid var(--nw-line)' }}>
        메모 목록
      </div>
      <EmptyState
        fill
        size="sm"
        icon={<Icon name="file-text" />}
        title="메모를 골라 주세요"
        description="목록에서 메모를 누르거나 ↑↓로 고르세요."
      />
    </div>
  ),
};

