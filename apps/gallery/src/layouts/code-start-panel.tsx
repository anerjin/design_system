import { useState } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  Icon,
  Join,
  MockupBrowser,
  MockupCode,
  ShimmeringText,
  Skeleton,
  Tabs,
  Tooltip,
  type MockupCodeLine,
} from '@neowave/core';
import { copyWithToast } from '../shared/clipboard';
import { downloadFile } from '../shared/download';
import { FILES_DONE, STEPS, filesFor, lastTurn, sessionOutput, sessionStatus, type CodeSession } from './code-start-model';
import { CodeStartPreview } from './code-start-preview';
import { mimeFor, sourceFor } from './code-start-sources';

export type CodeStartPanelTab = 'preview' | 'code' | 'terminal';
type Device = 'desktop' | 'mobile';

export interface CodeStartPanelProps {
  /** 패널 요소 id — 여는 버튼의 aria-controls */
  id: string;
  session: CodeSession;
  tab: CodeStartPanelTab;
  onTab: (tab: CodeStartPanelTab) => void;
  /** 코드 탭에서 연 파일. 없으면 첫 파일 */
  file: string | null;
  onFile: (file: string) => void;
  onClose: () => void;
  /** 좁은 화면: 대화 위에 덮여 뜬다(Esc로 닫힘) */
  overlay: boolean;
  announce: (message: string) => void;
}

const short = (text: string, max = 36) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** 터미널 탭: 요청마다 실행 기록 — 진행에 따라 줄이 늘어난다 */
function terminalLines(session: CodeSession): MockupCodeLine[] {
  const lines: MockupCodeLine[] = [];
  session.turns.forEach((turn, index) => {
    if (index > 0) lines.push({ content: ' ' });
    lines.push({ prefix: '$', content: `wave run "${short(turn.prompt)}"` });
    for (let step = 0; step < turn.done; step += 1) {
      lines.push({ prefix: '>', content: `✓ ${STEPS[step]}`, className: 'nw-mockup__line--success' });
      if (step === FILES_DONE - 1) {
        for (const file of turn.files) lines.push({ prefix: '>', content: `  + ${file}` });
      }
    }
    if (turn.status === 'running' && turn.done < STEPS.length) {
      lines.push({ prefix: '>', content: `… ${STEPS[turn.done]}`, className: 'nw-mockup__line--info' });
    }
    if (turn.status === 'waiting') {
      lines.push({ prefix: '?', content: '계획 확인을 기다리는 중', className: 'nw-mockup__line--warning' });
    }
    if (turn.status === 'error') {
      lines.push({ prefix: '!', content: turn.error ?? '오류', className: 'nw-mockup__line--error' });
    }
    if (turn.status === 'stopped') lines.push({ prefix: '■', content: '중지됨', className: 'nw-mockup__line--warning' });
    if (turn.status === 'done') {
      lines.push({ prefix: '>', content: '로컬 서버 — http://localhost:5173', className: 'nw-mockup__line--success' });
    }
  });
  return lines;
}

/**
 * 오른쪽 패널 — 미리 보기(동작하는 결과물, 데스크톱/모바일 폭, 새로 고침) · 코드(파일 목록 + 소스, 복사·내려받기) ·
 * 터미널(실행 기록). 세션이 진행되면 탭 내용이 따라 바뀐다.
 */
