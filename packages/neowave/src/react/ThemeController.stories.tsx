import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemeController } from './ThemeController';
import { Button } from './Button';
import { Card } from './Card';
import { Badge } from './Badge';
import { Alert } from './Alert';

const meta: Meta<typeof ThemeController> = {
  title: 'Actions/ThemeController',
  component: ThemeController,
  parameters: {
    layout: 'padded',
    gallery: {
      description: 'NEOWAVE 라이트·다크 테마를 전환한다. 선택한 테마를 저장해 다음 방문에도 유지한다.',
      props: [
        { name: 'variant', type: 'select | dropdown | toggle | segmented | swatches', defaultValue: 'select', description: 'segmented · swatches의 mode는 light · dark · system' },
        { name: 'size', type: 'sm | md | lg', description: 'segmented 버튼(기본 sm) · swatches 칩(기본 md) 크기' },
        { name: 'block', type: 'boolean', defaultValue: 'false', description: 'segmented를 줄 폭에 꽉 채운다' },
        { name: 'themes', type: 'readonly string[]', defaultValue: "NEOWAVE_THEMES ('neowave-light', 'neowave-dark')", description: '고를 수 있는 테마' },
        { name: 'storageKey', type: 'string | null', defaultValue: "'neowave-theme'", description: 'null이면 저장하지 않는다' },
        { name: 'onChange', type: '(theme: string) => void' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: ['select', 'dropdown', 'toggle'] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * 고른 테마를 `<html data-theme>`에 적고 localStorage에 저장한다.
 * `--nw-*` 토큰이 `[data-theme]`에 따라 바뀌므로 화면 전체가 함께 전환된다.
 *
 * 참고: Storybook 툴바의 Theme과 이 컴포넌트는 같은 `data-theme` 속성을 건드린다.
 */
export const Default: Story = {
  args: { variant: 'select' },
};

export const Variants: Story = {
  render: () => (
    <div className="ex-row ex-gap-8">
      {(['select', 'dropdown', 'toggle'] as const).map((variant) => (
        <div key={variant} className="ex-stack ex-gap-2 ex-items-center">
          <ThemeController variant={variant} storageKey={null} />
          <span className="ex-caption">{variant}</span>
        </div>
      ))}
    </div>
  ),
};

/** 고를 수 있는 테마를 좁힌다 */
export const LimitedThemes: Story = {
  args: {
    variant: 'dropdown',
    themes: ['light', 'dark', 'nord', 'dracula', 'retro', 'cyberpunk'],
    storageKey: null,
  },
};

/** 밝은 테마와 어두운 테마 둘만 오간다 */
export const LightDarkToggle: Story = {
  args: { variant: 'toggle', storageKey: null },
};

/** 테마를 바꾸면 아래 컴포넌트들이 함께 바뀐다 */
export const Preview: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4">
      <ThemeController variant="dropdown" storageKey={null} />

      <div className="ex-row ex-gap-2">
        <Button color="primary">primary</Button>
        <Button color="secondary">secondary</Button>
        <Button color="accent">accent</Button>
        <Button variant="outline">outline</Button>
      </div>

      <div className="ex-row ex-gap-2">
        <Badge color="primary">primary</Badge>
        <Badge color="success" variant="soft">success</Badge>
        <Badge color="error" variant="outline">error</Badge>
      </div>

      <Alert color="info" description="테마를 바꾸면 색이 함께 바뀝니다." />

      <Card variant="border" style={{ width: '18rem' }}>
        <Card.Body>
          <Card.Title>카드 제목</Card.Title>
          <p className="ex-note">표면 색과 모서리도 테마를 따릅니다.</p>
        </Card.Body>
      </Card>
    </div>
  ),
};

/** segmented — 라이트 · 다크 · 시스템을 버튼 묶음으로(설정 시트). block이면 줄 폭에 꽉 찬다 */
export const Segmented: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4 ex-max-sm">
      <ThemeController axis="mode" variant="segmented" storageKey={null} />
      <ThemeController axis="mode" variant="segmented" block size="md" storageKey={null} />
    </div>
  ),
};

/** swatches — 스타일 테마 · 브랜드 색을 색 칩으로 고른다(칩 이름은 화면 낭독기 이름이자 툴팁) */
export const Swatches: Story = {
  render: () => (
    <div className="ex-stack ex-gap-4">
      <ThemeController axis="theme" variant="swatches" size="lg" storageKey={null} />
      <ThemeController axis="brand" variant="swatches" storageKey={null} />
      <ThemeController axis="mode" variant="swatches" storageKey={null} />
    </div>
  ),
};
