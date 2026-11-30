import styles from './DataGrid.module.css';

interface Props {
  page: number;
  totalPages: number;
  pageSize: number;
  pageSizes: number[];
  rangeStart: number;
  rangeEnd: number;
  totalRows: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

export function Pagination(p: Props) {
  return (
    <div className={styles.footer}>
      <span aria-live="polite">
        Showing {p.rangeStart}–{p.rangeEnd} of {p.totalRows}
      </span>
      <label className={styles.inline}>
        Rows per page
        <select value={p.pageSize} onChange={(e) => p.onPageSize(Number(e.target.value))}>
          {p.pageSizes.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <nav aria-label="Pagination" className={styles.pager}>
        <button type="button" onClick={() => p.onPage(1)} disabled={p.page <= 1}>
          First
        </button>
        <button type="button" onClick={() => p.onPage(p.page - 1)} disabled={p.page <= 1}>
          Previous
        </button>
        <span>
          Page {p.page} of {p.totalPages}
        </span>
        <button type="button" onClick={() => p.onPage(p.page + 1)} disabled={p.page >= p.totalPages}>
          Next
        </button>
        <button type="button" onClick={() => p.onPage(p.totalPages)} disabled={p.page >= p.totalPages}>
          Last
        </button>
      </nav>
    </div>
  );
}