export function CodeStartPanel({ id, session, tab, onTab, file, onFile, onClose, overlay, announce }: CodeStartPanelProps) {
  const [device, setDevice] = useState<Device>('desktop');
  const [reload, setReload] = useState(0);
  const tabsId = `${id}-tabs`;
  const bodyId = `${id}-body`;
  const output = sessionOutput(session);
  const status = sessionStatus(session);
  const current = file && output.files.includes(file) ? file : (output.files.find((name) => name.endsWith('.tsx')) ?? output.files[0] ?? null);
  const source = current ? sourceFor(current, output.kind, session.title) : '';

  let body: React.ReactNode;
  const last = lastTurn(session);
  const building = status === 'running' || status === 'waiting';
  const hasApp = output.files.length > 0;

  if (tab === 'preview') {
    if (hasApp) {
      body = (
        <div className="code-start-panel-preview">
          {building && (
            <Badge size="sm" variant="soft" color={status === 'running' ? 'info' : 'warning'} className="code-start-panel-updating">
              {status === 'running' ? (last && last.done < STEPS.length ? `${STEPS[last.done]} 중…` : '새 변경 반영 중…') : '계획 확인을 기다리는 중'}
            </Badge>
          )}
          <MockupBrowser url="localhost:5173" bordered className="code-start-panel-browser" data-device={device}>
            <div key={reload} className="code-start-panel-stage">
              <CodeStartPreview kind={output.kind} title={session.title} />
            </div>
          </MockupBrowser>
        </div>
      );
    } else if (building && last) {
      // 아직 파일이 없다: 같은 브라우저 틀 안에 앱 자리를 그리고, 지금 단계와 만들 파일을 보여 준다
      const planned = filesFor(last.prompt);
      body = (
        <div className="code-start-panel-preview">
          <MockupBrowser url="localhost:5173" bordered className="code-start-panel-browser" data-device={device}>
            <div className="code-start-panel-building" aria-busy={status === 'running'}>
              <Skeleton className="code-start-panel-sk-title" />
              <Skeleton className="code-start-panel-sk-block" />
              <div className="code-start-panel-sk-row">
                <Skeleton className="code-start-panel-sk-chip" />
                <Skeleton className="code-start-panel-sk-chip" />
              </div>
              <p className="code-start-panel-building-step">
                {status === 'running' ? (
                  <ShimmeringText>{`${STEPS[Math.min(last.done, STEPS.length - 1)]} 중…`}</ShimmeringText>
                ) : (
                  '계획을 확인하면 만들기 시작합니다.'
                )}
              </p>
              <ul className="code-start-panel-planned" aria-label="만들 파일">
                {planned.map((name, index) => (
                  <li key={name} style={{ '--i': index } as React.CSSProperties}>
                    <Icon name="file-code" size={13} />
                    <code>{name}</code>
                  </li>
                ))}
              </ul>
            </div>
          </MockupBrowser>
        </div>
      );
    } else {
      body = (
        <EmptyState
          variant="dashed"
          className="code-start-panel-empty"
          icon={<Icon name="eye-off" />}
          title="아직 보여 드릴 결과물이 없습니다."
          description={status === 'error' ? '오류를 해결한 뒤 다시 시도해 주세요.' : '요청을 보내면 여기에 결과물이 나타납니다.'}
        />
      );
    }
  } else if (tab === 'code') {
    body = output.files.length ? (
      <div className="code-start-panel-code">
        <ul className="code-start-panel-files" aria-label="파일">
          {output.files.map((name) => (
            <li key={name}>
              <button
                type="button"
                className="code-start-panel-file"
                aria-current={name === current ? 'true' : undefined}
                title={name}
                onClick={() => onFile(name)}
              >
                <Icon name={name.endsWith('.md') ? 'file' : 'file-code'} size={14} />
                <span>{name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="code-start-panel-source" tabIndex={0} aria-label={current ? `${current} 소스` : '소스'}>
          <MockupCode
            key={current}
            lines={source.split('\n').map((line, index) => ({ prefix: String(index + 1), content: line || ' ' }))}
          />
        </div>
      </div>
    ) : (
      <EmptyState
        variant="dashed"
        className="code-start-panel-empty"
        icon={<Icon name="files" />}
        title="아직 만든 파일이 없습니다."
        description={status === 'running' || status === 'waiting' ? '‘파일 만들기’ 단계에서 여기에 나타납니다.' : '요청을 보내면 만든 파일이 여기에 나타납니다.'}
      />
    );
  } else {
    body = (
      <div className="code-start-panel-terminal" tabIndex={0} aria-label="실행 기록">
        <MockupCode lines={terminalLines(session)} />
      </div>
    );
  }

  return (
    <section
      id={id}
      className="code-start-panel"
      aria-label={`${session.title} 미리 보기와 도구`}
      data-overlay={overlay || undefined}
      onKeyDown={(event) => {
        if (!overlay || event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
      }}
    >
      <header className="code-start-panel-head">
        <Tabs
          id={tabsId}
          size="sm"
          items={[
            { key: 'preview', label: '미리 보기', icon: <Icon name="eye" size={14} /> },
            {
              key: 'code',
              label: '코드',
              icon: <Icon name="code-xml" size={14} />,
              count: output.files.length,
            },
            { key: 'terminal', label: '터미널', icon: <Icon name="terminal" size={14} /> },
          ]}
          activeKey={tab}
          onChange={(key) => onTab(key as CodeStartPanelTab)}
          panels={false}
          controls={bodyId}
          listLabel="패널 보기"
          className="code-start-panel-tabs"
        />
        <div className="code-start-panel-tools">
          {tab === 'preview' && (hasApp || building) && (
            <>
              <Join segmented role="group" aria-label="미리 보기 폭">
                <Button size="xs" shape="square" aria-pressed={device === 'desktop'} aria-label="데스크톱" onClick={() => setDevice('desktop')}>
                  <Icon name="monitor" size={14} />
                </Button>
                <Button size="xs" shape="square" aria-pressed={device === 'mobile'} aria-label="모바일" onClick={() => setDevice('mobile')}>
                  <Icon name="smartphone" size={14} />
                </Button>
              </Join>
              <Tooltip content="새로 고침" placement="bottom" align="end">
                <Button
                  size="sm"
                  shape="square"
                  variant="ghost"
                  aria-label="미리 보기 새로 고침"
                  onClick={() => {
                    setReload((now) => now + 1);
                    announce('미리 보기를 새로 고쳤습니다.');
                  }}
                >
                  <Icon name="refresh-cw" size={15} />
                </Button>
              </Tooltip>
            </>
          )}
          {tab === 'code' && current && (
            <>
              <Tooltip content="복사" placement="bottom" align="end">
                <Button
                  size="sm"
                  shape="square"
                  variant="ghost"
                  aria-label={`${current} 복사`}
                  onClick={() => void copyWithToast(source, { ok: `${current} 내용을 복사했습니다.` })}
                >
                  <Icon name="copy" size={15} />
                </Button>
              </Tooltip>
              <Tooltip content="내려받기" placement="bottom" align="end">
                <Button
                  size="sm"
                  shape="square"
                  variant="ghost"
                  aria-label={`${current} 내려받기`}
                  onClick={() => {
                    downloadFile(current.split('/').pop() ?? current, source, `${mimeFor(current)};charset=utf-8`);
                    announce(`${current}을 내려받았습니다.`);
                  }}
                >
                  <Icon name="download" size={15} />
                </Button>
              </Tooltip>
            </>
          )}
          <Tooltip content={overlay ? '닫기 (Esc)' : '패널 닫기 (])'} placement="bottom" align="end">
            <Button size="sm" shape="square" variant="ghost" aria-label="패널 닫기" onClick={onClose}>
              <Icon name="x" size={16} />
            </Button>
          </Tooltip>
        </div>
      </header>
      <div
        id={bodyId}
        role="tabpanel"
        aria-labelledby={`${tabsId}-tab-${tab}`}
        className="code-start-panel-body"
        data-tab={tab}
      >
        {body}
      </div>
    </section>
  );
}
