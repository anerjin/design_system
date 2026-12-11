import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Button, Drawer, Dropdown, Icon, Join, Tabs, type DropdownItem } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { downloadFile } from '../shared/download';
import { useHistory } from '../shared/history';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { isTypingTarget } from '../shared/keyboard';
import { prefersReducedMotion } from '../shared/motion';
import { useElementWidth } from '../shared/size';
import { notify } from '../shared/toast';
import { EditorBar } from './editor-bar';
import { ARTS, SKETCH, generate } from './svg-studio-art';
import { SvgStudioChat, type Shown, type StudioImage, type StudioMessage } from './svg-studio-chat';
import { applyRequest, fileStem, layerOf, seconds, setMotion, toSvg, type Design, type DesignKind, type DesignStyle, type Motion } from './svg-studio-model';
import { CodePanel, LayersPanel, MotionPanel, type Commit } from './svg-studio-panels';
import { accentOf, toPng, useClock, usePlayback } from './svg-studio-render';
import { STAGE_ZOOM, SvgStudioStage, type Backdrop } from './svg-studio-stage';
import { SvgStudioTimeline } from './svg-studio-timeline';
import './svg-studio.css';

/**
 * NW-L-SVG-STUDIO — 도구 · 편집기. 채팅으로 로고 · 캐릭터 · 아이콘을 SVG로 만들고 움직임까지 붙인다.
 * 왼쪽 채팅(참고 그림 · 종류 · 스타일 → 시안 세 개, 이어서 말로 고치기 · 버전), 가운데 캔버스와 애니메이션 막대(재생 · 타이밍),
 * 오른쪽 탭: 레이어(숨기기 · 색 견본) · 모션(기본 동작 · 시작 · 길이 · 곡선) · 코드(SVG 보기 · 복사).
 * 모델 svg-studio-model.ts · 밑그림 svg-studio-art.ts에는 React가 없고 테스트가 있다. "생성"은 데모 — 밑그림에 색 · 스타일 · 움직임을 입힌다.
 * 화면의 움직임과 내보낸 SVG의 @keyframes는 같은 키프레임(motionFrames)이다. 참고 그림은 이 브라우저 안에서만 읽는다.
 * 1180px 이하에서 옆 칸이 서랍으로, 820px 이하에서 채팅 · 캔버스를 바꿔 본다.
 */

const FIRST_PROMPT = '동네 카페 마스코트로 쓸 고양이 캐릭터를 만들어 주세요. 첨부한 스케치 느낌으로요.';

function firstChat(): { messages: StudioMessage[]; design: Design } {
  const variants = generate({ kind: 'character', style: 'flat', prompt: FIRST_PROMPT, seed: 0 });
  return {
    messages: [
      {
        id: 'first-ask',
        role: 'user',
        text: FIRST_PROMPT,
        images: [{ id: 'sketch', name: '고양이-스케치.png', url: SKETCH }],
        request: { kind: 'character', style: 'flat' },
      },
      {
        id: 'first-answer',
        role: 'assistant',
        text: '고양이 캐릭터 시안 세 개를 그렸어요. 첫 번째 시안을 캔버스에 열었어요 — 몸이 둥실 떠오르고, 꼬리를 흔들고, 눈을 깜빡여요.',
        variants,
      },
    ],
    design: variants[0],
  };
}

/**
 * 새 시안을 그릴 요청인가 — 참고 그림, "새로", 또는 지금과 다른 밑그림의 낱말이 "만들어"와 함께 있거나 고칠 말이 없을 때.
 * "하트처럼 두근거리게"처럼 낱말이 지나가듯 들어간 고치기 요청은 고치기로 둔다.
 */
function wantsNew(design: Design, text: string, images: StudioImage[]): boolean {
  if (images.length > 0 || /새로|다시 만들|다른 시안|새 시안/.test(text)) return true;
  const other = ARTS.some((art) => art.id !== design.base && art.words.some((word) => text.includes(word)));
  return other && (/만들|그려 ?줘|디자인해/.test(text) || applyRequest(design, text).changes.length === 0);
}

const WORK_MS = { variants: 1400, edit: 700 };

