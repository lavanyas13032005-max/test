import { useState } from 'react';
import { act, render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataGrid } from './DataGrid';
import type { ColumnDef } from './types';
import css from './DataGrid.module.css?raw';

interface U { id: number; name: string; age: number }
const columns: ColumnDef<U>[] = [
  { key: 'name', header: 'Name', type: 'string', sortable: true, filterable: true, validation: { required: true, minLength: 2 } },
  { key: 'age', header: 'Age', type: 'number', sortable: true, filterable: true, validation: { min: 0, max: 120 } },
];
const makeData = (n: number): U[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `User ${i + 1}`, age: 20 + (i % 3) }));

const setup = (n = 30, handlers: Partial<{ onCreate: () => void; onUpdate: () => void; onDelete: () => void }> = {}) => {
  const user = userEvent.setup();
  const utils = render(
    <DataGrid
      columns={columns}
      dataSource={makeData(n)}
      onCreate={handlers.onCreate ?? vi.fn()}
      onUpdate={handlers.onUpdate ?? vi.fn()}
      onDelete={handlers.onDelete ?? vi.fn()}
    />,
  );
  return { user, ...utils };
};
const dataRows = () => screen.getAllByRole('row').slice(1);

describe('render and pagination', () => {
  it('renders grid, header and first page', () => {
    setup();
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').length).toBe(3);
    expect(dataRows()).toHaveLength(10);
    expect(screen.getByText('Showing 1–10 of 30')).toBeInTheDocument();
  });
  it('shows empty state for an empty dataset', () => {
    setup(0);
    expect(screen.getByText('No records found')).toBeInTheDocument();
    expect(screen.getByText('Showing 0–0 of 0')).toBeInTheDocument();
  });
  it('page size larger than data shows all rows', () => {
    setup(3);
    expect(dataRows()).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });
  it('navigates with first/prev/next/last and changes page size', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Showing 11–20 of 30')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Last' }));
    expect(screen.getByText('Showing 21–30 of 30')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await user.click(screen.getByRole('button', { name: 'First' }));
    expect(screen.getByText('Showing 1–10 of 30')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Rows per page'), '5');
    expect(dataRows()).toHaveLength(5);
    expect(screen.getByText('Showing 1–5 of 30')).toBeInTheDocument();
  });
});

describe('sorting', () => {
  it('cycles aria-sort asc, desc, none', async () => {
    const { user } = setup(5);
    const header = screen.getByRole('columnheader', { name: /Age/ });
    expect(header).toHaveAttribute('aria-sort', 'none');
    await user.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    await user.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'descending');
    await user.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'none');
  });
  it('sorts stably with duplicates', async () => {
    const { user } = setup(6);
    await user.click(within(screen.getByRole('columnheader', { name: /Age/ })).getByRole('button'));
    const names = dataRows().map((r) => within(r).getAllByRole('gridcell')[0].textContent);
    expect(names).toEqual(['User 1', 'User 4', 'User 2', 'User 5', 'User 3', 'User 6']);
  });
});

describe('filtering', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: false }));
  afterEach(() => vi.useRealTimers());

  it('debounces global search, is case-insensitive, resets page, ANDs column filter', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(screen.getByLabelText('Search all columns'), { target: { value: 'USER 1' } });
    act(() => { vi.advanceTimersByTime(299); });
    expect(screen.getByText('Showing 11–20 of 30')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByText('Showing 1–10 of 11')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Filter Age'), { target: { value: '21' } });
    act(() => { vi.advanceTimersByTime(300); });
    expect(screen.getByText(/of 3$/)).toBeInTheDocument();
  });
  it('shows No records found when nothing matches', () => {
    setup();
    fireEvent.change(screen.getByLabelText('Search all columns'), { target: { value: 'zzz' } });
    act(() => { vi.advanceTimersByTime(300); });
    expect(screen.getByText('No records found')).toBeInTheDocument();
  });
  it('editing under an active filter keeps the filter', async () => {
    const onUpdate = vi.fn();
    render(<DataGrid columns={columns} dataSource={makeData(30)} onUpdate={onUpdate} />);
    fireEvent.change(screen.getByLabelText('Search all columns'), { target: { value: 'User 2' } });
    act(() => { vi.advanceTimersByTime(300); });
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 2' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Renamed' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save' })); });
    expect(onUpdate).toHaveBeenCalledWith(2, { id: 2, name: 'Renamed', age: 21 });
    expect(screen.getByLabelText('Search all columns')).toHaveValue('User 2');
    expect(screen.getByText(/of 11$/)).toBeInTheDocument();
  });
});

