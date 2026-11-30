import { sortRows } from './sort';
import { filterRows } from './filter';
import { validateField, validateRow } from './validation';
import type { ColumnDef } from './types';

interface R { id: number; name: string; age: number; born: string }
const cols: ColumnDef<R>[] = [
  { key: 'name', header: 'Name', type: 'string' },
  { key: 'age', header: 'Age', type: 'number' },
  { key: 'born', header: 'Born', type: 'date' },
];
const rows: R[] = [
  { id: 1, name: 'bob', age: 10, born: '2020-02-01' },
  { id: 2, name: 'Alice', age: 9, born: '2019-01-01' },
  { id: 3, name: 'carl', age: 10, born: '2021-01-01' },
];

describe('sortRows', () => {
  it('returns input when no sort', () => expect(sortRows(rows, cols, null)).toBe(rows));
  it('ignores unknown column', () => expect(sortRows(rows, cols, { key: 'x', direction: 'asc' })).toBe(rows));
  it('sorts numbers numerically and stably with duplicates', () => {
    expect(sortRows(rows, cols, { key: 'age', direction: 'asc' }).map((r) => r.id)).toEqual([2, 1, 3]);
    expect(sortRows(rows, cols, { key: 'age', direction: 'desc' }).map((r) => r.id)).toEqual([1, 3, 2]);
  });
  it('sorts strings case-insensitively', () =>
    expect(sortRows(rows, cols, { key: 'name', direction: 'asc' }).map((r) => r.name)).toEqual(['Alice', 'bob', 'carl']));
  it('sorts dates chronologically', () =>
    expect(sortRows(rows, cols, { key: 'born', direction: 'asc' }).map((r) => r.id)).toEqual([2, 1, 3]));
  it('puts empty values last and handles empty list', () => {
    const withEmpty = [{ ...rows[0], name: '' }, rows[1]];
    expect(sortRows(withEmpty, cols, { key: 'name', direction: 'asc' })[1].name).toBe('');
    expect(sortRows([], cols, { key: 'name', direction: 'asc' })).toEqual([]);
  });
});

describe('filterRows', () => {
  it('matches global search case-insensitively', () =>
    expect(filterRows(rows, cols, 'ALI', {}).map((r) => r.id)).toEqual([2]));
  it('combines global and column filters with AND', () => {
    expect(filterRows(rows, cols, 'c', { age: '10' }).map((r) => r.id)).toEqual([3]);
    expect(filterRows(rows, cols, 'alice', { age: '10' })).toEqual([]);
  });
  it('matches dates by ISO text', () => expect(filterRows(rows, cols, '', { born: '2019' })).toHaveLength(1));
});

describe('validation', () => {
  const c = (validation: ColumnDef<R>['validation'], type: ColumnDef<R>['type'] = 'string'): ColumnDef<R> => ({
    key: 'name', header: 'Name', type, validation,
  });
  it('required', () => {
    expect(validateField(c({ required: true }), '', {})).toMatch(/required/);
    expect(validateField(c({ required: true }), 'x', {})).toBeUndefined();
  });
  it('length and pattern', () => {
    expect(validateField(c({ minLength: 3 }), 'ab', {})).toMatch(/at least 3/);
    expect(validateField(c({ maxLength: 3 }), 'abcd', {})).toMatch(/at most 3/);
    expect(validateField(c({ pattern: /^a/ }), 'b', {})).toMatch(/format/);
  });
  it('min and max for numbers', () => {
    expect(validateField(c({ min: 5 }, 'number'), 3, {})).toMatch(/at least 5/);
    expect(validateField(c({ max: 5 }, 'number'), 7, {})).toMatch(/at most 5/);
    expect(validateField(c({ min: 1 }, 'number'), 'abc', {})).toMatch(/number/);
  });
  it('min and max for dates', () => {
    const min = new Date('2020-01-01').getTime();
    expect(validateField(c({ min }, 'date'), '2019-01-01', {})).toMatch(/early/);
    expect(validateField(c({ max: min }, 'date'), '2021-01-01', {})).toMatch(/late/);
    expect(validateField(c({ min }, 'date'), 'nope', {})).toMatch(/valid date/);
  });
  it('custom validator, also for empty', () => {
    expect(validateField(c({ validate: (v) => (v === 'x' ? 'bad' : undefined) }), 'x', {})).toBe('bad');
    expect(validateField(c({ validate: () => 'always' }), '', {})).toBe('always');
  });
  it('no rules is valid', () => expect(validateField({ key: 'name', header: 'N' }, '', {})).toBeUndefined());
  it('validateRow collects errors and skips non-editable', () => {
    const cs: ColumnDef<R>[] = [
      { key: 'name', header: 'Name', validation: { required: true } },
      { key: 'age', header: 'Age', type: 'number', editable: false, validation: { required: true } },
    ];
    expect(Object.keys(validateRow(cs, {}))).toEqual(['name']);
  });
});
