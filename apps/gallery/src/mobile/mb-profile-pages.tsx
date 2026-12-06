import { useId, useState, type ReactNode } from 'react';
import {
  Alert,
  Avatar,
  Button,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Join,
  Label,
  List,
  Skeleton,
  Textarea,
  type ListItem,
} from '@neowave/core';
import { ProfileTileGrid, type ProfileCardParts } from '../modules/ProfileCardModule';
import { ProfileModule, type ProfileValue } from '../modules/ProfileModule';
import { personOf, tileOfPost, type SocialPerson, type SocialPost } from '../modules/socialData';
import { MobileBody, MobileSection } from './mobile-app';

/* 모바일 프로필(NW-MB-PROFILE)의 사람 목록 · 사람 찾기 · 저장됨 · 프로필 편집. 상태는 ProfileScreen이 갖는다. */

export type PeopleList = 'followers' | 'following';

/* ---- 프로필 한 장(프로필 카드 모듈 page의 layout) — 머리 · 숫자 · 탭을 상자 셋에. 피드의 남 프로필도 같이 쓴다 ---- */
export function profileSections({ header, stats, tabs }: ProfileCardParts) {
  return (
    <MobileBody>
      <MobileSection>{header}</MobileSection>
      <MobileSection>{stats}</MobileSection>
      <MobileSection box="flush">{tabs}</MobileSection>
    </MobileBody>
  );
}

/* ---- 사람 한 줄(이름 → 프로필, 오른쪽 팔로우 단추) --------------------------------------------- */

interface PersonRowOptions {
  person: SocialPerson;
  /** 이름 아래 한 줄(계정 · 이유) */
  note?: ReactNode;
  following: boolean;
  /** 나를 팔로우하는 사람 — 아직 안 따르면 "맞팔로우" */
  followsMe?: boolean;
  onFollow: (next: boolean) => void;
  onOpen: () => void;
}

/** List 한 줄 — 안에 팔로우 단추가 있어 줄 전체는 누르지 않고, 이름 칸이 프로필을 여는 단추다 */
function personItem({ person, note, following, followsMe, onFollow, onOpen }: PersonRowOptions): ListItem {
  return {
    id: person.id,
    leading: <Avatar size="sm" name={person.name} color="neutral" />,
    content: (
      <button type="button" className="mb-profile-person" onClick={onOpen}>
        <span className="mb-profile-person-name">{person.name}</span>
        <span className="mb-profile-person-note">{note ?? person.handle}</span>
      </button>
    ),
    trailing: (
      <Button
        color={following ? undefined : 'primary'}
        variant={following ? 'outline' : 'solid'}
        className="mb-profile-follow"
        aria-pressed={following}
        aria-label={`${person.name}님 팔로우`}
        onClick={() => onFollow(!following)}
      >
        {following ? '팔로잉' : followsMe ? '맞팔로우' : '팔로우'}
      </Button>
    ),
  };
}

/* ---- 팔로워 · 팔로잉 ------------------------------------------------------------------------ */

export interface ProfilePeopleProps {
  list: PeopleList;
  onListChange: (list: PeopleList) => void;
  loading: boolean;
  followerIds: string[];
  followingIds: string[];
  counts: { followers: number; following: number };
  following: Record<string, boolean>;
  onFollow: (personId: string, next: boolean) => void;
  onOpenPerson: (personId: string) => void;
}

