import './profile-card.css';
import { useEffect, useId, useState, type CSSProperties } from 'react';
import {
  Avatar,
  AvatarGroup,
  Button,
  CountingNumber,
  Icon,
  Shine,
  Tabs,
  toast,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

const PROFILE = {
  name: '정하윤',
  handle: '@hayoon.design',
  initials: '하윤',
  bio: '프로덕트 디자이너. 작은 화면 안의 큰 경험을 만듭니다. 타이포그래피, 모션, 그리고 동네 빵집을 좋아해요.',
  site: 'hayoon.kr',
  joined: '2019년 3월 가입',
  location: '서울 성수동',
  url: 'https://neowave.social/@hayoon.design',
};
const STATS = { posts: 248, followers: 12480, following: 312 };
const MUTUALS = [
  { name: '김민준', initials: '민' },
  { name: '이서연', initials: '서' },
  { name: '박도윤', initials: '도' },
  { name: '최유나', initials: '유' },
  { name: '한지호', initials: '지' },
  { name: '오세린', initials: '세' },
];
type Tile = { id: string; title: string; pattern: string; likes: number; comments: number; duration?: string };
const POSTS: Tile[] = [
  { id: 'p1', title: '성수동 골목의 오후', pattern: 'arch', likes: 214, comments: 12 },
  { id: 'p2', title: '새 앱 아이콘 스케치', pattern: 'grid', likes: 389, comments: 41 },
  { id: 'p3', title: '한강 야경', pattern: 'night', likes: 172, comments: 8 },
  { id: 'p4', title: '타이포 포스터 연습', pattern: 'type', likes: 96, comments: 5 },
  { id: 'p5', title: '아침 빵 투어', pattern: 'dots', likes: 151, comments: 19 },
  { id: 'p6', title: '비 오는 창가', pattern: 'rain', likes: 233, comments: 14 },
];
const MEDIA: Tile[] = [
  { id: 'm1', title: '버튼 누름 모션 테스트', pattern: 'rings', likes: 512, comments: 33, duration: '0:12' },
  { id: 'm2', title: '온보딩 화면 프로토타입', pattern: 'stripes', likes: 287, comments: 22, duration: '0:48' },
  { id: 'm3', title: '성수동 산책 브이로그', pattern: 'arch', likes: 143, comments: 9, duration: '3:05' },
];

/* ---- Pieces ---------------------------------------------------------- */

function TileGrid({ tiles }: { tiles: Tile[] }) {
  return (
    <ul className="profile-card-grid">
      {tiles.map((tile, index) => (
        <li key={tile.id} className="profile-card-tile" style={{ '--i': index } as CSSProperties}>
          <span className="nw-sr-only">
            {tile.title}
            {tile.duration ? `, 동영상 ${tile.duration}` : ''}, 좋아요 {tile.likes}개, 댓글 {tile.comments}개
          </span>
          <span className="profile-card-art" data-pattern={tile.pattern} data-theme="neowave-light" />
          {tile.duration && (
            <span className="profile-card-duration" aria-hidden="true">
              <Icon name="play" size={10} />
              {tile.duration}
            </span>
          )}
          <span className="profile-card-overlay" aria-hidden="true">
            <span>
              <Icon name="heart" size={12} />
              {tile.likes}
            </span>
            <span>
              <Icon name="message-circle" size={12} />
              {tile.comments}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---- Module ---------------------------------------------------------- */

export function ProfileCardModule() {
  const uid = useId();
  const [following, setFollowing] = useState(false);
  // Right after a click the pointer is still on the button: wait for it to leave before offering "언팔로우"
  const [settled, setSettled] = useState(true);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (!announcement) return;
    const timer = window.setTimeout(() => setAnnouncement(''), 2000);
    return () => window.clearTimeout(timer);
  }, [announcement]);

  const toggleFollow = () => {
    setFollowing((value) => !value);
    setSettled(false);
    setAnnouncement(following ? `${PROFILE.name}님 팔로우를 취소했어요` : `이제 ${PROFILE.name}님을 팔로우해요`);
  };

  const copyProfile = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.url);
      toast.success('프로필 링크를 복사했어요');
    } catch {
      toast.error(`클립보드에 접근할 수 없어요. 주소를 직접 복사해 주세요: ${PROFILE.url}`);
    }
  };

  return (
    <article className="profile-card" aria-labelledby={`${uid}-name`}>
      <div className="profile-card-cover" aria-hidden="true">
        <span className="profile-card-cover-rings" />
      </div>

      <div className="profile-card-head">
        <Avatar size="lg" initials={PROFILE.initials} status="online" className="profile-card-avatar" />
        <span className="nw-sr-only">접속 중</span>
        <div className="profile-card-buttons">
          <Button
            variant="surface"
            shape="circle"
            aria-label="프로필 링크 복사"
            title="프로필 링크 복사"
            onClick={copyProfile}
          >
            <Icon name="link" size={16} />
          </Button>
          <Shine radius="pill" className="profile-card-shine">
            <Button
              color={following ? undefined : 'primary'}
              variant={following ? 'outline' : 'solid'}
              className="profile-card-follow"
              data-state={following ? 'following' : 'idle'}
              data-settled={settled ? '' : undefined}
              aria-pressed={following}
              aria-label={`${PROFILE.name}님 팔로우`}
              onClick={toggleFollow}
              onPointerLeave={() => setSettled(true)}
              onBlur={() => setSettled(true)}
            >
              <span className="profile-card-follow-labels" aria-hidden="true">
                <span data-label="follow">
                  <Icon name="user-round-plus" size={16} />
                  팔로우
                </span>
                <span data-label="following">
                  <Icon name="check" size={16} />
                  팔로잉
                </span>
                <span data-label="unfollow">
                  <Icon name="x" size={16} />
                  언팔로우
                </span>
              </span>
            </Button>
          </Shine>
        </div>
      </div>

      <div className="profile-card-identity">
        <h3 id={`${uid}-name`} className="profile-card-name">
          {PROFILE.name}
          <Icon name="circle-check" size={16} aria-label="인증된 계정" className="profile-card-verified" />
        </h3>
        <p className="module-small">{PROFILE.handle}</p>
      </div>

      <p className="profile-card-bio">{PROFILE.bio}</p>

      <ul className="profile-card-facts" aria-label="정보">
        <li>
          <Icon name="house" size={14} />
          {PROFILE.location}
        </li>
        <li>
          <Icon name="globe" size={14} />
          <a href={`https://${PROFILE.site}`} target="_blank" rel="noreferrer" className="profile-card-link">
            {PROFILE.site}
          </a>
        </li>
        <li>
          <Icon name="calendar" size={14} />
          {PROFILE.joined}
        </li>
      </ul>

      <dl className="profile-card-stats">
        <div>
          <dt>게시물</dt>
          <dd>
            <CountingNumber value={STATS.posts} locale="ko-KR" start="visible" />
          </dd>
        </div>
        <div>
          <dt>팔로워</dt>
          <dd>
            <CountingNumber
              value={STATS.followers + (following ? 1 : 0)}
              locale="ko-KR"
              start="visible"
              duration={following ? 600 : undefined}
            />
          </dd>
        </div>
        <div>
          <dt>팔로잉</dt>
          <dd>
            <CountingNumber value={STATS.following} locale="ko-KR" start="visible" />
          </dd>
        </div>
      </dl>

      <div className="profile-card-mutuals">
        <AvatarGroup size="xs" max={3}>
          {MUTUALS.map((person) => (
            <Avatar key={person.name} initials={person.initials} />
          ))}
        </AvatarGroup>
        <p className="module-small">
          <strong className="profile-card-strong">{MUTUALS[0].name}</strong>,{' '}
          <strong className="profile-card-strong">{MUTUALS[1].name}</strong>님 외 {MUTUALS.length - 2}명이 팔로우합니다
        </p>
      </div>

      <Tabs
        className="profile-card-tabs"
        justified
        size="sm"
        items={[
          {
            key: 'posts',
            label: '게시물',
            icon: <Icon name="layout-grid" size={14} />,
            content: <TileGrid tiles={POSTS} />,
          },
          {
            key: 'media',
            label: '미디어',
            icon: <Icon name="play" size={14} />,
            content: <TileGrid tiles={MEDIA} />,
          },
          {
            key: 'likes',
            label: '좋아요',
            icon: <Icon name="heart" size={14} />,
            content: (
              <div className="profile-card-locked">
                <span className="profile-card-locked-icon">
                  <Icon name="lock" size={18} />
                </span>
                <strong>좋아요 목록은 비공개예요</strong>
                <p className="module-small">{PROFILE.name}님이 좋아요한 게시물은 본인만 볼 수 있어요.</p>
              </div>
            ),
          },
        ]}
      />

      <p className="nw-sr-only" role="status">
        {announcement}
      </p>
    </article>
  );
}
