import './error-pages.css';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  Alert,
  Button,
  Countdown,
  CountdownTimer,
  Icon,
  Input,
  Progress,
  Tabs,
  Textarea,
  toast,
} from '@neowave/core';

type PageId = 'not-found' | 'server' | 'maintenance' | 'offline' | 'forbidden';

const PAGES: { id: PageId; tab: string; code: string }[] = [
  { id: 'not-found', tab: '404', code: '404' },
  { id: 'server', tab: '500', code: '500' },
  { id: 'maintenance', tab: '점검 중', code: '503' },
  { id: 'offline', tab: '오프라인', code: 'OFFLINE' },
  { id: 'forbidden', tab: '권한 없음', code: '403' },
];

const ERROR_ID = '7f3a-91c2-e04b';
const HOME = '#/layout?layout=NW-L-STOREFRONT';
const STATUS = '#/modules?module=NW-M-STATUS-PAGE';

/** 상태마다 다른 회색조 CSS 그림 (장식) */
function Art({ page }: { page: PageId }) {
  return (
    <div className="error-pages-art" data-page={page} aria-hidden="true">
      {page === 'not-found' && (
        <div className="error-pages-404">
          <span>4</span>
          <span className="error-pages-lens">
            <span className="error-pages-lens-glass" />
            <span className="error-pages-lens-handle" />
          </span>
          <span>4</span>
        </div>
      )}
      {page === 'server' && (
        <div className="error-pages-rack">
          {[0, 1, 2].map((i) => (
            <span key={i} className="error-pages-unit" data-broken={i === 1 || undefined}>
              <span className="error-pages-led" />
              <span className="error-pages-led" />
              <span className="error-pages-slot" />
            </span>
          ))}
        </div>
      )}
      {page === 'maintenance' && (
        <div className="error-pages-gears">
          <span className="error-pages-gear error-pages-gear--big" />
          <span className="error-pages-gear error-pages-gear--small" />
        </div>
      )}
      {page === 'offline' && (
        <div className="error-pages-wifi">
          <span className="error-pages-arc error-pages-arc--3" />
          <span className="error-pages-arc error-pages-arc--2" />
          <span className="error-pages-arc error-pages-arc--1" />
          <span className="error-pages-dot" />
          <span className="error-pages-slash" />
        </div>
      )}
      {page === 'forbidden' && (
        <div className="error-pages-lock">
          <span className="error-pages-shackle" />
          <span className="error-pages-body">
            <span className="error-pages-keyhole" />
          </span>
        </div>
      )}
    </div>
  );
}

function Page({ code, title, description, art, children }: { code: string; title: string; description: string; art: ReactNode; children: ReactNode }) {
  // 한 화면에 레이아웃이 여러 번 그려져도 제목 id가 겹치지 않게
  const titleId = useId();
  return (
    <section className="error-pages-page" aria-labelledby={titleId}>
      {art}
      <span className="error-pages-code">{code}</span>
      <h2 id={titleId} className="error-pages-title">
        {title}
      </h2>
      <p className="error-pages-desc">{description}</p>
      {children}
    </section>
  );
}

const AUTO_RETRY = 10;

