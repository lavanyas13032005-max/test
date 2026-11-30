import { forwardRef } from 'react';
import styles from './DataGrid.module.css';

interface Props {
  search: string;
  onSearch: (value: string) => void;
  onAdd?: () => void;
}

export const Toolbar = forwardRef<HTMLButtonElement, Props>(function Toolbar({ search, onSearch, onAdd }, ref) {
  return (
    <div className={styles.toolbar}>
      <input
        type="search"
        aria-label="Search all columns"
        placeholder="Search…"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      {onAdd && (
        <button type="button" ref={ref} className={styles.primary} onClick={onAdd}>
          Add
        </button>
      )}
    </div>
  );
});
