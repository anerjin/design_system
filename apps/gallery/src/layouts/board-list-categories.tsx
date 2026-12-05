/**
 * 게시판 목록 — 분류 관리 대화상자(운영자). owner: 54
 *
 * 추가 · 이름 바꾸기(Enter 저장, Escape 취소) · 위/아래로 옮기기 · 지우기. 글이 있는 분류를 지우면
 * 글을 어느 분류로 옮길지(또는 함께 지울지) 묻는다. 동작마다 포커스를 다음에 누를 곳으로 옮기고 LiveRegion으로 알린다.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Button, FieldsetHint, Icon, Input, Modal, Select } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import {
  addCategory,
  deleteCategory,
  moveCategory,
  postCounts,
  renameCategory,
  useBoard,
  type BoardCategory,
} from './board-data';

const MAX_NAME = 10;
/** 옮기지 않고 글도 함께 지우기 */
const DROP = '__drop';

export interface BoardCategoryManagerProps {
  open: boolean;
  onClose: () => void;
}

export function BoardCategoryManager({ open, onClose }: BoardCategoryManagerProps) {
  const id = useId();
  const board = useBoard();
  const counts = postCounts(board);
  const [message, announce] = useAnnouncer();
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const [moveTo, setMoveTo] = useState('');
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<{ at: string; text: string } | null>(null);
  /** 다음에 포커스할 곳 — 그린 뒤에 옮긴다 */
  const [focus, setFocus] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLElement | null>());
  const bind = (key: string) => (node: HTMLElement | null) => {
    refs.current.set(key, node);
  };

  useEffect(() => {
    if (!focus) return;
    refs.current.get(focus)?.focus();
    setFocus(null);
  }, [focus]);

  const validate = (value: string, except?: string) => {
    const trimmed = value.trim();
    if (!trimmed) return '분류 이름을 입력해 주세요.';
    if (trimmed.length > MAX_NAME) return `${MAX_NAME}자까지 쓸 수 있어요.`;
    if (trimmed === '전체' || board.categories.some((category) => category.id !== except && category.name === trimmed))
      return '같은 이름의 분류가 있어요.';
    return '';
  };

  const startRename = (category: BoardCategory) => {
    setRemoving(null);
    setError(null);
    setEditing(category.id);
    setName(category.name);
    setFocus(`${category.id}-input`);
  };
  const stopRename = (category: BoardCategory) => {
    setEditing(null);
    setError(null);
    setFocus(`${category.id}-rename`);
  };
  const saveRename = (event: FormEvent, category: BoardCategory) => {
    event.preventDefault();
    const problem = validate(name, category.id);
    if (problem) {
      setError({ at: category.id, text: problem });
      setFocus(`${category.id}-input`);
      return;
    }
    renameCategory(category.id, name);
    announce(`분류 이름을 '${name.trim()}'(으)로 바꿨습니다.`);
    stopRename(category);
  };

  const move = (category: BoardCategory, index: number, by: -1 | 1) => {
    const to = index + by;
    moveCategory(category.id, to);
    announce(`'${category.name}' 분류를 ${to + 1}번째로 옮겼습니다.`);
    // 끝에 닿으면 그 방향 버튼이 꺼지므로 반대 버튼으로
    const edge = to === 0 || to === board.categories.length - 1;
    setFocus(`${category.id}-${edge ? (by < 0 ? 'down' : 'up') : by < 0 ? 'up' : 'down'}`);
  };

  const startRemove = (category: BoardCategory) => {
    setEditing(null);
    setError(null);
    setRemoving(category.id);
    // 기본은 누구나 쓰는 첫 분류로(공지처럼 운영자만 쓰는 분류는 뒤로)
    const others = board.categories.filter((other) => other.id !== category.id);
    setMoveTo((others.find((other) => !other.adminOnly) ?? others[0])?.id ?? DROP);
    setFocus(`${category.id}-confirm`);
  };
  const remove = (category: BoardCategory, index: number) => {
    const count = counts[category.id] ?? 0;
    const target = count ? (moveTo === DROP ? null : moveTo) : null;
    const next = board.categories[index + 1] ?? board.categories[index - 1];
    deleteCategory(category.id, target);
    setRemoving(null);
    announce(
      !count
        ? `'${category.name}' 분류를 지웠습니다.`
        : target
          ? `'${category.name}' 분류를 지우고 글 ${count}개를 '${board.categories.find((other) => other.id === target)?.name}'(으)로 옮겼습니다.`
          : `'${category.name}' 분류와 글 ${count}개를 지웠습니다.`,
    );
    setFocus(next && next.id !== category.id ? `${next.id}-rename` : 'add');
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const problem = validate(newName);
    if (problem) {
      setError({ at: 'add', text: problem });
      setFocus('add');
      return;
    }
    const category = addCategory(newName);
    setNewName('');
    setError(null);
    announce(`'${category.name}' 분류를 추가했습니다.`);
    setFocus('add');
  };

  return (
    <Modal open={open} onClose={onClose} title="분류 관리" size="md">
      <div className="board-list-cats">
        <p className="board-list-cats-note">순서는 목록의 분류 탭 순서예요. 글이 있는 분류를 지우면 글을 옮길 곳을 고릅니다.</p>
        <ol className="board-list-cats-rows" aria-label="분류">
          {board.categories.map((category, index) => {
            const count = counts[category.id] ?? 0;
            const errorId = `${id}-${category.id}-error`;
            if (editing === category.id)
              return (
                <li key={category.id} className="board-list-cats-row">
                  <form className="board-list-cats-edit" onSubmit={(event) => saveRename(event, category)}>
                    <Input
                      ref={bind(`${category.id}-input`) as (node: HTMLInputElement | null) => void}
                      size="sm"
                      aria-label={`'${category.name}' 새 이름`}
                      aria-invalid={error?.at === category.id || undefined}
                      aria-describedby={error?.at === category.id ? errorId : undefined}
                      maxLength={MAX_NAME}
                      showCount
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        setError(null);
                      }}
                      onKeyDown={(event: KeyboardEvent) => {
                        if (event.key === 'Escape') {
                          // 대화상자를 닫지 않고 이름 바꾸기만 취소
                          event.preventDefault();
                          event.stopPropagation();
                          stopRename(category);
                        }
                      }}
                    />
                    <Button type="submit" size="sm" color="primary">
                      저장
                    </Button>
                    <Button type="button" size="sm" variant="surface" onClick={() => stopRename(category)}>
                      취소
                    </Button>
                  </form>
                  {error?.at === category.id && (
                    <FieldsetHint key={error.text} id={errorId} color="error" icon>
                      {error.text}
                    </FieldsetHint>
                  )}
                </li>
              );
            if (removing === category.id)
              return (
                <li key={category.id} className="board-list-cats-row" data-removing>
                  <div
                    ref={bind(`${category.id}-confirm`)}
                    tabIndex={-1}
                    className="board-list-cats-confirm"
                    role="group"
                    aria-label={`'${category.name}' 분류 지우기`}
                  >
                    <p>
                      {count ? (
                        <>
                          <strong>{category.name}</strong>에 글 {count}개가 있어요. 글을 어디로 옮길까요?
                        </>
                      ) : (
                        <>
                          <strong>{category.name}</strong> 분류를 지울까요?
                        </>
                      )}
                    </p>
                    <div className="board-list-cats-actions">
                      {count > 0 && (
                        <Select
                          size="sm"
                          aria-label="글을 옮길 분류"
                          value={moveTo}
                          onChange={(event) => setMoveTo(event.target.value)}
                          options={[
                            ...board.categories
                              .filter((other) => other.id !== category.id)
                              .map((other) => ({ value: other.id, label: `${other.name}(으)로 옮기기` })),
                            { value: DROP, label: '글도 함께 지우기' },
                          ]}
                        />
                      )}
                      <Button size="sm" color="error" onClick={() => remove(category, index)}>
                        지우기
                      </Button>
                      <Button
                        size="sm"
                        variant="surface"
                        onClick={() => {
                          setRemoving(null);
                          setFocus(`${category.id}-remove`);
                        }}
                      >
                        취소
                      </Button>
                    </div>
                  </div>
                </li>
              );
            return (
              <li key={category.id} className="board-list-cats-row">
                <span className="board-list-cats-name">
                  {category.name}
                  {category.adminOnly && <span className="board-list-cats-tag">운영자만 쓰기</span>}
                </span>
                <span className="board-list-cats-count">글 {count}개</span>
                <span className="board-list-cats-buttons">
                  <Button
                    ref={bind(`${category.id}-up`) as (node: HTMLButtonElement | null) => void}
                    size="xs"
                    variant="ghost"
                    shape="square"
                    aria-label={`'${category.name}' 위로`}
                    disabled={index === 0}
                    onClick={() => move(category, index, -1)}
                  >
                    <Icon name="chevron-up" size={16} />
                  </Button>
                  <Button
                    ref={bind(`${category.id}-down`) as (node: HTMLButtonElement | null) => void}
                    size="xs"
                    variant="ghost"
                    shape="square"
                    aria-label={`'${category.name}' 아래로`}
                    disabled={index === board.categories.length - 1}
                    onClick={() => move(category, index, 1)}
                  >
                    <Icon name="chevron-down" size={16} />
                  </Button>
                  <Button
                    ref={bind(`${category.id}-rename`) as (node: HTMLButtonElement | null) => void}
                    size="xs"
                    variant="ghost"
                    shape="square"
                    aria-label={`'${category.name}' 이름 바꾸기`}
                    onClick={() => startRename(category)}
                  >
                    <Icon name="pencil" size={15} />
                  </Button>
                  <Button
                    ref={bind(`${category.id}-remove`) as (node: HTMLButtonElement | null) => void}
                    size="xs"
                    variant="ghost"
                    shape="square"
                    aria-label={`'${category.name}' 지우기`}
                    onClick={() => startRemove(category)}
                  >
                    <Icon name="trash-2" size={15} />
                  </Button>
                </span>
              </li>
            );
          })}
        </ol>
        <form className="board-list-cats-add" onSubmit={add}>
          <Input
            ref={bind('add') as (node: HTMLInputElement | null) => void}
            size="sm"
            aria-label="새 분류 이름"
            placeholder="새 분류 이름"
            aria-invalid={error?.at === 'add' || undefined}
            aria-describedby={error?.at === 'add' ? `${id}-add-error` : undefined}
            maxLength={MAX_NAME}
            showCount
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value);
              if (error?.at === 'add') setError(null);
            }}
          />
          <Button type="submit" size="sm" variant="outline" leftIcon={<Icon name="plus" size={15} />}>
            추가
          </Button>
        </form>
        {error?.at === 'add' && (
          <FieldsetHint key={error.text} id={`${id}-add-error`} color="error" icon>
            {error.text}
          </FieldsetHint>
        )}
        <LiveRegion message={message} />
      </div>
    </Modal>
  );
}
