import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Button, Icon, Table } from '@neowave/core';
import { CODE_SAMPLE, DURATION_ROWS, type DurationRow } from './article-data';
import { copyText } from '../shared/clipboard';

/** 아티클 본문 — 그림 1(히어로), 여섯 섹션, 표·코드·인용·그림 2. 제목에는 data-toc를 붙여 목차가 찾게 한다. */

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ---- 그림 1 — 히어로 (CSS 아트) ------------------------------------------ */

/** ease-out 곡선 위를 같은 시간 간격으로 찍은 점: x = 시간, y = 진행률 */
const SAMPLES = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ t, p: Math.sqrt(1 - (1 - t) ** 2) }));
const BARS = [
  { name: 'instant', ms: 120 },
  { name: 'fast', ms: 200 },
  { name: 'base', ms: 300 },
  { name: 'slow', ms: 450 },
];

export function ArticleHero() {
  return (
    <figure className="article-hero">
      <div
        className="article-hero-art"
        data-nw-palette="neutral"
        role="img"
        aria-label="ease-out 곡선 그래프. 같은 시간 간격의 점이 위로 갈수록 촘촘해지고, 옆에는 지속 시간 네 단계(120·200·300·450ms)의 막대가, 아래에는 도착할수록 간격이 좁아지는 공 다섯 개가 있다."
      >
        <div className="article-hero-graph">
          <span className="article-hero-axis-label article-hero-axis-label--y">진행</span>
          <span className="article-hero-axis-label article-hero-axis-label--x">시간</span>
          <span className="article-hero-curve" />
          {SAMPLES.map((s, i) => (
            <span
              key={s.t}
              className="article-hero-sample"
              style={{ '--x': `${s.t * 100}%`, '--y': `${s.p * 100}%`, '--i': i } as Vars}
            />
          ))}
        </div>
        <div className="article-hero-bars">
          {BARS.map((bar, i) => (
            <div key={bar.name} className="article-hero-bar" style={{ '--w': `${(bar.ms / 450) * 100}%`, '--i': i } as Vars}>
              <span className="article-hero-bar-fill" />
              <span className="article-hero-bar-label">
                {bar.name} <b>{bar.ms}</b>
              </span>
            </div>
          ))}
        </div>
        <div className="article-hero-track">
          {SAMPLES.map((s, i) => (
            <span
              key={s.t}
              className="article-hero-ball"
              style={{ '--x': `${s.p * 100}%`, '--i': i } as Vars}
            />
          ))}
        </div>
        <span className="article-hero-chip">cubic-bezier(.16, 1, .3, 1)</span>
      </div>
      <figcaption>
        <b>그림 1.</b> 같은 시간 간격으로 찍은 ease-out의 움직임. 출발은 빠르고, 도착할수록 간격이 좁아진다.
      </figcaption>
    </figure>
  );
}

/* ---- 코드 블록 ---------------------------------------------------------- */

const CODE_TOKEN = /(\/\*.*?\*\/|--[\w-]+|^\s*[a-z-]+(?=:)|:popover-open|\.nw-[\w-]+)/g;

/** 아주 작은 CSS 하이라이터 — 주석, 사용자 정의 속성, 속성 이름, 선택자만 색을 나눈다 */
function highlight(line: string): ReactNode[] {
  return line.split(CODE_TOKEN).map((part, index) => {
    if (index % 2 === 0) return part;
    const kind = part.startsWith('/*')
      ? 'comment'
      : part.startsWith('--')
        ? 'var'
        : part.startsWith('.') || part.startsWith(':')
          ? 'selector'
          : 'prop';
    return (
      <span key={index} className={`article-tok article-tok--${kind}`}>
        {part}
      </span>
    );
  });
}

function CodeBlock({ announce }: { announce: (message: string) => void }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const lines = CODE_SAMPLE.source.split('\n');

  const copy = async () => {
    if (!(await copyText(CODE_SAMPLE.source))) {
      announce('코드를 복사하지 못했어요. 직접 선택해 복사해 주세요.');
      return;
    }
    setCopied(true);
    announce('코드를 복사했어요.');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <figure className="article-code">
      <div className="article-code-frame">
        <div className="article-code-head">
          <span className="article-code-file">
            <Icon name="code-xml" size={15} />
            {CODE_SAMPLE.file}
          </span>
          <span className="article-code-lang">{CODE_SAMPLE.language}</span>
          <Button
            variant="ghost"
            size="xs"
            className="article-code-copy"
            data-copied={copied || undefined}
            leftIcon={<Icon name={copied ? 'check' : 'copy'} size={14} />}
            onClick={copy}
          >
            {copied ? '복사됨' : '복사'}
          </Button>
        </div>
        <pre className="article-code-body" tabIndex={0} role="region" aria-label={`${CODE_SAMPLE.file} 코드`}>
          <code>
            {lines.map((line, index) => (
              <Fragment key={index}>
                {highlight(line)}
                {index < lines.length - 1 ? '\n' : null}
              </Fragment>
            ))}
          </code>
        </pre>
      </div>
      <figcaption>
        <b>코드 1.</b> 이동 거리와 시작 크기에 <code>--nw-motion</code>을 곱한 팝오버. 동작 줄이기에서는 제자리에서 페이드만 남는다.
      </figcaption>
    </figure>
  );
}

