# AI Product Search

Conversational product search. "shoes under 3000", then "only red", then "cheapest first". The model turns each message into filters, and normal code runs the search.

![Screenshot](docs/screenshot.png)

**Stack:** Next.js, React, TypeScript, Vercel AI SDK, Zod, Vitest

## Features

- Follow-up messages change the current filters. A new product type starts again
- Four layers: cache, model, one repair attempt with the error in the prompt, keyword rules
- Versioned prompts, compared by an eval with field-level scores
- Token bucket rate limit
- Filters are chips that the user can remove, with step-by-step Back

## How it works

```
message + current filters
   └─> cache ─miss─> model + Zod schema ─invalid─> repair once ─fails─> keyword rules
                          └──────────── valid filters ────────────────────┴─> applyFilters()
```

| File | What it does |
| --- | --- |
| `lib/parse-query.ts` | The four layers |
| `lib/prompts.ts` | Prompt versions |
| `lib/filters.ts` | Schema, meaning checks, search logic |
| `lib/cache.ts` | LRU cache with expiry |
| `lib/rate-limit.ts` | Token bucket |
| `evals/run.ts` | Compares prompts |

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without an API key the app runs in demo mode, with a rule-based stand-in for the model.

For real AI answers, copy `.env.example` to `.env.local` and add an OpenAI or Anthropic key.

```bash
npm test
npm run build
```

## Evals

```bash
npm run eval
```

Runs 15 searches, some in Hinglish and some with context, against every prompt version. Without a key it scores the keyword rules only.

## Limits

- Cache and rate limit are in memory, per server process
- 22 sample products in a file
