import type { Filters } from './filters';

/**
 * Prompts are code: they have versions, and evals decide which one is better.
 * The version is part of the cache key, so a new prompt never returns old answers.
 */
export const PROMPTS = {
  v1: 'Turn the shopping search into filters. Prices are in INR.',
  v2: `You turn a shopping search into filters for an Indian online store.

Rules
- Prices are in INR. "2k" means 2000.
- The search may be in English, Hindi or Hinglish.
- Set a filter only if the user asked for it. Otherwise use null, or an empty list.
- If there are current filters, decide: does the message change that search, or start a new one?
  To change it, return the current filters with the change. A different product type starts a new search.

Examples
"laal joote 2000 ke andar" -> category shoes, colors red, maxPrice 2000
current {category: shoes, maxPrice: 2000}, message "only black" -> category shoes, colors black, maxPrice 2000
current {category: shoes, colors: red}, message "show me bags" -> category bags, nothing else`,
} as const;

export type PromptVersion = keyof typeof PROMPTS;
export const CURRENT_PROMPT: PromptVersion = 'v2';

export function buildPrompt(message: string, previous: Filters | null, problem?: string): string {
  return [
    previous && `Current filters: ${JSON.stringify(previous)}`,
    `Message: ${JSON.stringify(message)}`,
    problem && `Your last answer was rejected: ${problem} Return a corrected answer.`,
  ]
    .filter(Boolean)
    .join('\n');
}
