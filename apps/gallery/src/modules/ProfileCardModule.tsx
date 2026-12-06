import './profile-card.css';
import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Avatar,
  AvatarGroup,
  Button,
  EmptyState,
  Icon,
  Shine,
  Stat,
  Tabs,
  cx,
  type TabItem,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { SocialArt } from './social-art';
import { HAYOON_PROFILE, type ProfileTile, type SocialProfile } from './socialData';

export type { ProfileTile, SocialProfile } from './socialData';

export type ProfileCardVariant = 'card' | 'page';
export type ProfilePeopleList = 'followers' | 'following';

const VARIANT: Record<ProfileCardVariant, string> = {
  card: 'profile-card--card',
  page: 'profile-card--page',
};

export interface ProfileCardModuleProps {
  /** 보여 줄 프로필 (기본: 정하윤 데모) */
  profile?: SocialProfile;
  /** 팔로우 중인지. 주면 제어 — 바뀔 때 onFollowingChange */
  following?: boolean;
  onFollowingChange?: (next: boolean) => void;
  /** 팔로우 단추 대신 놓을 단추(내 프로필의 "프로필 편집" …). null이면 팔로우 단추 없이. 링크 복사 단추는 그대로 */
  actions?: ReactNode;
  /** 아래 탭 (기본: 게시물 · 미디어 · 좋아요(비공개)) — 격자는 `ProfileTileGrid`로 */
  tabs?: TabItem[];
  /** 기본 탭의 격자 칸을 누르면(게시물 열기) */
  onOpenTile?: (tile: ProfileTile) => void;
  /** 팔로워 · 팔로잉 수를 누르면(목록 열기). 주면 두 숫자가 단추가 된다 */
  onOpenPeople?: (list: ProfilePeopleList) => void;
  /** card: 모듈 카드 안(기본) · page: 휴대폰 화면 전체 — 표지가 화면 끝까지, 나머지는 16px 안쪽 */
  variant?: ProfileCardVariant;
  className?: string;
}

/* ---- Pieces ---------------------------------------------------------- */

export interface ProfileTileGridProps {
  tiles: ProfileTile[];
  /** 주면 칸마다 누르는 단추(게시물 열기) */
  onOpen?: (tile: ProfileTile) => void;
  /** 격자 이름(스크린리더) */
  label?: string;
}

const tileLabel = (tile: ProfileTile) =>
  `${tile.title}${tile.duration ? `, 동영상 ${tile.duration}` : ''}, 좋아요 ${tile.likes}개, 댓글 ${tile.comments}개`;

