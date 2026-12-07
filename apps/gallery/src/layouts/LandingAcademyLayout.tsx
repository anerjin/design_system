import './landing-academy.css';
import { useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  Avatar,
  AvatarLabel,
  Badge,
  Button,
  Card,
  CommandDialog,
  CopyButton,
  Icon,
  Link,
  List,
  type CommandGroup,
} from '@neowave/core';
import { notify } from '../shared/toast';
import { LandingSite, LandingSiteSection, LandingStats, useLandingSite } from './landing-site';
import { ThumbArt } from './thumb-art';
import {
  ACADEMY_FOOTER,
  ACADEMY_INSTRUCTOR,
  ACADEMY_PAGE_ID,
  ACADEMY_SECTIONS,
  CLIENT_LOGOS,
  FOOTER_LINKS,
  HERO_STATS,
  KIND_LABEL,
  LEARNING_PATHS,
  POSTS,
  SKILL_COUNT,
  SKILL_GROUPS,
  STATEMENT,
  TESTIMONIALS,
  type SkillGroup,
} from './landing-academy-data';
import { AcademyPortrait, AcademySignup, SkillInstallModal } from './landing-academy-parts';

/*
 * NW-L-LANDING-ACADEMY — 개발 교육 브랜드 랜딩(가상의 ‘리얼코드’). 강사 한 사람이 이끄는 무료 스킬 · 글 · 기수 강의 사이트.
 *
 *   틀: 고정 폭 박스(landing-site boxed) — 양옆 테두리, 박스 밖은 한 단계 어두운 바탕
 *   머리: 공지 띠 + 로고 옆 메뉴(섹션 추적) + 검색(CommandDialog) · 뉴스레터 · 로그인 · 무료 강의 받기
 *   첫 화면: 머리글 · 큰 제목 · 설명 · 두 버튼 · 숫자 줄(LandingStats rule) | 박스 오른쪽 끝에 붙은 강사 그림 판
 *   주장: 왼쪽 제목 | 오른쪽 문단 셋
 *   스킬: 한 테두리 안 3×2 칸 — 번호 · 이름 · 설명 · 명령 칩(눌러 복사) · ‘…로 시작’(설치 창)
 *   학습 지도: 질문 네 줄 — 왼쪽 태그 · 질문 · 더 보기 | 오른쪽 글 · 영상 세 줄(core List)
 *   기수 강의: 제목 · 강조 설명 · 대기 명단 폼 | 소개 영상 · 숫자
 *   후기 3칸 + 함께하는 회사 12곳, 최신 글과 영상 3×2, 강사 소개 + 무료 이메일 강의 폼
 *   푸터: 링크 칸 넷(브랜드 칸 없음) + 아래 줄 링크 · 이 화면만 바꾸는 테마 버튼(시스템 → 라이트 → 다크)
 */

type ThemeChoice = 'system' | 'light' | 'dark';

const THEME_NEXT: Record<ThemeChoice, ThemeChoice> = { system: 'light', light: 'dark', dark: 'system' };
const THEME_LABEL: Record<ThemeChoice, string> = { system: '시스템 테마', light: '라이트 테마', dark: '다크 테마' };
const THEME_ICON = { system: 'monitor', light: 'sun', dark: 'moon' } as const;

const pad = (index: number) => String(index + 1).padStart(2, '0');

function AcademyBanner() {
  const { demoLink } = useLandingSite();
  return (
    <a
      className="landing-academy-banner"
      href={`#/layout?layout=${ACADEMY_PAGE_ID}`}
      onClick={(event) => demoLink(event, 'AI 코딩 집중 과정')}
    >
      <Badge variant="outline" color="primary" size="xs">
        NEW
      </Badge>
      AI 코딩 집중 과정이 열렸어요
      <Icon name="arrow-right" size={14} />
    </a>
  );
}

