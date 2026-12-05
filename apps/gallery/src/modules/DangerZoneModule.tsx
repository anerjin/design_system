import './danger-zone.css';
import { useEffect, useId, useRef, useState } from 'react';
import { Alert, AutoHeight, Button, Icon, Input, Label, Modal, Progress } from '@neowave/core';
import { notify } from '../shared/toast';
import { longDate } from '../shared/time';

export interface DangerZoneModuleProps {
  /** 지울 대상 — 제목·버튼·확인 문구에 들어간다(‘계정 삭제’, ‘계정 이름이 맞습니다’). 기본 '계정' */
  subject?: string;
  /** 확인할 때 그대로 입력해야 하는 이름 */
  confirmName?: string;
  /** 위험 카드의 제목 — 페이지 제목이 이미 '위험 구역'이면 '워크스페이스 삭제'처럼 하는 일로. 기본 '위험 구역' */
  title?: string;
  /** 위험 카드의 설명 — 지우면 무엇이 사라지는지 한 줄 */
  description?: string;
  /** 확인 창의 목록 — 지우면 일어나는 일. 유예 기간 안내는 뒤에 붙는다 */
  consequences?: string[];
  /** 내보내기 카드의 설명 */
  exportDescription?: string;
  /** 내보내기 진행 단계(압축하는 순서대로) */
  exportSteps?: string[];
  exportSize?: string;
  /** 삭제를 예약한 뒤 실제로 지우기까지의 날 수 — 그동안은 취소할 수 있다 */
  graceDays?: number;
}


type ExportState = { phase: 'idle' } | { phase: 'running'; progress: number } | { phase: 'ready' };

const STEPS = ['프로필', '프로젝트 32개', '파일 1,284개', '댓글과 활동 기록'];
const CONSEQUENCES = ['프로젝트 32개와 파일 1,284개가 지워집니다.', '연결된 API 키와 연동이 모두 멈춥니다.'];

