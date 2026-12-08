// Internet Archive proxy for public-domain feature films.
// Restricted to the "feature_films" collection; individual items can be blocked with ARCHIVE_BLOCKLIST.
import { cached, corsHeaders, errorResponse, json, rateLimited, UpstreamError } from '../_shared/http.ts'

const BLOCKLIST = new Set(
  (Deno.env.get('ARCHIVE_BLOCKLIST') ?? '').split(',').map((s) => s.trim()).filter(Boolean),
)
const ID_RE = /^[A-Za-z0-9._-]{1,120}$/
const SORTS: Record<string, string> = {
  popular: 'downloads desc',
  newest: 'publicdate desc',
  year_desc: 'year desc',
  year_asc: 'year asc',
  title: 'titleSorter asc',
}
const GENRES = new Set([
  'comedy', 'drama', 'horror', 'western', 'film noir', 'science fiction', 'action', 'adventure',
  'romance', 'mystery', 'crime', 'thriller', 'war', 'animation', 'musical', 'documentary', 'silent',
])

interface SearchDoc {
  identifier: string
  title?: string | string[]
  year?: string | number
  description?: string | string[]
  downloads?: number
  subject?: string | string[]
}

interface ArchiveFile {
  name: string
  format?: string
  size?: string
  length?: string
  height?: string
  width?: string
}

const first = (v: unknown): string | undefined =>
  Array.isArray(v) ? (v[0] != null ? String(v[0]) : undefined) : v != null ? String(v) : undefined

const toArray = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v != null ? [String(v)] : [])

function cleanText(input: string | undefined, max = 1200): string {
  if (!input) return ''
  return input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
}

function parseYear(v: unknown): number | null {
  const n = Number.parseInt(String(first(v) ?? '').slice(0, 4), 10)
  return Number.isFinite(n) && n > 1870 && n < 2100 ? n : null
}

function parseLength(v: string | undefined): number | null {
  if (!v) return null
  if (v.includes(':')) {
    const parts = v.split(':').map(Number)
    if (parts.some((p) => !Number.isFinite(p))) return null
    return parts.reduce((acc, p) => acc * 60 + p, 0)
  }
  const n = Number.parseFloat(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

function sanitizeQuery(q: string): string {
  return q.replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
}

async function upstream(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'ReelBox/1.0' } })
  if (!res.ok) throw new UpstreamError(res.status, `Archive error ${res.status}`)
  return await res.json()
}

