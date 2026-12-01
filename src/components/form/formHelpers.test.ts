import { describe, expect, it } from 'vitest';
import { makeId, removeById, updateById } from './formHelpers';

describe('formHelpers', () => {
  it('generates unique prefixed identifiers', () => {
    const a = makeId('tr');
    const b = makeId('tr');
    expect(a.startsWith('tr-')).toBe(true);
    expect(a).not.toBe(b);
  });

  it('updates only the targeted item by id without mutating input array', () => {
    const items = [
      { id: '1', name: 'A320' },
      { id: '2', name: 'B737' },
    ];
    const next = updateById(items, '2', { name: 'B737 MAX' });

    expect(next).toEqual([
      { id: '1', name: 'A320' },
      { id: '2', name: 'B737 MAX' },
    ]);
    expect(items[1].name).toBe('B737');
  });

  it('removes only the targeted item by id', () => {
    const items = [
      { id: '1', name: 'A320' },
      { id: '2', name: 'B737' },
    ];
    expect(removeById(items, '1')).toEqual([{ id: '2', name: 'B737' }]);
  });
});
