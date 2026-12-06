import { useId, useMemo, type CSSProperties } from 'react';
import {
  Alert,
  Avatar,
  Button,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Label,
  List,
  Progress,
  Radio,
  Skeleton,
  Textarea,
  cx,
  type ListItem,
} from '@neowave/core';
import { ProfileTileGrid } from '../modules/ProfileCardModule';
import { SocialArt, type SocialArtName } from '../modules/social-art';
import { MY_PROFILE, SOCIAL_PEOPLE, personOf, tileOfPost, type SocialPost } from '../modules/socialData';
import { SocialPostModule } from '../modules/SocialPostModule';
import { relativeTime } from '../shared/time';
import { ACTIVITY_TEXT, type FeedActivity } from './mb-feed-data';
import { MobileBody, MobileSection } from './mobile-app';

/* 모바일 피드(NW-MB-FEED)의 탭 본문과 새 글 화면. 상태는 FeedScreen이 갖고, 여기는 그리기만 한다. */

/* ---- 홈 ------------------------------------------------------------------------------- */

export type OlderState = 'idle' | 'loading' | 'error' | 'done';

export interface FeedHomeProps {
  loading: boolean;
  posts: SocialPost[];
  newerCount: number;
  loadingNewer: boolean;
  onLoadNewer: () => void;
  older: OlderState;
  onLoadOlder: () => void;
  onPostChange: (next: SocialPost) => void;
  onOpenComments: (post: SocialPost) => void;
  onOpenAuthor: (post: SocialPost) => void;
}

function PostSkeleton() {
  return (
    <div className="mb-feed-skeleton" aria-hidden="true">
      <div className="mb-feed-skeleton-head">
        <Skeleton className="mb-feed-skeleton-avatar" />
        <div className="mb-feed-skeleton-lines">
          <Skeleton className="mb-feed-skeleton-line" style={{ width: '42%' }} />
          <Skeleton className="mb-feed-skeleton-line" style={{ width: '64%' }} />
        </div>
      </div>
      <Skeleton className="mb-feed-skeleton-line" style={{ width: '88%' }} />
      <Skeleton className="mb-feed-skeleton-photo" />
      <Skeleton className="mb-feed-skeleton-line" style={{ width: '30%' }} />
    </div>
  );
}

export function FeedHome({
  loading,
  posts,
  newerCount,
  loadingNewer,
  onLoadNewer,
  older,
  onLoadOlder,
  onPostChange,
  onOpenComments,
  onOpenAuthor,
}: FeedHomeProps) {
  if (loading) {
    return (
      <MobileBody>
        <div className="mb-feed-loading" role="status" aria-label="피드를 불러오는 중">
          <MobileSection box="flush">
            <PostSkeleton />
          </MobileSection>
          <MobileSection box="flush">
            <PostSkeleton />
          </MobileSection>
        </div>
      </MobileBody>
    );
  }
  return (
    <>
      {newerCount > 0 && (
        <div className="mb-feed-pill-slot">
          <Button
            size="sm"
            color="primary"
            className="mb-feed-pill"
            loading={loadingNewer}
            leftIcon={<Icon name="chevron-up" size={16} />}
            onClick={onLoadNewer}
          >
            새 게시물 {newerCount}개
          </Button>
        </div>
      )}
      {/* 글마다 카드 하나 — 새로 들어온 글(새 글 알약 · 더 보기 · 방금 올린 글)은 MobileSection이 떠오르며 나타난다 */}
      <MobileBody>
        {posts.map((post) => (
          <MobileSection key={post.id} box="flush" aria-label={`${post.author.name}님의 게시물`}>
            <SocialPostModule
              variant="flush"
              post={post}
              onPostChange={onPostChange}
              onOpenComments={() => onOpenComments(post)}
              onOpenAuthor={() => onOpenAuthor(post)}
            />
          </MobileSection>
        ))}
        {older === 'error' && (
          <Alert
            color="error"
            variant="soft"
            title="이전 게시물을 불러오지 못했어요"
            description="연결이 잠깐 끊겼어요. 다시 시도해 주세요."
            actions={
              <Button size="sm" onClick={onLoadOlder}>
                다시 시도
              </Button>
            }
          />
        )}
        {(older === 'idle' || older === 'loading') && (
          <Button variant="surface" block className="mb-feed-more-button" loading={older === 'loading'} onClick={onLoadOlder}>
            이전 게시물 더 보기
          </Button>
        )}
        {older === 'done' && (
          <MobileSection>
            <EmptyState
              size="sm"
              icon={<Icon name="circle-check" />}
              title="최근 게시물을 모두 봤어요"
              description="새 글이 올라오면 위에 알려 드릴게요."
            />
          </MobileSection>
        )}
      </MobileBody>
    </>
  );
}