describe('create', () => {
  it('opens dialog, blocks invalid, calls onCreate with valid values, returns focus', async () => {
    const onCreate = vi.fn();
    const { user } = setup(3, { onCreate });
    const add = screen.getByRole('button', { name: 'Add' });
    await user.click(add);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    const name = screen.getByLabelText('Name');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    const errId = name.getAttribute('aria-describedby')!;
    expect(document.getElementById(errId)).toHaveTextContent('Name is required');
    expect(onCreate).not.toHaveBeenCalled();
    await user.type(name, 'Zed');
    await user.type(screen.getByLabelText('Age'), '33');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onCreate).toHaveBeenCalledWith({ name: 'Zed', age: 33 });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(add).toHaveFocus();
  });
  it('shows the new row when the parent updates data', async () => {
    function Host() {
      const [rows, setRows] = useState<U[]>([]);
      return <DataGrid columns={columns} dataSource={rows} onCreate={(v) => setRows([...rows, { id: 1, ...v }])} />;
    }
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Name'), 'Newbie');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Newbie')).toBeInTheDocument();
  });
  it('shows an error and keeps the dialog open when onCreate rejects', async () => {
    const { user } = setup(1, { onCreate: () => Promise.reject(new Error('Server said no')) as never });
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Name'), 'Zed');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Server said no');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('update', () => {
  it('prefills, saves, and cancel does not call onUpdate; Escape closes', async () => {
    const onUpdate = vi.fn();
    const { user } = setup(3, { onUpdate });
    const edit = screen.getByRole('button', { name: 'Edit row 1' });
    await user.click(edit);
    expect(screen.getByLabelText('Name')).toHaveValue('User 1');
    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Changed');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(edit).toHaveFocus();
    expect(screen.getByText('User 1')).toBeInTheDocument();
    await user.click(edit);
    expect(screen.getByLabelText('Name')).toHaveValue('User 1');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(edit);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onUpdate).toHaveBeenCalledWith(1, { id: 1, name: 'User 1', age: 20 });
  });
  it('traps Tab inside the dialog', async () => {
    const { user } = setup(1);
    await user.click(screen.getByRole('button', { name: 'Edit row 1' }));
    for (let i = 0; i < 6; i++) await user.tab();
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    for (let i = 0; i < 6; i++) await user.tab({ shift: true });
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });
});

describe('delete', () => {
  it('confirms then calls onDelete; cancel does not', async () => {
    const onDelete = vi.fn();
    const { user } = setup(3, { onDelete });
    const del = screen.getByRole('button', { name: 'Delete row 2' });
    await user.click(del);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onDelete).not.toHaveBeenCalled();
    expect(del).toHaveFocus();
    await user.click(del);
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onDelete).toHaveBeenCalledWith(2);
  });
  it('shows an error when onDelete rejects', async () => {
    const { user } = setup(3, { onDelete: () => Promise.reject(new Error('nope')) as never });
    await user.click(screen.getByRole('button', { name: 'Delete row 2' }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('nope');
  });
  it('moves to the last page when the last row of a page is deleted', async () => {
    function Host() {
      const [rows, setRows] = useState(makeData(11));
      return <DataGrid columns={columns} dataSource={rows} onDelete={(id) => setRows(rows.filter((r) => r.id !== id))} />;
    }
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Delete row 11' }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(screen.getByText('Showing 1–10 of 10')).toBeInTheDocument();
  });
  it('hides action controls when no callbacks are given', () => {
    render(<DataGrid columns={columns} dataSource={makeData(2)} />);
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit row/ })).not.toBeInTheDocument();
  });
});

describe('form field types', () => {
  interface P { id: number; active: boolean; born: string; note: string }
  it('handles boolean and date fields', async () => {
    const onUpdate = vi.fn();
    const cols: ColumnDef<P>[] = [
      { key: 'active', header: 'Active', type: 'boolean' },
      { key: 'born', header: 'Born', type: 'date' },
      { key: 'note', header: 'Note', editable: false },
    ];
    const user = userEvent.setup();
    render(<DataGrid columns={cols} dataSource={[{ id: 1, active: false, born: '2020-05-06', note: 'x' }]} onUpdate={onUpdate} />);
    expect(screen.getByText('No')).toBeInTheDocument();
    expect(screen.getByText('2020-05-06')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit row 1' }));
    expect(screen.queryByLabelText('Note')).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('Active'));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onUpdate).toHaveBeenCalledWith(1, { id: 1, active: true, born: '2020-05-06', note: 'x' });
  });
});

describe('responsive css', () => {
  it('declares 768px cards, 480px stacking and 44px targets', () => {
    expect(css).toMatch(/@media \(max-width: 768px\)/);
    expect(css).toMatch(/@media \(max-width: 480px\)/);
    expect(css).toMatch(/min-height: 44px/);
    expect(css).toMatch(/:focus-visible/);
  });
});
