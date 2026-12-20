import { NO_FILTERS, type Filters } from './filters';
import { CATEGORIES, COLORS } from './products';

/** Simple rules, no AI. Used by demo mode, and as the fallback when the AI call fails. */
export function parseWithKeywords(query: string, previous: Filters | null = null): Filters {
  const q = query.toLowerCase().replaceAll(',', '');
  const price = (words: string) => {
    const m = q.match(new RegExp(`(?:${words})\\s*(?:rs\\.?|₹|inr)?\\s*(\\d+(?:\\.\\d+)?)\\s*(k\\b)?`));
    return m ? Number(m[1]) * (m[2] ? 1000 : 1) : null;
  };
  const found: Filters = {
    ...NO_FILTERS,
    category: CATEGORIES.find((c) => new RegExp(`\\b${c.replace(/(?<=ch)es$|s$/, '')}`).test(q)) ?? null,
    colors: COLORS.filter((c) => new RegExp(`\\b${c}\\b`).test(q)),
    maxPrice: price('under|below|less than|max|upto|up to'),
    minPrice: price('above|over|more than|min'),
    minRating: /well.rated|top.rated|best/.test(q) ? 4.5 : null,
    sort: /cheap|lowest price/.test(q) ? 'price_asc' : /expensive|premium/.test(q) ? 'price_desc' : 'relevance',
  };
  // "only blue ones", "cheaper", "under 1500" continue the last search. A new category starts again.
  const isNewSearch = !previous || (found.category !== null && found.category !== previous.category);
  if (isNewSearch) return found;
  return {
    category: previous.category,
    colors: found.colors.length ? found.colors : previous.colors,
    minPrice: found.minPrice ?? previous.minPrice,
    maxPrice: found.maxPrice ?? previous.maxPrice,
    minRating: found.minRating ?? previous.minRating,
    sort: found.sort === 'relevance' ? previous.sort : found.sort,
  };
}
