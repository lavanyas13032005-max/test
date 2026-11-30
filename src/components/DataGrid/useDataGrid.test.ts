import { act, renderHook } from '@testing-library/react';
import { useDataGrid } from './useDataGrid';
import type { ColumnDef } from './types';

interface R { id: number; name: string }
const columns: ColumnDef<R>[] = [{ key: 'name', header: 'Name', sortable: true, filterable: true }];
const data: R[] = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `item ${i + 1}` }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useDataGrid', () => {
  it('defaults to page size 10 and page 1', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data }));
    expect(result.current.pageSize).toBe(10);
    expect(result.current.rows).toHaveLength(10);
    expect(result.current.rangeStart).toBe(1);
    expect(result.current.rangeEnd).toBe(10);
  });

  it('falls back to first page size if default is not offered', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data, defaultPageSize: 7 }));
    expect(result.current.pageSize).toBe(5);
  });

  it('cycles sort asc -> desc -> none and restarts on another key', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data }));
    act(() => result.current.toggleSort('name'));
    expect(result.current.sort).toEqual({ key: 'name', direction: 'asc' });
    act(() => result.current.toggleSort('name'));
    expect(result.current.sort?.direction).toBe('desc');
    act(() => result.current.toggleSort('name'));
    expect(result.current.sort).toBeNull();
    act(() => result.current.toggleSort('name'));
    act(() => result.current.toggleSort('other'));
    expect(result.current.sort).toEqual({ key: 'other', direction: 'asc' });
  });

  it('debounces filters by 300 ms and resets to page 1', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data }));
    act(() => result.current.setPage(3));
    expect(result.current.page).toBe(3);
    act(() => result.current.setSearch('item 1'));
    act(() => { vi.advanceTimersByTime(299); });
    expect(result.current.totalRows).toBe(30);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.totalRows).toBe(11);
    expect(result.current.page).toBe(1);
  });

  it('restarts the debounce on each keystroke and supports column filters', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data }));
    act(() => result.current.setColumnFilter('name', 'item 2'));
    act(() => { vi.advanceTimersByTime(200); });
    act(() => result.current.setColumnFilter('name', 'item 29'));
    act(() => { vi.advanceTimersByTime(200); });
    expect(result.current.totalRows).toBe(30);
    act(() => { vi.advanceTimersByTime(100); });
    expect(result.current.totalRows).toBe(1);
  });

  it('shows all rows when page size exceeds data and reports empty range', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data.slice(0, 3) }));
    expect(result.current.rows).toHaveLength(3);
    expect(result.current.totalPages).toBe(1);
    act(() => result.current.setSearch('zzz'));
    act(() => { vi.advanceTimersByTime(300); });
    expect(result.current.rangeStart).toBe(0);
    expect(result.current.rangeEnd).toBe(0);
  });

  it('clamps page when data shrinks and when setPage is out of range', () => {
    const { result, rerender } = renderHook(({ d }) => useDataGrid({ columns, dataSource: d }), {
      initialProps: { d: data },
    });
    act(() => result.current.setPage(99));
    expect(result.current.page).toBe(3);
    rerender({ d: data.slice(0, 20) });
    expect(result.current.page).toBe(2);
    act(() => result.current.setPage(-4));
    expect(result.current.page).toBe(1);
  });

  it('changes page size and resets page', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data }));
    act(() => result.current.setPage(2));
    act(() => result.current.setPageSize(25));
    expect(result.current.page).toBe(1);
    expect(result.current.rows).toHaveLength(25);
  });

  it('manages dialog state', () => {
    const { result } = renderHook(() => useDataGrid({ columns, dataSource: data }));
    act(() => result.current.openCreate());
    expect(result.current.dialog.mode).toBe('create');
    act(() => result.current.openEdit(data[0]));
    expect(result.current.dialog).toEqual({ mode: 'edit', row: data[0] });
    act(() => result.current.openDelete(data[1]));
    expect(result.current.dialog.mode).toBe('delete');
    act(() => result.current.closeDialog());
    expect(result.current.dialog.mode).toBe('none');
  });
});
