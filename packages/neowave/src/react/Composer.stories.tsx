import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Composer } from './Composer';
import { Button } from './Button';
import { Icon } from './Icon';

const meta: Meta<typeof Composer> = {
  title: 'Data Input/Composer',
  component: Composer,
  parameters: {
    layout: 'centered',
    gallery: {
      description:
        '채팅·문의 답변·AI 프롬프트의 입력 상자. 글 칸이 내용에 맞춰 maxRows 줄까지 자라고, 아래 막대 왼쪽에 도구, 오른쪽에 보내기 버튼이 있다. Enter로 보내고 Shift+Enter로 줄을 바꾸며, 한글 조합 중 Enter는 조합만 끝낸다. busy + onStop이면 버튼이 중지로 바뀌고 Esc로도 멈춘다.',
      cssClass: 'nw-composer',
      props: [
        { name: 'value', type: 'string', description: '제어 글. 없으면 비제어(보낸 뒤 스스로 비움)' },
        { name: 'onSubmit', type: '(text: string) => void', description: '앞뒤 공백을 뺀 글' },
        { name: 'tools', type: 'ReactNode', description: '아래 막대 왼쪽 도구' },
        { name: 'attachments', type: 'ReactNode', description: '글 칸과 막대 사이(첨부 목록)' },
        { name: 'canSubmit', type: 'boolean', description: '기본: 글이 있으면 true' },
        { name: 'busy', type: 'boolean', defaultValue: 'false' },
        { name: 'onStop', type: '() => void', description: 'busy일 때 중지 버튼·Esc' },
        { name: 'rows', type: 'number', defaultValue: '1', description: '최소 줄 수' },
        { name: 'maxRows', type: 'number', defaultValue: '6' },
        { name: 'submitLabel', type: 'string', defaultValue: "'보내기'" },
        { name: 'stopLabel', type: 'string', defaultValue: "'중지'" },
        { name: 'showSubmitLabel', type: 'boolean', defaultValue: 'false', description: '버튼에 아이콘 대신 이름' },
        { name: 'submitMenu', type: 'DropdownItem[]', description: '보내기 옆 ▾ 메뉴 — 다른 보내기(보내고 해결로 바꾸기 …)' },
        { name: 'submitMenuLabel', type: 'string', defaultValue: "'다르게 보내기'" },
        { name: 'submitKey', type: "'enter' | 'mod-enter'", defaultValue: "'enter'", description: 'mod-enter: Ctrl/⌘+Enter 보내기, 버튼 툴팁에 키 표시' },
        { name: 'layout', type: "'stacked' | 'inline'", defaultValue: "'stacked'", description: 'inline: 한 줄 댓글' },
        { name: 'hint', type: 'string | false', description: '화면 낭독기용 키 안내' },
        { name: 'showHint', type: 'boolean', defaultValue: 'false', description: '막대의 보내기 옆에 키 안내(Kbd)를 보인다 — 좁으면 …' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 기본 — 첨부·이모지 도구, 보낸 글은 위에 쌓인다 */
export const Default: Story = {
  render: () => {
    const [draft, setDraft] = useState('');
    const [sent, setSent] = useState<string[]>([]);
    return (
      <div className="ex-stack" style={{ width: 'min(28rem, 90vw)' }}>
        {sent.length > 0 && (
          <ul className="ex-caption" aria-label="보낸 메시지" style={{ margin: 0, paddingInlineStart: '1.25rem' }}>
            {sent.map((text, index) => (
              <li key={index} style={{ whiteSpace: 'pre-wrap' }}>
                {text}
              </li>
            ))}
          </ul>
        )}
        <Composer
          aria-label="메시지"
          placeholder="메시지를 입력하세요"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onSubmit={(text) => {
            setSent((list) => [...list, text]);
            setDraft('');
          }}
          tools={
            <>
              <Button size="sm" shape="circle" variant="ghost" aria-label="파일 첨부" title="파일 첨부">
                <Icon name="paperclip" size={18} />
              </Button>
              <Button size="sm" shape="circle" variant="ghost" aria-label="이모지" title="이모지">
                <Icon name="smile" size={18} />
              </Button>
            </>
          }
        />
      </div>
    );
  },
};

/** 답변 생성 중 — 보내면 3초 동안 busy, 버튼이 중지로 바뀌고 Esc로도 멈춘다 */
export const Busy: Story = {
  render: () => {
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState('질문을 보내 보세요');
    const timer = useRef<number>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    return (
      <div className="ex-stack" style={{ width: 'min(28rem, 90vw)' }}>
        <span className="ex-caption" aria-live="polite">
          {status}
        </span>
        <Composer
          aria-label="어시스턴트에게 질문"
          placeholder="무엇이든 물어보세요"
          busy={busy}
          onSubmit={(text) => {
            setBusy(true);
            setStatus(`‘${text}’에 답하는 중…`);
            timer.current = window.setTimeout(() => {
              setBusy(false);
              setStatus('답변을 마쳤습니다');
            }, 3000);
          }}
          onStop={() => {
            window.clearTimeout(timer.current);
            setBusy(false);
            setStatus('답변을 중지했습니다');
          }}
        />
      </div>
    );
  },
};

/** 한 줄 댓글 — layout="inline"이면 버튼이 글 칸 오른쪽에. showSubmitLabel로 '게시'를 글자로 */
export const Inline: Story = {
  render: () => {
    const [comments, setComments] = useState<string[]>(['시안 잘 봤어요!']);
    return (
      <div className="ex-stack" style={{ width: 'min(24rem, 90vw)' }}>
        <ul className="ex-caption" aria-label="댓글" style={{ margin: 0, paddingInlineStart: '1.25rem' }}>
          {comments.map((text, index) => (
            <li key={index}>{text}</li>
          ))}
        </ul>
        <Composer
          layout="inline"
          showSubmitLabel
          submitLabel="게시"
          aria-label="댓글 입력"
          placeholder="댓글 달기…"
          maxRows={4}
          onSubmit={(text) => setComments((list) => [...list, text])}
        />
      </div>
    );
  },
};

/** 긴 댓글 — submitKey="mod-enter"면 Enter는 줄바꿈, Ctrl(⌘)+Enter로 등록 */
export const ModEnter: Story = {
  render: () => {
    const [last, setLast] = useState('');
    return (
      <div className="ex-stack" style={{ width: 'min(24rem, 90vw)' }}>
        <Composer
          submitKey="mod-enter"
          showSubmitLabel
          submitLabel="댓글 등록"
          rows={2}
          aria-label="새 댓글"
          placeholder="댓글을 남기세요 · Ctrl+Enter로 등록"
          onSubmit={setLast}
        />
        {last && (
          <span className="ex-caption" style={{ whiteSpace: 'pre-wrap' }}>
            등록함: {last}
          </span>
        )}
      </div>
    );
  },
};

/** 여러 줄 — 처음부터 세 줄, 열 줄까지 자란다 */
export const Rows: Story = {
  render: () => (
    <div className="ex-stack" style={{ width: 'min(28rem, 90vw)' }}>
      <Composer aria-label="답변" placeholder="답변을 입력하세요" rows={3} maxRows={10} maxLength={500} />
    </div>
  ),
};

/** 비활성 */
export const Disabled: Story = {
  render: () => (
    <div className="ex-stack" style={{ width: 'min(28rem, 90vw)' }}>
      <Composer aria-label="메시지" placeholder="이 대화는 종료되었습니다" disabled />
    </div>
  ),
};

/** `submitMenu` — 보내기 옆 ▾에 다른 보내기를 모은다 */
export const SubmitMenu: Story = {
  render: () => {
    const [draft, setDraft] = useState('확인했어요. 바로 처리해 드릴게요.');
    const [sent, setSent] = useState('');
    const send = (how: string) => {
      setSent(`${how}: ${draft}`);
      setDraft('');
    };
    return (
      <div className="ex-stack" style={{ width: 'min(30rem, 90vw)', paddingTop: '7rem' }}>
        <Composer
          rows={2}
          showSubmitLabel
          submitKey="mod-enter"
          aria-label="답장"
          placeholder="답장을 써 주세요"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onSubmit={() => send('보냄')}
          submitMenu={[
            { key: 'solve', label: '보내고 해결로 바꾸기', onClick: () => send('보내고 해결') },
            { key: 'snooze', label: '보내고 보류로 바꾸기', onClick: () => send('보내고 보류') },
          ]}
        />
        <span className="ex-caption">{sent || '아직 보내지 않았어요'}</span>
      </div>
    );
  },
};

/** `showHint` — 막대의 보내기 옆에 키 안내. 좁아지면 …로 줄어든다 */
export const WithHint: Story = {
  render: () => {
    const [sent, setSent] = useState<string[]>([]);
    return (
      <div className="ex-stack" style={{ width: 'min(30rem, 90vw)' }}>
        <Composer
          showHint
          aria-label="#디자인 채널에 메시지"
          placeholder="#디자인에 메시지 보내기"
          tools={
            <>
              <Button variant="ghost" size="xs" shape="square" aria-label="파일 첨부">
                <Icon name="paperclip" size={16} />
              </Button>
              <Button variant="ghost" size="xs" shape="square" aria-label="멘션">
                <Icon name="at-sign" size={16} />
              </Button>
            </>
          }
          onSubmit={(text) => setSent((list) => [...list, text])}
        />
        <span className="ex-caption">보낸 메시지 {sent.length}개</span>
      </div>
    );
  },
};

