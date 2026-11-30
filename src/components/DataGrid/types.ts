export type ColumnType = 'string' | 'number' | 'date' | 'boolean';

export interface ValidationRules<T> {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  min?: number;
  max?: number;
  /** Returns an error message, or undefined when valid. */
  validate?: (value: unknown, row: Partial<T>) => string | undefined;
}

export interface ColumnDef<T> {
  key: keyof T & string;
  header: string;
  type?: ColumnType;
  sortable?: boolean;
  filterable?: boolean;
  editable?: boolean;
  validation?: ValidationRules<T>;
}

export interface DataGridProps<T extends { id: string | number }> {
  columns: ColumnDef<T>[];
  dataSource: T[];
  onCreate?: (values: Omit<T, 'id'>) => void | Promise<void>;
  onUpdate?: (id: T['id'], record: T) => void | Promise<void>;
  onDelete?: (id: T['id']) => void | Promise<void>;
  pageSizes?: number[];
  defaultPageSize?: number;
}

export type SortDirection = 'asc' | 'desc';
export interface SortState {
  key: string;
  direction: SortDirection;
}
