import type { Meta, StoryObj } from '@storybook/react-vite';
import { MockupCode } from './Mockup';

const meta: Meta<typeof MockupCode> = {
  title: 'Mockup/Code',
  component: MockupCode,
  parameters: {
    layout: 'padded',
    gallery: {
      description: '터미널 출력이나 코드 조각. 줄마다 접두사와 색을 줄 수 있다.',
      cssClass: 'nw-mockup--code',
      props: [
        { name: 'lines', type: 'MockupCodeLine[]', description: 'prefix · content · tone · highlight · diff (· className)' },
        { name: 'title', type: 'ReactNode', description: '위 줄의 이름(파일 이름 · 셸) — 창 버튼과 같은 줄' },
        { name: 'buttons', type: "'mac' | 'windows' | 'none'", defaultValue: "'mac'", description: '창 버튼' },
        { name: 'lineNumbers', type: 'boolean', defaultValue: 'false', description: '줄 번호(1부터). 줄의 prefix가 우선' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[{ prefix: '$', content: 'npm i @neowave/core' }]}
    />
  ),
};

/** 줄마다 색을 줄 수 있다 */
export const Terminal: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[
        { prefix: '$', content: 'npm i @neowave/core' },
        { prefix: '>', content: '의존성 해결 중…', tone: 'warning' },
        { prefix: '>', content: '패키지 1개 설치됨', tone: 'success' },
        { prefix: '$', content: 'npm run build' },
      ]}
    />
  ),
};

/** lineNumbers — 줄 번호를 붙인다 */
export const WithLineNumbers: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lineNumbers
      lines={[
        { content: 'import { Button } from "@neowave/core";' },
        { content: 'import "@neowave/core/styles";' },
        { content: '' },
        { content: 'export default function App() {' },
        { content: '  return <Button color="primary">저장</Button>;' },
        { content: '}' },
      ]}
    />
  ),
};

/** highlight — 한 줄을 강조한다 */
export const HighlightedLine: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lineNumbers
      lines={[
        { content: '/* app.css */' },
        { content: '@import "@neowave/core/styles";' },
        { content: '.panel { background: var(--nw-card); }', highlight: true },
        { content: '' },
        { content: '/* 앱 스타일 */' },
      ]}
    />
  ),
};

export const WithoutPrefix: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      lines={[
        { content: '접두사 없이 코드만 보여줄 수도 있습니다.' },
        { content: 'prefix를 생략하면 됩니다.' },
      ]}
    />
  ),
};

/** title — 창 버튼 줄에 파일 이름을 둔다 */
export const Titled: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      title="theme.ts"
      lineNumbers
      lines={[
        { content: 'import { applyAppearance } from "@neowave/core";' },
        { content: '' },
        { content: 'applyAppearance({ mode: "dark", theme: "swiss" });' },
      ]}
    />
  ),
};

/** diff — 더한 줄 · 뺀 줄을 옅은 바탕과 +/− 표식으로 */
export const Diff: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      title="button.css"
      lines={[
        { content: '.nw-button {' },
        { content: '  padding: 0 1rem;', diff: 'removed' },
        { content: '  padding-inline: var(--nw-control-px);', diff: 'added' },
        { content: '  border-radius: var(--nw-radius-field);', diff: 'added' },
        { content: '}' },
      ]}
    />
  ),
};

/** buttons="windows" — 오른쪽 끝 최소화 · 최대화 · 닫기와 셸 이름 */
export const WindowsTerminal: Story = {
  render: () => (
    <MockupCode
      className="ex-max-xl"
      buttons="windows"
      title="PowerShell"
      lines={[
        { prefix: 'PS>', content: 'npm run build' },
        { prefix: '>', content: 'CSS 빌드 완료', tone: 'success' },
        { prefix: '>', content: '경고 1개 — 토큰 이름을 확인하세요', tone: 'warning' },
      ]}
    />
  ),
};
