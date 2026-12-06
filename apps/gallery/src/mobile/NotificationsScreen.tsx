import { AppBar, Avatar, Button, Icon, MentionText } from '@neowave/core';
import { NotificationCenterModule, type Notice } from '../modules/NotificationCenterModule';
import { NotificationsModule } from '../modules/NotificationsModule';
import { NOTICE_ICON, NOTICE_ME, NOTICE_NAMES } from '../modules/notificationCenterData';
import { relativeTime, useNow } from '../shared/time';
import { notify } from '../shared/toast';
import { MobileApp, MobilePage, useMobileStack } from './mobile-app';
import './mb-notifications.css';

/**
 * NW-MB-NOTIFICATIONS — 알림 목록. 알림 센터 모듈(전체 · 멘션 · 읽지 않음, 날짜별 묶음, 초대 수락 · 휴가 승인,
 * 새 알림 확인)을 그대로 쓰고, 행을 밀어 읽음 · 지우기(swipe). 알림을 누르면 상세가, 톱니를 누르면 알림 설정이
 * 밀려 들어온다. 목록은 상세에 가 있는 동안에도 남아 있어(hidden) 읽음 · 지운 상태와 스크롤이 그대로다.
 */
type Page = { kind: 'list' } | { kind: 'detail'; notice: Notice } | { kind: 'settings' };

export function NotificationsScreen() {
  const stack = useMobileStack<Page>({ kind: 'list' });
  const now = useNow();
  const page = stack.top;

  const appBar =
    page.kind === 'list' ? (
      <AppBar title="알림" large />
    ) : (
      <AppBar title={page.kind === 'settings' ? '알림 설정' : '알림'} onBack={stack.pop} />
    );

  return (
    <MobileApp className="mb-notifications" appBar={appBar}>
      <div className="mb-notifications-list" hidden={page.kind !== 'list'}>
        <NotificationCenterModule
          swipe
          grouped
          onOpen={(notice) => stack.push({ kind: 'detail', notice })}
          onSettings={() => stack.push({ kind: 'settings' })}
        />
      </div>

      {page.kind === 'detail' && (
        <MobilePage stack={stack} className="mb-notifications-detail">
          <div className="mb-notifications-who">
            {page.notice.actor ? (
              <Avatar size="lg" initials={page.notice.actor.initials} alt="" />
            ) : (
              <span className="mb-notifications-system" aria-hidden="true">
                <Icon name={NOTICE_ICON[page.notice.kind]} size={24} />
              </span>
            )}
            <div>
              <p className="mb-notifications-title">
                {page.notice.actor && <strong>{page.notice.actor.name}</strong>}
                {page.notice.text}
              </p>
              <time className="mb-notifications-time" dateTime={new Date(page.notice.at).toISOString()}>
                {relativeTime(page.notice.at, now)}
              </time>
            </div>
          </div>
          {page.notice.target && (
            <p className="mb-notifications-target">
              <Icon name={NOTICE_ICON[page.notice.kind]} size={16} />
              {page.notice.target}
            </p>
          )}
          {page.notice.quote && (
            <blockquote className="mb-notifications-quote">
              <MentionText text={page.notice.quote} names={NOTICE_NAMES} self={NOTICE_ME} />
            </blockquote>
          )}
          <Button
            color="primary"
            size="lg"
            block
            rightIcon={<Icon name="arrow-right" size={18} />}
            onClick={() => notify.info(`${page.notice.target ?? '해당 화면'}(으)로 이동합니다 — 데모라 열리지 않아요.`)}
          >
            {page.notice.target ? '바로 가기' : '확인'}
          </Button>
        </MobilePage>
      )}

      {page.kind === 'settings' && (
        <MobilePage stack={stack} className="mb-notifications-settings">
          <NotificationsModule />
        </MobilePage>
      )}
    </MobileApp>
  );
}