async function search(params: URLSearchParams) {
  const page = Math.min(Math.max(Number.parseInt(params.get('page') ?? '1', 10) || 1, 1), 100)
  const rows = Math.min(Math.max(Number.parseInt(params.get('rows') ?? '24', 10) || 24, 1), 50)
  const sort = SORTS[params.get('sort') ?? 'popular'] ?? SORTS.popular
  const q = sanitizeQuery(params.get('q') ?? '')
  const genre = (params.get('genre') ?? '').toLowerCase()

  const clauses = ['collection:(feature_films)', 'mediatype:(movies)']
  if (q) clauses.push(`title:(${q})`)
  if (GENRES.has(genre)) clauses.push(`subject:("${genre}")`)

  const url = new URL('https://archive.org/advancedsearch.php')
  url.searchParams.set('q', clauses.join(' AND '))
  for (const f of ['identifier', 'title', 'year', 'description', 'downloads', 'subject']) url.searchParams.append('fl[]', f)
  url.searchParams.append('sort[]', sort)
  url.searchParams.set('rows', String(rows))
  url.searchParams.set('page', String(page))
  url.searchParams.set('output', 'json')

  const data = (await cached(url.toString(), 30 * 60_000, () => upstream(url.toString()))) as {
    response?: { numFound?: number; docs?: SearchDoc[] }
  }
  const docs = (data.response?.docs ?? []).filter((d) => ID_RE.test(d.identifier) && !BLOCKLIST.has(d.identifier))
  const total = data.response?.numFound ?? 0
  return {
    page,
    total_results: total,
    total_pages: Math.min(Math.ceil(total / rows), 100),
    results: docs.map((d) => ({
      id: d.identifier,
      title: cleanText(first(d.title), 200) || d.identifier,
      year: parseYear(d.year),
      overview: cleanText(first(d.description), 300),
      downloads: d.downloads ?? 0,
      genres: toArray(d.subject).slice(0, 5),
      poster_url: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`,
    })),
  }
}

async function item(id: string) {
  const data = (await cached(`meta:${id}`, 6 * 60 * 60_000, () =>
    upstream(`https://archive.org/metadata/${encodeURIComponent(id)}`))) as {
    metadata?: Record<string, unknown>
    files?: ArchiveFile[]
  }
  const meta = data.metadata
  if (!meta) throw new UpstreamError(404, 'Not found')
  const collections = toArray(meta.collection)
  if (!collections.includes('feature_films')) throw new UpstreamError(404, 'Not found')

  const files = data.files ?? []
  const base = `https://archive.org/download/${encodeURIComponent(id)}/`
  const videos = files
    .filter((f) => /\.(mp4|webm|ogv)$/i.test(f.name) && !/\.(ia|thumbs)\./i.test(f.name))
    .map((f) => {
      const height = Number.parseInt(f.height ?? '', 10)
      const ext = f.name.split('.').pop()?.toLowerCase() ?? 'mp4'
      return {
        url: base + f.name.split('/').map(encodeURIComponent).join('/'),
        type: ext === 'webm' ? 'video/webm' : ext === 'ogv' ? 'video/ogg' : 'video/mp4',
        height: Number.isFinite(height) ? height : null,
        size: Number.parseInt(f.size ?? '0', 10) || 0,
        label: Number.isFinite(height) ? `${height}p` : (f.format ?? ext.toUpperCase()),
        duration: parseLength(f.length),
      }
    })
    // MP4 first (widest support), then higher resolution, then larger file.
    .sort((a, b) =>
      Number(b.type === 'video/mp4') - Number(a.type === 'video/mp4') ||
      (b.height ?? 0) - (a.height ?? 0) || b.size - a.size)

  const seen = new Set<string>()
  const sources = videos.filter((v) => {
    const key = `${v.type}:${v.label}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 4)

  const subtitles = files
    .filter((f) => /\.vtt$/i.test(f.name))
    .slice(0, 6)
    .map((f) => ({ url: base + f.name.split('/').map(encodeURIComponent).join('/'), label: f.name.replace(/\.vtt$/i, '').split(/[._]/).pop() ?? 'Subtitles' }))

  return {
    id,
    title: cleanText(first(meta.title), 200) || id,
    year: parseYear(meta.year ?? meta.date),
    overview: cleanText(first(meta.description), 3000),
    genres: toArray(meta.subject).slice(0, 8),
    runtime_seconds: parseLength(first(meta.runtime)) ?? sources[0]?.duration ?? null,
    license_url: first(meta.licenseurl) ?? null,
    poster_url: `https://archive.org/services/img/${encodeURIComponent(id)}`,
    source_page: `https://archive.org/details/${encodeURIComponent(id)}`,
    sources: sources.map(({ url, type, label, height }) => ({ url, type, label, height })),
    subtitles,
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'GET') return errorResponse(req, 405, 'Method not allowed')
  if (rateLimited(req, 120)) return errorResponse(req, 429, 'Too many requests, slow down')

  const params = new URL(req.url).searchParams
  const action = params.get('action') ?? 'search'
  try {
    if (action === 'search') return json(req, await search(params), 200, 1800)
    if (action === 'item') {
      const id = params.get('id') ?? ''
      if (!ID_RE.test(id) || BLOCKLIST.has(id)) return errorResponse(req, 404, 'Not found')
      const data = await item(id)
      if (!data.sources.length) return errorResponse(req, 404, 'No playable video for this title')
      return json(req, data, 200, 21600)
    }
    return errorResponse(req, 400, 'Unknown action')
  } catch (err) {
    if (err instanceof UpstreamError) return errorResponse(req, err.status === 404 ? 404 : 502, err.message)
    console.error('archive proxy failure', err)
    return errorResponse(req, 502, 'Upstream unavailable')
  }
})
