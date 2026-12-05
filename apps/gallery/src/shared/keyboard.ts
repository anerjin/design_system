/**
 * 키보드 — 전역 단축키가 글자 입력을 가로채지 않게 한다.
 * (한글 조합 중 Enter·화살표는 각 입력에서 `event.nativeEvent.isComposing || event.keyCode === 229`로 거른다)
 */

/** 글자를 넣지 않는 input 종류 — 여기에 포커스가 있어도 단축키는 동작한다 */
const NOT_TEXT = new Set(['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'color', 'file', 'image']);

export interface TypingTargetOptions {
  /** 입력 자리여도 단축키를 받는 곳(예: 코드 편집기 본문 '.cm-editor .cm-content') */
  except?: string;
}

/**
 * 포커스가 글자를 입력하는 자리(입력칸·여러 줄·선택 상자·contenteditable·role="textbox")에 있나.
 * 전역 단축키(`/`, `[`, `?` …)는 이때 비켜선다.
 */
export function isTypingTarget(target: EventTarget | null, options: TypingTargetOptions = {}): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false;
  if (options.except && target.closest(options.except)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) return !NOT_TEXT.has(target.type);
  return !!target.closest('[role="textbox"]');
}
