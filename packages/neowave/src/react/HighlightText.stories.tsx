import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { HighlightText, splitHighlight } from './HighlightText';
import { Icon } from './Icon';
import { Input } from './Input';
import { List } from './List';

const PEOPLE = [
  { id: 'a', name: '김하린', email: 'harin.kim@neowave.example' },
  { id: 'b', name: '박서준', email: 'seojun.park@neowave.example' },
  { id: 'c', name: '이도윤', email: 'doyun.lee@neowave.example' },
  { id: 'd', name: 'Kim Minji', email: 'minji@partner.example' },
];

const meta: Meta<typeof HighlightText> = {
  title: 'Data Display/HighlightText',
  component: HighlightText,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '검색어와 겹치는 부분을 <mark>로 강조한다. 대소문자를 가리지 않고 모두 찾으며, 여러 말을 따로 강조할 수 있다. 퍼지 검색은 글자 자리(indices)로, 모양은 바탕 · 바탕+굵게 · 굵게 · 밑줄 넷, 문서 안 찾기는 지금 보는 곳(activeIndex)을 진하게.',
      cssClass: 'nw-highlight-text',
      props: [
        { name: 'text', type: 'string', description: '원문' },
        { name: 'query', type: 'string | string[]', description: '찾는 말. 배열이면 각 말을 따로' },
        { name: 'indices', type: 'number[]', description: '강조할 글자 자리(퍼지 검색). 주면 query보다 앞선다' },
        { name: 'variant', type: 'tint | strong | bold | underline', defaultValue: 'tint', description: '바탕 · 바탕+굵게 · 굵게만 · 밑줄만' },
        { name: 'activeIndex', type: 'number', description: '지금 보는 강조(0부터) — aria-current, 진한 바탕' },
        { name: 'markClassName', type: 'string' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 검색칸에 입력하면 이름과 이메일에서 겹치는 부분이 강조된다 */
export const Default: Story = {
  render: () => {
    const [query, setQuery] = useState('kim');
    const needle = query.trim().toLowerCase();
    const shown = PEOPLE.filter((p) => !needle || `${p.name} ${p.email}`.toLowerCase().includes(needle));
    return (
      <div className="ex-stack" style={{ maxWidth: 360 }}>
        <Input type="search" aria-label="사람 찾기" placeholder="이름이나 이메일" value={query} onChange={(e) => setQuery(e.target.value)} />
        <List
          items={shown.map((p) => ({
            id: p.id,
            content: (
              <span className="ex-stack" style={{ gap: 2 }}>
                <HighlightText text={p.name} query={query} />
                <HighlightText className="ex-caption" text={p.email} query={query} />
              </span>
            ),
          }))}
        />
      </div>
    );
  },
};

/** 배열로 주면 띄어 쓴 말을 각각 강조한다 */
export const Words: Story = {
  render: () => (
    <p style={{ maxWidth: 420 }}>
      <HighlightText
        text="상태 페이지에서 실시간 장애와 점검 일정을 확인할 수 있습니다. 상태 페이지에서 이메일 알림도 구독할 수 있습니다."
        query={'상태 알림'.split(/\s+/)}
      />
    </p>
  ),
};

/** 모양 넷 — tint(기본) · strong(파일 · 코드 검색) · bold(자동 완성: 입력한 말을 굵게) · underline(선택 바탕이 있는 행 위) */
export const Variants: Story = {
  render: () => (
    <div className="ex-stack" style={{ maxWidth: 420 }}>
      {(['tint', 'strong', 'bold', 'underline'] as const).map((variant) => (
        <p key={variant} style={{ margin: 0 }}>
          <span className="ex-caption" style={{ display: 'inline-block', width: 80 }}>
            {variant}
          </span>
          <HighlightText variant={variant} text="디자인 시스템 토큰 정리" query="시스템" />
        </p>
      ))}
    </div>
  ),
};

const FILES = ['src/react/Button.tsx', 'src/react/HighlightText.tsx', 'src/styles/components/button.css', 'src/react/motion/useReducedMotion.ts', 'tests/HighlightText.test.tsx'];

/** 순서대로 모두 들어 있으면 맞다(퍼지) — 맞춘 글자 자리를 돌려준다 */
function fuzzy(text: string, query: string): number[] | null {
  const needle = query.replace(/\s+/g, '').toLowerCase();
  if (!needle) return [];
  const hay = text.toLowerCase();
  const hits: number[] = [];
  let from = 0;
  for (const char of needle) {
    const at = hay.indexOf(char, from);
    if (at < 0) return null;
    hits.push(at);
    from = at + 1;
  }
  return hits;
}

/** 퍼지 검색 — 빠른 열기처럼 떨어져 있는 글자를 맞춘다. 맞춘 자리(indices)를 strong 모양으로 */
export const Fuzzy: Story = {
  render: () => {
    const [query, setQuery] = useState('hltx');
    const rows = FILES.map((path) => ({ path, hits: fuzzy(path, query) })).filter((row) => row.hits);
    return (
      <div className="ex-stack" style={{ maxWidth: 400 }}>
        <Input type="search" aria-label="파일 찾기" placeholder="파일 이름" value={query} onChange={(e) => setQuery(e.target.value)} />
        <List
          items={rows.map((row) => ({
            id: row.path,
            leading: <Icon name="file" size={16} />,
            content: <HighlightText variant="strong" text={row.path} indices={row.hits ?? []} />,
          }))}
        />
      </div>
    );
  },
};

const ARTICLE =
  '토큰은 색 · 글자 · 간격을 이름으로 묶는다. 토큰 이름은 역할을 말하고, 값은 테마가 정한다. 화면은 토큰만 쓰고 값을 직접 적지 않는다. 새 토큰은 기본값이 지금 값과 같게 더한다.';

/** 문서 안 찾기 — 모든 곳을 옅게, 지금 보는 곳(activeIndex)을 진하게. ↑↓ 버튼으로 옮긴다 */
export const FindInPage: Story = {
  render: () => {
    const [query, setQuery] = useState('토큰');
    const [current, setCurrent] = useState(0);
    const total = ((splitHighlight(ARTICLE, query)?.length ?? 1) - 1) / 2;
    const at = total ? Math.min(current, total - 1) : 0;
    const move = (step: number) => setCurrent((at + step + total) % total);
    return (
      <div className="ex-stack" style={{ maxWidth: 440 }}>
        <div className="ex-row">
          <Input
            type="search"
            aria-label="문서에서 찾기"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCurrent(0);
            }}
          />
          <span className="ex-caption" aria-live="polite" style={{ whiteSpace: 'nowrap' }}>
            {total ? `${at + 1}/${total}` : '0/0'}
          </span>
          <Button size="sm" variant="ghost" shape="square" aria-label="이전 찾기" disabled={!total} onClick={() => move(-1)}>
            <Icon name="chevron-up" size={16} />
          </Button>
          <Button size="sm" variant="ghost" shape="square" aria-label="다음 찾기" disabled={!total} onClick={() => move(1)}>
            <Icon name="chevron-down" size={16} />
          </Button>
        </div>
        <p style={{ margin: 0, lineHeight: 1.8 }}>
          <HighlightText text={ARTICLE} query={query} activeIndex={at} />
        </p>
      </div>
    );
  },
};