/* ---- 탐색 ------------------------------------------------------------------------------ */

export interface FeedExploreProps {
  posts: SocialPost[];
  query: string;
  onQueryChange: (value: string) => void;
  tag: string;
  onTagChange: (value: string) => void;
  onOpenPost: (id: string) => void;
  onOpenPerson: (id: string) => void;
}

const tagsOf = (caption: string): string[] => caption.match(/#[^\s#]+/g) ?? [];

export function FeedExplore({ posts, query, onQueryChange, tag, onTagChange, onOpenPost, onOpenPerson }: FeedExploreProps) {
  const uid = useId();
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const post of posts) for (const item of tagsOf(post.caption)) count.set(item, (count.get(item) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name]) => name);
  }, [posts]);
  const q = query.trim().toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(q);
  const found = posts.filter(
    (post) =>
      (tag === 'all' || tagsOf(post.caption).includes(tag)) &&
      (!q || matches(post.caption) || matches(post.author.name) || matches(post.author.handle) || matches(post.place ?? '')),
  );
  const people = q ? SOCIAL_PEOPLE.filter((person) => matches(person.name) || matches(person.handle)) : [];
  const personItems: ListItem[] = people.map((person) => ({
    id: person.id,
    leading: <Avatar size="sm" name={person.name} color="neutral" />,
    content: (
      <>
        <span className="mb-feed-row-title">{person.name}</span>
        <span className="mb-feed-row-sub">
          {person.handle}
          {person.bio ? ` · ${person.bio}` : ''}
        </span>
      </>
    ),
    chevron: true,
    label: `${person.name} 프로필 보기`,
    onClick: () => onOpenPerson(person.id),
  }));

  return (
    <MobileBody>
      <div className="mb-feed-filters">
        <Input block
          type="search"
          aria-label="사람 · 태그 · 장소 검색"
          placeholder="사람 · 태그 · 장소"
          leftIcon={<Icon name="search" size={16} />}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          clearable
          clearLabel="검색어 지우기"
          onClear={() => onQueryChange('')}
        />
        <div className="mb-feed-tags" role="radiogroup" aria-label="인기 태그">
          {['all', ...tags].map((item) => (
            <Radio
              key={item}
              variant="chip"
              name={`${uid}-tag`}
              label={item === 'all' ? '전체' : item}
              checked={tag === item}
              onChange={() => onTagChange(item)}
            />
          ))}
        </div>
      </div>

      {people.length > 0 && (
        <MobileSection title={`사람 ${people.length}`} box="flush">
          <List variant="plain" items={personItems} />
        </MobileSection>
      )}

      {found.length ? (
        <MobileSection title={q || tag !== 'all' ? `게시물 ${found.length}` : '둘러보기'}>
          <ProfileTileGrid tiles={found.map(tileOfPost)} onOpen={(tile) => onOpenPost(tile.id)} label="게시물" />
        </MobileSection>
      ) : (
        people.length === 0 && (
          <MobileSection>
            <EmptyState
              size="sm"
              icon={<Icon name="search" />}
              title="검색 결과가 없어요"
              description={q ? `‘${query.trim()}’와 맞는 사람이나 게시물을 찾지 못했어요.` : '다른 태그를 골라 보세요.'}
              actions={
                <Button
                  size="sm"
                  onClick={() => {
                    onQueryChange('');
                    onTagChange('all');
                  }}
                >
                  검색 지우기
                </Button>
              }
            />
          </MobileSection>
        )
      )}
    </MobileBody>
  );
}

