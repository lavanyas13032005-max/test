import { useRef, useState } from 'react';
import type { DataGridProps } from './types';
import { useDataGrid } from './useDataGrid';
import { Toolbar } from './Toolbar';
import { GridTable } from './GridTable';
import { Pagination } from './Pagination';
import { RowFormDialog } from './RowFormDialog';
import { ConfirmDialog } from './ConfirmDialog';
import styles from './DataGrid.module.css';

export function DataGrid<T extends { id: string | number }>(props: DataGridProps<T>) {
  const { columns, dataSource, onCreate, onUpdate, onDelete } = props;
  const g = useDataGrid({
    columns,
    dataSource,
    pageSizes: props.pageSizes,
    defaultPageSize: props.defaultPageSize,
  });
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  const close = () => g.closeDialog();

  return (
    <section className={styles.root}>
      <Toolbar
        ref={addRef}
        search={g.searchInput}
        onSearch={g.setSearch}
        onAdd={
          onCreate
            ? () => {
                setTrigger(addRef.current);
                g.openCreate();
              }
            : undefined
        }
      />
      <GridTable
        columns={columns}
        rows={g.rows}
        sort={g.sort}
        columnInputs={g.columnInputs}
        onSort={g.toggleSort}
        onColumnFilter={g.setColumnFilter}
        onEdit={
          onUpdate
            ? (row, el) => {
                setTrigger(el);
                g.openEdit(row);
              }
            : undefined
        }
        onDelete={
          onDelete
            ? (row, el) => {
                setTrigger(el);
                g.openDelete(row);
              }
            : undefined
        }
      />
      <Pagination
        page={g.page}
        totalPages={g.totalPages}
        pageSize={g.pageSize}
        pageSizes={g.pageSizes}
        rangeStart={g.rangeStart}
        rangeEnd={g.rangeEnd}
        totalRows={g.totalRows}
        onPage={g.setPage}
        onPageSize={g.setPageSize}
      />
      {g.dialog.mode === 'create' && (
        <RowFormDialog
          title="Add record"
          columns={columns}
          returnFocusTo={trigger}
          onCancel={close}
          onSubmit={async (values) => {
            await onCreate?.(values as Omit<T, 'id'>);
            close();
          }}
        />
      )}
      {g.dialog.mode === 'edit' && (
        <RowFormDialog
          title="Edit record"
          columns={columns}
          initial={g.dialog.row}
          returnFocusTo={trigger}
          onCancel={close}
          onSubmit={async (values) => {
            const row = (g.dialog as { row: T }).row;
            await onUpdate?.(row.id, { ...row, ...values });
            close();
          }}
        />
      )}
      {g.dialog.mode === 'delete' && (
        <ConfirmDialog
          message="Are you sure you want to delete this record?"
          returnFocusTo={trigger}
          onCancel={close}
          onConfirm={async () => {
            await onDelete?.((g.dialog as { row: T }).row.id);
            close();
          }}
        />
      )}
    </section>
  );
}
