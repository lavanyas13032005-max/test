import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ColumnDef, SortState } from './types';
import { filterRows } from './filter';
import { sortRows } from './sort';

export const DEBOUNCE_MS = 300;

export type DialogState<T> =
  | { mode: 'none' }
  | { mode: 'create' }
  | { mode: 'edit'; row: T }
  | { mode: 'delete'; row: T };

interface Options<T> {
  columns: ColumnDef<T>[];
  dataSource: T[];
  pageSizes?: number[];
  defaultPageSize?: number;
}

export function useDataGrid<T extends { id: string | number }>({
  columns,
  dataSource,
  pageSizes = [5, 10, 25],
  defaultPageSize = 10,
}: Options<T>) {
  const [sort, setSort] = useState<SortState | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [columnInputs, setColumnInputs] = useState<Record<string, string>>({});
  const [applied, setApplied] = useState({ search: '', columns: {} as Record<string, string> });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(
    pageSizes.includes(defaultPageSize) ? defaultPageSize : pageSizes[0],
  );
  const [dialog, setDialog] = useState<DialogState<T>>({ mode: 'none' });

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setApplied({ search: searchInput, columns: columnInputs });
      setPage(1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, columnInputs]);

  const toggleSort = useCallback((key: string) => {
    setSort((current) => {
      if (!current || current.key !== key) return { key, direction: 'asc' };
      return current.direction === 'asc' ? { key, direction: 'desc' } : null;
    });
  }, []);

  const setColumnFilter = useCallback((key: string, value: string) => {
    setColumnInputs((current) => ({ ...current, [key]: value }));
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setPage(1);
  }, []);

  const filtered = useMemo(
    () => filterRows(dataSource, columns, applied.search, applied.columns),
    [dataSource, columns, applied],
  );
  const sorted = useMemo(() => sortRows(filtered, columns, sort), [filtered, columns, sort]);

  const totalRows = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const rows = sorted.slice(start, start + pageSize);

  return {
    rows,
    totalRows,
    totalPages,
    page: currentPage,
    pageSize,
    pageSizes,
    rangeStart: totalRows === 0 ? 0 : start + 1,
    rangeEnd: start + rows.length,
    sort,
    toggleSort,
    searchInput,
    setSearch: setSearchInput,
    columnInputs,
    setColumnFilter,
    setPage: (p: number) => setPage(Math.min(Math.max(1, p), totalPages)),
    setPageSize,
    dialog,
    openCreate: () => setDialog({ mode: 'create' }),
    openEdit: (row: T) => setDialog({ mode: 'edit', row }),
    openDelete: (row: T) => setDialog({ mode: 'delete', row }),
    closeDialog: () => setDialog({ mode: 'none' }),
  };
}