/* ---- 알림 ------------------------------------------------------------------------------ */

export interface FeedActivityListProps {
  activity: FeedActivity[];
  following: Record<string, boolean>;
  onFollow: (personId: string, next: boolean) => void;
  onOpen: (item: FeedActivity) => void;
  onReadAll: () => void;
}

export function FeedActivityList({ activity, following, onFollow, onOpen, onReadAll }: FeedActivityListProps) {
  const unread = activity.filter((item) => !item.read);
  const read = activity.filter((item) => item.read);

  const itemOf = (item: FeedActivity): ListItem => {
    const person = personOf(item.personId);
    const tile = MY_PROFILE.posts.find((entry) => entry.id === item.tileId);
    const text = (
      <>
        <span className="mb-feed-activity-text">
          <strong>{person.name}</strong>
          {ACTIVITY_TEXT[item.kind]}
          {item.text && <span className="mb-feed-activity-quote"> {item.text}</span>}
        </span>
        <span className="mb-feed-row-sub">{relativeTime(item.at)}</span>
      </>
    );
    if (item.kind === 'follow') {
      const on = Boolean(following[item.personId]);
      return {
        id: item.id,
        leading: <Avatar size="sm" name={person.name} color="neutral" />,
        content: text,
        trailing: (
          <Button
            color={on ? undefined : 'primary'}
            variant={on ? 'outline' : 'solid'}
            aria-pressed={on}
            aria-label={`${person.name}님 맞팔로우`}
            onClick={() => onFollow(item.personId, !on)}
          >
            {on ? '팔로잉' : '맞팔로우'}
          </Button>
        ),
      };
    }
    return {
      id: item.id,
      leading: <Avatar size="sm" name={person.name} color="neutral" />,
      content: text,
      trailing: tile && (
        <span className="mb-feed-activity-thumb">
          <SocialArt art={tile.art} />
        </span>
      ),
      label: `${person.name}${ACTIVITY_TEXT[item.kind]} ${item.text ?? ''} 게시물 보기`,
      onClick: () => onOpen(item),
    };
  };

  return (
    <MobileBody>
      {unread.length > 0 && (
        <MobileSection title="새 알림" description={`읽지 않은 알림 ${unread.length}개`} action={{ label: '모두 읽음', onClick: onReadAll, icon: false }} box="flush">
          <List variant="plain" items={unread.map(itemOf)} />
        </MobileSection>
      )}
      {read.length > 0 && (
        <MobileSection title="이전 알림" description={unread.length ? undefined : '새 알림이 없어요'} box="flush">
          <List variant="plain" items={read.map(itemOf)} />
        </MobileSection>
      )}
      {activity.length === 0 && (
        <MobileSection>
          <EmptyState size="sm" icon={<Icon name="bell" />} title="아직 알림이 없어요" description="누가 좋아요를 누르거나 댓글을 달면 여기에 알려 드릴게요." />
        </MobileSection>
      )}
    </MobileBody>
  );
}

/* ---- 새 글 ------------------------------------------------------------------------------ */

export interface FeedDraft {
  caption: string;
  art: SocialArtName | null;
  place: string;
}

export const EMPTY_DRAFT: FeedDraft = { caption: '', art: null, place: '' };