export function ProfilePeople({ list, onListChange, loading, followerIds, followingIds, counts, following, onFollow, onOpenPerson }: ProfilePeopleProps) {
  const [query, setQuery] = useState('');
  const ids = list === 'followers' ? followerIds : followingIds;
  const q = query.trim().toLowerCase();
  const people = ids.map(personOf).filter((person) => !q || `${person.name} ${person.handle}`.toLowerCase().includes(q));
  const total = list === 'followers' ? counts.followers : counts.following;

  return (
    <MobileBody>
      <div className="mb-profile-controls">
        <Join segmented fill role="group" aria-label="목록">
          <Button aria-pressed={list === 'followers'} onClick={() => onListChange('followers')}>
            팔로워 {counts.followers.toLocaleString('ko-KR')}
          </Button>
          <Button aria-pressed={list === 'following'} onClick={() => onListChange('following')}>
            팔로잉 {counts.following.toLocaleString('ko-KR')}
          </Button>
        </Join>
        <Input block
          type="search"
          aria-label="이름 · 계정 검색"
          placeholder="이름 · 계정 검색"
          leftIcon={<Icon name="search" size={16} />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          clearable
          clearLabel="검색어 지우기"
          onClear={() => setQuery('')}
        />
      </div>
      {loading ? (
        <MobileSection>
          <div className="mb-profile-skeleton" role="status" aria-label="목록을 불러오는 중">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="mb-profile-skeleton-row" aria-hidden="true">
                <Skeleton className="mb-profile-skeleton-avatar" />
                <Skeleton className="mb-profile-skeleton-line" />
              </div>
            ))}
          </div>
        </MobileSection>
      ) : people.length ? (
        <MobileSection
          title={q ? `검색 결과 ${people.length}` : list === 'followers' ? '최근 팔로워' : '최근 팔로잉'}
          description={!q && total > people.length ? `최근 ${people.length}명만 보여요 · 모두 ${total.toLocaleString('ko-KR')}명` : undefined}
          box="flush"
        >
          <List
            variant="plain"
            aria-label={list === 'followers' ? '팔로워' : '팔로잉'}
            items={people.map((person) =>
              personItem({
                person,
                following: Boolean(following[person.id]),
                followsMe: followerIds.includes(person.id),
                onFollow: (next) => onFollow(person.id, next),
                onOpen: () => onOpenPerson(person.id),
              }),
            )}
          />
        </MobileSection>
      ) : (
        <MobileSection>
          <EmptyState
            size="sm"
            icon={<Icon name={q ? 'search' : 'users'} />}
            title={q ? '찾는 사람이 없어요' : list === 'followers' ? '아직 팔로워가 없어요' : '아직 팔로우하는 사람이 없어요'}
            description={q ? `‘${query.trim()}’와 맞는 사람을 찾지 못했어요.` : '사람 찾기에서 관심 가는 계정을 팔로우해 보세요.'}
            actions={
              q ? (
                <Button size="sm" onClick={() => setQuery('')}>
                  검색어 지우기
                </Button>
              ) : undefined
            }
          />
        </MobileSection>
      )}
    </MobileBody>
  );
}

/* ---- 사람 찾기 ------------------------------------------------------------------------------ */

export interface ProfileFindProps {
  candidates: { personId: string; reason: string }[];
  following: Record<string, boolean>;
  followerIds: string[];
  onFollow: (personId: string, next: boolean) => void;
  onOpenPerson: (personId: string) => void;
}

