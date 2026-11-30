import { useId, useState, type FormEvent } from 'react';
import type { ColumnDef } from './types';
import { validateRow } from './validation';
import { Modal } from './Modal';
import styles from './DataGrid.module.css';

interface Props<T> {
  title: string;
  columns: ColumnDef<T>[];
  initial?: Partial<T>;
  onSubmit: (values: Partial<T>) => void | Promise<void>;
  onCancel: () => void;
  returnFocusTo?: HTMLElement | null;
}

function toInput(value: unknown, type?: string): string {
  if (value === undefined || value === null) return '';
  if (type === 'date') return new Date(value as string).toISOString().slice(0, 10);
  return String(value);
}

export function RowFormDialog<T>({ title, columns, initial, onSubmit, onCancel, returnFocusTo }: Props<T>) {
  const uid = useId();
  const fields = columns.filter((c) => c.editable !== false);
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(fields.map((c) => [c.key, c.type === 'boolean' ? Boolean(initial?.[c.key]) : toInput(initial?.[c.key], c.type)])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const coerce = (c: ColumnDef<T>, v: unknown) =>
    c.type === 'number' && v !== '' ? Number(v) : v;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const typed = Object.fromEntries(fields.map((c) => [c.key, coerce(c, values[c.key])])) as Partial<T>;
    const found = validateRow(columns, typed);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      await onSubmit(typed);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  return (
    <Modal title={title} onClose={onCancel} returnFocusTo={returnFocusTo}>
      <form onSubmit={submit} noValidate>
        {fields.map((c) => {
          const id = `${uid}-${c.key}`;
          const errId = `${id}-error`;
          const err = errors[c.key];
          return (
            <div key={c.key} className={styles.field}>
              <label htmlFor={id}>{c.header}</label>
              {c.type === 'boolean' ? (
                <input
                  id={id}
                  type="checkbox"
                  checked={Boolean(values[c.key])}
                  onChange={(e) => setValues({ ...values, [c.key]: e.target.checked })}
                />
              ) : (
                <input
                  id={id}
                  type={c.type === 'number' ? 'number' : c.type === 'date' ? 'date' : 'text'}
                  value={String(values[c.key] ?? '')}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? errId : undefined}
                  onChange={(e) => setValues({ ...values, [c.key]: e.target.value })}
                />
              )}
              {err && (
                <span id={errId} className={styles.error}>
                  {err}
                </span>
              )}
            </div>
          );
        })}
        {submitError && <p role="alert" className={styles.error}>{submitError}</p>}
        <div className={styles.dialogActions}>
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="submit" className={styles.primary}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
