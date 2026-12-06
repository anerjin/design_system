import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Modal, ModalTitle, type ModalProps } from './Modal';
import { resetSwipe, useSwipeDismiss } from './motion';
import { cx } from './utils';

/** 시트 높이 — 내용만큼(화면 높이까지) · 화면 절반 · 거의 화면 전체 */
export type BottomSheetHeight = 'auto' | 'half' | 'full';

const HEIGHT: Record<BottomSheetHeight, string> = {
  auto: 'nw-bottom-sheet--auto',
  half: 'nw-bottom-sheet--half',
  full: 'nw-bottom-sheet--full',
};

export interface BottomSheetProps extends Omit<ModalProps, 'placement' | 'size' | 'header'> {
  /**
   * 시트 높이. `half` · `full`이면 본문이 남은 높이를 채우고 그 안에서 스크롤한다
   * @default 'auto'
   */
  height?: BottomSheetHeight;

  /**
   * 머리(손잡이 · 제목 줄)를 아래로 끌어 닫는다. 놓은 거리가 시트 높이의 25%를 넘거나 빠르게 튕기면 `onClose`
   * @default true
   */
  dragToClose?: boolean;

  /**
   * 위쪽 가운데 손잡이
   * @default dragToClose
   */
  handle?: boolean;
}

/**
 * NEOWAVE BottomSheet — `nw-bottom-sheet`, Modal(`<dialog>` + `showModal()`)의 아래 시트
 *
 * 화면 아래에서 올라오는 시트. 포커스 가두기 · Escape · 배경 누르기 · 닫힌 뒤 포커스 복귀는 Modal과 같다.
 * 머리(손잡이 · 제목 줄)를 아래로 끌어 닫을 수 있고, 키보드로는 Escape와 닫기 버튼으로 닫는다.
 * 열림은 `open`만 정한다 — `onClose`에서 `open`을 `false`로 바꿔야 닫힌다(끌어 닫기도 같다).
 *
 * @example
 * ```tsx
 * <BottomSheet open={open} onClose={() => setOpen(false)} title="옵션 선택" height="half"
 *   footer={<Button color="primary" block onClick={add}>담기</Button>}>
 *   …
 * </BottomSheet>
 * ```
 */
export const BottomSheet = forwardRef<HTMLDialogElement, BottomSheetProps>(
  (
    {
      open = false,
      height = 'auto',
      dragToClose = true,
      handle = dragToClose,
      title,
      closable = true,
      onClose,
      className,
      'aria-label': ariaLabel,
      ...props
    },
    ref,
  ) => {
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const boxRef = useRef<HTMLElement | null>(null);
    const setRefs = useCallback(
      (node: HTMLDialogElement | null) => {
        dialogRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    // 끄는 것은 시트 상자(.nw-modal__box) — useSwipeDismiss의 효과보다 먼저 잡아 둔다
    useLayoutEffect(() => {
      boxRef.current = dialogRef.current?.querySelector<HTMLElement>('.nw-modal__box') ?? null;
    }, []);

    // 다시 열 때 지난번에 끈 거리를 지운다
    useEffect(() => {
      if (open && boxRef.current) resetSwipe(boxRef.current);
    }, [open]);

    useSwipeDismiss(boxRef, {
      direction: 'down',
      threshold: 0.25,
      enabled: dragToClose,
      // 머리(손잡이 · 제목 줄)에서만 — 본문은 스크롤한다
      canStart: (event) =>
        open && event.target instanceof Element && !!event.target.closest('.nw-modal__header'),
      onDismiss: () => {
        const box = boxRef.current;
        const dialog = dialogRef.current;
        if (!box || !dialog) return;
        onClose?.();
        requestAnimationFrame(() => {
          // 부모가 닫지 않았다 → 끈 거리를 지워 제자리로 돌아온다
          if (dialog.open) resetSwipe(box);
          // 닫히는 중이면 놓은 자리에서 이어서 내려가고, 다 내려간 뒤에 지운다
          else window.setTimeout(() => resetSwipe(box), 400);
        });
      },
    });

    const hasTitle = title !== undefined && title !== null && title !== false;

    return (
      <Modal
        ref={setRefs}
        open={open}
        placement="bottom"
        closable={closable}
        onClose={onClose}
        className={cx(
          'nw-bottom-sheet',
          HEIGHT[height],
          !hasTitle && !closable && 'nw-bottom-sheet--bare',
          className,
        )}
        header={
          <>
            {handle && <span className="nw-bottom-sheet__handle" aria-hidden="true" />}
            {hasTitle && <ModalTitle>{title}</ModalTitle>}
          </>
        }
        // 제목이 없으면 비어 있는 머리 대신 aria-label로 이름을 준다
        {...(hasTitle
          ? { 'aria-label': ariaLabel }
          : { 'aria-labelledby': undefined, 'aria-label': ariaLabel ?? '시트' })}
        {...props}
      />
    );
  },
);

BottomSheet.displayName = 'BottomSheet';

export default BottomSheet;
