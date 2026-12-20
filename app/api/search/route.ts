import { z } from 'zod';
import { filtersSchema } from '@/lib/filters';
import { parseQuery } from '@/lib/parse-query';
import { createRateLimiter } from '@/lib/rate-limit';

const bodySchema = z.object({
  query: z.string().trim().min(1).max(300),
  previous: filtersSchema.nullable(),
});

// 15 searches at once, then one every 3 seconds
const allow = createRateLimiter(15, 1 / 3);

export async function POST(request: Request) {
  // On Vercel this header is set by the platform. Behind another proxy, check that it cannot be faked.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  const limit = allow(ip);
  if (!limit.ok) {
    return Response.json(
      { error: `Too many searches. Try again in ${limit.retryAfter} seconds.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: 'Write a search of up to 300 characters.' }, { status: 400 });
  return Response.json(await parseQuery(body.data.query, { previous: body.data.previous, signal: request.signal }));
}
