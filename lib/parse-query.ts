import { generateText, NoObjectGeneratedError, Output, type LanguageModel } from 'ai';
import { Cache } from './cache';
import { costOf } from './cost';
import { createDemoModel, lastUserText } from './demo-model';
import { filtersSchema, findProblem, type Filters } from './filters';
import { parseWithKeywords } from './keyword-parser';
import { getModel } from './model';
import { buildPrompt, CURRENT_PROMPT, PROMPTS, type PromptVersion } from './prompts';

const demoModel = createDemoModel((prompt) => {
  const text = lastUserText(prompt);
  const previous = text.match(/^Current filters: (.*)$/m)?.[1];
  const message = JSON.parse(text.match(/^Message: (.*)$/m)![1]);
  return { text: JSON.stringify(parseWithKeywords(message, previous ? JSON.parse(previous) : null)) };
});

export interface ParsedQuery {
  filters: Filters;
  source: 'ai' | 'cache' | 'fallback';
  attempts: number;
  ms: number;
  inputTokens: number;
  outputTokens: number;
  /** USD, or null when no price is set. */
  cost: number | null;
}

interface Options {
  previous?: Filters | null;
  signal?: AbortSignal;
  version?: PromptVersion;
  model?: LanguageModel;
  useCache?: boolean;
}

const cache = new Cache<Filters>(500, 60 * 60_000);
const MAX_ATTEMPTS = 2;

/** Layers, cheapest first: cache, model, one repair attempt, keyword rules. */
export async function parseQuery(query: string, options: Options = {}): Promise<ParsedQuery> {
  const { previous = null, signal, version = CURRENT_PROMPT, model = getModel(demoModel), useCache = true } = options;
  const start = performance.now();
  const total = { attempts: 0, inputTokens: 0, outputTokens: 0 };
  const finish = (filters: Filters, source: ParsedQuery['source']): ParsedQuery => ({
    filters, source, ...total, cost: costOf(total.inputTokens, total.outputTokens), ms: Math.round(performance.now() - start),
  });

  const key = JSON.stringify([version, previous, query.toLowerCase().replace(/\s+/g, ' ').trim()]);
  const cached = useCache ? cache.get(key) : undefined;
  if (cached) return finish(cached, 'cache');

  const timeout = AbortSignal.timeout(12_000);
  let problem: string | undefined;

  while (total.attempts < MAX_ATTEMPTS) {
    total.attempts++;
    try {
      const { output, usage } = await generateText({
        model,
        instructions: PROMPTS[version],
        prompt: buildPrompt(query, previous, problem),
        output: Output.object({ schema: filtersSchema }),
        abortSignal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      total.inputTokens += usage.inputTokens ?? 0;
      total.outputTokens += usage.outputTokens ?? 0;

      problem = findProblem(output) ?? undefined;
      if (!problem) {
        if (useCache) cache.set(key, output);
        return finish(output, 'ai');
      }
    } catch (error) {
      if (signal?.aborted) throw error;
      // Wrong shape: tell the model what was wrong and let it try once more. Anything else: use the fallback.
      if (!NoObjectGeneratedError.isInstance(error)) {
        console.error('AI search failed', error);
        break;
      }
      total.inputTokens += error.usage?.inputTokens ?? 0;
      total.outputTokens += error.usage?.outputTokens ?? 0;
      problem = 'The answer did not match the schema.';
    }
  }
  return finish(parseWithKeywords(query, previous), 'fallback');
}
