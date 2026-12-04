import { useEffect, useState } from 'react';
import { CommandDialog, type CommandItem } from '@neowave/core';
import { registry, search } from '../registry';
import { detailHref } from '../router';
import { Glyph } from './Glyph';

const POPULAR = ['button', 'card', 'input', 'modal', 'tabs', 'table'];

/** 갤러리 전체 검색(Ctrl K) — core CommandDialog. 순위는 registry의 search가 매기므로 내장 거르기는 끈다. */
export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const searching = query.trim() !== '';
  const results = searching ? search(query).slice(0, 12) : registry.filter((entry) => POPULAR.includes(entry.id));
  const items = results.map(
    (entry): CommandItem => ({
      id: entry.id,
      label: entry.name,
      content: (
        <>
          {entry.name}
          <code className="search-page-id">{entry.pageId}</code>
        </>
      ),
      description: entry.description,
      icon: <Glyph name="grid" />,
      trailing: <Glyph name="right" />,
    }),
  );

  return (
    <CommandDialog
      open={open}
      onClose={onClose}
      label="컴포넌트 검색"
      size="md"
      boxClassName="search-dialog"
      filter={false}
      query={query}
      onQueryChange={setQuery}
      icon={<Glyph name="search" size={18} />}
      placeholder="컴포넌트 이름 또는 페이지 ID 검색"
      inputLabel="컴포넌트 검색"
      listLabel="검색 결과"
      groups={[{ id: 'results', heading: searching ? `검색 결과 ${results.length}개` : '자주 사용하는 컴포넌트', items }]}
      empty={
        <>
          <strong className="search-empty-title">검색 결과가 없습니다.</strong>
          이름 또는 카테고리로 다시 검색해 주세요.
        </>
      }
      onSelect={(id) => {
        window.location.hash = detailHref(id);
      }}
    />
  );
}
