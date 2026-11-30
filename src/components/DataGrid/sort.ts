import type { ColumnDef, SortState } from './types';

function compareValues(a: unknown, b: unknown, type: ColumnDef<never>['type']): number {
  const aEmpty = a === null || a === undefined || a === '';
  const bEmpty = b === null || b === undefined || b === '';
  if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;
  if (type === 'number') return Number(a) - Number(b);
  if (type === 'date') return new Date(a as string | Date).getTime() - new Date(b as string | Date).getTime();
  if (type === 'boolean') return Number(a) - Number(b);
  return String(a).toLowerCase().localeCompare(String(b).toLowerCase());
}

/** Stable sort: equal values keep their original order. Returns a new array. */
export function sortRows<T>(rows: T[], columns: ColumnDef<T>[], sort: SortState | null): T[] {
  if (!sort) return rows;
  const column = columns.find((c) => c.key === sort.key);
  if (!column) return rows;
  const factor = sort.direction === 'asc' ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((x, y) => {
      const result = compareValues(x.row[column.key], y.row[column.key], column.type) * factor;
      return result !== 0 ? result : x.index - y.index;
    })
    .map((entry) => entry.row);
}
