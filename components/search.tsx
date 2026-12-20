'use client';

import { useRef, useState } from 'react';
import { applyFilters, NO_FILTERS, type Filters } from '@/lib/filters';
import type { ParsedQuery } from '@/lib/parse-query';

const EXAMPLES = ['shoes under 3000', 'cheapest black bag', 'well rated watches above 2k'];
const REFINEMENTS = ['only red', 'under 1800', 'cheapest first', 'show me jackets'];
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** Turns filters into chips. Each chip knows how to remove itself. */
function toChips(f: Filters) {
  const chips: Array<{ label: string; without: Filters }> = [];
  if (f.category) chips.push({ label: f.category, without: { ...f, category: null } });
  for (const c of f.colors) chips.push({ label: c, without: { ...f, colors: f.colors.filter((x) => x !== c) } });
  if (f.minPrice !== null) chips.push({ label: `from ${inr.format(f.minPrice)}`, without: { ...f, minPrice: null } });
  if (f.maxPrice !== null) chips.push({ label: `up to ${inr.format(f.maxPrice)}`, without: { ...f, maxPrice: null } });
  if (f.minRating !== null) chips.push({ label: `${f.minRating}+ stars`, without: { ...f, minRating: null } });
  if (f.sort !== 'relevance')
    chips.push({ label: `sort: ${f.sort.replace('_', ' ')}`, without: { ...f, sort: 'relevance' } });
  return chips;
}

interface Step {
  label: string;
  filters: Filters;
}

export function Search({ isDemo }: { isDemo: boolean }) {
  const [query, setQuery] = useState('');
  // Every search and every removed chip is one step, so Back always works
  const [history, setHistory] = useState<Step[]>([{ label: '', filters: NO_FILTERS }]);
  const { filters } = history[history.length - 1];
  const started = history.length > 1;
  const push = (label: string, next: Filters) => setHistory((h) => [...h, { label, filters: next }]);
  const [result, setResult] = useState<ParsedQuery | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  async function search(text: string) {
    if (!text.trim()) return;
    // Cancel the previous search, so a slow old answer cannot overwrite a new one
    controllerRef.current?.abort();
    const controller = (controllerRef.current = new AbortController());
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text, previous: started ? filters : null }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data);
      push(text, data.filters);
      setQuery('');
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Search failed.');
    } finally {
      if (controllerRef.current === controller) setLoading(false);
    }
  }

  const products = applyFilters(filters);
  const chips = toChips(filters);

  return (
    <main className="page">
      <header>
        <h1>Search in your own words</h1>
        <p className="muted">Search, then keep talking: "only red", "cheaper". Remove any filter the AI got wrong.</p>
      </header>
      {isDemo && <p className="demo-note">Demo mode: simple keyword rules, not AI. Add an API key in .env.local.</p>}

      <form
        className="composer"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void search(query);
        }}
      >
        <input
          className="field"
          type="search"
          aria-label="Search products"
          placeholder={started ? 'Change this search, or start a new one' : 'shoes under 3000'}
          maxLength={300}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="btn primary" disabled={!query.trim()}>
          Search
        </button>
      </form>
      <div className="suggestions">
        {(started ? REFINEMENTS : EXAMPLES).map((e) => (
          <button key={e} className="btn" onClick={() => search(e)}>
            {e}
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {started && (
        <nav className="steps" aria-label="Search steps">
          <button className="btn" onClick={() => setHistory((h) => h.slice(0, -1))}>Back</button>
          <button className="btn" onClick={() => setHistory((h) => h.slice(0, 1))}>Clear</button>
          <span className="muted">{history.slice(1).map((h) => h.label).join(' → ')}</span>
        </nav>
      )}
      <div className="chips" aria-live="polite">
        <strong>{loading ? 'Reading your search…' : `${products.length} products`}</strong>
        {chips.map((chip) => (
          <button
            key={chip.label}
            className="chip"
            aria-label={`Remove filter ${chip.label}`}
            onClick={() => push(`without ${chip.label}`, chip.without)}
          >
            {chip.label} <span aria-hidden>×</span>
          </button>
        ))}
      </div>

      <ul className="grid" aria-busy={loading}>
        {products.map((p) => (
          <li key={p.id} className="product">
            <div className={`swatch c-${p.color}`} aria-hidden />
            <h2>{p.name}</h2>
            <p className="muted">
              {p.color} {p.category}
            </p>
            <p>
              <strong>{inr.format(p.price)}</strong> <span className="muted">{p.rating} ★</span>
            </p>
          </li>
        ))}
      </ul>
      {!products.length && <p>Nothing matches. Remove a filter to see more.</p>}

      {result && (
        <details className="debug">
          <summary>How the last message was read</summary>
          <p className="muted">
            {{ ai: isDemo ? 'Demo rules, not AI' : 'AI model', cache: 'From cache, no model call', fallback: 'Keyword rules, the model failed' }[result.source]}
            {` · ${result.ms} ms · model calls: ${result.attempts} · ${result.inputTokens} tokens in, ${result.outputTokens} out${result.cost === null ? '' : ` · $${result.cost.toFixed(5)}`}`}
          </p>
          <pre>{JSON.stringify(result.filters, null, 2)}</pre>
        </details>
      )}
    </main>
  );
}