/* ---- 그림 2 — 기본 vs 동작 줄이기 --------------------------------------- */

const FRAMES = ['0ms', '150ms', '300ms'];

function FrameRow({ label, reduced }: { label: string; reduced?: boolean }) {
  return (
    <div className="article-frames-row" data-reduced={reduced || undefined}>
      <span className="article-frames-label">{label}</span>
      <div className="article-frames-strip">
        {FRAMES.map((time, f) => (
          <div key={time} className="article-frame" style={{ '--f': f } as Vars}>
            <div className="article-frame-screen">
              <div className="article-frame-card">
                <i />
                <i />
                <i />
              </div>
            </div>
            <span className="article-frame-time">{time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReducedFigure() {
  return (
    <figure className="article-figure">
      <div
        className="article-frames"
        role="img"
        aria-label="세 장면으로 나눈 카드 진입. 기본 설정에서는 카드가 아래에서 올라오며 진해지고, 동작 줄이기에서는 같은 자리에서 진해지기만 한다."
      >
        <FrameRow label="기본" />
        <FrameRow label="동작 줄이기" reduced />
      </div>
      <figcaption>
        <b>그림 2.</b> 같은 카드 진입을 기본 설정과 동작 줄이기에서 본 모습. 이동은 사라지고 투명도 변화만 남는다.
      </figcaption>
    </figure>
  );
}

/* ---- 본문 ---------------------------------------------------------------- */

interface ArticleBodyProps {
  /** 목차 key → 제목 요소 id */
  idFor: (key: string) => string;
  announce: (message: string) => void;
}

export function ArticleBody({ idFor, announce }: ArticleBodyProps) {
  const heading = (key: string) => ({ id: idFor(key), 'data-toc': key, tabIndex: -1 });

  return (
    <div className="article-body">
      <section>
        <h2 {...heading('intro')}>움직임에도 문법이 필요하다</h2>
        <p>
          버튼을 누르면 살짝 눌리고, 메뉴는 아래에서 떠오르고, 토스트는 옆에서 미끄러져 들어옵니다. 하나하나는 잘 만든
          애니메이션인데, 화면 하나에 모아 놓으면 이상하게 어수선합니다. 누구는 0.25초를, 누구는 0.4초를 썼고 이징 곡선도
          컴포넌트마다 제각각이기 때문입니다.
        </p>
        <p>
          색과 간격에 토큰이 있듯 움직임에도 공통의 문법이 필요합니다. 이 글은 지난 반년 동안 NEOWAVE 컴포넌트 72종을 다시
          다듬으며 세운 규칙을 정리한 기록입니다. 규칙 자체보다 <strong>왜 그렇게 정했는지</strong>를 남기는 데 무게를
          두었습니다.
        </p>
      </section>

      <section>
        <h2 {...heading('timing')}>시간은 네 단계면 충분하다</h2>
        <p>
          처음에는 컴포넌트마다 가장 자연스러워 보이는 값을 골랐습니다. 그 결과 코드베이스에 서로 다른 지속 시간이 열한 가지나
          생겼습니다. 나란히 놓고 비교해 보니 사람이 실제로 구분하는 단계는 생각보다 적었고, 결국 네 단계로 줄였습니다.
        </p>

        <h3 {...heading('timing-duration')}>지속 시간 토큰</h3>
        <figure className="article-table">
          <Table<DurationRow>
            size="sm"
            bordered
            columns={[
              { key: 'token', label: '토큰', render: (value) => <code>{String(value)}</code> },
              { key: 'value', label: '값', align: 'right' },
              { key: 'usage', label: '쓰는 곳' },
            ]}
            data={DURATION_ROWS}
            rowKey={(row) => row.token}
          />
          <figcaption>
            <b>표 1.</b> 지속 시간 토큰과 쓰임새. 작은 요소일수록 짧게, 화면을 크게 바꿀수록 길게 잡는다.
          </figcaption>
        </figure>
        <p>
          기준은 단순합니다. 요소가 작고 자주 쓰일수록 짧게, 화면에서 차지하는 면적이 클수록 길게. 버튼 hover가 0.45초라면
          사용자는 느리다고 느끼고, 모달이 0.12초 만에 뜨면 깜빡였다고 느낍니다.
        </p>

        <h3 {...heading('timing-easing')}>들어올 때와 나갈 때</h3>
        <p>
          진입에는 빠르게 출발해 부드럽게 멈추는 <code>ease-out</code>을 씁니다. 시선은 요소가 도착하는 지점에 머물기 때문에
          끝부분이 느긋해야 자연스럽습니다. 반대로 퇴장은 진입보다 빨리, 가장 짧은 <code>instant</code>로 처리합니다. 닫기를
          누른 사람은 이미 다음 일을 보고 있으니까요.
        </p>
        <p>
          <code>ease-in</code>은 UI에서 쓰지 않기로 했습니다. 천천히 출발하는 움직임은 클릭과 반응 사이에 지연이 있는 것처럼
          느껴지기 때문입니다.
        </p>
      </section>

      <section>
        <h2 {...heading('distance')}>거리는 변수 하나로 곱한다</h2>
        <p>
          움직이는 거리도 토큰입니다. 6px, 12px, 24px 세 단계(<code>--nw-shift-sm·md·lg</code>)를 두고, 모든 이동 거리와 시작
          크기에는 <code>--nw-motion</code>이라는 변수 하나를 곱합니다. 이 값은 평소에 1이고, 운영체제에서 ‘동작 줄이기’를
          켜면 0이 됩니다.
        </p>
        <CodeBlock announce={announce} />
        <p>
          이렇게 해 두면 동작 줄이기를 위한 분기를 컴포넌트마다 따로 쓸 필요가 없습니다. 거리가 0이 되니 요소는 제자리에서
          나타나고 투명도 변화만 남습니다. 미디어 쿼리는 토큰 파일 한 곳에만 있습니다.
        </p>
      </section>

      <section>
        <h2 {...heading('spring')}>스프링은 transform에만</h2>
        <p>
          스프링 곡선은 손에 잡히는 느낌을 줍니다. 토글 손잡이가 살짝 늘어났다 돌아오거나 체크 표시가 톡 튀어나오는 순간이
          그렇습니다. 하지만 같은 곡선을 너비나 높이에 쓰면 레이아웃 전체가 출렁입니다. 주변 요소까지 밀었다 당기기
          때문입니다.
        </p>
        <figure className="article-quote">
          <blockquote>
            <p>스프링은 transform에만 쓴다. 크기가 바뀌는 곳에는 언제나 0.3초 ease-out을 쓴다.</p>
          </blockquote>
          <figcaption>
            — <cite>NEOWAVE 모션 규칙 2번</cite>
          </figcaption>
        </figure>
        <p>
          그래서 스프링은 <code>scale</code>·<code>rotate</code>·<code>translate</code>에만 허락했습니다. 미끄러지는 탭
          하이라이트나 아코디언의 높이 변화처럼 자리를 옮기는 움직임은 차분한 ease-out으로 처리합니다. 튀는 움직임은 작은
          요소의 몫이고, 큰 면은 조용히 움직여야 합니다.
        </p>
      </section>

      <section>
        <h2 {...heading('reduced')}>동작 줄이기는 ‘끄기’가 아니다</h2>
        <p>
          동작 줄이기를 켠 사용자에게 애니메이션을 전부 끄는 것이 정답은 아닙니다. 어지럼증을 일으키는 것은 화면을 가로지르는
          이동과 확대이지, 색이 바뀌거나 서서히 나타나는 변화가 아닙니다. 페이드까지 없애면 오히려 상태가 언제 바뀌었는지
          알아차리기 어려워집니다.
        </p>
        <ReducedFigure />
        <p>
          무한히 반복되는 애니메이션은 따로 다룹니다. 스피너나 스켈레톤의 반짝임을 그냥 멈추면 멈춘 화면처럼 보이므로, 이동
          대신 느린 투명도 맥박(<code>nw-pulse</code>)으로 바꿉니다. 스크롤에 연동된 애니메이션과 View Transition은 모션을
          허용한 환경에서만 켭니다.
        </p>
      </section>

      <section>
        <h2 {...heading('adopt')}>팀에 들이는 순서</h2>
        <p>
          규칙을 한 번에 모든 컴포넌트에 적용하지는 않았습니다. 다음 순서로 나눠 들였고, 단계마다 녹화한 화면으로 전후를
          비교했습니다.
        </p>
        <ol className="article-steps">
          <li>
            <strong>토큰부터 만든다.</strong> 지속 시간·이징·거리·스프링을 한 파일에 모으고, 하드코딩된 값을 검색해 바꿀 목록을
            만든다.
          </li>
          <li>
            <strong>자주 쓰는 컴포넌트부터 바꾼다.</strong> 버튼, 툴팁, 메뉴, 탭, 토글처럼 자주 보이는 것일수록 일관성의 효과가
            크다.
          </li>
          <li>
            <strong>동작 줄이기를 함께 본다.</strong> 모든 리뷰에서 동작 줄이기를 켠 화면을 같이 확인한다.
          </li>
          <li>
            <strong>예외는 이유와 함께 남긴다.</strong> 규칙을 벗어난 곳에는 주석으로 이유를 적어 다음 사람이 되돌리지 않게
            한다.
          </li>
        </ol>
        <p>
          규칙이 생긴 뒤로 리뷰에서 “이건 좀 빠른 것 같아요” 같은 감상 대신 “퇴장은 instant여야 해요” 같은 구체적인 말이
          오가기 시작했습니다. 움직임을 설계한다는 건 결국 팀이 같은 말로 이야기하게 만드는 일이었습니다.
        </p>
      </section>
    </div>
  );
}
