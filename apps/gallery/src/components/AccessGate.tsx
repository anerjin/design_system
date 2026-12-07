import '../modules/modules.css';
import '../layouts/login-layouts.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EntryFrame } from '../layouts/EntryFrame';
import { SignInModule, type SignInUser } from '../modules/SignInModule';
import { sha256 } from '../shared/sha256';

/*
 * 사이트 입구 로그인 — 배포 빌드(ui.xplay.kr)에서만. 개발 서버는 그대로 열린다(화면 확인 스크립트가 쓴다).
 * 로그인 템플릿 NW-L-LOGIN-1(EntryFrame center + SignInModule)로 그린다.
 *
 * 정적 사이트의 화면 잠금이지 보안 장치가 아니다 — 파일은 주소로 그대로 받을 수 있다.
 * 번들에 비밀번호 원문을 두지 않으려고 '아이디\n비밀번호'의 SHA-256만 둔다. 계정을 바꾸려면
 *   node -e "console.log(require('crypto').createHash('sha256').update('아이디\n비밀번호').digest('hex'))"
 * 로 만든 값을 ACCOUNT에 넣는다(저장된 로그인은 값이 바뀌면 풀린다).
 */
const ACCOUNT = 'fca0d306933c2637090cef8ebe814d358be10688a49df86ecb72b82879eeb59a';
const KEY = 'nw-gallery-access';
/** '로그인했습니다'를 읽힌 뒤 들어간다 */
const ENTER_MS = 600;

/** 입구 로그인이 켜진 빌드인가 — 머리의 로그아웃 버튼이 따른다 */
export const accessGated = import.meta.env.PROD;

function signedIn() {
  try {
    return localStorage.getItem(KEY) === ACCOUNT || sessionStorage.getItem(KEY) === ACCOUNT;
  } catch {
    return false;
  }
}

export function signOutOfGallery() {
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {
    // 저장소를 못 쓰면 지울 것도 없다
  }
  window.location.reload();
}

export function AccessGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => !accessGated || signedIn());
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) document.title = '로그인 — NEOWAVE ui/ux';
  }, [open]);

  if (open) return <>{children}</>;

  const enter = (user: SignInUser) => {
    try {
      // 상태 유지면 브라우저를 닫아도, 아니면 이 탭(과 안의 미리보기 iframe)에서만
      (user.remember ? localStorage : sessionStorage).setItem(KEY, ACCOUNT);
    } catch {
      // 저장소를 못 쓰면 이번 방문만 연다
    }
    timer.current = window.setTimeout(() => setOpen(true), ENTER_MS);
  };

  return (
    <EntryFrame variant="center" label="NEOWAVE ui/ux 로그인" fullPage>
      <SignInModule
        heading={
          <header className="login-form-heading login-form-heading-centered">
            <h1>다시 만나 반가워요</h1>
            <p>관리자 계정으로 NEOWAVE ui/ux에 로그인하세요.</p>
          </header>
        }
        identifier="id"
        verify={(id, password) => sha256(`${id}\n${password}`) === ACCOUNT}
        magicLink={false}
        providers={[]}
        forgotPassword={false}
        autoFocus
        onSignedIn={enter}
      />
    </EntryFrame>
  );
}