/** 정사각 게시물 격자 — 프로필 탭 · 둘러보기 · 저장한 게시물이 같이 쓴다 */
export function ProfileTileGrid({ tiles, onOpen, label }: ProfileTileGridProps) {
  return (
    <ul className="profile-card-grid" aria-label={label}>
      {tiles.map((tile, index) => {
        const art = (
          <>
            <SocialArt art={tile.art} className="profile-card-art" />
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
          </>
        );
        return (
          <li key={tile.id} className="profile-card-tile" style={{ '--i': index } as CSSProperties}>
            {onOpen ? (
              <button type="button" className="profile-card-tile-button" aria-label={tileLabel(tile)} onClick={() => onOpen(tile)}>
                {art}
              </button>
            ) : (
              <>
                <span className="nw-sr-only">{tileLabel(tile)}</span>
                {art}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ---- Module ---------------------------------------------------------- */

export function ProfileCardModule({
  profile = HAYOON_PROFILE,
  following: followingProp,
  onFollowingChange,
  actions,
  tabs,
  onOpenTile,
  onOpenPeople,
  variant = 'card',
  className,
}: ProfileCardModuleProps = {}) {
  const uid = useId();
  const [innerFollowing, setInnerFollowing] = useState(false);
  const following = followingProp ?? innerFollowing;
  // Right after a click the pointer is still on the button: wait for it to leave before offering "언팔로우"
  const [settled, setSettled] = useState(true);
  const [announcement, announce] = useAnnouncer();
  const { person, stats, mutuals } = profile;

  const toggleFollow = () => {
    const next = !following;
    if (followingProp === undefined) setInnerFollowing(next);
    onFollowingChange?.(next);
    setSettled(false);
    announce(following ? `${person.name}님 팔로우를 취소했어요` : `이제 ${person.name}님을 팔로우해요`);
  };

  const copyProfile = async () => {
    await copyWithToast(profile.url, {
      ok: '프로필 링크를 복사했어요',
      fail: `클립보드에 접근할 수 없어요. 주소를 직접 복사해 주세요: ${profile.url}`,
    });
  };

  const followers = stats.followers + (following ? 1 : 0);
  /** 팔로워 · 팔로잉 이름 — onOpenPeople이면 숫자 칸 전체를 덮는 단추(profile-card.css) */
  const peopleTitle = (list: ProfilePeopleList, title: string, count: number) =>
    onOpenPeople ? (
      <button type="button" className="profile-card-stat-open" aria-label={`${title} ${count.toLocaleString('ko-KR')}명 보기`} onClick={() => onOpenPeople(list)}>
        {title}
      </button>
    ) : (
      title
    );

  // 게시물이 없으면 빈 상태, 미디어가 없으면 그 탭을 뺀다
  const defaultTabs: TabItem[] = [
    {
      key: 'posts',
      label: '게시물',
      icon: <Icon name="layout-grid" size={14} />,
      content: profile.posts.length ? (
        <ProfileTileGrid tiles={profile.posts} onOpen={onOpenTile} />
      ) : (
        <EmptyState size="sm" icon={<Icon name="image" />} title="아직 게시물이 없어요" description={`${person.name}님이 사진을 올리면 여기에 보여요.`} />
      ),
    },
    ...(profile.media.length
      ? [
          {
            key: 'media',
            label: '미디어',
            icon: <Icon name="play" size={14} />,
            content: <ProfileTileGrid tiles={profile.media} onOpen={onOpenTile} />,
          },
        ]
      : []),
    {
      key: 'likes',
      label: '좋아요',
      icon: <Icon name="heart" size={14} />,
      content: (
        <EmptyState
          size="sm"
          icon={<Icon name="lock" />}
          title="좋아요 목록은 비공개예요"
          description={`${person.name}님이 좋아요한 게시물은 본인만 볼 수 있어요.`}
        />
      ),
    },
  ];

  return (
    <article className={cx('profile-card', VARIANT[variant], className)} aria-labelledby={`${uid}-name`}>
      <div className="profile-card-cover" aria-hidden="true">
        <span className="profile-card-cover-rings" />
      </div>

      <div className="profile-card-head">
        <Avatar
          size="lg"
          name={person.name}
          src={profile.photo || undefined}
          status={profile.online ? 'online' : undefined}
          className="profile-card-avatar"
        />
        {profile.online && <span className="nw-sr-only">접속 중</span>}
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
          {actions !== undefined ? actions : (
            <Shine radius="pill" className="profile-card-shine">
              <Button
                color={following ? undefined : 'primary'}
                variant={following ? 'outline' : 'solid'}
                className="profile-card-follow"
                data-state={following ? 'following' : 'idle'}
                data-settled={settled ? '' : undefined}
                aria-pressed={following}
                aria-label={`${person.name}님 팔로우`}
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
          )}
        </div>
      </div>

      <div className="profile-card-identity">
        <h3 id={`${uid}-name`} className="profile-card-name">
          {person.name}
          {profile.verified && <Icon name="circle-check" size={16} aria-label="인증된 계정" className="profile-card-verified" />}
        </h3>
        <p className="module-small">{person.handle}</p>
      </div>

      {profile.bio && <p className="profile-card-bio">{profile.bio}</p>}

      <ul className="profile-card-facts" aria-label="정보">
        <li>
          <Icon name="house" size={14} />
          {profile.location}
        </li>
        <li>
          <Icon name="globe" size={14} />
          <a href={`https://${profile.site}`} target="_blank" rel="noreferrer" className="profile-card-link">
            {profile.site}
          </a>
        </li>
        <li>
          <Icon name="calendar" size={14} />
          {profile.joined}
        </li>
      </ul>

      <Stat
        bare
        countUp
        className={cx('profile-card-stats', onOpenPeople && 'profile-card-stats--open')}
        items={[
          { id: 'posts', title: '게시물', value: stats.posts.toLocaleString('ko-KR') },
          { id: 'followers', title: peopleTitle('followers', '팔로워', followers), value: followers.toLocaleString('ko-KR') },
          { id: 'following', title: peopleTitle('following', '팔로잉', stats.following), value: stats.following.toLocaleString('ko-KR') },
        ]}
      />

      {mutuals.length >= 2 && (
        <div className="profile-card-mutuals">
          <AvatarGroup size="2xs" max={3}>
            {mutuals.map((name) => (
              <Avatar key={name} name={name} />
            ))}
          </AvatarGroup>
          <p className="module-small">
            <strong className="profile-card-strong">{mutuals[0]}</strong>,{' '}
            <strong className="profile-card-strong">{mutuals[1]}</strong>님
            {mutuals.length > 2 ? ` 외 ${mutuals.length - 2}명이` : '이'} 팔로우합니다
          </p>
        </div>
      )}

      <Tabs justified size="sm" panelSpacing="sm" items={tabs ?? defaultTabs} />

      <LiveRegion message={announcement} />
    </article>
  );
}