const PICKS: { art: SocialArtName; label: string }[] = [
  { art: 'sunset', label: '노을 바다' },
  { art: 'arch', label: '골목 아치' },
  { art: 'night', label: '다리 야경' },
  { art: 'rain', label: '비 오는 창' },
  { art: 'dots', label: '빵 진열대' },
  { art: 'stripes', label: '산등성이' },
];

export const CAPTION_MAX = 300;

export interface FeedComposeProps {
  draft: FeedDraft;
  onChange: (next: FeedDraft) => void;
  /** 공유하기를 눌렀는데 빠진 것이 있으면 true */
  showErrors: boolean;
  disabled: boolean;
}

export function FeedCompose({ draft, onChange, showErrors, disabled }: FeedComposeProps) {
  const uid = useId();
  const captionMissing = showErrors && !draft.caption.trim();
  const artMissing = showErrors && !draft.art;
  return (
    <MobileBody>
      <MobileSection title="사진" description="올릴 사진을 하나 골라 주세요">
        <fieldset className="mb-feed-compose-field" disabled={disabled}>
          <legend className="nw-sr-only">사진</legend>
          <div className="mb-feed-picks">
            {PICKS.map((pick, index) => (
              <label key={pick.art} className="mb-feed-pick" style={{ '--i': index } as CSSProperties}>
                <SocialArt art={pick.art} />
                <span className="mb-feed-pick-check">
                  <Radio
                    name={`${uid}-art`}
                    aria-label={pick.label}
                    checked={draft.art === pick.art}
                    onChange={() => onChange({ ...draft, art: pick.art })}
                  />
                </span>
              </label>
            ))}
          </div>
          {artMissing && (
            <FieldsetHint color="error" icon>
              사진을 하나 골라 주세요.
            </FieldsetHint>
          )}
        </fieldset>
      </MobileSection>

      <MobileSection title="글">
        <div className="mb-feed-compose-fields">
          <div className="mb-feed-compose-field">
            <Label htmlFor={`${uid}-caption`} required>
              내용
            </Label>
            <Textarea block
              id={`${uid}-caption`}
              rows={4}
              maxLength={CAPTION_MAX}
              showCount
              disabled={disabled}
              color={captionMissing ? 'error' : undefined}
              aria-describedby={captionMissing ? `${uid}-caption-error` : undefined}
              placeholder="무슨 일이 있었나요? #태그도 달 수 있어요"
              value={draft.caption}
              onChange={(event) => onChange({ ...draft, caption: event.target.value })}
            />
            {captionMissing && (
              <FieldsetHint id={`${uid}-caption-error`} color="error" icon>
                내용을 적어 주세요.
              </FieldsetHint>
            )}
          </div>

          <div className="mb-feed-compose-field">
            <Label htmlFor={`${uid}-place`}>장소</Label>
            <Input block
              id={`${uid}-place`}
              leftIcon={<Icon name="map-pin" size={16} />}
              maxLength={40}
              disabled={disabled}
              placeholder="어디에서 찍었나요? (선택)"
              value={draft.place}
              onChange={(event) => onChange({ ...draft, place: event.target.value })}
              clearable
              clearLabel="장소 지우기"
              onClear={() => onChange({ ...draft, place: '' })}
            />
          </div>
        </div>
      </MobileSection>
    </MobileBody>
  );
}

export interface FeedShareBarProps {
  progress: number | null;
  onShare: () => void;
}

/** 새 글 화면 아래 막대 — 공유하기, 올리는 중이면 진행 막대 */
export function FeedShareBar({ progress, onShare }: FeedShareBarProps) {
  const posting = progress !== null;
  return (
    <div className={cx('mb-feed-share-bar', posting && 'mb-feed-share-bar--posting')}>
      {posting && <Progress value={progress} max={100} size="sm" aria-label="게시물 올리는 중" />}
      <Button color="primary" size="lg" className="mb-feed-share" loading={posting} onClick={onShare}>
        {posting ? '올리는 중…' : '공유하기'}
      </Button>
    </div>
  );
}
