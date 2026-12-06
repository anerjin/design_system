import { useState } from 'react';
import {
  Button,
  Carousel,
  CarouselDots,
  Checkbox,
  EmptyState,
  Icon,
  Modal,
  ModalActions,
  ModalBody,
  ModalTitle,
  Progress,
  type IconName,
} from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { MobileApp } from './mobile-app';
import './mb-onboarding.css';

/**
 * NW-MB-ONBOARDING — 앱을 처음 열었을 때. 넘겨 보는 소개 3장(손가락 · 점 · 다음) → 알림 권한(시스템 묻기 흉내)
 * → 관심사 고르기 → 준비 완료. 소개 어디서든 건너뛰기로 권한 단계로, 권한 · 관심사는 뒤로 갈 수 있다.
 */
type Step = 'intro' | 'permission' | 'interests' | 'done';

const SLIDES: { id: string; icon: IconName; title: string; body: string }[] = [
  { id: 'plan', icon: 'square-check', title: '할 일을 한곳에', body: '흩어진 메모와 일정을 한 목록에 모아 오늘 할 일만 보여 드려요.' },
  { id: 'team', icon: 'users', title: '함께 하면 더 빨리', body: '팀원에게 일을 넘기고 진행 상황을 바로 확인하세요.' },
  { id: 'sync', icon: 'smartphone', title: '어디서나 이어서', body: '휴대폰에서 시작한 일을 컴퓨터에서 그대로 이어 갑니다.' },
];

const INTERESTS = ['업무 관리', '공부', '운동', '독서', '여행', '가계부', '요리', '사진', '음악', '글쓰기'];

