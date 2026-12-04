import { Button, KbdGroup, Modal } from '@neowave/core';
import { basename } from './code-editor-model';

export const CODE_EDITOR_SHORTCUTS: { group: string; items: { label: string; keys: string[][] }[] }[] = [
  {
    group: '일반',
    items: [
      { label: '파일 빠르게 열기', keys: [['Ctrl', 'P']] },
      { label: '명령 팔레트', keys: [['Ctrl', 'Shift', 'P'], ['F1']] },
      { label: '단축키 목록', keys: [['?']] },
      { label: '사이드바 보이기/숨기기', keys: [['Ctrl', 'B']] },
      { label: '하단 패널 보이기/숨기기', keys: [['Ctrl', 'J']] },
      { label: '터미널', keys: [['Ctrl', '`']] },
      { label: '탐색기 · 검색', keys: [['Ctrl', 'Shift', 'E'], ['Ctrl', 'Shift', 'F']] },
    ],
  },
  {
    group: '파일과 탭',
    items: [
      { label: '저장', keys: [['Ctrl', 'S']] },
      { label: '모두 저장', keys: [['Ctrl', 'Alt', 'S']] },
      { label: '탭 닫기 (Ctrl+W는 브라우저가 먼저 씀)', keys: [['Alt', 'W'], ['Ctrl', 'W']] },
      { label: '탭 이동 · 닫기 (탭에 포커스)', keys: [['←/→'], ['Delete']] },
      { label: '탭 순서 바꾸기 (탭에 포커스)', keys: [['Alt', 'Shift', '←/→']] },
      { label: '탐색기: 이름 바꾸기 · 삭제', keys: [['F2'], ['Delete']] },
    ],
  },
  {
    group: '편집 (CodeMirror)',
    items: [
      { label: '찾기 · 바꾸기', keys: [['Ctrl', 'F'], ['Ctrl', 'H']] },
      { label: '줄로 이동', keys: [['Ctrl', 'Alt', 'G']] },
      { label: '다음 같은 단어 선택 (다중 커서)', keys: [['Ctrl', 'D']] },
      { label: '커서 추가', keys: [['Ctrl', '클릭'], ['Ctrl', 'Alt', '↑/↓']] },
      { label: '사각형 선택', keys: [['Alt', '드래그']] },
      { label: '줄 이동 · 복사', keys: [['Alt', '↑/↓'], ['Shift', 'Alt', '↑/↓']] },
      { label: '주석 토글', keys: [['Ctrl', '/']] },
      { label: '접기 · 펼치기', keys: [['Ctrl', 'Shift', '['], ['Ctrl', 'Shift', ']']] },
      { label: '자동 완성', keys: [['Ctrl', 'Space']] },
      { label: '실행 취소 · 다시 실행', keys: [['Ctrl', 'Z'], ['Ctrl', 'Shift', 'Z']] },
      { label: '편집기에서 나가기 (Esc 다음 Tab)', keys: [['Esc'], ['Tab']] },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="키보드 단축키"
      size="xl"
      boxClassName="code-editor-shortcuts"
      footer={
        <Button variant="surface" onClick={onClose}>
          닫기
        </Button>
      }
    >
      <div className="code-editor-shortcuts-grid">
        {CODE_EDITOR_SHORTCUTS.map((group) => (
          <section key={group.group} className="code-editor-shortcuts-group" aria-label={group.group}>
            <h3>{group.group}</h3>
            <dl>
              {group.items.map((item) => (
                <div key={item.label} className="code-editor-shortcuts-row">
                  <dt>{item.label}</dt>
                  <dd>
                    {item.keys.map((combo, index) => (
                      <KbdGroup key={index} keys={combo} size="sm" />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}

export function DeleteModal({
  target,
  count,
  onCancel,
  onConfirm,
}: {
  target: { path: string; folder: boolean } | null;
  /** Files inside a folder */
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const name = target ? basename(target.path) : '';
  return (
    <Modal
      open={!!target}
      size="sm"
      title={target?.folder ? '폴더 삭제' : '파일 삭제'}
      onClose={onCancel}
      footer={
        <>
          <Button variant="surface" onClick={onCancel}>
            취소
          </Button>
          <Button color="error" onClick={onConfirm}>
            삭제
          </Button>
        </>
      }
    >
      <p className="code-editor-dialog-text">
        {target?.folder ? (
          <>
            ‘{name}’ 폴더와 안에 있는 파일 {count}개를 삭제할까요?
          </>
        ) : (
          <>‘{name}’을(를) 삭제할까요?</>
        )}{' '}
        이 예제에서는 마지막 커밋에 있던 파일이면 변경 사항 보기에서 되돌릴 수 있습니다.
      </p>
    </Modal>
  );
}

export function UnsavedModal({
  paths,
  onCancel,
  onDiscard,
  onSave,
}: {
  paths: string[] | null;
  onCancel: () => void;
  onDiscard: () => void;
  onSave: () => void;
}) {
  const count = paths?.length ?? 0;
  const many = count > 1;
  return (
    <Modal
      open={count > 0}
      size="sm"
      title="저장하지 않은 변경 사항"
      onClose={onCancel}
      footer={
        <>
          <Button variant="surface" onClick={onCancel}>
            취소
          </Button>
          <Button variant="surface" onClick={onDiscard}>
            저장 안 함
          </Button>
          <Button color="primary" onClick={onSave}>
            {many ? '모두 저장' : '저장'}
          </Button>
        </>
      }
    >
      <p className="code-editor-dialog-text">
        {many ? `파일 ${count}개에` : `‘${basename(paths?.[0] ?? '')}’에`} 저장하지 않은 변경 사항이 있습니다. 닫기 전에
        저장할까요?
      </p>
      {many && (
        <ul className="code-editor-dialog-list">
          {paths?.map((path) => (
            <li key={path}>{path}</li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
