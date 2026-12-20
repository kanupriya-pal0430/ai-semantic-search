import { z } from 'zod';
import { CATEGORIES, COLORS, PRODUCTS, type Product } from './products';

/**
 * This schema is the contract between the AI and our code.
 * - The AI SDK sends it to the model, so every describe() is part of the prompt.
 * - Zod checks the answer, so bad output never reaches the UI.
 * null means "the user did not say", which stops the model from inventing a value.
 */
export const filtersSchema = z.object({
  category: z.enum(CATEGORIES).nullable().describe('Product type. null if not mentioned.'),
  colors: z.array(z.enum(COLORS)).describe('Colors the user wants. Empty if not mentioned.'),
  minPrice: z.number().nullable().describe('Lowest price in INR. "above 2k" is 2000.'),
  maxPrice: z.number().nullable().describe('Highest price in INR. "under 2000" is 2000.'),
  minRating: z.number().nullable().describe('Lowest rating, 0 to 5. "well rated" is 4.5.'),
  sort: z.enum(['relevance', 'price_asc', 'price_desc', 'rating']).describe('"cheapest" is price_asc.'),
});

/** JSON Schema cannot say "min must be below max", so we check the meaning ourselves. */
export function findProblem(f: Filters): string | null {
  if (f.minPrice !== null && f.maxPrice !== null && f.minPrice > f.maxPrice)
    return `minPrice (${f.minPrice}) is higher than maxPrice (${f.maxPrice}).`;
  if (f.minRating !== null && (f.minRating < 0 || f.minRating > 5)) return 'minRating must be from 0 to 5.';
  if ((f.minPrice ?? 0) < 0 || (f.maxPrice ?? 0) < 0) return 'Prices cannot be negative.';
  return null;
}

export type Filters = z.infer<typeof filtersSchema>;

export const NO_FILTERS: Filters = {
  category: null, colors: [], minPrice: null, maxPrice: null, minRating: null, sort: 'relevance',
};

/** Normal code does the search. The AI only translates the sentence into filters. */
export function applyFilters(f: Filters, products: Product[] = PRODUCTS): Product[] {
  const found = products.filter(
    (p) =>
      (!f.category || p.category === f.category) &&
      (!f.colors.length || f.colors.includes(p.color)) &&
      (f.minPrice === null || p.price >= f.minPrice) &&
      (f.maxPrice === null || p.price <= f.maxPrice) &&
      (f.minRating === null || p.rating >= f.minRating),
  );
  if (f.sort === 'price_asc') return found.sort((a, b) => a.price - b.price);
  if (f.sort === 'price_desc') return found.sort((a, b) => b.price - a.price);
  if (f.sort === 'rating') return found.sort((a, b) => b.rating - a.rating);
  return found;
}