export function ProfileFind({ candidates, following, followerIds, onFollow, onOpenPerson }: ProfileFindProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = candidates.filter(({ personId }) => {
    const person = personOf(personId);
    return !q || `${person.name} ${person.handle} ${person.bio ?? ''}`.toLowerCase().includes(q);
  });

  return (
    <MobileBody>
      <Input block
        type="search"
        aria-label="사람 찾기"
        placeholder="이름 · 계정 · 소개"
        leftIcon={<Icon name="search" size={16} />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        clearable
        clearLabel="검색어 지우기"
        onClear={() => setQuery('')}
      />
      {found.length ? (
        <MobileSection title={q ? `검색 결과 ${found.length}` : '알 수도 있는 사람'} box="flush">
          <List
            variant="plain"
            items={found.map(({ personId, reason }) =>
              personItem({
                person: personOf(personId),
                note: reason,
                following: Boolean(following[personId]),
                followsMe: followerIds.includes(personId),
                onFollow: (next) => onFollow(personId, next),
                onOpen: () => onOpenPerson(personId),
              }),
            )}
          />
        </MobileSection>
      ) : (
        <MobileSection>
          <EmptyState
            size="sm"
            icon={<Icon name="search" />}
            title="찾는 사람이 없어요"
            description={`‘${query.trim()}’와 맞는 사람을 찾지 못했어요.`}
            actions={
              <Button size="sm" onClick={() => setQuery('')}>
                검색어 지우기
              </Button>
            }
          />
        </MobileSection>
      )}
    </MobileBody>
  );
}

/* ---- 저장됨 ------------------------------------------------------------------------------- */

export interface ProfileSavedProps {
  posts: SocialPost[];
  onOpenPost: (id: string) => void;
  onFind: () => void;
}

export function ProfileSaved({ posts, onOpenPost, onFind }: ProfileSavedProps) {
  return (
    <MobileBody>
      {posts.length ? (
        <MobileSection title="저장한 게시물" description={`나만 볼 수 있어요 · ${posts.length}개`}>
          <ProfileTileGrid tiles={posts.map(tileOfPost)} onOpen={(tile) => onOpenPost(tile.id)} label="저장한 게시물" />
        </MobileSection>
      ) : (
        <MobileSection>
          <EmptyState
            icon={<Icon name="bookmark" />}
            title="저장한 게시물이 없어요"
            description="게시물의 책갈피를 누르면 여기에 모여요. 저장한 것은 나만 볼 수 있어요."
            actions={
              <Button size="sm" onClick={onFind}>
                사람 찾기
              </Button>
            }
          />
        </MobileSection>
      )}
    </MobileBody>
  );
}

/* ---- 프로필 편집 ---------------------------------------------------------------------------- */

export interface ProfileDraft {
  account: ProfileValue;
  /** '@' 없이 */
  handle: string;
  bio: string;
}

export type ProfileErrors = Partial<Record<'name' | 'email' | 'handle', string>>;

export const BIO_MAX = 150;

export interface ProfileEditProps {
  draft: ProfileDraft;
  onChange: (next: ProfileDraft) => void;
  errors: ProfileErrors;
  disabled: boolean;
}

export function ProfileEdit({ draft, onChange, errors, disabled }: ProfileEditProps) {
  const uid = useId();
  const accountError = errors.name ?? errors.email;
  return (
    <fieldset className="mb-profile-edit-fields" disabled={disabled}>
      <MobileBody>
        {/* 사진 · 이름 · 이메일 — 내 프로필 모듈(제어 모드: 저장은 화면 아래 막대가 한다) */}
        <MobileSection title="기본 정보" description="사진 · 이름 · 이메일">
          <div className="mb-profile-edit-group">
            <ProfileModule value={draft.account} onChange={(account) => onChange({ ...draft, account })} idPrefix={`${uid}-account`} />
            {accountError && <Alert id={`${uid}-account-error`} color="error" variant="soft" description={accountError} />}
          </div>
        </MobileSection>

        <MobileSection title="프로필" description="다른 사람에게 보이는 계정 이름과 소개">
          <div className="mb-profile-edit-group">
            <div className="mb-profile-edit-field">
              <Label htmlFor={`${uid}-handle`} required>
                계정 이름
              </Label>
              <Input block
                id={`${uid}-handle`}
                leftIcon={<Icon name="at-sign" size={16} />}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={20}
                color={errors.handle ? 'error' : undefined}
                aria-invalid={errors.handle ? true : undefined}
                aria-describedby={`${uid}-handle-hint`}
                value={draft.handle}
                onChange={(event) => onChange({ ...draft, handle: event.target.value.toLowerCase() })}
              />
              <FieldsetHint id={`${uid}-handle-hint`} color={errors.handle ? 'error' : undefined} icon={Boolean(errors.handle)} key={errors.handle ?? 'hint'}>
                {errors.handle ?? '영문 소문자 · 숫자 · 마침표 · 밑줄, 3~20자'}
              </FieldsetHint>
            </div>

            <div className="mb-profile-edit-field">
              <Label htmlFor={`${uid}-bio`}>소개</Label>
              <Textarea block
                id={`${uid}-bio`}
                rows={3}
                maxLength={BIO_MAX}
                showCount
                placeholder="나를 한두 줄로 소개해 주세요"
                value={draft.bio}
                onChange={(event) => onChange({ ...draft, bio: event.target.value })}
              />
            </div>
          </div>
        </MobileSection>
      </MobileBody>
    </fieldset>
  );
}

export interface ProfileSaveBarProps {
  saving: boolean;
  dirty: boolean;
  onSave: () => void;
}

/** 편집 화면 아래 막대 */
export function ProfileSaveBar({ saving, dirty, onSave }: ProfileSaveBarProps) {
  return (
    <Button color="primary" size="lg" className="mb-profile-save" loading={saving} disabled={!dirty && !saving} onClick={onSave}>
      {saving ? '저장하는 중…' : '저장'}
    </Button>
  );
}
