import './menu-options.css';
import { useId, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Alert, Badge, Button, Checkbox, CheckboxGroup, Icon, Label, NumberInput, Radio, RadioGroup, SlidingNumber, Textarea } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { notify } from '../shared/toast';
import {
  DEMO_MENU_ITEM,
  cartLine,
  defaultSelection,
  groupMax,
  groupMin,
  isRequired,
  missingGroups,
  unitPrice,
  type MenuCartLine,
  type MenuItem,
  type MenuOptionGroup,
  type MenuSelection,
} from './menu-item';

/*
 * 메뉴 옵션 — 메뉴 한 가지의 옵션을 고르고 담는다.
 *   머리(그림 · 이름 · 뱃지 · 설명 · 기본 가격) / 옵션 묶음: 하나 고르기(필수, RadioGroup) · 여럿 고르기(최대 N, CheckboxGroup —
 *   다 고르면 나머지가 잠긴다), 품절 옵션 / 가게에 요청 / 아래 붙은 줄: 수량 + "₩n 담기"(값이 굴러 바뀐다).
 * 필수를 안 고르고 담으면 그 묶음들에 오류, 첫 묶음으로 포커스. 데모는 담은 내용을 알리고 처음으로 돌아간다.
 * 메뉴 주문 레이아웃(NW-L-FOOD-ORDER)은 Modal 안에 이 모듈을 놓는다(item · initial · onAdd · hideHeader).
 */

export interface MenuOptionsModuleProps {
  /** 메뉴. 없으면 데모(차돌 쌀국수) */
  item?: MenuItem;
  /** 장바구니 줄을 고칠 때 그 선택으로 시작 */
  initial?: MenuSelection;
  /** 주면 담기가 이걸 부른다. 없으면 데모(알림 후 처음으로) */
  onAdd?: (line: MenuCartLine) => void;
  /** 담기 버튼의 동사 @default '담기' (고칠 때 '바꾸기') */
  submitVerb?: string;
  /** 그림 · 이름 머리를 숨긴다(Modal 제목이 이름일 때) — 설명 · 가격 · 뱃지는 남는다 */
  hideTitle?: boolean;
  /** 그림 자리. 없으면 아이콘 톤 상자 */
  art?: ReactNode;
  /** @default 20 */
  maxQuantity?: number;
}

/** 받침이 있으면 '을', 없으면 '를' */
const object = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0 ? '을' : '를';
};

