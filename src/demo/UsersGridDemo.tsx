import { useState } from 'react';
import { DataGrid, type ColumnDef } from '../components/DataGrid';

export interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  joined: string;
  active: boolean;
}

const FIRST = ['Ava', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana', 'Ian', 'Jo'];
const LAST = ['Smith', 'Lee', 'Khan', 'Garcia', 'Novak'];

export const mockUsers: User[] = Array.from({ length: 50 }, (_, i) => {
  const name = `${FIRST[i % FIRST.length]} ${LAST[i % LAST.length]}`;
  const day = String((i % 28) + 1).padStart(2, '0');
  const month = String((i % 12) + 1).padStart(2, '0');
  return {
    id: i + 1,
    name,
    email: `${name.toLowerCase().replace(' ', '.')}${i + 1}@example.com`,
    age: 20 + ((i * 7) % 45),
    joined: `${2018 + (i % 6)}-${month}-${day}`,
    active: i % 3 !== 0,
  };
});

const columns: ColumnDef<User>[] = [
  { key: 'name', header: 'Name', type: 'string', sortable: true, filterable: true, validation: { required: true, minLength: 2, maxLength: 50 } },
  { key: 'email', header: 'Email', type: 'string', sortable: true, filterable: true, validation: { required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ } },
  { key: 'age', header: 'Age', type: 'number', sortable: true, filterable: true, validation: { required: true, min: 18, max: 120 } },
  { key: 'joined', header: 'Joined', type: 'date', sortable: true, validation: { required: true } },
  { key: 'active', header: 'Active', type: 'boolean', sortable: true },
];

export function UsersGridDemo() {
  const [users, setUsers] = useState<User[]>(mockUsers);
  return (
    <main style={{ padding: 16, maxWidth: 1100, margin: '0 auto' }}>
      <h1>Users</h1>
      <DataGrid<User>
        columns={columns}
        dataSource={users}
        onCreate={(values) =>
          setUsers((current) => [...current, { ...values, id: Math.max(0, ...current.map((u) => u.id)) + 1 }])
        }
        onUpdate={(id, record) => setUsers((current) => current.map((u) => (u.id === id ? record : u)))}
        onDelete={(id) => setUsers((current) => current.filter((u) => u.id !== id))}
      />
    </main>
  );
}
