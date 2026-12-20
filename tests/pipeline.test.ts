import { MockLanguageModelV4 } from 'ai/test';
import { expect, test } from 'vitest';
import { Cache } from '@/lib/cache';
import { NO_FILTERS } from '@/lib/filters';
import { parseQuery } from '@/lib/parse-query';
import { createRateLimiter } from '@/lib/rate-limit';

/** A model that returns the given texts, one per call. */
function model(...texts: string[]) {
  let i = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'text', text: texts[i++] }],
      finishReason: { unified: 'stop', raw: undefined },
      usage: { inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 5, text: 5, reasoning: 0 } },
      warnings: [],
    }),
  });
}
const good = JSON.stringify({ ...NO_FILTERS, category: 'bags' });
const badRange = JSON.stringify({ ...NO_FILTERS, minPrice: 500, maxPrice: 100 });

test('a wrong answer gets one repair, with the reason in the prompt', async () => {
  const m = model(badRange, good);
  const result = await parseQuery('repair test', { model: m });
  expect(result).toMatchObject({ source: 'ai', attempts: 2, inputTokens: 20, filters: { category: 'bags' } });
  expect(JSON.stringify(m.doGenerateCalls[1].prompt)).toContain('higher than maxPrice');
});

test('two wrong answers fall back to rules', async () => {
  const result = await parseQuery('red shoes', { model: model('not json', badRange) });
  expect(result).toMatchObject({ source: 'fallback', attempts: 2, filters: { category: 'shoes', colors: ['red'] } });
});

test('the same search again costs nothing, but another context is another key', async () => {
  const m = model(good, good);
  await parseQuery('cache  TEST', { model: m });
  expect(await parseQuery('cache test', { model: m })).toMatchObject({ source: 'cache', attempts: 0 });
  await parseQuery('cache test', { model: m, previous: { ...NO_FILTERS, category: 'shoes' } });
  expect(m.doGenerateCalls).toHaveLength(2);
});

test('cache removes the oldest unused entry, and expired ones', () => {
  let now = 0;
  const cache = new Cache<number>(2, 100, () => now);
  cache.set('a', 1);
  cache.set('b', 2);
  cache.get('a');
  cache.set('c', 3);
  expect([cache.get('a'), cache.get('b'), cache.get('c')]).toEqual([1, undefined, 3]);
  now = 100;
  expect(cache.get('a')).toBeUndefined();
});

test('rate limit allows a burst, then refills', () => {
  let now = 0;
  const allow = createRateLimiter(2, 1, () => now);
  expect([allow('x').ok, allow('x').ok, allow('x').ok, allow('y').ok]).toEqual([true, true, false, true]);
  now = 1000;
  expect(allow('x').ok).toBe(true);
});
