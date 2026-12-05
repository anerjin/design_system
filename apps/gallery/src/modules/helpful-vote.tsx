import './helpful-vote.css';
import { useId, type ReactNode } from 'react';
import { Button, Icon } from '@neowave/core';

/*
 * "도움이 됐나요?" 예 / 아니요 — FAQ 답(FaqModule)과 도움말 글(NW-L-HELP-CENTER) 아래.
 * 고르면 고마움 한 줄(role=status)이 떠오르고 체크 아이콘이 튄다. 아니요 뒤에 더 물을 것은 children으로.
 */

export type HelpfulAnswer = 'yes' | 'no';

const THANKS: Record<HelpfulAnswer, string> = {
  yes: '의견 감사합니다! 더 좋은 도움말을 만드는 데 참고할게요.',
  no: '의견 감사합니다. 이 답변을 더 알기 쉽게 고쳐 둘게요.',
};

export interface HelpfulVoteProps {
  value: HelpfulAnswer | null | undefined;
  onChange: (value: HelpfulAnswer) => void;
  /** @default '도움이 됐나요?' */
  label?: ReactNode;
  /** 고른 뒤의 한 줄 */
  thanks?: Partial<Record<HelpfulAnswer, ReactNode>>;
  /** 버튼 · 글자 크기 @default 'xs' */
  size?: 'xs' | 'sm';
  className?: string;
  /** 고마움 줄 아래(아니요를 고른 뒤 묻는 폼 등) */
  children?: ReactNode;
}

export function HelpfulVote({ value, onChange, label = '도움이 됐나요?', thanks, size = 'xs', className, children }: HelpfulVoteProps) {
  const uid = useId();
  return (
    <div className={['helpful-vote', className].filter(Boolean).join(' ')} data-size={size}>
      <div className="helpful-vote-row">
        <span className="helpful-vote-label" id={`${uid}-label`}>
          {label}
        </span>
        <div className="helpful-vote-buttons" role="group" aria-labelledby={`${uid}-label`}>
          {(['yes', 'no'] as const).map((answer) => (
            <Button key={answer} size={size} variant="surface" pressed={value === answer} onClick={() => onChange(answer)}>
              {answer === 'yes' ? '예' : '아니요'}
            </Button>
          ))}
        </div>
      </div>
      <p className="helpful-vote-thanks" role="status">
        {value && (
          <span key={value} className="helpful-vote-thanks-text">
            <Icon name="circle-check" size={14} />
            {thanks?.[value] ?? THANKS[value]}
          </span>
        )}
      </p>
      {children}
    </div>
  );
}
