import type { ColumnDef, SortState } from './types';
import { displayValue } from './filter';
import styles from './DataGrid.module.css';

interface Props<T extends { id: string | number }> {
  columns: ColumnDef<T>[];
  rows: T[];
  sort: SortState | null;
  columnInputs: Record<string, string>;
  onSort: (key: string) => void;
  onColumnFilter: (key: string, value: string) => void;
  onEdit?: (row: T, trigger: HTMLElement) => void;
  onDelete?: (row: T, trigger: HTMLElement) => void;
}

export function GridTable<T extends { id: string | number }>(p: Props<T>) {
  const hasActions = Boolean(p.onEdit || p.onDelete);
  const ariaSort = (key: string) =>
    p.sort?.key === key ? (p.sort.direction === 'asc' ? 'ascending' : 'descending') : 'none';
  const colCount = p.columns.length + (hasActions ? 1 : 0);

  return (
    <div role="grid" aria-label="Data grid" aria-rowcount={p.rows.length + 1} className={styles.grid}>
      <div role="rowgroup" className={styles.head}>
        <div role="row" className={styles.row} style={{ ['--cols' as string]: colCount }}>
          {p.columns.map((c) => (
            <div
              key={c.key}
              role="columnheader"
              aria-sort={c.sortable ? ariaSort(c.key) : undefined}
              className={styles.cell}
            >
              {c.sortable ? (
                <button type="button" className={styles.sortBtn} onClick={() => p.onSort(c.key)}>
                  {c.header}
                  <span aria-hidden="true">
                    {p.sort?.key === c.key ? (p.sort.direction === 'asc' ? ' ▲' : ' ▼') : ' ↕'}
                  </span>
                </button>
              ) : (
                c.header
              )}
              {c.filterable && (
                <input
                  type="text"
                  aria-label={`Filter ${c.header}`}
                  className={styles.colFilter}
                  value={p.columnInputs[c.key] ?? ''}
                  onChange={(e) => p.onColumnFilter(c.key, e.target.value)}
                />
              )}
            </div>
          ))}
          {hasActions && (
            <div role="columnheader" className={styles.cell}>
              Actions
            </div>
          )}
        </div>
      </div>
      <div role="rowgroup">
        {p.rows.length === 0 ? (
          <div role="row">
            <div role="gridcell" className={styles.empty}>
              No records found
            </div>
          </div>
        ) : (
          p.rows.map((row) => (
            <div role="row" key={row.id} className={styles.row} style={{ ['--cols' as string]: colCount }}>
              {p.columns.map((c) => (
                <div role="gridcell" key={c.key} className={styles.cell} data-label={c.header}>
                  {displayValue(row[c.key], c.type)}
                </div>
              ))}
              {hasActions && (
                <div role="gridcell" className={`${styles.cell} ${styles.actions}`}>
                  {p.onEdit && (
                    <button type="button" aria-label={`Edit row ${row.id}`} onClick={(e) => p.onEdit!(row, e.currentTarget)}>
                      Edit
                    </button>
                  )}
                  {p.onDelete && (
                    <button type="button" aria-label={`Delete row ${row.id}`} onClick={(e) => p.onDelete!(row, e.currentTarget)}>
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