function AcademyActions({ onSearch, onFreeCourse }: { onSearch: () => void; onFreeCourse: () => void }) {
  const { jump, demoLink } = useLandingSite();
  return (
    <div className="landing-academy-actions">
      <Button variant="ghost" size="sm" onClick={onSearch} aria-haspopup="dialog">
        검색
      </Button>
      <Button variant="ghost" size="sm" className="landing-academy-actions-extra" onClick={() => jump('about')}>
        뉴스레터
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="landing-academy-actions-extra"
        onClick={(event: MouseEvent) => demoLink(event, '로그인')}
      >
        로그인
      </Button>
      <Button color="primary" size="sm" onClick={onFreeCourse}>
        무료 강의 받기
      </Button>
    </div>
  );
}

function AcademyHero({ onFreeCourse }: { onFreeCourse: () => void }) {
  const uid = useId();
  const { sectionHref, onSectionLink } = useLandingSite();
  return (
    <section className="landing-academy-hero" aria-labelledby={`${uid}-title`}>
      <div className="landing-site-container">
        <div className="landing-academy-hero-copy">
          <p className="landing-academy-eyebrow">진짜 AI 엔지니어링 · {ACADEMY_INSTRUCTOR}</p>
          <h1 id={`${uid}-title`} className="landing-academy-hero-title" tabIndex={-1}>
            엔지니어링 기본기는 낡지 않았습니다.
          </h1>
          <p className="landing-academy-hero-lead">
            오히려 가장 큰 무기입니다. 리얼코드는 코딩 에이전트와 일하는 엔지니어링 과정이에요. 아이디어부터 리뷰를
            마친 코드까지.
          </p>
          <div className="landing-academy-hero-actions">
            <Button size="lg" color="primary" onClick={onFreeCourse}>
              무료 이메일 강의 시작하기
            </Button>
            <Button
              as="a"
              href={sectionHref('skills')}
              size="lg"
              variant="outline"
              rightIcon={<Icon name="arrow-right" size={16} />}
              onClick={(event: MouseEvent) => onSectionLink(event, 'skills')}
            >
              스킬 둘러보기
            </Button>
          </div>
          <LandingStats variant="rule" className="landing-academy-hero-stats" items={HERO_STATS} />
        </div>
      </div>
      {/* Flush with the box's end edge and the band's top and bottom */}
      <AcademyPortrait className="landing-academy-hero-portrait" fade={false} />
    </section>
  );
}

function AcademyStatement() {
  const { sectionId } = useLandingSite();
  return (
    <LandingSiteSection id="start" className="landing-academy-section">
      <div className="landing-academy-statement">
        <h2 id={`${sectionId('start')}-title`} className="landing-academy-h2" tabIndex={-1} data-landing-site-heading="">
          나쁜 코드가 지금처럼 비싼 적은 없었습니다.
        </h2>
        <div className="landing-academy-statement-body">
          {STATEMENT.map((paragraph) => (
            <p key={paragraph.slice(0, 12)}>{paragraph}</p>
          ))}
        </div>
      </div>
    </LandingSiteSection>
  );
}