export function SvgStudioLayout() {
  const uid = useId().replace(/:/g, '');
  const [first] = useState(firstChat);
  const history = useHistory<Design>(first.design);
  const design = history.value;
  const latest = useRef(design);
  latest.current = design;
  const [messages, setMessages] = useState<StudioMessage[]>(first.messages);
  const [shown, setShown] = useState<Shown | null>({ message: 'first-answer', index: 0 });
  const [selectedRaw, setSelected] = useState<string | null>(null);
  const selected = layerOf(design, selectedRaw) ? selectedRaw : null;
  const clock = useClock();
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  usePlayback(clock, playing, design.total);
  const [zoom, setZoom] = useState(1);
  const [backdrop, setBackdrop] = useState<Backdrop>('grid');
  const [panel, setPanel] = useState('layers');
  const [panelOpen, setPanelOpen] = useState(false);
  const [view, setView] = useState<'chat' | 'canvas'>('canvas');
  const [busy, setBusy] = useState(false);
  const job = useRef({ id: 0, timer: 0 });
  const seed = useRef(1);
  const [message, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(rootRef);
  const compact = width <= 1180;
  const narrow = width <= 820;

  const playingRef = useRef(playing);
  playingRef.current = playing;
  /** 멈춰 있을 때 보일 자리 — 한 바퀴의 끝(다 나타난 모습). 0초에는 나타나는 움직임(튀어나오기 · 선 그리기)이 아직 숨어 있다 */
  const restAt = (total: number) => (playingRef.current ? 0 : total - 1);

  useEffect(
    () => () => {
      // 참고 그림을 읽는 중에 화면을 떠나면 그 뒤의 타이머도 걸지 않는다
      job.current.id += 1;
      window.clearTimeout(job.current.timer);
    },
    [],
  );
  // 움직임 줄이기로 멈춘 채 시작하면 다 나타난 모습부터
  useEffect(() => {
    clock.set(restAt(latest.current.total));
  }, [clock]);
  // 한 바퀴가 짧아지면 재생 위치를 그 안으로
  useEffect(() => {
    if (clock.get() >= design.total) clock.set(restAt(design.total));
  }, [clock, design.total]);

  const commit: Commit = (change, label, merge) => history.commit(change, label, merge ? { merge } : undefined);
  const undo = () => {
    const label = history.undo();
    if (label) announce(`${josa(label, '을/를')} 되돌렸어요.`);
  };
  const redo = () => {
    const label = history.redo();
    if (label) announce(`${josa(label, '을/를')} 다시 했어요.`);
  };

  /** 새 디자인을 캔버스에 — 재생 중이면 처음부터, 멈춰 있으면 다 나타난 모습 */
  const open = (next: Design, label: string) => {
    history.commit(next, label);
    history.seal();
    setSelected(null);
    clock.set(restAt(next.total));
    if (narrow) setView('canvas');
  };

  const answer = (id: string, change: Partial<Extract<StudioMessage, { role: 'assistant' }>>) =>
    setMessages((list) => list.map((item) => (item.id === id && item.role === 'assistant' ? { ...item, ...change, working: undefined } : item)));

  const send = (text: string, images: StudioImage[], chosen: DesignKind, style: DesignStyle) => {
    const edit = !wantsNew(latest.current, text, images) && applyRequest(latest.current, text).changes.length > 0;
    // 말에 밑그림 낱말이 있으면 그 종류로("로켓 아이콘") — generate도 같은 규칙
    const kind = ARTS.find((art) => art.words.some((word) => text.includes(word)))?.kind ?? chosen;
    const ask: StudioMessage = { id: newId('msg'), role: 'user', text: text || '참고 그림처럼 만들어 주세요.', images, request: edit ? undefined : { kind, style } };
    const reply: StudioMessage = { id: newId('msg'), role: 'assistant', text: edit ? '고치는 중…' : '시안을 그리는 중…', working: edit ? 'edit' : 'variants' };
    setMessages((list) => [...list, ask, reply]);
    setBusy(true);
    announce(edit ? '요청대로 고치고 있어요.' : '시안 세 개를 그리고 있어요.');
    const id = ++job.current.id;
    const started = performance.now();

    if (edit) {
      job.current.timer = window.setTimeout(() => {
        const result = applyRequest(latest.current, text);
        const number = messages.filter((item) => item.role === 'assistant' && item.version).length + 1;
        history.commit(result.design, `채팅으로 고치기`);
        history.seal();
        answer(reply.id, { text: '이렇게 고쳤어요.', changes: result.changes, version: { design: result.design, number } });
        setShown({ message: reply.id, index: 0 });
        setBusy(false);
        announce(`버전 ${number}: ${result.changes.join(' ')}`);
      }, WORK_MS.edit);
      return;
    }

    void (async () => {
      const accent = images[0] ? await accentOf(images[0].url) : null;
      if (job.current.id !== id) return;
      const variants = generate({ kind, style, prompt: text, accent, seed: seed.current++ });
      job.current.timer = window.setTimeout(
        () => {
          open(variants[0], '새 시안 열기');
          answer(reply.id, {
            text: `${variants[0].title} 시안 세 개를 그렸어요. 첫 번째 시안을 캔버스에 열었어요.${accent ? ' 참고 그림의 색을 주인공 색으로 썼어요.' : ''}`,
            variants,
          });
          setShown({ message: reply.id, index: 0 });
          setBusy(false);
          announce('시안 세 개가 왔어요. 첫 번째 시안을 캔버스에 열었어요.');
        },
        Math.max(200, WORK_MS.variants - (performance.now() - started)),
      );
    })();
  };

  const stop = () => {
    job.current.id += 1;
    window.clearTimeout(job.current.timer);
    setMessages((list) => list.map((item) => (item.role === 'assistant' && item.working ? { ...item, working: undefined, text: '멈췄어요. 다시 요청해 주세요.' } : item)));
    setBusy(false);
    announce('그리기를 멈췄어요.');
  };

  const show = (messageId: string, index: number) => {
    const found = messages.find((item) => item.id === messageId);
    if (!found || found.role !== 'assistant') return;
    const next = found.variants?.[index] ?? found.version?.design;
    if (!next) return;
    open(next, found.version ? `버전 ${found.version.number}으로` : `시안 ${index + 1} 열기`);
    setShown({ message: messageId, index });
    announce(found.version ? `버전 ${found.version.number}으로 돌아갔어요.` : `시안 ${index + 1}을 캔버스에 열었어요.`);
  };

  const changeMotion = (id: string, motion: Motion | null, label: string, merge?: string) => commit((value) => setMotion(value, id, motion), label, merge);

  const save = async (kind: 'svg' | 'still' | 'png') => {
    const stem = fileStem(design.title);
    try {
      if (kind === 'png') downloadFile(`${stem}.png`, await toPng(design, 1024), 'image/png');
      else downloadFile(`${stem}${kind === 'still' ? '-still' : ''}.svg`, toSvg(design, { animated: kind === 'svg' }), 'image/svg+xml');
      const file = `${stem}${kind === 'still' ? '-still' : ''}.${kind === 'png' ? 'png' : 'svg'}`;
      notify.success(file, { title: '파일로 저장했어요' });
      announce(`${josa(file, '을/를')} 저장했어요.`);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : '저장하지 못했어요.');
    }
  };

  const menu: DropdownItem[] = [
    { key: 'title-file', type: 'title', label: '파일로 저장' },
    { key: 'svg', label: 'SVG — 움직임 포함', icon: <Icon name="film" size={14} />, onClick: () => void save('svg') },
    { key: 'still', label: 'SVG — 멈춘 그림', icon: <Icon name="image" size={14} />, onClick: () => void save('still') },
    { key: 'png', label: 'PNG — 1024px', icon: <Icon name="image" size={14} />, onClick: () => void save('png') },
    { key: 'divider', type: 'divider' },
    { key: 'copy', label: 'SVG 코드 복사', icon: <Icon name="copy" size={14} />, onClick: () => void copyWithToast(toSvg(design), { ok: 'SVG 코드를 복사했어요.' }) },
  ];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || isTypingTarget(event.target)) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && (key === 'z' || key === 'y')) {
      event.preventDefault();
      if (key === 'y' || event.shiftKey) redo();
      else undo();
    } else if (event.key === ' ' && !mod && !(event.target as HTMLElement).closest('button, a, input, select, label, [role="button"], [role="tab"], [role="radio"], [role="slider"]')) {
      event.preventDefault();
      setPlaying((value) => !value);
    } else if (event.key === 'Escape' && selected) {
      setSelected(null);
    }
  };

  const panelProps = { design, selected, onSelect: setSelected, onCommit: commit, onSettle: history.seal };
  const side = (
    <Tabs
      fill
      size="sm"
      variant="border"
      justified
      panelSpacing="none"
      listLabel="옆 칸"
      className="svg-studio-tabs"
      activeKey={panel}
      onChange={setPanel}
      items={[
        { key: 'layers', label: '레이어', content: panel === 'layers' && <LayersPanel {...panelProps} /> },
        { key: 'motion', label: '모션', content: panel === 'motion' && <MotionPanel {...panelProps} /> },
        { key: 'code', label: '코드', content: panel === 'code' && <CodePanel design={design} /> },
      ]}
    />
  );

  return (
    <div
      ref={rootRef}
      className="svg-studio"
      onKeyDown={onKeyDown}
      // 채팅 밖(캔버스 등)에 파일을 놓아도 브라우저가 그 파일을 열어 작업을 잃지 않게 — 놓을 수 없다고만 보인다
      onDragOver={(event) => {
        if (event.defaultPrevented || !event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'none';
      }}
      onDrop={(event) => {
        if (!event.defaultPrevented && event.dataTransfer.types.includes('Files')) event.preventDefault();
      }}
    >
      <EditorBar
        icon="pen-tool"
        title={design.title}
        titleLabel="디자인 이름"
        onTitleChange={(title) => commit((value) => ({ ...value, title }), '이름 바꾸기', 'title')}
        status={`레이어 ${design.layers.length}개 · ${seconds(design.total)} 반복`}
        history={history}
        onUndo={undo}
        onRedo={redo}
        actions={
          <>
            {compact && (
              <Button size="sm" variant="ghost" leftIcon={<Icon name="layers" size={16} />} aria-expanded={panelOpen} onClick={() => setPanelOpen(true)}>
                <span className="editor-bar-label">레이어 · 모션</span>
              </Button>
            )}
            <Dropdown
              size="sm"
              align="end"
              items={menu}
              trigger={
                <Button as="div" role="button" tabIndex={0} size="sm" color="primary" leftIcon={<Icon name="download" size={14} />}>
                  <span className="editor-bar-label">내보내기</span>
                </Button>
              }
            />
          </>
        }
      >
        {narrow && (
          <Join segmented role="group" aria-label="보기">
            <Button size="sm" aria-pressed={view === 'chat'} onClick={() => setView('chat')}>
              채팅
            </Button>
            <Button size="sm" aria-pressed={view === 'canvas'} onClick={() => setView('canvas')}>
              캔버스
            </Button>
          </Join>
        )}
      </EditorBar>

      <Drawer
        fill
        side="end"
        size="md"
        className="svg-studio-drawer"
        open={compact && panelOpen}
        onOpenChange={setPanelOpen}
        title={compact ? '레이어 · 모션 · 코드' : undefined}
        sidebar={compact ? side : null}
      >
        <div className="svg-studio-body" data-view={narrow ? view : undefined}>
          <SvgStudioChat
            messages={messages}
            busy={busy}
            onSend={send}
            onStop={stop}
            shown={shown}
            onShow={show}
            onAnnounce={announce}
          />
          <div className="svg-studio-work">
            <SvgStudioStage
              design={design}
              selected={selected}
              onSelect={setSelected}
              clock={clock}
              zoom={zoom}
              onZoom={(next) => setZoom(Math.min(STAGE_ZOOM.max, Math.max(STAGE_ZOOM.min, next)))}
              backdrop={backdrop}
              onBackdrop={setBackdrop}
            />
            <SvgStudioTimeline
              design={design}
              selected={selected}
              onSelect={setSelected}
              clock={clock}
              playing={playing}
              onPlaying={setPlaying}
              onMotion={changeMotion}
              onSettle={history.seal}
              hintId={`${uid}-clip-hint`}
            />
          </div>
          {!compact && (
            <aside className="svg-studio-side" aria-label="레이어 · 모션 · 코드">
              {side}
            </aside>
          )}
        </div>
      </Drawer>

      <p id={`${uid}-clip-hint`} className="nw-sr-only">
        화살표로 시작을 옮기고, Shift와 함께 누르면 길이를 바꿉니다. Delete로 움직임을 뺍니다.
      </p>
      <LiveRegion message={message} />
    </div>
  );
}
