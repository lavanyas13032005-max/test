import type { ColumnDef } from './types';

export function displayValue(value: unknown, type?: ColumnDef<never>['type']): string {
  if (value === null || value === undefined) return '';
  if (type === 'date') {
    const d = new Date(value as string | Date);
    return Number.isNaN(d.getTime()) ? String(value) : d.toISOString().slice(0, 10);
  }
  if (type === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

const includes = (text: string, term: string) => text.toLowerCase().includes(term.trim().toLowerCase());

/** Global search AND every column filter; case-insensitive substring. */
export function filterRows<T>(
  rows: T[],
  columns: ColumnDef<T>[],
  search: string,
  columnFilters: Record<string, string>,
): T[] {
  return rows.filter((row) => {
    if (search.trim()) {
      const hit = columns.some((c) => includes(displayValue(row[c.key], c.type), search));
      if (!hit) return false;
    }
    return columns.every((c) => {
      const term = columnFilters[c.key];
      return !term || !term.trim() || includes(displayValue(row[c.key], c.type), term);
    });
  });
}