export function DangerZoneModule({
  subject = '계정',
  confirmName = 'seojun-kim',
  title = '위험 구역',
  description = '계정을 지우면 모든 프로젝트와 파일이 함께 사라지고, 팀에서도 빠집니다.',
  consequences = CONSEQUENCES,
  exportDescription = '프로필, 프로젝트, 파일, 활동 기록을 ZIP 파일 하나로 받습니다.',
  exportSteps = STEPS,
  exportSize = '24.6 MB',
  graceDays = 30,
}: DangerZoneModuleProps = {}) {
  const id = useId();
  const [exportState, setExportState] = useState<ExportState>({ phase: 'idle' });
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const timer = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const matches = typed === confirmName;

  // 내보내기 진행 — 서버가 압축하는 것처럼 조금씩 오른다
  useEffect(() => {
    if (exportState.phase !== 'running') return undefined;
    timer.current = window.setTimeout(() => {
      const next = Math.min(100, exportState.progress + 7 + Math.round(Math.random() * 9));
      setExportState(next >= 100 ? { phase: 'ready' } : { phase: 'running', progress: next });
    }, 220);
    return () => window.clearTimeout(timer.current);
  }, [exportState]);

  const progress = exportState.phase === 'running' ? exportState.progress : 0;
  const stepLabel = exportSteps[Math.min(exportSteps.length - 1, Math.floor((progress / 100) * exportSteps.length))];

  const schedule = () => {
    setDeleting(true);
    window.setTimeout(() => {
      setDeleting(false);
      setOpen(false);
      setScheduledAt(Date.now() + graceDays * 86_400_000);
      setNotice('');
    }, 900);
  };

  return (
    <div className="danger-zone">
      <section className="danger-zone-card" aria-labelledby={`${id}-export`}>
        <div className="danger-zone-card-head">
          <span className="danger-zone-card-icon">
            <Icon name="download" size={18} />
          </span>
          <div>
            <h3 id={`${id}-export`} className="danger-zone-title">
              데이터 내보내기
            </h3>
            <p className="module-small">{exportDescription}</p>
          </div>
        </div>
        <AutoHeight>
          {exportState.phase === 'idle' && (
            <Button size="sm" variant="surface" onClick={() => setExportState({ phase: 'running', progress: 0 })}>
              내보내기 요청
            </Button>
          )}
          {exportState.phase === 'running' && (
            <div className="danger-zone-progress">
              <Progress value={progress} layout="inline" showValue aria-label="내보내기 진행률" />
              <span className="module-small" aria-live="polite">
                {stepLabel} 압축하는 중…
              </span>
            </div>
          )}
          {exportState.phase === 'ready' && (
            <div className="danger-zone-ready" role="status">
              <span className="danger-zone-ready-text">
                <Icon name="circle-check" size={16} />
                다운로드 준비 완료 · {exportSize} · 7일 동안 받을 수 있습니다
              </span>
              <div className="danger-zone-ready-actions">
                <Button
                  size="sm"
                  color="primary"
                  leftIcon={<Icon name="download" size={14} />}
                  onClick={() => notify.success(`neowave-${confirmName}.zip 다운로드를 시작했습니다. (데모)`, { autoClose: 3000 })}
                >
                  ZIP 받기
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setExportState({ phase: 'idle' })}>
                  다시 만들기
                </Button>
              </div>
            </div>
          )}
        </AutoHeight>
      </section>

      <section className="danger-zone-card danger-zone-card--danger" aria-labelledby={`${id}-danger`}>
        <div className="danger-zone-card-head">
          <span className="danger-zone-card-icon">
            <Icon name="triangle-alert" size={18} />
          </span>
          <div>
            <h3 id={`${id}-danger`} className="danger-zone-title">
              {title}
            </h3>
            <p className="module-small">{description}</p>
          </div>
        </div>
        <AutoHeight>
          {scheduledAt ? (
            <div className="danger-zone-scheduled">
              <Alert
                color="warning"
                title={`${subject} 삭제 예정 · ${longDate(scheduledAt)}`}
                description={`${graceDays}일 안에 아래에서 취소하면 지금처럼 그대로 쓸 수 있습니다.`}
              />
              <Button
                size="sm"
                variant="surface"
                leftIcon={<Icon name="refresh-cw" size={14} />}
                onClick={() => {
                  setScheduledAt(null);
                  setNotice(`${subject} 삭제를 취소했습니다. 이전과 같이 쓸 수 있습니다.`);
                }}
              >
                삭제 취소
              </Button>
            </div>
          ) : (
            <div className="danger-zone-row">
              <div>
                <strong className="danger-zone-label">{subject} 삭제</strong>
                <p className="module-small">삭제를 요청하면 {graceDays}일 뒤에 영구 삭제됩니다.</p>
              </div>
              <Button
                size="sm"
                color="error"
                variant="outline"
                onClick={() => {
                  setTyped('');
                  setOpen(true);
                }}
              >
                {subject} 삭제…
              </Button>
            </div>
          )}
        </AutoHeight>
        <p className="module-small danger-zone-notice" role="status">
          {notice}
        </p>
      </section>

      <Modal
        open={open}
        onClose={() => !deleting && setOpen(false)}
        onOpen={() => requestAnimationFrame(() => inputRef.current?.focus())}
        size="sm"
        title={`${subject} 삭제를 예약할까요?`}
        footer={
          <>
            <Button variant="surface" disabled={deleting} onClick={() => setOpen(false)}>
              취소
            </Button>
            <Button color="error" type="submit" form={`${id}-confirm`} disabled={!matches} loading={deleting}>
              {subject} 삭제 예약
            </Button>
          </>
        }
      >
        <form
          id={`${id}-confirm`}
          className="module-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (matches && !deleting) schedule();
          }}
        >
          <ul className="danger-zone-list">
            {consequences.map((item) => (
              <li key={item}>{item}</li>
            ))}
            <li>
              {graceDays}일 동안은 다시 로그인해 취소할 수 있고, 그 뒤에는 되살릴 수 없습니다.
            </li>
          </ul>
          <div className="module-field">
            <Label htmlFor={`${id}-name`}>
              계속하려면 <code className="danger-zone-code">{confirmName}</code>을(를) 입력하세요
            </Label>
            <div className="danger-zone-confirm">
              <Input
                ref={inputRef}
                id={`${id}-name`}
                className="module-fill"
                autoComplete="off"
                spellCheck={false}
                value={typed}
                aria-describedby={`${id}-match`}
                onChange={(event) => setTyped(event.target.value)}
              />
              <span id={`${id}-match`} className="danger-zone-match" data-ok={matches || undefined} aria-live="polite">
                {matches ? (
                  <>
                    <Icon name="check" size={14} /> {subject} 이름이 맞습니다
                  </>
                ) : typed ? (
                  `${subject} 이름이 다릅니다`
                ) : (
                  ''
                )}
              </span>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
