import { useState, type CSSProperties } from 'react';
import { Avatar, Badge, Button, Icon, Modal } from '@neowave/core';
import { DAYS, SESSIONS, SPEAKERS, trackOf } from './landing-event-data';

/* 행사 랜딩의 연사: 카드(누르면 소개 창) → 창에서 세션마다 ‘일정에서 보기’. */

const dayLabel = (key: string) => DAYS.find((day) => day.key === key)!.label;

export function EventSpeakers({ onShowSession }: { onShowSession: (sessionId: string) => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = SPEAKERS.find((speaker) => speaker.id === openId) ?? null;
  const talks = open ? SESSIONS.filter((session) => session.speaker === open.id) : [];

  return (
    <>
      <ul className="landing-event-speakers">
        {SPEAKERS.map((speaker, index) => {
          const first = SESSIONS.find((session) => session.speaker === speaker.id);
          return (
            <li key={speaker.id} data-reveal style={{ '--i': index } as CSSProperties}>
              <article className="landing-event-speaker">
                <span className="landing-event-speaker-photo" aria-hidden="true">
                  <Avatar size="xl" shape="squircle" name={speaker.name} initials={speaker.name.slice(1)} />
                </span>
                <h3 className="landing-event-speaker-name">
                  <button
                    type="button"
                    className="landing-event-speaker-button"
                    aria-haspopup="dialog"
                    onClick={() => setOpenId(speaker.id)}
                  >
                    {speaker.name}
                  </button>
                </h3>
                <p className="landing-event-speaker-role">
                  {speaker.role} · {speaker.company}
                </p>
                {first && <p className="landing-event-speaker-talk">{first.title}</p>}
              </article>
            </li>
          );
        })}
      </ul>

      <Modal open={open !== null} size="md" title={open?.name} onClose={() => setOpenId(null)}>
        {open && (
          <div className="landing-event-bio">
            <div className="landing-event-bio-head">
              <Avatar size="lg" shape="squircle" name={open.name} initials={open.name.slice(1)} />
              <p>
                <strong>{open.role}</strong>
                {open.company}
              </p>
            </div>
            <p className="landing-event-bio-text">{open.bio}</p>
            <h3 className="landing-event-bio-title">세션 {talks.length}개</h3>
            <ul className="landing-event-bio-talks">
              {talks.map((talk) => (
                <li key={talk.id}>
                  <span className="landing-event-bio-when">
                    <Badge variant="outline">
                      {dayLabel(talk.day)}
                    </Badge>
                    {talk.start}–{talk.end}
                    <Badge category={trackOf(talk.track).category} variant="soft">
                      {trackOf(talk.track).label}
                    </Badge>
                  </span>
                  <span className="landing-event-bio-talk">{talk.title}</span>
                  <Button
                    size="xs"
                    variant="ghost"
                    rightIcon={<Icon name="arrow-right" size={14} />}
                    onClick={() => {
                      setOpenId(null);
                      onShowSession(talk.id);
                    }}
                  >
                    일정에서 보기
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </>
  );
}
