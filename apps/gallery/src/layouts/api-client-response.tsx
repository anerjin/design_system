/** API 테스트 — 응답: 상태 · 시간 · 크기, 보기 좋게 · 원문 · 헤더, 본문에서 찾기. 보내는 중 · 시간 초과 · 취소 · 못 보냄 */
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Alert, Badge, Button, CopyButton, DescriptionList, EmptyState, Icon, Input, KbdGroup, Loading, Tabs, Tooltip, type IconName } from '@neowave/core';
import { downloadFile } from '../shared/download';
import { fileSize, formatNumber } from '../shared/format';
import { TIMEOUT } from './api-client-data';
import { STATUS_HINT, STATUS_TEXT, byteLength, findAll, headerOf, jsonProblem, prettyJson, statusTone, type ApiResponse, type Outcome } from './api-client-model';

const ApiCode = lazy(() => import('./api-client-code'));

export interface ApiResponseViewProps {
  outcome: Outcome | null;
  /** 보내기 시작한 때(performance.now). 보내는 중이 아니면 null */
  sending: number | null;
  onSend: () => void;
  onCancel: () => void;
}

export function ApiResponseView({ outcome, sending, onSend, onCancel }: ApiResponseViewProps) {
  return (
    <section className="api-client-response" aria-label="응답" aria-busy={sending !== null}>
      <div className="api-client-response-body" data-busy={sending !== null && outcome ? '' : undefined}>
        {outcome?.kind === 'response' ? <Answer response={outcome.response} /> : sending === null && <NoAnswer outcome={outcome} onSend={onSend} />}
      </div>
      {sending !== null && <Sending since={sending} onCancel={onCancel} />}
    </section>
  );
}

function Sending({ since, onCancel }: { since: number; onCancel: () => void }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="api-client-sending">
      <Loading label="답을 기다리고 있어요" labelPosition="bottom" />
      <span className="api-client-muted" aria-hidden="true">
        {(Math.max(0, now - since) / 1000).toFixed(1)}초 / {TIMEOUT / 1000}초
      </span>
      <Button size="sm" variant="surface" onClick={onCancel}>
        취소
      </Button>
    </div>
  );
}

function NoAnswer({ outcome, onSend }: { outcome: Exclude<Outcome, { kind: 'response' }> | null; onSend: () => void }) {
  const show = (icon: IconName, title: string, description: ReactNode, color?: 'error' | 'warning') => (
    <EmptyState
      fill
      size="sm"
      icon={<Icon name={icon} />}
      color={color}
      title={title}
      description={description}
      actions={
        outcome && (
          <Button size="sm" variant="surface" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={onSend}>
            다시 보내기
          </Button>
        )
      }
    />
  );
  if (!outcome)
    return show(
      'send',
      '아직 보내지 않았어요',
      <>
        <KbdGroup size="sm" keys={['Ctrl', 'Enter']} />를 누르면 요청을 보내고 여기에 답이 나와요.
      </>,
    );
  if (outcome.kind === 'timeout') return show('hourglass', '시간이 초과됐어요', `${TIMEOUT / 1000}초 안에 답이 오지 않아 기다리기를 멈췄어요.`, 'error');
  if (outcome.kind === 'cancelled') return show('x', '요청을 취소했어요', `${(outcome.ms / 1000).toFixed(1)}초 만에 멈췄어요.`);
  return show('triangle-alert', '보내지 못했어요', outcome.message, 'error');
}

type View = 'pretty' | 'raw' | 'headers';

