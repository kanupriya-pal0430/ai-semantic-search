import { expect, test } from 'vitest';
import { costOf } from '@/lib/cost';

test('cost uses separate prices for input and output', () => {
  const env = { AI_PRICE_INPUT: '1', AI_PRICE_OUTPUT: '5' };
  expect(costOf(1_000_000, 0, env)).toBe(1);
  expect(costOf(2000, 1000, env)).toBeCloseTo(0.007);
});
test('no price set means no number, not zero', () => {
  expect(costOf(1000, 1000, {})).toBeNull();
  expect(costOf(1000, 1000, { AI_PRICE_INPUT: '1', AI_PRICE_OUTPUT: '' })).toBeNull();
});
