// Shared helpers for ReelBox Edge Functions (Deno runtime).

const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  const allow = allowedOrigins.includes('*')
    ? '*'
    : allowedOrigins.includes(origin)
      ? origin
      : allowedOrigins[0] ?? ''
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    Vary: 'Origin',
  }
}

export function json(req: Request, body: unknown, status = 200, cacheSeconds = 0): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheSeconds > 0
        ? `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 6}`
        : 'no-store',
    },
  })
}

export function errorResponse(req: Request, status: number, message: string): Response {
  return json(req, { error: message }, status)
}

// Best-effort, per-instance sliding-window rate limit keyed by client IP.
const hits = new Map<string, number[]>()
export function rateLimited(req: Request, limit = 120, windowMs = 60_000): boolean {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 10_000) hits.clear()
  return recent.length > limit
}

// Tiny in-memory TTL cache to spare upstream APIs on warm instances.
const cache = new Map<string, { expires: number; value: unknown }>()
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return hit.value as T
  const value = await load()
  if (cache.size > 2_000) cache.clear()
  cache.set(key, { expires: Date.now() + ttlMs, value })
  return value
}

export class UpstreamError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}
