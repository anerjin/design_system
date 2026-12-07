import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Footer } from './Footer';
import { Link } from './Link';

const meta: Meta<typeof Footer> = {
  title: 'Layout/Footer',
  component: Footer,
  parameters: {
    layout: 'fullscreen',
    gallery: {
      description: '페이지 하단. 열 단위로 링크를 묶거나 한 줄 저작권 표시로 쓴다.',
      cssClass: 'nw-footer',
      props: [
        { name: 'direction', type: 'horizontal | vertical', defaultValue: 'horizontal' },
        { name: 'center', type: 'boolean', defaultValue: 'false', description: '한 줄 저작권 표시용' },
        { name: 'brand', type: 'ReactNode', description: '맨 앞 넓은 열(로고 · 소개) — 넉넉하면 두 칸' },
        { name: 'bottom', type: 'ReactNode', description: '맨 아래 줄(저작권 · 약관) — 위 구분선, 양 끝 정렬' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'select', options: ['horizontal', 'vertical'] },
    center: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Footer style={{ background: 'var(--nw-elevated)', padding: '40px' }}>
      <nav>
        <Footer.Title>서비스</Footer.Title>
        <Link hoverOnly href="#">
          브랜딩
        </Link>
        <Link hoverOnly href="#">
          디자인
        </Link>
        <Link hoverOnly href="#">
          마케팅
        </Link>
      </nav>
      <nav>
        <Footer.Title>회사</Footer.Title>
        <Link hoverOnly href="#">
          소개
        </Link>
        <Link hoverOnly href="#">
          채용
        </Link>
        <Link hoverOnly href="#">
          문의
        </Link>
      </nav>
      <nav>
        <Footer.Title>약관</Footer.Title>
        <Link hoverOnly href="#">
          이용약관
        </Link>
        <Link hoverOnly href="#">
          개인정보 처리방침
        </Link>
      </nav>
    </Footer>
  ),
};

export const Dark: Story = {
  render: () => (
    <Footer style={{ background: 'var(--nw-neutral)', padding: '40px', color: 'var(--nw-neutral-content)' }}>
      <nav>
        <Footer.Title>제품</Footer.Title>
        <Link hoverOnly href="#">
          컴포넌트
        </Link>
        <Link hoverOnly href="#">
          테마
        </Link>
      </nav>
      <nav>
        <Footer.Title>지원</Footer.Title>
        <Link hoverOnly href="#">
          문서
        </Link>
        <Link hoverOnly href="#">
          GitHub
        </Link>
      </nav>
    </Footer>
  ),
};

/** 저작권 한 줄짜리 푸터 */
export const Centered: Story = {
  render: () => (
    <Footer center className="ex-p-4" style={{ background: 'var(--nw-surface)' }}>
      <aside className="ex-row ex-gap-2 ex-nowrap ex-items-center">
        <Icon name="box" size="1em" className="ex-text-xl" />
        <p>NEOWAVE — © 2026 모든 권리 보유</p>
      </aside>
    </Footer>
  ),
};

export const Vertical: Story = {
  render: () => (
    <Footer direction="vertical"  style={{ background: 'var(--nw-elevated)', padding: '40px' }}>
      <nav>
        <Footer.Title>링크</Footer.Title>
        <Link hoverOnly href="#">
          문서
        </Link>
        <Link hoverOnly href="#">
          블로그
        </Link>
      </nav>
    </Footer>
  ),
};

/** 위쪽에 링크 묶음, 아래쪽에 저작권을 두는 흔한 구성 */
export const TwoRows: Story = {
  render: () => (
    <div>
      <Footer style={{ background: 'var(--nw-neutral)', padding: '40px', color: 'var(--nw-neutral-content)' }}>
        <nav>
          <Footer.Title>서비스</Footer.Title>
          <Link hoverOnly href="#">
            브랜딩
          </Link>
          <Link hoverOnly href="#">
            디자인
          </Link>
        </nav>
        <nav>
          <Footer.Title>회사</Footer.Title>
          <Link hoverOnly href="#">
            소개
          </Link>
          <Link hoverOnly href="#">
            채용
          </Link>
        </nav>
      </Footer>
      <Footer center  style={{ background: 'var(--nw-neutral)', paddingInline: '40px', paddingBlock: '16px', color: 'var(--nw-neutral-content)' }}>
        <p>© 2026 NEOWAVE</p>
      </Footer>
    </div>
  ),
};

/** brand · bottom — 서비스 사이트 푸터: 로고 열 + 링크 열 + 저작권 줄 */
export const Site: Story = {
  render: () => (
    <Footer
      brand={
        <>
          <strong className="ex-text-base">NEOWAVE</strong>
          <p>회색 바탕 위에 움직임을 얹은 디자인 시스템. 컴포넌트에서 페이지까지 같은 문법으로 만듭니다.</p>
        </>
      }
      bottom={
        <>
          <p>© 2026 NEOWAVE · 가상의 서비스입니다</p>
          <nav aria-label="약관">
            <Link hoverOnly href="#privacy">개인정보처리방침</Link>
            <Link hoverOnly href="#terms">이용약관</Link>
          </nav>
        </>
      }
    >
      {[
        { title: '제품', links: ['컴포넌트', '모듈', '레이아웃'] },
        { title: '자료', links: ['문서', '변경 기록', '디자인 토큰'] },
        { title: '회사', links: ['소개', '채용', '문의'] },
      ].map((column) => (
        <nav key={column.title} aria-label={column.title}>
          <Footer.Title>{column.title}</Footer.Title>
          {column.links.map((label) => (
            <Link key={label} hoverOnly href={`#${label}`}>
              {label}
            </Link>
          ))}
        </nav>
      ))}
    </Footer>
  ),
};
