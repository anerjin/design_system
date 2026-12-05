import type { CSSProperties } from 'react';
import { Button, Icon, SectionHeading } from '@neowave/core';
import { VideoTile, initialsOf } from '../modules/video-tile';
import { ME, gridColumns, type Person } from './meeting-model';

export interface StagePerson extends Person {
  blur?: boolean;
}

export interface FloatingReaction {
  id: string;
  emoji: string;
  /** 0–1 가로 위치 */
  x: number;
  by: string;
}

export interface MeetingStageProps {
  people: StagePerson[];
  view: 'grid' | 'speaker';
  narrow: boolean;
  pinned: string | null;
  speaking: string | null;
  sharing: boolean;
  reactions: FloatingReaction[];
  caption: { name: string; text: string } | null;
  onPin: (id: string | null) => void;
  onStopShare: () => void;
}

function Tile({
  person,
  speaking,
  pinned,
  onPin,
  small = false,
}: {
  person: StagePerson;
  speaking: boolean;
  pinned: boolean;
  onPin: (id: string | null) => void;
  small?: boolean;
}) {
  const me = person.id === ME;
  return (
    <VideoTile
      className="meeting-tile"
      name={person.name}
      initials={initialsOf(person.name)}
      tone={person.tone}
      cameraOn={person.cam}
      micOn={person.mic}
      speaking={speaking}
      blur={person.blur}
      hand={person.hand !== null}
      tag={me ? '나' : person.host ? '주최자' : undefined}
      avatarSize={small ? 'sm' : 'lg'}
      data-person={person.id}
      actions={
        <Button
          size="xs"
          variant="surface"
          shape="circle"
          pressed={pinned}
          aria-label={pinned ? `${person.name} 고정 해제` : `${person.name} 크게 고정`}
          onClick={() => onPin(pinned ? null : person.id)}
        >
          <Icon name={pinned ? 'pin-off' : 'pin'} size={13} />
        </Button>
      }
    />
  );
}

/** 공유 중인 내 화면 — 가짜 발표 자료 한 장 */
function ShareTile({ onStop }: { onStop: () => void }) {
  return (
    <div className="meeting-share" role="img" aria-label="공유 중인 내 화면: 3분기 로드맵 발표 자료">
      <div className="meeting-share-slide" aria-hidden="true">
        <SectionHeading as="div" size="lg" eyebrow="3분기 로드맵" title="결제 · 정산 개편" titleAs="h3" />
        <ul className="meeting-share-bars">
          {[82, 64, 45, 28].map((width, index) => (
            <li key={width} style={{ '--meeting-bar': `${width}%`, '--i': index } as CSSProperties} />
          ))}
        </ul>
      </div>
      <div className="meeting-share-bar">
        <span>
          <Icon name="monitor-up" size={14} /> 내 화면을 공유하고 있어요
        </span>
        <Button size="xs" color="error" onClick={onStop}>
          공유 중지
        </Button>
      </div>
    </div>
  );
}

/**
 * 회의 무대 — 격자 보기(모두 같은 크기) · 발표자 보기(크게 하나 + 아래 줄).
 * 크게 보이는 것: 화면 공유 → 고정한 사람 → 말하는 사람 순.
 */
export function MeetingStage({
  people,
  view,
  narrow,
  pinned,
  speaking,
  sharing,
  reactions,
  caption,
  onPin,
  onStopShare,
}: MeetingStageProps) {
  const spotlight = sharing ? null : (people.find((person) => person.id === pinned) ?? people.find((person) => person.id === speaking) ?? people[0]);
  const speakerView = view === 'speaker' || sharing || pinned !== null;

  return (
    <section className="meeting-stage" aria-label="회의 화면" data-view={speakerView ? 'speaker' : 'grid'}>
      {speakerView ? (
        <>
          <div className="meeting-main">
            {sharing ? (
              <ShareTile onStop={onStopShare} />
            ) : spotlight ? (
              <Tile person={spotlight} speaking={spotlight.id === speaking} pinned={spotlight.id === pinned} onPin={onPin} />
            ) : null}
          </div>
          <ul className="meeting-strip" aria-label="다른 참여자">
            {people
              .filter((person) => person.id !== spotlight?.id)
              .map((person) => (
                <li key={person.id}>
                  <Tile person={person} speaking={person.id === speaking} pinned={person.id === pinned} onPin={onPin} small />
                </li>
              ))}
          </ul>
        </>
      ) : (
        <ul
          className="meeting-grid"
          aria-label="참여자"
          style={{ '--meeting-cols': gridColumns(people.length, narrow) } as CSSProperties}
        >
          {people.map((person) => (
            <li key={person.id}>
              <Tile person={person} speaking={person.id === speaking} pinned={person.id === pinned} onPin={onPin} />
            </li>
          ))}
        </ul>
      )}

      <div className="meeting-reactions" aria-hidden="true">
        {reactions.map((reaction) => (
          <span key={reaction.id} className="meeting-reaction" style={{ '--meeting-x': reaction.x } as CSSProperties}>
            <span className="meeting-reaction-emoji">{reaction.emoji}</span>
            <span className="meeting-reaction-by">{reaction.by}</span>
          </span>
        ))}
      </div>

      {caption && (
        <p key={`${caption.name}:${caption.text}`} className="meeting-caption">
          <strong>{caption.name}</strong> {caption.text}
        </p>
      )}
    </section>
  );
}
