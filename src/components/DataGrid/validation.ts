import type { ColumnDef } from './types';

export function validateField<T>(column: ColumnDef<T>, value: unknown, row: Partial<T>): string | undefined {
  const rules = column.validation;
  if (!rules) return undefined;
  const empty = value === undefined || value === null || value === '';
  if (rules.required && (empty || value === false && column.type !== 'boolean')) {
    return `${column.header} is required`;
  }
  if (empty) return rules.validate?.(value, row);
  if (typeof value === 'string' || column.type === 'string' || column.type === undefined) {
    const text = String(value);
    if (rules.minLength !== undefined && text.length < rules.minLength) {
      return `${column.header} must be at least ${rules.minLength} characters`;
    }
    if (rules.maxLength !== undefined && text.length > rules.maxLength) {
      return `${column.header} must be at most ${rules.maxLength} characters`;
    }
    if (rules.pattern && !rules.pattern.test(text)) return `${column.header} is not in a valid format`;
  }
  if (column.type === 'number') {
    const n = Number(value);
    if (Number.isNaN(n)) return `${column.header} must be a number`;
    if (rules.min !== undefined && n < rules.min) return `${column.header} must be at least ${rules.min}`;
    if (rules.max !== undefined && n > rules.max) return `${column.header} must be at most ${rules.max}`;
  }
  if (column.type === 'date') {
    const t = new Date(value as string).getTime();
    if (Number.isNaN(t)) return `${column.header} must be a valid date`;
    if (rules.min !== undefined && t < rules.min) return `${column.header} is too early`;
    if (rules.max !== undefined && t > rules.max) return `${column.header} is too late`;
  }
  return rules.validate?.(value, row);
}

export function validateRow<T>(columns: ColumnDef<T>[], values: Partial<T>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const column of columns) {
    if (column.editable === false) continue;
    const error = validateField(column, values[column.key], values);
    if (error) errors[column.key] = error;
  }
  return errors;
}
