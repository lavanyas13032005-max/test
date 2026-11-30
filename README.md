# Reusable Data Grid

A generic React 18 + TypeScript data grid (`src/components/DataGrid/`) with create, edit, delete, sorting, global and per-column filtering, pagination, validation, responsive cards and keyboard accessibility. No UI library and no network calls: data comes from the `dataSource` prop and changes go out through callbacks.

## Scripts

`npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` (with coverage, threshold 80%) · `npm run build`

## Usage

```tsx
import { DataGrid, type ColumnDef } from './components/DataGrid';

interface User { id: number; name: string; age: number }

const columns: ColumnDef<User>[] = [
  { key: 'name', header: 'Name', type: 'string', sortable: true, filterable: true,
    validation: { required: true, minLength: 2 } },
  { key: 'age', header: 'Age', type: 'number', sortable: true, validation: { min: 18, max: 120 } },
];

<DataGrid<User>
  columns={columns}
  dataSource={users}
  onCreate={(values) => setUsers((u) => [...u, { ...values, id: nextId() }])}
  onUpdate={(id, record) => setUsers((u) => u.map((x) => (x.id === id ? record : x)))}
  onDelete={(id) => setUsers((u) => u.filter((x) => x.id !== id))}
/>
```

The parent owns the data: the grid never mutates `dataSource`. Callbacks may be async; if one rejects, the dialog stays open and shows the error. Add/Edit/Delete controls only show when the matching callback is given. See `src/demo/UsersGridDemo.tsx` (50 mock users).

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `ColumnDef<T>[]` | required | Column definitions |
| `dataSource` | `T[]` (`T extends { id: string \| number }`) | required | Rows |
| `onCreate` | `(values: Omit<T,'id'>) => void \| Promise<void>` | – | Called with valid new values; the parent assigns the id |
| `onUpdate` | `(id, record: T) => void \| Promise<void>` | – | Called with the row id and the updated record |
| `onDelete` | `(id) => void \| Promise<void>` | – | Called after the user confirms |
| `pageSizes` | `number[]` | `[5, 10, 25]` | Page size options |
| `defaultPageSize` | `number` | `10` | Initial page size |

### `ColumnDef<T>`

| Field | Type | Description |
| --- | --- | --- |
| `key` | `keyof T` | Property shown |
| `header` | `string` | Header label |
| `type` | `'string' \| 'number' \| 'date' \| 'boolean'` | Drives sorting and the form input |
| `sortable` / `filterable` | `boolean` | Enable header sort (asc → desc → none) / a column filter |
| `editable` | `boolean` | `false` hides the column from the form |
| `validation` | `ValidationRules<T>` | `required`, `minLength`, `maxLength`, `pattern`, `min`, `max`, `validate(value, row) => string \| undefined` |

Assumptions: `min`/`max` apply to numbers and to dates (as timestamps); filtering is a case-insensitive substring match applied 300 ms after typing stops; dates are shown as `YYYY-MM-DD`.

## Out of scope

Server-side pagination, virtualization, column resizing/reordering, CSV export, i18n.
