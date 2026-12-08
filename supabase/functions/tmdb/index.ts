// TMDB proxy: keeps the TMDB token server-side, restricts to read-only allowlisted endpoints,
// and adds caching + rate limiting.
import { cached, corsHeaders, errorResponse, json, rateLimited, UpstreamError } from '../_shared/http.ts'

const TMDB_BASE = 'https://api.themoviedb.org/3'
const TOKEN = Deno.env.get('TMDB_READ_TOKEN')

const ALLOWED_PATHS: RegExp[] = [
  /^\/trending\/(all|movie|tv|person)\/(day|week)$/,
  /^\/movie\/(popular|top_rated|now_playing|upcoming)$/,
  /^\/tv\/(popular|top_rated|on_the_air|airing_today)$/,
  /^\/(movie|tv)\/\d{1,9}$/,
  /^\/tv\/\d{1,9}\/season\/\d{1,3}$/,
  /^\/person\/\d{1,9}$/,
  /^\/search\/(multi|movie|tv|person)$/,
  /^\/discover\/(movie|tv)$/,
  /^\/genre\/(movie|tv)\/list$/,
  /^\/watch\/providers\/(movie|tv)$/,
]

const ALLOWED_PARAMS = new Set([
  'page', 'query', 'language', 'region', 'include_adult', 'year', 'first_air_date_year',
  'primary_release_year', 'sort_by', 'with_genres', 'without_genres', 'with_original_language',
  'vote_count.gte', 'vote_average.gte', 'with_runtime.gte', 'with_runtime.lte',
  'primary_release_date.gte', 'primary_release_date.lte', 'first_air_date.gte', 'first_air_date.lte',
  'append_to_response', 'watch_region', 'with_watch_providers', 'with_watch_monetization_types',
])

const APPEND_ALLOWED = new Set([
  'videos', 'credits', 'aggregate_credits', 'similar', 'recommendations', 'watch/providers',
  'images', 'external_ids', 'release_dates', 'content_ratings', 'combined_credits', 'keywords',
])

function ttlFor(path: string): number {
  if (path.startsWith('/search')) return 5 * 60_000
  if (path.startsWith('/genre') || path.startsWith('/watch/providers')) return 24 * 60 * 60_000
  if (path.startsWith('/trending') || path.includes('now_playing') || path.includes('airing')) return 15 * 60_000
  return 60 * 60_000
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'GET') return errorResponse(req, 405, 'Method not allowed')
  if (!TOKEN) return errorResponse(req, 500, 'TMDB_READ_TOKEN is not configured')
  if (rateLimited(req, 240)) return errorResponse(req, 429, 'Too many requests, slow down')

  const url = new URL(req.url)
  const path = url.searchParams.get('path') ?? ''
  if (!ALLOWED_PATHS.some((re) => re.test(path))) return errorResponse(req, 400, 'Endpoint not allowed')

  const upstream = new URL(TMDB_BASE + path)
  const params = [...url.searchParams.entries()].filter(([k]) => k !== 'path').sort(([a], [b]) => a.localeCompare(b))
  for (const [key, raw] of params) {
    if (!ALLOWED_PARAMS.has(key)) continue
    const value = raw.slice(0, 200)
    if (key === 'append_to_response') {
      const parts = value.split(',').filter((p) => APPEND_ALLOWED.has(p))
      if (parts.length) upstream.searchParams.set(key, parts.join(','))
      continue
    }
    if (key === 'page') {
      const page = Number.parseInt(value, 10)
      if (Number.isFinite(page)) upstream.searchParams.set('page', String(Math.min(Math.max(page, 1), 500)))
      continue
    }
    if (key === 'include_adult') {
      upstream.searchParams.set(key, 'false')
      continue
    }
    upstream.searchParams.set(key, value)
  }
  // Adult content is always excluded regardless of the client.
  if (path.startsWith('/search') || path.startsWith('/discover')) upstream.searchParams.set('include_adult', 'false')

  try {
    const ttl = ttlFor(path)
    const data = await cached(upstream.toString(), ttl, async () => {
      const res = await fetch(upstream, {
        headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' },
      })
      if (!res.ok) throw new UpstreamError(res.status, res.status === 404 ? 'Not found' : `TMDB error ${res.status}`)
      return await res.json()
    })
    return json(req, data, 200, Math.floor(ttl / 1000))
  } catch (err) {
    if (err instanceof UpstreamError) return errorResponse(req, err.status === 404 ? 404 : 502, err.message)
    console.error('tmdb proxy failure', err)
    return errorResponse(req, 502, 'Upstream unavailable')
  }
})