function AcademySkills({ onStart }: { onStart: (group: SkillGroup) => void }) {
  const { demoLink } = useLandingSite();
  return (
    <LandingSiteSection
      id="skills"
      align="start"
      className="landing-academy-section"
      title="진짜 엔지니어링 과정을, 설치하는 스킬로"
      description="여기 있는 스킬은 모두 무료이고, 명령 한 줄로 설치해 오늘 바로 쓸 수 있어요. 어디서 시작해도 되지만 대부분 메인 흐름부터 시작합니다."
      actions={
        <Button
          variant="outline"
          rightIcon={<Icon name="arrow-right" size={16} />}
          onClick={(event: MouseEvent) => demoLink(event, `스킬 ${SKILL_COUNT}개`)}
        >
          스킬 {SKILL_COUNT}개 모두 보기
        </Button>
      }
    >
      <ul className="landing-academy-cells landing-academy-skills">
        {SKILL_GROUPS.map((group, index) => (
          <li key={group.id} className="landing-academy-cell" data-reveal style={{ '--i': index % 3 } as CSSProperties}>
            <h3 className="landing-academy-skill-title">
              <span className="landing-academy-skill-num">{pad(index)}</span>
              {group.title}
            </h3>
            <p className="landing-academy-skill-text">{group.description}</p>
            <ul className="landing-academy-skill-commands" aria-label={`${group.title} 명령 — 눌러서 복사`}>
              {group.commands.map((command) => (
                <li key={command}>
                  <CopyButton value={command} showValue feedback="bubble" variant="surface" size="xs" />
                </li>
              ))}
            </ul>
            <Button
              className="landing-academy-skill-start"
              variant={group.featured ? 'soft' : 'outline'}
              color={group.featured ? 'primary' : undefined}
              size="sm"
              block
              align="start"
              rightIcon={<Icon name="arrow-right" size={14} />}
              aria-haspopup="dialog"
              onClick={() => onStart(group)}
            >
              <span className="landing-academy-skill-start-label">
                <code>{group.start}</code>로 시작
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </LandingSiteSection>
  );
}

function AcademyPaths() {
  const { sectionId, demoLink } = useLandingSite();
  const pageHref = `#/layout?layout=${ACADEMY_PAGE_ID}`;
  return (
    <LandingSiteSection id="paths" className="landing-academy-section">
      <div className="landing-academy-paths-head">
        <span className="landing-academy-paths-art" aria-hidden="true">
          <Icon name="compass" size={56} />
        </span>
        <div>
          <h2 id={`${sectionId('paths')}-title`} className="landing-academy-h2" tabIndex={-1} data-landing-site-heading="">
            무엇을 하고 싶으세요?
          </h2>
          <p className="landing-academy-lead">
            대부분의 개발자는 빈틈이 생각보다 더 뒤에 있다는 걸 알게 됩니다. 솔직한 쪽을 고르세요.
          </p>
        </div>
        <Button
          variant="outline"
          className="landing-academy-paths-map"
          rightIcon={<Icon name="arrow-right" size={16} />}
          onClick={(event: MouseEvent) => demoLink(event, '전체 지도')}
        >
          전체 지도 보기
        </Button>
      </div>
      <div className="landing-academy-paths">
        {LEARNING_PATHS.map((path) => (
          <article key={path.id} className="landing-academy-path" data-reveal aria-labelledby={`${sectionId(path.id)}-q`}>
            <div className="landing-academy-path-question">
              <Badge size="sm" variant="soft">
                {path.tag}
              </Badge>
              <h3 id={`${sectionId(path.id)}-q`}>{path.question}</h3>
              <p className="landing-academy-more">
                <Link hoverOnly arrow color="neutral" href={pageHref} onClick={(event) => demoLink(event, path.more)}>
                  {path.more}
                </Link>
              </p>
            </div>
            <List
              variant="plain"
              className="landing-academy-path-links"
              aria-label={`${path.tag} 글과 영상`}
              items={path.links.map((link) => ({
                id: link.title,
                leading: (
                  <Badge size="sm" variant="outline" className="landing-academy-kind">
                    {KIND_LABEL[link.kind]}
                  </Badge>
                ),
                content: link.title,
                trailing: <Icon name="arrow-right" size={16} />,
                href: pageHref,
                onClick: (event) => demoLink(event, link.title),
              }))}
            />
          </article>
        ))}
      </div>
    </LandingSiteSection>
  );
}

function AcademyCohort() {
  const { sectionId, demoLink } = useLandingSite();
  return (
    <LandingSiteSection id="cohort" className="landing-academy-section">
      <div className="landing-academy-cohort">
        <div className="landing-academy-cohort-copy">
          <p className="landing-academy-eyebrow">기수제 강의</p>
          <h2 id={`${sectionId('cohort')}-title`} className="landing-academy-cohort-title" tabIndex={-1} data-landing-site-heading="">
            진짜 엔지니어를 위한 소프트웨어 공장
          </h2>
          <p className="landing-academy-cohort-lead">
            진짜 엔지니어링 실력으로 큰 규모의 코드를 내보내고, 스스로 나아지는 코드베이스를 지키세요.
          </p>
          <div className="landing-academy-cohort-waitlist">
            <Badge color="success" variant="soft" size="sm">
              대기 명단 열림
            </Badge>
            <h3>다음 기수에 가장 먼저 들어오세요</h3>
            <p>
              기수 사이에는 등록이 닫히고, 자리는 대기 명단 순서로 돌아가요. 등록하면 일정이 정해지는 즉시 비용 승인에
              필요한 자료와 함께 알려 드려요.
            </p>
            <AcademySignup
              submitLabel="대기 명단 등록"
              doneMessage={(email) => `대기 명단에 올렸어요. 일정이 정해지면 ${email}로 알려 드릴게요.`}
            />
            <p className="landing-academy-fine">스팸은 보내지 않아요. 언제든 구독을 끊을 수 있어요.</p>
          </div>
        </div>
        <div className="landing-academy-cohort-aside">
          <button
            type="button"
            className="landing-academy-cohort-video"
            aria-label="강의 소개 영상 재생"
            onClick={(event) => demoLink(event, '강의 소개 영상')}
          >
            <ThumbArt tone={3} icon="play" ratio="wide" iconSize={48} rounded className="landing-academy-cohort-thumb" />
          </button>
          <p className="landing-academy-more">
            <Link
              hoverOnly
              arrow
              color="neutral"
              href={`#/layout?layout=${ACADEMY_PAGE_ID}`}
              onClick={(event) => demoLink(event, '기수 강의 안내')}
            >
              자세히 보기
            </Link>
          </p>
          <dl className="landing-academy-cohort-facts">
            <div>
              <dt>수료한 엔지니어</dt>
              <dd className="landing-academy-figure">13,500+</dd>
            </div>
            <div>
              <dt>형식</dt>
              <dd>비동기 강의 + 라이브 오피스 아워</dd>
            </div>
          </dl>
        </div>
      </div>
    </LandingSiteSection>
  );
}

function AcademyVoices() {
  return (
    <LandingSiteSection id="voices" className="landing-academy-section">
      <p className="landing-academy-label">수강생 이야기</p>
      <ul className="landing-academy-cells landing-academy-voices">
        {TESTIMONIALS.map((voice, index) => (
          <li key={voice.name} className="landing-academy-cell" data-reveal style={{ '--i': index } as CSSProperties}>
            <figure className="landing-academy-voice">
              <blockquote>“{voice.quote}”</blockquote>
              <figcaption>
                <AvatarLabel avatar={<Avatar size="sm" name={voice.name} initials={voice.name.slice(1)} />} title={voice.name} description={voice.role} />
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <div className="landing-academy-logos">
        <p className="landing-academy-label">이런 곳의 엔지니어가 배웁니다</p>
        <ul>
          {CLIENT_LOGOS.map((logo) => (
            <li key={logo.name}>
              <Icon name={logo.icon} size={18} />
              {logo.name}
            </li>
          ))}
        </ul>
      </div>
    </LandingSiteSection>
  );
}

function AcademyPosts() {
  const { demoLink } = useLandingSite();
  const pageHref = `#/layout?layout=${ACADEMY_PAGE_ID}`;
  return (
    <LandingSiteSection
      id="posts"
      align="start"
      className="landing-academy-section"
      title="최신 글과 영상"
      actions={
        <Button
          variant="outline"
          rightIcon={<Icon name="arrow-right" size={16} />}
          onClick={(event: MouseEvent) => demoLink(event, '블로그')}
        >
          블로그에서 더 보기
        </Button>
      }
    >
      <ul className="landing-academy-posts">
        {POSTS.map((post, index) => (
          <li key={post.id} data-reveal style={{ '--i': index % 3 } as CSSProperties}>
            <a className="landing-academy-post" href={pageHref} onClick={(event) => demoLink(event, post.title)}>
              <ThumbArt
                tone={post.tone}
                icon={post.kind === 'video' ? 'play' : 'file-text'}
                ratio="wide"
                rounded
                className="landing-academy-post-thumb"
              />
              <Badge size="sm" variant="outline" className="landing-academy-kind">
                {KIND_LABEL[post.kind]}
              </Badge>
              <h3>{post.title}</h3>
            </a>
          </li>
        ))}
      </ul>
    </LandingSiteSection>
  );
}

function AcademyAbout({ nameRef }: { nameRef: React.Ref<HTMLInputElement> }) {
  const { sectionId } = useLandingSite();
  return (
    <LandingSiteSection id="about" className="landing-academy-section">
      <div className="landing-academy-about">
        <AcademyPortrait className="landing-academy-about-portrait" />
        <div className="landing-academy-about-copy">
          <h2 id={`${sectionId('about')}-title`} className="landing-academy-h2" tabIndex={-1} data-landing-site-heading="">
            안녕하세요, {ACADEMY_INSTRUCTOR}입니다
          </h2>
          <p className="landing-academy-lead">
            리얼코드를 만들기 전에는 타입스크립트를 배우는 표준 강의를 만들었어요. 상태 관리 라이브러리 코어 팀에서
            일했고, 개발자 플랫폼 회사의 개발자 애드버킷이었습니다.
          </p>
          <p className="landing-academy-lead">AI 엔지니어의 비결을 모두가 쓸 수 있게 하려고 리얼코드를 만들고 있어요.</p>
          <Card className="landing-academy-newsletter">
            <Card.Body>
              <div className="landing-academy-newsletter-body">
                <h3 className="landing-academy-newsletter-title">개발자 135,600명과 함께 AI로 코딩을 배우세요</h3>
                <p>
                  무료 이메일 강의로 시작하세요. 실제 업무와 이어진 레슨 일곱 개, 끝에는 반복해 쓸 에이전트 작업 흐름이
                  있어요.
                </p>
                <AcademySignup
                  nameRef={nameRef}
                  submitLabel="무료 강의 시작"
                  doneMessage={(email) => `1강을 ${email}로 보냈어요. 메일함을 확인해 주세요.`}
                />
                <p>
                  레슨 일곱 개로 된 이메일 강의예요. 가입하면 1강이 바로 도착하고, 레슨은 이메일 그 자체예요. 계정의 강의
                  목록에는 나타나지 않아요.
                </p>
                <p>다음 레슨을 몇 분 안에 받고 싶으면 마지막 질문에 답하세요. 아니면 적어도 18시간 뒤에 자동으로 도착해요.</p>
                <p className="landing-academy-fine">
                  일곱 레슨이 끝나면 새 스킬과 도윤의 코딩 편지를 받는 명단에 들어가요. 언제든 나갈 수 있어요.
                </p>
              </div>
            </Card.Body>
          </Card>
        </div>
      </div>
    </LandingSiteSection>
  );
}

function AcademyFooterBottom({ theme, onTheme }: { theme: ThemeChoice; onTheme: () => void }) {
  const { demoLink } = useLandingSite();
  return (
    <>
      <nav aria-label="사이트 링크" className="landing-academy-footer-links">
        {FOOTER_LINKS.map((label) => (
          <Link key={label} hoverOnly href={`#/layout?layout=${ACADEMY_PAGE_ID}`} onClick={(event) => demoLink(event, label)}>
            {label}
          </Link>
        ))}
      </nav>
      <Button
        variant="outline"
        size="sm"
        leftIcon={<Icon name={THEME_ICON[theme]} size={16} />}
        onClick={onTheme}
        aria-label={`${THEME_LABEL[theme]} — 누르면 ${THEME_LABEL[THEME_NEXT[theme]]}`}
      >
        {THEME_LABEL[theme]}
      </Button>
    </>
  );
}

function AcademySearch({ open, onClose, onSkill }: { open: boolean; onClose: () => void; onSkill: (group: SkillGroup) => void }) {
  const groups = useMemo<CommandGroup[]>(
    () => [
      {
        id: 'skills',
        heading: '스킬',
        items: SKILL_GROUPS.map((group) => ({
          id: `skill:${group.id}`,
          label: group.title,
          description: group.commands.join(' '),
          keywords: group.commands,
          icon: <Icon name="terminal" size={16} />,
        })),
      },
      {
        id: 'posts',
        heading: '글과 영상',
        items: [...POSTS.map((post) => ({ kind: post.kind, title: post.title })), ...LEARNING_PATHS.flatMap((path) => path.links)].map(
          (item) => ({
            id: `post:${item.title}`,
            label: item.title,
            description: KIND_LABEL[item.kind],
            icon: <Icon name={item.kind === 'video' ? 'play' : 'file-text'} size={16} />,
          }),
        ),
      },
    ],
    [],
  );
  return (
    <CommandDialog
      open={open}
      onClose={onClose}
      groups={groups}
      label="리얼코드 검색"
      placeholder="스킬 · 명령 · 글 제목으로 찾기"
      onSelect={(id, item) => {
        const group = SKILL_GROUPS.find((skill) => `skill:${skill.id}` === id);
        if (group) onSkill(group);
        else notify.info(`‘${item.label}’ 페이지는 이 데모에 포함되어 있지 않아요.`, { autoClose: 3200 });
      }}
    />
  );
}

export function LandingAcademyLayout() {
  const [theme, setTheme] = useState<ThemeChoice>('system');
  const [searchOpen, setSearchOpen] = useState(false);
  const [install, setInstall] = useState<SkillGroup | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  return (
    <LandingSite
      pageId={ACADEMY_PAGE_ID}
      className="landing-academy"
      brand={{ name: '리얼코드', mark: <Icon name="terminal" size={18} /> }}
      sections={ACADEMY_SECTIONS}
      navAlign="start"
      boxed
      mode={theme === 'system' ? undefined : theme}
      banner={<AcademyBanner />}
      actions={<FreeCourseActions onSearch={() => setSearchOpen(true)} nameRef={nameRef} />}
      footer={{
        columns: ACADEMY_FOOTER,
        bottom: <AcademyFooterBottom theme={theme} onTheme={() => setTheme(THEME_NEXT[theme])} />,
      }}
    >
      <FreeCourseHero nameRef={nameRef} />
      <AcademyStatement />
      <AcademySkills onStart={setInstall} />
      <AcademyPaths />
      <AcademyCohort />
      <AcademyVoices />
      <AcademyPosts />
      <AcademyAbout nameRef={nameRef} />
      <AcademySearch open={searchOpen} onClose={() => setSearchOpen(false)} onSkill={setInstall} />
      <SkillInstallModal group={install} onClose={() => setInstall(null)} />
    </LandingSite>
  );
}

/* The two "free course" buttons (header · hero) jump to the signup card and put the cursor in its name field */
function useFreeCourse(nameRef: React.RefObject<HTMLInputElement | null>) {
  const { jump } = useLandingSite();
  return () => jump('about', nameRef.current);
}

function FreeCourseActions({ onSearch, nameRef }: { onSearch: () => void; nameRef: React.RefObject<HTMLInputElement | null> }) {
  return <AcademyActions onSearch={onSearch} onFreeCourse={useFreeCourse(nameRef)} />;
}

function FreeCourseHero({ nameRef }: { nameRef: React.RefObject<HTMLInputElement | null> }) {
  return <AcademyHero onFreeCourse={useFreeCourse(nameRef)} />;
}
