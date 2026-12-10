/**
 * 파일 드라이브 — 공유 대화상자: 사람 초대(이름 · 이메일, 권한) · 들어올 수 있는 사람 · 링크 공개 범위와 복사.
 * 바꾸면 바로 적용된다(저장 버튼 없음). 위 폴더에서 물려받은 권한은 그 폴더에서만 바꾼다.
 */
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Avatar,
  Button,
  CopyField,
  FieldsetHint,
  Icon,
  IconTile,
  Input,
  Label,
  List,
  Modal,
  Select,
  Suggestions,
  suggestionId,
  suggestionsKeyDown,
  type SuggestionItem,
} from '@neowave/core';
import { emailError, isEmail } from '../shared/validate';
import { PEOPLE, personLabel, personOf } from './drive-data';
import { ROLE_LABEL, SCOPE_LABEL, membersOf, type DriveEntry, type DriveLink, type DriveRole, type LinkScope } from './drive-model';

const ROLES = (['viewer', 'commenter', 'editor'] as const).map((value) => ({ value, label: ROLE_LABEL[value] }));
const SCOPES = (['restricted', 'team', 'anyone'] as const).map((value) => ({ value, label: SCOPE_LABEL[value] }));
const REMOVE = 'remove';
const SCOPE_HINT: Record<LinkScope, string> = {
  restricted: '초대한 사람만 링크로 열 수 있어요.',
  team: '회사 계정으로 로그인한 사람은 누구나 열 수 있어요.',
  anyone: '링크를 아는 사람은 로그인하지 않아도 열 수 있어요.',
};

export interface DriveShareDialogProps {
  /** null이면 닫힘 */
  entry: DriveEntry | null;
  byId: ReadonlyMap<string, DriveEntry>;
  onClose: () => void;
  onShare: (person: string, role: DriveRole) => void;
  onUnshare: (person: string) => void;
  onLink: (link: DriveLink) => void;
  announce: (message: string) => void;
}

