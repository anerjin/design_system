import React, { forwardRef, useMemo } from 'react';
import { cx } from './utils';

export type MentionVariant = 'soft' | 'plain';

const VARIANT: Record<MentionVariant, string> = {
  soft: '',
  plain: 'nw-mention--plain',
};

export interface MentionProps extends Omit<React.HTMLAttributes<HTMLElement>, 'prefix'> {
  /** 언급한 사람 이름 — 앞의 `@`(prefix)는 컴포넌트가 붙인다 */
  children: React.ReactNode;
  /**
   * 나를 언급했다 — 더 눈에 띄는 경고 톤으로(“누가 나를 불렀다”)
   * @default false
   */
  self?: boolean;
  /**
   * 이름 앞 글자 — 사람은 `@`, 채널 · 태그 · 이슈는 `#`, 아바타만 둘 때는 `''`
   * @default '@'
   */
  prefix?: string;
  /** 이름 앞 작은 아바타 · 아이콘(장식) — 있으면 알약 모양이 된다(문서 속 사람 · 페이지 칩) */
  avatar?: React.ReactNode;
  /**
   * 모양 — soft는 옅은 선택색 바탕, plain은 바탕 없이 진한 글자만(코드 리뷰 · 긴 글)
   * @default 'soft'
   */
  variant?: MentionVariant;
  /** 주면 링크(`<a>`) — 프로필 · 채널로 간다 */
  href?: string;
}

/**
 * NEOWAVE Mention — `nw-mention`
 *
 * 글 속의 `@이름` 한 덩어리. 선택 색(브랜드를 따른다)의 옅은 바탕과 진한 글자로 둘레 글과 구분하고,
 * 나를 부른 언급은 `self`로 경고 톤. 글자 그대로 읽히므로(“@김하린”) 따로 읽기 문구가 필요 없다.
 * `#채널`은 `prefix="#"`, 아바타를 넣으면 알약 칩. `href`면 링크, `onClick`이면 버튼(프로필 카드 열기)이 된다.
 * 원문에서 찾아 그리려면 `MentionText`.
 *
 * @example
 * ```tsx
 * <p><Mention>김하린</Mention> 님, 시안 확인 부탁드려요.</p>
 * <p><Mention prefix="#" href="/channels/design">디자인</Mention> 채널에 올렸어요.</p>
 * <p><Mention avatar={<Avatar size="2xs" initials="하" />} prefix="" onClick={openProfile}>김하린</Mention></p>
 * ```
 */
export const Mention = forwardRef<HTMLElement, MentionProps>(
  ({ children, self = false, prefix = '@', avatar, variant = 'soft', href, className, onClick, ...props }, ref) => {
    const classes = cx(
      'nw-mention',
      VARIANT[variant],
      self && 'nw-mention--self',
      avatar != null && 'nw-mention--avatar',
      (href !== undefined || onClick) && 'nw-mention--action',
      className,
    );
    const content = (
      <>
        {avatar != null && (
          <span className="nw-mention__avatar" aria-hidden="true">
            {avatar}
          </span>
        )}
        {prefix}
        {children}
      </>
    );
    if (href !== undefined)
      return (
        <a ref={ref as React.Ref<HTMLAnchorElement>} href={href} className={classes} onClick={onClick} {...props}>
          {content}
        </a>
      );
    if (onClick)
      return (
        <button ref={ref as React.Ref<HTMLButtonElement>} type="button" className={classes} onClick={onClick} {...props}>
          {content}
        </button>
      );
    return (
      <span ref={ref as React.Ref<HTMLSpanElement>} className={classes} {...props}>
        {content}
      </span>
    );
  },
);

Mention.displayName = 'Mention';

/** 원문 조각 — `mention`이 있으면 그 이름의 언급, 없으면 그냥 글 */
export interface MentionSegment {
  text: string;
  mention?: string;
}

/**
 * 원문을 글과 `@이름` 조각으로 나눈다. `@`는 줄 처음이나 공백 뒤에 있어야 한다(메일 주소는 그대로).
 * `names`를 주면 그 이름만 언급으로 보고, 긴 이름부터 앞부분을 맞춘다 — "@김하린님"은 "@김하린" + "님".
 * 없으면 `@` 뒤 공백 전까지가 이름이다.
 */
export function splitMentions(text: string, names?: readonly string[]): MentionSegment[] {
  const known = names ? [...names].filter(Boolean).sort((a, b) => b.length - a.length) : null;
  const segments: MentionSegment[] = [];
  const pattern = /(^|\s)@([^\s@]+)/g;
  let last = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const token = match[2];
    const name = known ? known.find((candidate) => token.startsWith(candidate)) : token;
    if (!name) continue;
    const at = match.index + match[1].length;
    if (at > last) segments.push({ text: text.slice(last, at) });
    segments.push({ text: `@${name}`, mention: name });
    last = at + name.length + 1;
  }
  if (last < text.length || !segments.length) segments.push({ text: text.slice(last) });
  return segments;
}

export interface MentionTextProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 원문 */
  text: string;
  /** 언급으로 볼 이름들. 없으면 `@` 뒤 낱말을 모두 언급으로 본다 */
  names?: readonly string[];
  /** 내 이름 — 이 이름의 언급은 `self` 톤 */
  self?: string;
}

/**
 * NEOWAVE MentionText — 원문 속 `@이름`을 `Mention`으로 그린다(댓글·메모·메시지 본문).
 *
 * @example
 * ```tsx
 * <MentionText text={comment.text} names={members.map((m) => m.name)} self={me.name} />
 * ```
 */
export const MentionText = forwardRef<HTMLSpanElement, MentionTextProps>(({ text, names, self, className, ...props }, ref) => {
  const segments = useMemo(() => splitMentions(text, names), [text, names]);
  return (
    <span ref={ref} className={className} {...props}>
      {segments.map((segment, index) =>
        segment.mention ? (
          <Mention key={index} self={segment.mention === self}>
            {segment.mention}
          </Mention>
        ) : (
          <React.Fragment key={index}>{segment.text}</React.Fragment>
        ),
      )}
    </span>
  );
});

MentionText.displayName = 'MentionText';

export default Mention;
