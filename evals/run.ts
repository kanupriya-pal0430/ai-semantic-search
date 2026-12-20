/**
 * npm run eval            compares all prompt versions
 * A case passes only if EVERY field is right, including fields that must stay empty.
 * The field list shows WHERE a prompt is weak, which a single score hides.
 */
import { isDeepStrictEqual } from 'node:util';
import { filtersSchema, NO_FILTERS, type Filters } from '../lib/filters';
import { isDemo } from '../lib/model';
import { parseQuery } from '../lib/parse-query';
import { PROMPTS, type PromptVersion } from '../lib/prompts';
import cases from './cases.json';

const full = (part: object): Filters => filtersSchema.parse({ ...NO_FILTERS, ...part });
const normal = (f: Filters) => ({ ...f, colors: [...f.colors].sort() });

console.log(isDemo ? 'DEMO mode: this scores the keyword rules, not an AI model.\n' : 'Real model\n');
for (const version of Object.keys(PROMPTS) as PromptVersion[]) {
  let passed = 0, ms = 0, tokens = 0;
  const wrongFields: Record<string, number> = {};
  const failed: string[] = [];
  for (const c of cases) {
    const result = await parseQuery(c.query, {
      version, useCache: false, previous: 'previous' in c && c.previous ? full(c.previous) : null,
    });
    const got = normal(result.filters);
    const want = normal(full(c.expect));
    const wrong = (Object.keys(want) as Array<keyof Filters>).filter((k) => !isDeepStrictEqual(got[k], want[k]));
    for (const k of wrong) wrongFields[k] = (wrongFields[k] ?? 0) + 1;
    if (wrong.length) failed.push(`  ${c.query}: ${wrong.map((k) => `${k} is ${JSON.stringify(got[k])}`).join(', ')}`);
    else passed++;
    ms += result.ms;
    tokens += result.inputTokens + result.outputTokens;
  }
  console.log(`prompt ${version}: ${passed}/${cases.length} passed, ${Math.round(ms / cases.length)} ms and ${Math.round(tokens / cases.length)} tokens per search`);
  if (failed.length) console.log(`${failed.join('\n')}\n  wrong fields: ${JSON.stringify(wrongFields)}\n`);
  if (isDemo) break; // the rules ignore the prompt, so one run is enough
}