export function MenuOptionsModule({
  item = DEMO_MENU_ITEM,
  initial,
  onAdd,
  submitVerb = '담기',
  hideTitle = false,
  art,
  maxQuantity = 20,
}: MenuOptionsModuleProps = {}) {
  const uid = useId();
  const [selection, setSelection] = useState<MenuSelection>(() => initial ?? defaultSelection(item));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<MenuCartLine | null>(null);
  const [message, announce] = useAnnouncer();

  const unit = unitPrice(item, selection);
  const total = unit * selection.quantity;
  const groupId = (group: MenuOptionGroup) => `${uid}-${group.id}`;

  const pick = (group: MenuOptionGroup, id: string, on: boolean) => {
    setSelection((current) => {
      const now = current.options[group.id] ?? [];
      const next = group.type === 'one' ? [id] : on ? [...now, id].slice(0, groupMax(group)) : now.filter((value) => value !== id);
      return { ...current, options: { ...current.options, [group.id]: next } };
    });
    if (errors[group.id]) setErrors(({ [group.id]: _, ...rest }) => rest);
    setAdded(null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (item.soldOut) return;
    const missing = missingGroups(item, selection);
    if (missing.length) {
      setErrors(
        Object.fromEntries(
          missing.map((group) => [
            group.id,
            group.type === 'one' ? `${group.name}${object(group.name)} 골라 주세요.` : `${group.name}${object(group.name)} ${groupMin(group)}개 이상 골라 주세요.`,
          ]),
        ),
      );
      document.getElementById(groupId(missing[0]))?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus();
      announce(`필수 옵션 ${missing.map((group) => group.name).join(', ')}${object(missing.at(-1)!.name)} 골라 주세요.`);
      return;
    }
    const line = cartLine(item, selection);
    if (onAdd) {
      onAdd(line);
      return;
    }
    setAdded(line);
    setSelection(defaultSelection(item));
    notify.success(line.optionText || '예제라서 실제로 주문되지는 않아요.', { title: `${item.name} ${line.quantity}개를 담았어요` });
  };

  return (
    <form className="menu-options" onSubmit={submit} noValidate aria-label={hideTitle ? undefined : `${item.name} 옵션`}>
      <header className="menu-options-head">
        {!hideTitle &&
          (art ?? (
            <span className="menu-options-art" data-tone={item.tone ?? 2} aria-hidden="true">
              <Icon name={item.icon} size={36} />
            </span>
          ))}
        <div className="menu-options-intro">
          {!hideTitle && <h3 className="menu-options-title">{item.name}</h3>}
          {item.badges?.length ? (
            <span className="menu-options-badges">
              {item.badges.map((badge) => (
                <Badge key={badge} size="sm" variant={badge === '인기' ? 'solid' : 'outline'}>
                  {badge === '매운맛' && <Icon name="flame" size={12} />}
                  {badge}
                </Badge>
              ))}
            </span>
          ) : null}
          <p className="menu-options-desc">{item.description}</p>
          <p className="menu-options-base">
            <strong>{won(item.price)}</strong>
            <span className="menu-options-muted">기본 가격</span>
          </p>
        </div>
      </header>

      {added && (
        <Alert color="success" title={`${added.name} ${added.quantity}개를 담았어요`} description={added.optionText || undefined} className="menu-options-added" />
      )}

      {item.groups.map((group, index) => {
        const chosen = selection.options[group.id] ?? [];
        const full = group.type === 'many' && chosen.length >= groupMax(group);
        const legend = (
          <span className="menu-options-legend">
            <span className="menu-options-legend-name">{group.name}</span>
            {isRequired(group) ? (
              <Badge size="sm" variant={errors[group.id] ? 'solid' : 'outline'} color={errors[group.id] ? 'error' : undefined}>
                필수
              </Badge>
            ) : (
              <span className="menu-options-muted">선택</span>
            )}
            {group.type === 'many' && (
              <span className="menu-options-count" data-full={full || undefined}>
                {group.max ? `최대 ${groupMax(group)}개 · ` : ''}
                {chosen.length}개 고름
              </span>
            )}
          </span>
        );
        const rows = group.choices.map((choice) => {
          const on = chosen.includes(choice.id);
          const locked = choice.soldOut || (full && !on);
          const control =
            group.type === 'one' ? (
              <Radio value={choice.id} disabled={choice.soldOut} checked={on} onChange={() => pick(group, choice.id, true)} />
            ) : (
              <Checkbox checked={on} disabled={locked} onChange={(event) => pick(group, choice.id, event.target.checked)} />
            );
          return (
            <label key={choice.id} className="menu-options-choice" data-picked={on || undefined} data-locked={locked || undefined}>
              {control}
              <span className="menu-options-choice-name">{choice.name}</span>
              <span className="menu-options-choice-price">{choice.soldOut ? '품절' : choice.price ? `+${won(choice.price)}` : ''}</span>
            </label>
          );
        });
        const common = {
          id: groupId(group),
          label: legend,
          error: errors[group.id],
          className: 'menu-options-group',
          'data-invalid': errors[group.id] ? '' : undefined,
          style: { '--_i': index } as CSSProperties,
        };
        return group.type === 'one' ? (
          <RadioGroup key={group.id} {...common} name={groupId(group)} value={chosen[0] ?? ''} onChange={(event) => pick(group, event.target.value, true)}>
            {rows}
          </RadioGroup>
        ) : (
          <CheckboxGroup key={group.id} {...common}>
            {rows}
          </CheckboxGroup>
        );
      })}

      <div className="menu-options-note">
        <Label htmlFor={`${uid}-note`}>가게에 요청</Label>
        <Textarea
          id={`${uid}-note`}
          rows={2}
          maxLength={50}
          showCount
          placeholder="예: 고수는 따로 주세요"
          value={selection.note}
          onChange={(event) => setSelection((current) => ({ ...current, note: event.target.value }))}
        />
      </div>

      <div className="menu-options-foot">
        <NumberInput
          size="md"
          min={1}
          max={maxQuantity}
          value={selection.quantity}
          onChange={(quantity) => setSelection((current) => ({ ...current, quantity }))}
          aria-label="수량"
          decrementLabel="수량 줄이기"
          incrementLabel="수량 늘리기"
        />
        <Button type="submit" color="primary" size="lg" className="menu-options-submit" disabled={item.soldOut}>
          {item.soldOut ? (
            '지금은 품절이에요'
          ) : (
            <>
              <SlidingNumber value={total} locale="ko-KR" format={{ style: 'currency', currency: 'KRW' }} />
              <span>{submitVerb}</span>
            </>
          )}
        </Button>
      </div>
      <LiveRegion message={message} />
    </form>
  );
}