export function DriveShareDialog({ entry, byId, onClose, onShare, onUnshare, onLink, announce }: DriveShareDialogProps) {
  const uid = useId();
  const listId = `${uid}-people`;
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [role, setRole] = useState<DriveRole>('viewer');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  // 닫히는 동안에도 내용이 남아 있게 마지막 항목을 들고 있는다
  const [last, setLast] = useState<DriveEntry | null>(entry);
  if (entry && entry !== last) {
    if (entry.id !== last?.id) {
      setValue('');
      setError('');
    }
    setLast(entry);
  }
  const shown = entry ?? last;
  const members = shown ? membersOf(byId, shown) : [];
  const word = value.trim().toLocaleLowerCase();
  const matches: SuggestionItem[] = PEOPLE.filter(
    (person) => !members.some((member) => member.person === person.id) && (person.name.includes(word) || person.email.includes(word)),
  ).map((person) => ({ key: person.id, label: person.name, description: person.email, icon: <Avatar size="xs" name={person.name} /> }));
  const listed = open && matches.length > 0;

  const invite = (person: string) => {
    onShare(person, role);
    announce(`${personOf(person).name} 님을 초대했어요. 권한: ${ROLE_LABEL[role]}`);
    setValue('');
    setError('');
    setOpen(false);
    field.current?.focus();
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const typed = value.trim();
    if (!typed) return setError('이름이나 이메일을 입력해 주세요.');
    const known = PEOPLE.find((person) => person.name === typed || person.email === typed.toLowerCase());
    if (!known && !isEmail(typed)) return setError(typed.includes('@') ? emailError(typed) || '이메일 주소를 확인해 주세요.' : '주소록에 없는 이름이에요. 이메일로 초대해 주세요.');
    const person = known?.id ?? typed.toLowerCase();
    if (members.some((member) => member.person === person)) return setError('이미 들어올 수 있는 사람이에요.');
    return invite(person);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!listed) return;
    if (event.key === 'Tab') setOpen(false);
    // 이메일을 다 적었으면 Enter는 초대다
    else if (event.key !== 'Enter' || !isEmail(value.trim()))
      suggestionsKeyDown(event, { items: matches, activeIndex: index, onActiveIndexChange: setIndex, onSelect: (item) => invite(item.key), onClose: () => setOpen(false) });
  };

  return (
    <Modal
      open={entry !== null}
      onClose={onClose}
      size="md"
      title={`‘${shown?.name ?? ''}’ 공유`}
      footer={
        <Button color="primary" onClick={onClose}>
          완료
        </Button>
      }
    >
      {shown && (
        <div className="drive-share">
          <form className="drive-share-invite" noValidate onSubmit={submit}>
            <Label htmlFor={`${uid}-who`}>사람 초대</Label>
            <div className="drive-share-line">
              <div className="drive-share-who">
                <Input
                  ref={field}
                  id={`${uid}-who`}
                  block
                  placeholder="이름이나 이메일"
                  autoComplete="off"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={listed}
                  aria-controls={listed ? listId : undefined}
                  aria-activedescendant={listed && matches[index] ? suggestionId(listId, matches[index].key) : undefined}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${uid}-error` : undefined}
                  color={error ? 'error' : undefined}
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                    setError('');
                    setIndex(0);
                    setOpen(event.target.value.trim() !== '');
                  }}
                  onBlur={() => setOpen(false)}
                  onKeyDown={onKeyDown}
                />
                {listed && (
                  <Suggestions
                    id={listId}
                    label="초대할 사람"
                    className="drive-share-list"
                    items={matches}
                    activeIndex={index}
                    onActiveIndexChange={setIndex}
                    onSelect={(item) => invite(item.key)}
                  />
                )}
              </div>
              <Select fit aria-label="초대할 사람의 권한" value={role} options={ROLES} onChange={(event) => setRole(event.target.value as DriveRole)} />
              <Button type="submit">초대</Button>
            </div>
            {error && (
              <FieldsetHint id={`${uid}-error`} color="error">
                {error}
              </FieldsetHint>
            )}
          </form>

          <List
            variant="plain"
            size="sm"
            title="들어올 수 있는 사람"
            items={members.map((member) => {
              const person = personOf(member.person);
              const fixed = member.access === 'owner' || !!member.from;
              return {
                id: member.person,
                leading: <Avatar size="sm" name={person.name} />,
                content: personLabel(member.person),
                description: member.from ? `‘${member.from.name}’ 폴더에서 받은 권한` : person.email,
                trailing: fixed ? (
                  <span className="drive-muted">{ROLE_LABEL[member.access]}</span>
                ) : (
                  <Select
                    fit
                    size="sm"
                    aria-label={`${person.name} 권한`}
                    value={member.access}
                    options={[...ROLES, { value: REMOVE, label: '권한 빼기' }]}
                    onChange={(event) => {
                      if (event.target.value !== REMOVE) {
                        onShare(member.person, event.target.value as DriveRole);
                        announce(`${person.name} 님의 권한을 바꿨어요.`);
                        return;
                      }
                      onUnshare(member.person);
                      announce(`${person.name} 님의 권한을 뺐어요.`);
                      // 고른 칸이 사라진다
                      field.current?.focus();
                    }}
                  />
                ),
              };
            })}
          />

          <section className="drive-share-link" aria-label="링크">
            <div className="drive-share-scope">
              <IconTile name={shown.link.scope === 'restricted' ? 'lock' : shown.link.scope === 'team' ? 'users' : 'globe'} size="sm" />
              <div className="drive-share-scope-text">
                <Select
                  fit
                  size="sm"
                  aria-label="링크 공개 범위"
                  aria-describedby={`${uid}-scope`}
                  value={shown.link.scope}
                  options={SCOPES}
                  onChange={(event) => onLink({ ...shown.link, scope: event.target.value as LinkScope })}
                />
                <p id={`${uid}-scope`} className="drive-muted">
                  {SCOPE_HINT[shown.link.scope]}
                </p>
              </div>
              {shown.link.scope !== 'restricted' && (
                <Select
                  fit
                  size="sm"
                  aria-label="링크로 들어온 사람의 권한"
                  value={shown.link.role}
                  options={ROLES}
                  onChange={(event) => onLink({ ...shown.link, role: event.target.value as DriveRole })}
                />
              )}
            </div>
            <CopyField
              size="sm"
              aria-label="공유 링크"
              value={`https://drive.example.com/${shown.kind === 'folder' ? 'folders' : 'files'}/${shown.id}`}
              copyLabel={
                <>
                  <Icon name="link" size={14} /> 링크 복사
                </>
              }
              onCopy={() => announce('링크를 복사했어요.')}
            />
          </section>
        </div>
      )}
    </Modal>
  );
}
