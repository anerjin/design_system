import './poll.css';
import { useId, useRef, useState, type FormEvent } from 'react';
import { AutoHeight, Badge, Button, Progress, Radio, RadioGroup } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { shortDate } from '../shared/time';

/*
 * 투표 — 하나를 고르고 투표하면 같은 자리가 결과 막대로 바뀐다. 다시 고를 수 있고, 마감이 지나면 결과만 보인다.
 * 커뮤니티 메인 · 서브의 옆 칸이 함께 쓴다(vote · onVoteChange로 제어).
 */

export interface PollOption {
  id: string;
  label: string;
  /** 내 표를 뺀 수 */
  votes: number;
}

export interface Poll {
  question: string;
  options: PollOption[];
  /** 마감 시각 — 지나면 결과만 */
  closesAt?: number;
}

export interface PollModuleProps {
  /** 기본: 워크숍 장소 데모 */
  poll?: Poll;
  /** 내가 고른 항목의 id. onVoteChange와 함께 주면 제어 */
  vote?: string | null;
  onVoteChange?: (vote: string | null) => void;
}

const DEMO: Poll = {
  question: '봄 워크숍, 어디로 갈까요?',
  options: [
    { id: 'gangneung', label: '강릉 바닷가', votes: 18 },
    { id: 'gapyeong', label: '가평 숲속', votes: 11 },
    { id: 'jeonju', label: '전주 한옥마을', votes: 14 },
  ],
  closesAt: Date.now() + 5 * 24 * 60 * 60 * 1000,
};

export function PollModule({ poll = DEMO, vote, onVoteChange }: PollModuleProps) {
  const uid = useId();
  const [inner, setInner] = useState<string | null>(null);
  const mine = vote === undefined ? inner : vote;
  const [choice, setChoice] = useState<string | null>(mine);
  const [changing, setChanging] = useState(false);
  const [message, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const closed = poll.closesAt !== undefined && poll.closesAt <= Date.now();
  const showResults = closed || (mine !== null && !changing);
  const total = poll.options.reduce((sum, option) => sum + option.votes, 0) + (mine ? 1 : 0);

  // 누른 버튼이 사라지므로 바뀐 쪽의 첫 컨트롤로 포커스
  const focusFirst = () => requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>('input:checked, input, button')?.focus());

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!choice) return;
    setInner(choice);
    onVoteChange?.(choice);
    setChanging(false);
    announce(`${poll.options.find((option) => option.id === choice)?.label}에 투표했어요.`);
    focusFirst();
  };

  return (
    <div ref={rootRef} className="poll">
      <p id={`${uid}-question`} className="poll-question">
        {poll.question}
      </p>
      <AutoHeight>
        {showResults ? (
          <div className="poll-results">
            <ul aria-labelledby={`${uid}-question`}>
              {poll.options.map((option) => {
                const votes = option.votes + (option.id === mine ? 1 : 0);
                return (
                  <li key={option.id}>
                    <Progress
                      size="sm"
                      color={option.id === mine ? 'primary' : 'neutral'}
                      value={votes}
                      max={Math.max(1, total)}
                      showValue
                      formatValue={(value, max) => `${Math.round((value / max) * 100)}%`}
                      label={
                        <span className="poll-label">
                          {option.label}
                          {option.id === mine && (
                            <Badge size="xs" variant="soft">
                              내 선택
                            </Badge>
                          )}
                        </span>
                      }
                    />
                  </li>
                );
              })}
            </ul>
            {!closed && (
              <Button
                size="sm"
                variant="surface"
                onClick={() => {
                  setChoice(mine);
                  setChanging(true);
                  focusFirst();
                }}
              >
                다시 고르기
              </Button>
            )}
          </div>
        ) : (
          <form className="poll-form" onSubmit={submit}>
            <RadioGroup name={`${uid}-poll`} aria-labelledby={`${uid}-question`} value={choice ?? ''} onChange={(event) => setChoice(event.target.value)}>
              {poll.options.map((option) => (
                <Radio key={option.id} value={option.id} label={option.label} />
              ))}
            </RadioGroup>
            <Button type="submit" size="sm" color="primary" disabled={!choice}>
              투표하기
            </Button>
          </form>
        )}
      </AutoHeight>
      <p className="poll-meta">
        {formatNumber(total)}명 참여{poll.closesAt !== undefined && (closed ? ' · 마감됨' : ` · ${shortDate(poll.closesAt)} 마감`)}
      </p>
      <LiveRegion message={message} />
    </div>
  );
}