function Answer({ response }: { response: ApiResponse }) {
  const { status, headers, body, ms } = response;
  const [view, setView] = useState<View>('pretty');
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const search = useRef<HTMLInputElement>(null);

  const isJson = useMemo(() => headerOf(headers, 'Content-Type').includes('json') && jsonProblem(body) === null, [headers, body]);
  const text = useMemo(() => (view === 'pretty' && isJson ? prettyJson(body) : body), [view, isJson, body]);
  const matches = useMemo(() => findAll(text, query), [text, query]);
  const active = matches.length ? Math.min(at, matches.length - 1) : 0;
  const step = (by: number) => matches.length && setAt((active + by + matches.length) % matches.length);
  const searchable = view !== 'headers' && body !== '';

  const onKeyDown = (event: KeyboardEvent) => {
    if (!searchable || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.code !== 'KeyF') return;
    event.preventDefault();
    search.current?.focus();
    search.current?.select();
  };

  const bodyView = body ? (
    <div className="api-client-answer-code">
      <Suspense fallback={<pre className="api-client-code-wait">{text}</pre>}>
        <ApiCode language={isJson ? 'json' : 'text'} label="응답 본문" value={text} matches={matches} matchLength={query.length} activeMatch={active} />
      </Suspense>
    </div>
  ) : (
    <EmptyState fill size="sm" icon={<Icon name="file" />} title="본문이 없는 응답이에요" description={status === 204 ? '204는 잘 처리했고 돌려줄 내용이 없다는 뜻이에요.' : undefined} />
  );

  return (
    <div className="api-client-answer" onKeyDown={onKeyDown}>
      <div className="api-client-answer-head">
        <Badge variant="soft" color={statusTone(status)}>
          {status} {STATUS_TEXT[status] ?? ''}
        </Badge>
        <span className="api-client-muted">{formatNumber(ms)}ms</span>
        <span className="api-client-muted">{fileSize(byteLength(body))}</span>
        {body && (
          <span className="api-client-answer-actions">
            <CopyButton size="sm" variant="ghost" iconOnly value={text} aria-label="응답 복사" />
            <Tooltip content="내려받기">
              <Button
                size="sm"
                variant="ghost"
                shape="square"
                aria-label="응답 내려받기"
                onClick={() => downloadFile(isJson ? 'response.json' : 'response.txt', text, isJson ? 'application/json' : undefined)}
              >
                <Icon name="download" size={16} />
              </Button>
            </Tooltip>
          </span>
        )}
      </div>
      {STATUS_HINT[status] && <Alert variant="soft" color={statusTone(status)} className="api-client-answer-hint" description={STATUS_HINT[status]} />}
      <Tabs
        fill
        size="sm"
        panelSpacing="none"
        className="api-client-sections"
        listLabel="응답 보기"
        activeKey={view}
        onChange={(key) => setView(key as View)}
        items={[
          { key: 'pretty', label: '보기 좋게' },
          { key: 'raw', label: '원문' },
          { key: 'headers', label: '헤더', count: headers.length },
        ].map((item) => ({
          ...item,
          content:
            item.key !== view ? null : view === 'headers' ? (
              <div className="api-client-section">
                <DescriptionList
                  className="api-client-answer-headers"
                  size="sm"
                  divided
                  items={headers.map(([name, value], index) => ({ key: `${index}`, label: name, value }))}
                />
              </div>
            ) : (
              <div className="api-client-answer-view">
                {searchable && (
                  <div className="api-client-find">
                    <Input
                      ref={search}
                      className="api-client-find-input"
                      size="sm"
                      block
                      clearable
                      leftIcon={<Icon name="search" size={14} />}
                      placeholder="응답에서 찾기"
                      aria-label="응답에서 찾기"
                      value={query}
                      onClear={() => setQuery('')}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setAt(0);
                      }}
                      onKeyDown={(event) => {
                        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          step(event.shiftKey ? -1 : 1);
                        } else if (event.key === 'Escape' && query) {
                          event.stopPropagation();
                          setQuery('');
                        }
                      }}
                    />
                    <span className="api-client-find-count" role="status">
                      {query && (matches.length ? `${active + 1} / ${matches.length}` : '없음')}
                    </span>
                    <Button size="sm" variant="ghost" shape="square" aria-label="이전 찾은 곳" disabled={!matches.length} onClick={() => step(-1)}>
                      <Icon name="chevron-up" size={16} />
                    </Button>
                    <Button size="sm" variant="ghost" shape="square" aria-label="다음 찾은 곳" disabled={!matches.length} onClick={() => step(1)}>
                      <Icon name="chevron-down" size={16} />
                    </Button>
                  </div>
                )}
                {bodyView}
              </div>
            ),
        }))}
      />
    </div>
  );
}
