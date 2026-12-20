import { expect, test } from 'vitest';
import { applyFilters, filtersSchema, NO_FILTERS } from '@/lib/filters';
import { parseWithKeywords } from '@/lib/keyword-parser';
import { parseQuery } from '@/lib/parse-query';

test('filters and sorts', () => {
  const found = applyFilters({ ...NO_FILTERS, category: 'shoes', maxPrice: 2000, sort: 'price_asc' });
  expect(found.map((p) => p.name)).toEqual(['Street Slip-on', 'Festive Mojari', 'Trail Runner']);
});

test.each([
  ['red shoes under 2000', { category: 'shoes', colors: ['red'], maxPrice: 2000 }],
  ['watches above 2k', { category: 'watches', minPrice: 2000 }],
  ['cheapest black bag', { category: 'bags', colors: ['black'], sort: 'price_asc' }],
  ['shirts under ₹1,300', { category: 'shirts', maxPrice: 1300 }],
])('keyword parser: %s', (query, expected) => {
  expect(parseWithKeywords(query)).toMatchObject(expected);
});

test('the schema rejects values the store does not have', () => {
  expect(filtersSchema.safeParse({ ...NO_FILTERS, category: 'laptops' }).success).toBe(false);
});

test('demo mode runs through the real AI SDK code', async () => {
  const result = await parseQuery('red shoes under 2000');
  expect(result).toMatchObject({ source: 'ai', filters: { colors: ['red'] } });
});

test('a follow-up keeps the old filters, a new category does not', () => {
  const previous = parseWithKeywords('red shoes under 2000');
  expect(parseWithKeywords('only black', previous)).toMatchObject({ category: 'shoes', colors: ['black'], maxPrice: 2000 });
  expect(parseWithKeywords('show me bags', previous)).toEqual({ ...NO_FILTERS, category: 'bags' });
});