export function ErrorPagesLayout() {
  const id = useId();
  const [page, setPage] = useState<PageId>('not-found');
  // 500
  const [retrying, setRetrying] = useState(false);
  const [retries, setRetries] = useState(0);
  // 점검 — 마운트할 때 정한 종료 시각(1시간 23분 뒤)
  const [maintenanceEnd] = useState(() => new Date(Date.now() + (83 * 60 + 12) * 1000));
  const [maintenanceStart] = useState(() => Date.now() - 37 * 60 * 1000);
  const [notify, setNotify] = useState(false);
  const [now, setNow] = useState(Date.now());
  // 오프라인
  const [offline, setOffline] = useState({ wait: AUTO_RETRY, attempt: 1, trying: false, back: false });
  // 403
  const [requestOpen, setRequestOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [requested, setRequested] = useState(false);
  const requestButton = useRef<HTMLElement>(null);
  const requestResult = useRef<HTMLDivElement>(null);
  const retryTimer = useRef(0);
  const serverTimer = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(retryTimer.current);
      window.clearTimeout(serverTimer.current);
    },
    [],
  );

  // 점검 진행률을 위한 시계 — 다른 탭에 있던 동안 멈춘 시각을 먼저 맞춘다
  useEffect(() => {
    if (page !== 'maintenance') return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [page]);

  // 오프라인 — 몇 초 뒤에 스스로 다시 연결을 시도한다
  const tryReconnect = () => {
    setOffline((state) => ({ ...state, trying: true }));
    window.clearTimeout(retryTimer.current);
    retryTimer.current = window.setTimeout(() => {
      // 데모: 세 번째 시도에서 다시 연결된다
      setOffline((state) =>
        state.attempt >= 3 ? { ...state, trying: false, back: true } : { wait: AUTO_RETRY, attempt: state.attempt + 1, trying: false, back: false },
      );
    }, 1400);
  };
  useEffect(() => {
    if (page !== 'offline' || offline.trying || offline.back) return undefined;
    if (offline.wait <= 0) {
      tryReconnect();
      return undefined;
    }
    const timer = window.setTimeout(() => setOffline((state) => ({ ...state, wait: state.wait - 1 })), 1000);
    return () => window.clearTimeout(timer);
  }, [page, offline]);

  const maintenanceProgress = Math.min(100, ((now - maintenanceStart) / (maintenanceEnd.getTime() - maintenanceStart)) * 100);

  const pages: Record<PageId, ReactNode> = {
    'not-found': (
      <Page code="404" title="페이지를 찾을 수 없어요" description="주소가 바뀌었거나 삭제된 페이지일 수 있어요. 주소를 다시 확인하거나 아래에서 찾아보세요." art={<Art page="not-found" />}>
        <form
          className="error-pages-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            toast.info('검색 결과 페이지로 이동합니다. (데모)', { placement: 'bottom-end', autoClose: 2200 });
          }}
        >
          <Input className="module-fill" leftIcon={<Icon name="search" size={16} />} placeholder="찾으시는 페이지를 검색해 보세요" aria-label="사이트 검색" />
        </form>
        <div className="error-pages-actions">
          <Button color="primary" as="a" href={HOME} leftIcon={<Icon name="house" size={16} />}>
            홈으로
          </Button>
          <Button variant="surface" as="a" href="#/modules" leftIcon={<Icon name="layout-grid" size={16} />}>
            모든 화면 둘러보기
          </Button>
        </div>
        <nav className="error-pages-links" aria-label="자주 찾는 페이지">
          <a href="#/modules">모듈</a>
          <a href="#/layout?layout=NW-L-MAIL">메일</a>
          <a href="#/layout?layout=NW-L-SETTINGS">설정</a>
        </nav>
      </Page>
    ),
    server: (
      <Page code="500" title="일시적인 오류가 발생했어요" description="저희 쪽 서버에 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요. 계속되면 오류 ID와 함께 알려 주세요." art={<Art page="server" />}>
        <div className="error-pages-actions">
          <Button
            color="primary"
            loading={retrying}
            leftIcon={<Icon name="refresh-cw" size={16} />}
            onClick={() => {
              setRetrying(true);
              serverTimer.current = window.setTimeout(() => {
                setRetrying(false);
                setRetries((n) => n + 1);
              }, 1100);
            }}
          >
            다시 시도
          </Button>
          <Button variant="surface" as="a" href={STATUS} rightIcon={<Icon name="arrow-right" size={14} />}>
            서비스 상태 보기
          </Button>
        </div>
        {/* 처음부터 있는 live region이라야 첫 알림이 읽힌다 */}
        <p className="error-pages-note" role="status">
          {retries > 0 && `${retries}번 다시 시도했지만 아직 복구되지 않았어요. 서비스 상태 페이지에서 진행 상황을 확인할 수 있어요.`}
        </p>
        <div className="error-pages-id">
          <span>오류 ID</span>
          <code>{ERROR_ID}</code>
          <Button
            size="xs"
            variant="ghost"
            aria-label="오류 ID 복사"
            leftIcon={<Icon name="copy" size={12} />}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(ERROR_ID);
                toast.success('오류 ID를 복사했어요.', { placement: 'bottom-end', autoClose: 2000 });
              } catch {
                toast.error('복사하지 못했어요. 직접 선택해 복사해 주세요.', { placement: 'bottom-end' });
              }
            }}
          >
            복사
          </Button>
        </div>
      </Page>
    ),
    maintenance: (
      <Page code="503" title="더 나은 서비스를 위해 점검 중이에요" description="데이터베이스를 업그레이드하고 있어요. 점검이 끝나면 바로 다시 쓸 수 있어요." art={<Art page="maintenance" />}>
        <div className="error-pages-maintenance">
          <span className="error-pages-small">남은 시간</span>
          {/* 매초 바뀌는 숫자는 읽지 않게 숨기고, 아래 종료 예정 시각을 읽힌다 */}
          <div aria-hidden="true">
            <CountdownTimer target={maintenanceEnd} showDays={false} />
          </div>
          <Progress value={maintenanceProgress} aria-label="점검 진행률" />
          <span className="error-pages-small">
            {new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' }).format(maintenanceEnd)} 종료 예정 · 진행률 {Math.round(maintenanceProgress)}%
          </span>
        </div>
        <div className="error-pages-actions">
          <Button
            variant={notify ? 'surface' : 'outline'}
            aria-pressed={notify}
            leftIcon={<Icon name={notify ? 'check' : 'bell'} size={16} />}
            onClick={() => {
              setNotify((value) => !value);
              if (!notify) toast.success('점검이 끝나면 알려 드릴게요.', { placement: 'bottom-end', autoClose: 2200 });
            }}
          >
            끝나면 알림 받기
          </Button>
          <Button variant="ghost" as="a" href={STATUS}>
            점검 공지 보기
          </Button>
        </div>
      </Page>
    ),
    offline: (
      <Page
        code="OFFLINE"
        title={offline.back ? '다시 연결됐어요' : '인터넷 연결이 끊겼어요'}
        description={offline.back ? '연결이 돌아왔어요. 하던 작업을 이어서 할 수 있어요.' : 'Wi-Fi나 모바일 데이터를 확인해 주세요. 연결되면 자동으로 다시 불러와요.'}
        art={<Art page="offline" />}
      >
        {/* 매초 바뀌는 초읽기는 status로 두지 않고, 시도와 연결만 따로 알린다 */}
        <p className="error-pages-sr" role="status">
          {offline.back ? '다시 연결됐어요.' : offline.trying ? `${offline.attempt}번째 연결 시도 중` : offline.attempt > 1 ? `연결하지 못했어요. ${AUTO_RETRY}초 뒤에 다시 시도해요.` : ''}
        </p>
        <div className="error-pages-offline" data-back={offline.back || undefined}>
          {offline.back ? (
            <>
              <Icon name="circle-check" size={16} /> 연결됨
            </>
          ) : offline.trying ? (
            <>
              <span className="nw-loading nw-loading--spinner nw-loading--xs" aria-hidden="true" /> {offline.attempt}번째 연결 시도 중…
            </>
          ) : (
            <>
              <Countdown value={offline.wait} />초 뒤에 다시 연결해요 · 시도 {offline.attempt}회
            </>
          )}
        </div>
        <div className="error-pages-actions">
          {offline.back ? (
            <Button color="primary" onClick={() => setOffline({ wait: AUTO_RETRY, attempt: 1, trying: false, back: false })}>
              처음부터 다시 보기
            </Button>
          ) : (
            <Button color="primary" loading={offline.trying} leftIcon={<Icon name="refresh-cw" size={16} />} onClick={tryReconnect}>
              지금 다시 연결
            </Button>
          )}
        </div>
      </Page>
    ),
    forbidden: (
      <Page code="403" title="이 페이지를 볼 권한이 없어요" description="‘재무 보고서’ 프로젝트는 관리자만 볼 수 있어요. 권한을 요청하거나 다른 계정으로 로그인해 보세요." art={<Art page="forbidden" />}>
        {requested ? (
          <>
            <Alert ref={requestResult} tabIndex={-1} color="success" title="권한을 요청했어요" description="관리자 정민서님이 승인하면 메일로 알려 드려요." />
            <div className="error-pages-actions">
              <Button color="primary" as="a" href={HOME} leftIcon={<Icon name="house" size={16} />}>
                홈으로
              </Button>
              <Button variant="surface" as="a" href="#/modules?module=NW-M-SIGN-IN" leftIcon={<Icon name="log-out" size={16} />}>
                다른 계정으로 로그인
              </Button>
            </div>
          </>
        ) : requestOpen ? (
          <form
            className="error-pages-request"
            onSubmit={(event) => {
              event.preventDefault();
              setRequested(true);
              setRequestOpen(false);
              // 누른 버튼이 폼과 함께 사라지므로 결과 알림으로 포커스를 옮긴다
              requestAnimationFrame(() => requestResult.current?.focus());
            }}
          >
            <label htmlFor={`${id}-reason`} className="error-pages-small">
              요청 이유 (선택)
            </label>
            <Textarea id={`${id}-reason`} className="module-fill" rows={3} autoFocus value={reason} onChange={(event) => setReason(event.target.value)} placeholder="예: 3분기 결산 자료를 확인해야 해요" />
            <div className="error-pages-actions">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setRequestOpen(false);
                  requestAnimationFrame(() => requestButton.current?.focus());
                }}
              >
                취소
              </Button>
              <Button type="submit" color="primary" leftIcon={<Icon name="send" size={14} />}>
                요청 보내기
              </Button>
            </div>
          </form>
        ) : (
          <div className="error-pages-actions">
            <Button ref={requestButton} color="primary" leftIcon={<Icon name="mail" size={16} />} onClick={() => setRequestOpen(true)}>
              권한 요청
            </Button>
            <Button variant="surface" as="a" href="#/modules?module=NW-M-SIGN-IN" leftIcon={<Icon name="log-out" size={16} />}>
              다른 계정으로 로그인
            </Button>
            <Button variant="ghost" as="a" href={HOME}>
              홈으로
            </Button>
          </div>
        )}
      </Page>
    ),
  };

  return (
    <div className="error-pages">
      <header className="error-pages-head">
        <Tabs
          variant="box"
          size="sm"
          activeKey={page}
          onChange={(key) => setPage(key as PageId)}
          navClassName="error-pages-tabs"
          contentClassName="error-pages-stage"
          items={PAGES.map((item) => ({
            key: item.id,
            label: item.tab,
            content: (
              <div key={item.id} className="error-pages-frame">
                {pages[item.id]}
              </div>
            ),
          }))}
        />
      </header>
      <p className="error-pages-foot">오류 화면 미리보기입니다. 실제 오류가 난 것은 아니에요.</p>
    </div>
  );
}
