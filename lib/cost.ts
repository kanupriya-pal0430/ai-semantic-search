/**
 * Money for one model call. Providers charge per million tokens, and output costs more than input.
 * Prices change, so they are settings and not code. Copy them from your provider's price page.
 * Returns null when no price is set: no number is better than a wrong number.
 */
export function costOf(inputTokens: number, outputTokens: number, env: Record<string, string | undefined> = process.env): number | null {
  const input = Number(env.AI_PRICE_INPUT || NaN);
  const output = Number(env.AI_PRICE_OUTPUT || NaN);
  if (!Number.isFinite(input) || !Number.isFinite(output)) return null;
  return (inputTokens * input + outputTokens * output) / 1_000_000;
}
