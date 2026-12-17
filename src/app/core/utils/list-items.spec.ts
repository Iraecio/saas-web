import { describe, expect, it } from 'vitest';
import { listItems } from './list-items';

describe('listItems', () => {
  it('aceita array, página com items ou data e resposta vazia', () => {
    expect(listItems([1, 2])).toEqual([1, 2]);
    expect(listItems<number>({ items: [3] })).toEqual([3]);
    expect(listItems<number>({ data: [4] })).toEqual([4]);
    expect(listItems<number>(null)).toEqual([]);
  });
});