export function OnboardingScreen() {
  const [step, setStep] = useState<Step>('intro');
  const [slide, setSlide] = useState(0);
  const [asking, setAsking] = useState(false);
  const [notify, setNotify] = useState<boolean | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState('');

  const go = (next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };
  const restart = () => {
    setSlide(0);
    setNotify(null);
    setPicked([]);
    setMessage('처음부터 다시 시작합니다.');
    go('intro');
  };
  const answer = (allowed: boolean) => {
    setAsking(false);
    setNotify(allowed);
    setMessage(allowed ? '알림을 허용했습니다.' : '알림을 허용하지 않았습니다. 설정에서 언제든 바꿀 수 있어요.');
    go('interests');
  };

  const lastSlide = slide === SLIDES.length - 1;
  const stage = step === 'permission' ? 1 : step === 'interests' ? 2 : 0;

  const bottomBar =
    step === 'intro' ? (
      <div className="mb-onboarding-actions">
        <Button color="primary" block size="lg" onClick={() => (lastSlide ? go('permission') : setSlide(slide + 1))}>
          {lastSlide ? '시작하기' : '다음'}
        </Button>
      </div>
    ) : step === 'permission' ? (
      <div className="mb-onboarding-actions">
        <Button color="primary" block size="lg" onClick={() => setAsking(true)}>
          알림 받기
        </Button>
        <Button variant="ghost" block onClick={() => answer(false)}>
          나중에
        </Button>
      </div>
    ) : step === 'interests' ? (
      <div className="mb-onboarding-actions">
        <Button color="primary" block size="lg" disabled={!picked.length} onClick={() => go('done')}>
          {picked.length ? `${picked.length}개 고르고 계속` : '하나 이상 골라 주세요'}
        </Button>
        <Button variant="ghost" block onClick={() => go('done')}>
          건너뛰기
        </Button>
      </div>
    ) : (
      <div className="mb-onboarding-actions">
        <Button color="primary" block size="lg" onClick={restart}>
          처음부터 다시 보기
        </Button>
      </div>
    );

  return (
    <MobileApp bottomBar={bottomBar} className="mb-onboarding">
      {step !== 'done' && (
        <div className="mb-onboarding-top">
          {step === 'intro' ? (
            <span className="mb-onboarding-brand">
              <Icon name="sparkles" size={18} />
              NEOWAVE
            </span>
          ) : (
            <Button
              variant="ghost"
              shape="square"
              aria-label="뒤로"
              onClick={() => go(step === 'interests' ? 'permission' : 'intro')}
            >
              <Icon name="chevron-left" size={22} />
            </Button>
          )}
          {step === 'intro' ? (
            <Button variant="ghost" size="sm" onClick={() => go('permission')}>
              건너뛰기
            </Button>
          ) : (
            <Progress
              className="mb-onboarding-progress"
              value={stage}
              max={2}
              segments={2}
              size="sm"
              aria-label={`설정 ${stage} / 2단계`}
            />
          )}
        </div>
      )}

      {step === 'intro' && (
        <section className="mb-onboarding-intro" aria-label="앱 소개">
          <Carousel
            className="mb-onboarding-slides"
            itemClassName="mb-onboarding-slide"
            aria-label="앱 소개"
            index={slide}
            onIndexChange={setSlide}
            items={SLIDES.map((item, index) => ({
              id: `mb-onboarding-${item.id}`,
              content: (
                <div className="mb-onboarding-slide-body" data-tone={index + 1}>
                  <div className="mb-onboarding-art" aria-hidden="true">
                    <span className="mb-onboarding-art-ring" />
                    <span className="mb-onboarding-art-icon">
                      <Icon name={item.icon} size={44} />
                    </span>
                  </div>
                  <h2 className="mb-onboarding-title">{item.title}</h2>
                  <p className="mb-onboarding-text">{item.body}</p>
                </div>
              ),
            }))}
          />
          <CarouselDots className="mb-onboarding-dots" count={SLIDES.length} index={slide} onSelect={setSlide} />
        </section>
      )}

      {step === 'permission' && (
        <section className="mb-onboarding-step" aria-labelledby="mb-onboarding-permission-title">
          <div className="mb-onboarding-art mb-onboarding-art--small" aria-hidden="true">
            <span className="mb-onboarding-art-ring" />
            <span className="mb-onboarding-art-icon">
              <Icon name="bell" size={36} />
            </span>
          </div>
          <h2 id="mb-onboarding-permission-title" className="mb-onboarding-title">
            놓치지 않게 알려 드릴게요
          </h2>
          <p className="mb-onboarding-text">마감이 다가오거나 팀원이 나를 부르면 바로 알 수 있어요.</p>
          <ul className="mb-onboarding-benefits">
            <li>
              <Icon name="clock" size={18} />
              마감 하루 전 미리 알림
            </li>
            <li>
              <Icon name="at-sign" size={18} />
              나를 언급한 댓글
            </li>
            <li>
              <Icon name="moon" size={18} />
              밤 10시 ~ 아침 8시는 조용히
            </li>
          </ul>
        </section>
      )}

      {step === 'interests' && (
        <section className="mb-onboarding-step mb-onboarding-step--start" aria-labelledby="mb-onboarding-interests-title">
          <h2 id="mb-onboarding-interests-title" className="mb-onboarding-title">
            무엇에 관심 있나요?
          </h2>
          <p className="mb-onboarding-text">고른 주제의 템플릿과 소식을 먼저 보여 드려요. 나중에 바꿀 수 있어요.</p>
          <div className="mb-onboarding-chips" role="group" aria-label="관심사 (여러 개)">
            {INTERESTS.map((item) => (
              <Checkbox
                key={item}
                variant="chip"
                size="lg"
                label={item}
                checked={picked.includes(item)}
                onChange={(event) =>
                  setPicked((list) => (event.target.checked ? [...list, item] : list.filter((value) => value !== item)))
                }
              />
            ))}
          </div>
        </section>
      )}

      {step === 'done' && (
        <section className="mb-onboarding-done">
          <EmptyState
            color="success"
            icon={<Icon name="check" size={28} />}
            title="준비됐어요"
            description={
              <>
                알림 {notify ? '켬' : '끔'} · 관심사 {picked.length ? `${picked.length}개` : '고르지 않음'}
                <br />
                설정에서 언제든 바꿀 수 있어요.
              </>
            }
          />
        </section>
      )}

      {/* 휴대폰이 권한을 묻는 창을 흉내 낸다 */}
      <Modal open={asking} onClose={() => setAsking(false)} size="sm" aria-labelledby="mb-onboarding-ask-title">
        <ModalTitle id="mb-onboarding-ask-title">‘NEOWAVE’에서 알림을 보내려고 합니다</ModalTitle>
        <ModalBody>알림에는 소리, 배지, 화면 표시가 포함될 수 있습니다.</ModalBody>
        <ModalActions>
          <Button variant="surface" onClick={() => answer(false)}>
            허용 안 함
          </Button>
          <Button color="primary" onClick={() => answer(true)}>
            허용
          </Button>
        </ModalActions>
      </Modal>
      <LiveRegion message={message} />
    </MobileApp>
  );
}
