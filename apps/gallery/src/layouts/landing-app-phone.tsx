import { useState, type CSSProperties } from 'react';
import { Badge, Icon, RadialProgress } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { HABIT_KINDS, HABITS, REPORT_CATEGORY, STREAK_CATEGORY, TEMPLATES, WEEK, type HowStep } from './landing-app-data';

/* 앱 소개 랜딩의 휴대폰 화면들 — core MockupPhone 안에 들어간다. */

/** 첫 화면: 오늘 루틴. 눌러서 완료를 바꾸면 진행률·축하 줄이 따라온다. */
export function AppTodayScreen() {
  const [done, setDone] = useState<string[]>(['water', 'stretch']);
  const [message, announce] = useAnnouncer();
  const percent = Math.round((done.length / HABITS.length) * 100);
  const complete = done.length === HABITS.length;

  const toggle = (id: string, label: string) => {
    const next = done.includes(id) ? done.filter((item) => item !== id) : [...done, id];
    setDone(next);
    announce(
      next.length === HABITS.length
        ? '오늘 루틴을 모두 마쳤어요.'
        : `${label} ${next.includes(id) ? '완료' : '완료 취소'}. ${HABITS.length}개 중 ${next.length}개.`,
    );
  };

  return (
    <div className="landing-app-screen landing-app-today">
      <div className="landing-app-today-head">
        <div>
          <p className="landing-app-screen-caption">12월 5일 금요일</p>
          <p className="landing-app-screen-title">좋은 아침이에요</p>
        </div>
        <Badge variant="soft" size="md" category={STREAK_CATEGORY} className="landing-app-streak">
          <Icon name="flame" size={14} />
          21일
          <span className="nw-sr-only"> 연속</span>
        </Badge>
      </div>

      <div className="landing-app-today-progress">
        <RadialProgress value={percent} size="64px" thickness="6px" aria-label="오늘 루틴 진행률">
          <span className="landing-app-today-percent">{percent}%</span>
        </RadialProgress>
        <p>
          <strong>
            {HABITS.length}개 중 {done.length}개
          </strong>
          {complete ? '모두 해냈어요!' : '조금만 더 힘내요'}
        </p>
      </div>

      <ul className="landing-app-habits" aria-label="오늘 루틴">
        {HABITS.map((habit, index) => {
          const checked = done.includes(habit.id);
          return (
            <li key={habit.id} style={{ '--i': index } as CSSProperties}>
              <button
                type="button"
                className="landing-app-habit landing-app-cat"
                data-cat={HABIT_KINDS[habit.kind].category}
                aria-pressed={checked}
                onClick={() => toggle(habit.id, habit.label)}
              >
                <span className="landing-app-kind-icon" aria-hidden="true">
                  <Icon name={habit.icon} size={14} />
                </span>
                <span className="landing-app-habit-text">
                  <span className="landing-app-habit-label">{habit.label}</span>
                  <span className="landing-app-habit-detail">
                    {HABIT_KINDS[habit.kind].label} · {habit.detail}
                  </span>
                </span>
                <span className="landing-app-habit-check" aria-hidden="true">
                  <Icon name="check" size={12} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {complete && (
        <p className="landing-app-today-done landing-app-cat" data-cat={STREAK_CATEGORY}>
          <Icon name="award" size={14} />
          오늘 루틴 완료! 내일도 만나요
        </p>
      )}
      <LiveRegion message={message} />
    </div>
  );
}

/** 사용법 단계마다 바뀌는 화면 — 그림이므로 읽기는 MockupPhone의 aria-label이 맡는다 */
export function AppStepScreen({ step }: { step: HowStep }) {
  if (step === 'pick') {
    return (
      <div className="landing-app-screen landing-app-pick">
        <p className="landing-app-screen-title">어떤 습관을 시작할까요?</p>
        <div className="landing-app-pick-grid">
          {TEMPLATES.map((item, index) => (
            <span
              key={item.label}
              className="landing-app-pick-item landing-app-cat"
              data-cat={HABIT_KINDS[item.kind].category}
              data-picked={index === 1 || index === 2 || undefined}
              style={{ '--i': index } as CSSProperties}
            >
              <span className="landing-app-kind-icon">
                <Icon name={item.icon} size={14} />
              </span>
              {item.label}
            </span>
          ))}
        </div>
        <span className="landing-app-screen-button">2개 추가하기</span>
      </div>
    );
  }
  if (step === 'remind') {
    return (
      <div className="landing-app-screen landing-app-remind">
        <div className="landing-app-remind-toast landing-app-cat" data-cat={HABIT_KINDS.move.category}>
          <Icon name="bell" size={14} />
          <span>
            <strong>스트레칭할 시간이에요</strong>
            10분이면 충분해요
          </span>
        </div>
        <p className="landing-app-screen-caption">알림 시각</p>
        <p className="landing-app-remind-time">오전 7:30</p>
        <div className="landing-app-remind-days">
          {['월', '화', '수', '목', '금', '토', '일'].map((day, index) => (
            <span key={day} data-on={index < 5 || undefined}>
              {day}
            </span>
          ))}
        </div>
        <div className="landing-app-remind-row">
          출근 후 알림 <span className="landing-app-remind-switch" data-on="" />
        </div>
        <div className="landing-app-remind-row">
          바쁘면 한 번 미루기 <span className="landing-app-remind-switch" data-on="" />
        </div>
      </div>
    );
  }
  return (
    <div className="landing-app-screen landing-app-report landing-app-cat" data-cat={REPORT_CATEGORY}>
      <p className="landing-app-screen-caption">11월 넷째 주</p>
      <p className="landing-app-screen-title">이번 주 77% 달성</p>
      <div className="landing-app-report-bars">
        {WEEK.map((item, index) => (
          <span
            key={item.day}
            className="landing-app-report-bar"
            style={{ '--landing-app-bar': `${item.value}%`, '--i': index } as CSSProperties}
          >
            <span className="landing-app-report-day">{item.day}</span>
          </span>
        ))}
      </div>
      <p className="landing-app-report-note">
        <Icon name="trending-up" size={14} />
        금요일 저녁을 자주 놓쳐요. 알림을 1시간 당겨 볼까요?
      </p>
    </div>
  );
}
