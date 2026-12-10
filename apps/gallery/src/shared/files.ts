import type { IconName } from '@neowave/core';
import { clock, dayLabel, longDate, shortDate } from './time.ts';

/*
 * 파일 · 폴더 — 종류 판별(확장자), 아이콘 · 이름, 폴더 나무 계산, 정렬, 이름 규칙.
 * 파일 관리자 모듈(NW-M-FILE-MANAGER)과 파일 드라이브(NW-L-DRIVE)가 같이 쓴다. 그리는 부품은 modules/file-parts.tsx.
 */

export type FileKind = 'folder' | 'image' | 'pdf' | 'doc' | 'sheet' | 'archive' | 'design' | 'video' | 'text';

/** 폴더 나무의 한 칸 — 나무의 맨 위(드라이브)는 칸이 아니라 id로만 있다(`parent: 'root'`) */
export interface FileNode {
  id: string;
  name: string;
  kind: FileKind;
  /** 들어 있는 폴더의 id */
  parent: string;
  /** 바이트. 폴더는 0 */
  size: number;
  modified: number;
}

export const FILE_ICON: Record<FileKind, IconName> = {
  folder: 'folder',
  image: 'image',
  pdf: 'file',
  doc: 'file',
  sheet: 'table',
  archive: 'package',
  design: 'pen-tool',
  video: 'play',
  text: 'sticky-note',
};

export const FILE_KIND_LABEL: Record<FileKind, string> = {
  folder: '폴더',
  image: '이미지',
  pdf: 'PDF',
  doc: '문서',
  sheet: '스프레드시트',
  archive: '압축 파일',
  design: '디자인 파일',
  video: '동영상',
  text: '텍스트',
};

const EXTENSIONS: [FileKind, readonly string[]][] = [
  ['image', ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'heic']],
  ['pdf', ['pdf']],
  ['doc', ['doc', 'docx', 'hwp', 'pages', 'key', 'ppt', 'pptx']],
  ['sheet', ['xls', 'xlsx', 'csv', 'numbers']],
  ['archive', ['zip', 'tar', 'gz', '7z', 'rar']],
  ['design', ['fig', 'sketch', 'psd', 'ai', 'xd']],
  ['video', ['mp4', 'mov', 'avi', 'webm']],
];

/** 이름의 확장자로 종류를 정한다. 모르는 확장자는 텍스트 */
export function fileKindOf(name: string): FileKind {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSIONS.find(([, list]) => list.includes(ext))?.[0] ?? 'text';
}

/** 목록의 수정한 날 — "오늘 오후 3:20", 올해면 "12월 3일", 아니면 연도까지 */
export function fileDate(at: number): string {
  const day = dayLabel(at);
  if (day === '오늘' || day === '어제') return `${day} ${clock(at)}`;
  return new Date(at).getFullYear() === new Date().getFullYear() ? shortDate(at) : longDate(at);
}

/* ---- 폴더 나무 ------------------------------------------------------------- */

/** 맨 위 폴더부터 그 칸까지(그 칸 포함). 드라이브 자신(root)은 빈 목록 */
export function pathTo<T extends FileNode>(byId: ReadonlyMap<string, T>, id: string): T[] {
  const trail: T[] = [];
  for (let cursor = byId.get(id); cursor && !trail.includes(cursor); cursor = byId.get(cursor.parent)) trail.unshift(cursor);
  return trail;
}

export const childCount = (nodes: readonly FileNode[], id: string): number => nodes.filter((node) => node.parent === id).length;

/** 고른 것과 그 안에 든 모든 것의 id */
export function withDescendants(nodes: readonly FileNode[], ids: readonly string[]): Set<string> {
  const children = new Map<string, string[]>();
  for (const node of nodes) children.set(node.parent, [...(children.get(node.parent) ?? []), node.id]);
  const all = new Set<string>();
  const queue = [...ids];
  while (queue.length) {
    const id = queue.pop()!;
    if (all.has(id)) continue;
    all.add(id);
    queue.push(...(children.get(id) ?? []));
  }
  return all;
}

/* ---- 정렬 ------------------------------------------------------------------- */

export type FileSortKey = 'name' | 'size' | 'modified';
export interface FileSort {
  key: FileSortKey;
  direction: 'asc' | 'desc';
}

/**
 * 비교 함수. 폴더는 오름 · 내림 어느 쪽에서도 위에 있다 — core Table은 내림차순이면 결과 전체를 뒤집으므로 폴더 순서만 미리 거꾸로 낸다.
 * 폴더의 크기는 들어 있는 개수로 본다. dateOf는 '날짜'로 쓸 시각 — 최근 목록은 연 날, 휴지통은 버린 날.
 */
export function compareFiles(
  nodes: readonly FileNode[],
  { key, direction }: FileSort,
  dateOf: (node: FileNode) => number = (node) => node.modified,
): (a: FileNode, b: FileNode) => number {
  const weight = (node: FileNode) => (node.kind === 'folder' ? childCount(nodes, node.id) : node.size);
  return (a, b) => {
    const rank = (a.kind === 'folder' ? 0 : 1) - (b.kind === 'folder' ? 0 : 1);
    if (rank) return direction === 'desc' ? -rank : rank;
    if (key === 'size') return weight(a) - weight(b) || a.name.localeCompare(b.name, 'ko');
    if (key === 'modified') return dateOf(a) - dateOf(b);
    return a.name.localeCompare(b.name, 'ko', { numeric: true });
  };
}

/** 격자처럼 Table이 아닌 곳의 순서 — Table과 같은 순서가 나온다 */
export function sortFiles<T extends FileNode>(
  items: readonly T[],
  nodes: readonly FileNode[],
  sort: FileSort,
  dateOf?: (node: FileNode) => number,
): T[] {
  const list = [...items].sort(compareFiles(nodes, sort, dateOf));
  return sort.direction === 'desc' ? list.reverse() : list;
}

/* ---- 이름 ------------------------------------------------------------------- */

const INVALID = /[\\/:*?"<>|]/;

/** 이름을 쓸 수 없는 이유. 괜찮으면 '' — siblings는 같은 폴더의 다른 이름들 */
export function fileNameError(name: string, siblings: Iterable<string>): string {
  const value = name.trim();
  if (!value) return '이름을 입력해 주세요.';
  if (INVALID.test(value)) return '\\ / : * ? " < > | 문자는 쓸 수 없습니다.';
  return new Set(siblings).has(value) ? '같은 이름의 항목이 이미 있습니다.' : '';
}

/** 확장자 앞의 점 자리. 폴더 · 확장자 없는 이름이면 이름 끝 — 이름 바꾸기에서 고를 범위 */
export function stemEnd(name: string, kind?: FileKind): number {
  const dot = kind === 'folder' ? -1 : name.lastIndexOf('.');
  return dot > 0 ? dot : name.length;
}

/** 겹치면 확장자 앞에 (2), (3) … 을 붙인다 */
export function uniqueFileName(name: string, taken: Iterable<string>, kind?: FileKind): string {
  const used = new Set(taken);
  const at = stemEnd(name, kind);
  let next = name;
  for (let n = 2; used.has(next); n += 1) next = `${name.slice(0, at)} (${n})${name.slice(at)}`;
  return next;
}

/* ---- 메뉴 ------------------------------------------------------------------- */

/** 둘러싼 우클릭 메뉴를 그 요소 자리에서 연다 — "⋮" 버튼과 Shift+F10 */
export function openMenuAt(element: HTMLElement): void {
  const box = element.getBoundingClientRect();
  element.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: box.left + Math.min(box.width / 2, 24),
      clientY: box.bottom - 4,
    }),
  );
}
