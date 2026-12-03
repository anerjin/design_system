import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Table, type TableColumn } from '../src/react/Table';

interface Row {
  id: string;
  name: string;
}

const columns: TableColumn<Row>[] = [{ key: 'name', label: '이름', sortable: true }];

function rowOf(text: string) {
  const row = screen.getByText(text).closest('tr');
  if (!row) throw new Error(`no row for ${text}`);
  return row;
}

function checkboxOf(text: string) {
  return within(rowOf(text)).getByRole<HTMLInputElement>('checkbox');
}

function headerCheckbox() {
  return screen.getByRole<HTMLInputElement>('checkbox', { name: '전체 선택' });
}

describe('Table — 정렬과 행 키 (audit #1)', () => {
  const data: Row[] = [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
    { id: 'c', name: 'C' },
  ];

  it('기본 rowKey로 선택한 행이 정렬 뒤에도 같은 행에 남는다', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Table<Row> selectable columns={columns} data={data} onSelectionChange={onSelectionChange} />,
    );

    await user.click(checkboxOf('A'));
    expect(onSelectionChange).toHaveBeenLastCalledWith(['0']);

    // 오름차순 → 내림차순: 화면 순서가 C, B, A가 된다
    await user.click(screen.getByText('이름'));
    await user.click(screen.getByText('이름'));

    const order = screen.getAllByRole('row').slice(1).map((tr) => tr.textContent);
    expect(order).toEqual(['C', 'B', 'A']);
    expect(checkboxOf('A').checked).toBe(true);
    expect(checkboxOf('C').checked).toBe(false);
  });

  it('onRowClick·rowClassName·render가 data 배열의 원래 index를 받는다', async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const rowClassName = vi.fn((_row: Row, index: number) => `row-${index}`);
    const render_ = vi.fn((value: unknown, _row: Row, index: number) => `${String(value)}#${index}`);

    render(
      <Table<Row>
        columns={[{ key: 'name', label: '이름', sortable: true, render: render_ }]}
        data={data}
        sortConfig={{ key: 'name', direction: 'desc' }}
        onRowClick={onRowClick}
        rowClassName={rowClassName}
      />,
    );

    // 화면 첫 행은 C(원래 index 2)
    const first = screen.getAllByRole('row')[1];
    expect(first.textContent).toBe('C#2');
    expect(first.className).toContain('row-2');

    await user.click(screen.getByText('A#0'));
    expect(onRowClick).toHaveBeenCalledWith(data[0], 0);
  });
});

describe('Table — 전체 선택 (audit #15)', () => {
  // 서버 페이지네이션: 2쪽만 받아 그린다. 선택에는 다른 쪽의 키가 섞여 있다.
  const page2: Row[] = [
    { id: '4', name: 'D' },
    { id: '5', name: 'E' },
  ];
  const rowKey = (row: Row) => row.id;

  function renderPage(selectedRowKeys: string[], onSelectionChange = vi.fn()) {
    render(
      <Table<Row>
        selectable
        columns={columns}
        data={page2}
        rowKey={rowKey}
        selectedRowKeys={selectedRowKeys}
        onSelectionChange={onSelectionChange}
      />,
    );
    return onSelectionChange;
  }

  it('다른 쪽에서 고른 키 개수가 같아도 이 쪽 전체 선택으로 보지 않는다', () => {
    renderPage(['1', '2']);
    expect(headerCheckbox().checked).toBe(false);
    expect(headerCheckbox().indeterminate).toBe(false);
  });

  it('이 쪽 행이 모두 선택되면 다른 쪽 키가 더 있어도 전체 선택이다', () => {
    renderPage(['1', '2', '4', '5']);
    expect(headerCheckbox().checked).toBe(true);
    expect(headerCheckbox().indeterminate).toBe(false);
  });

  it('이 쪽 일부만 선택되면 indeterminate다', () => {
    renderPage(['1', '4']);
    expect(headerCheckbox().checked).toBe(false);
    expect(headerCheckbox().indeterminate).toBe(true);
  });

  it('전체 선택·해제는 이 쪽 키만 더하고 빼며 다른 쪽 선택은 남긴다', async () => {
    const user = userEvent.setup();

    const onSelect = renderPage(['1', '2']);
    await user.click(headerCheckbox());
    expect(onSelect).toHaveBeenLastCalledWith(['1', '2', '4', '5']);
  });

  it('이 쪽이 모두 선택된 상태에서 해제하면 다른 쪽 키는 남는다', async () => {
    const user = userEvent.setup();

    const onSelect = renderPage(['1', '4', '5']);
    await user.click(headerCheckbox());
    expect(onSelect).toHaveBeenLastCalledWith(['1']);
  });
});
