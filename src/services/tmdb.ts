import type {
  Genre, MediaItem, MediaType, MovieDetail, Paged, PersonDetail, PersonItem, RawListItem, SeasonDetail, TvDetail,
} from '@/types/tmdb'
import { callFunction } from './http'

const tmdb = <T>(path: string, params: Record<string, string | number | undefined> = {}, signal?: AbortSignal) =>
  callFunction<T>('tmdb', { path, language: 'en-US', ...params }, signal)

export function normalize(item: RawListItem, fallbackType?: MediaType): MediaItem | null {
  const type = item.media_type ?? fallbackType
  if (type !== 'movie' && type !== 'tv') return null
  return {
    id: item.id,
    media_type: type,
    title: item.title ?? item.name ?? item.original_title ?? item.original_name ?? 'Untitled',
    overview: item.overview ?? '',
    poster_path: item.poster_path ?? null,
    backdrop_path: item.backdrop_path ?? null,
    date: item.release_date ?? item.first_air_date ?? '',
    vote_average: item.vote_average ?? 0,
    vote_count: item.vote_count ?? 0,
    genre_ids: item.genre_ids ?? [],
  }
}

export const normalizeList = (items: RawListItem[] | undefined, type?: MediaType) =>
  (items ?? []).map((i) => normalize(i, type)).filter((i): i is MediaItem => i !== null)

const toPaged = (data: Paged<RawListItem>, type?: MediaType): Paged<MediaItem> => ({ ...data, results: normalizeList(data.results, type) })

export type ListKey =
  | 'trending' | 'trending_movie' | 'trending_tv'
  | 'movie_popular' | 'movie_top_rated' | 'movie_now_playing' | 'movie_upcoming'
  | 'tv_popular' | 'tv_top_rated' | 'tv_on_the_air' | 'tv_airing_today'

const LIST_PATHS: Record<ListKey, { path: string; type?: MediaType }> = {
  trending: { path: '/trending/all/week' },
  trending_movie: { path: '/trending/movie/week', type: 'movie' },
  trending_tv: { path: '/trending/tv/week', type: 'tv' },
  movie_popular: { path: '/movie/popular', type: 'movie' },
  movie_top_rated: { path: '/movie/top_rated', type: 'movie' },
  movie_now_playing: { path: '/movie/now_playing', type: 'movie' },
  movie_upcoming: { path: '/movie/upcoming', type: 'movie' },
  tv_popular: { path: '/tv/popular', type: 'tv' },
  tv_top_rated: { path: '/tv/top_rated', type: 'tv' },
  tv_on_the_air: { path: '/tv/on_the_air', type: 'tv' },
  tv_airing_today: { path: '/tv/airing_today', type: 'tv' },
}

export async function getList(key: ListKey, page = 1, signal?: AbortSignal) {
  const { path, type } = LIST_PATHS[key]
  return toPaged(await tmdb<Paged<RawListItem>>(path, { page }, signal), type)
}

export interface DiscoverFilters {
  genre?: string
  year?: string
  sort?: string
  minRating?: string
  language?: string
}

export const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most popular' },
  { value: 'vote_average.desc', label: 'Highest rated' },
  { value: 'primary_release_date.desc', label: 'Newest' },
  { value: 'primary_release_date.asc', label: 'Oldest' },
  { value: 'revenue.desc', label: 'Box office' },
] as const

export async function discover(type: MediaType, filters: DiscoverFilters, page = 1, signal?: AbortSignal) {
  let sort = filters.sort || 'popularity.desc'
  if (type === 'tv') sort = sort.replace('primary_release_date', 'first_air_date').replace('revenue.desc', 'popularity.desc')
  const params: Record<string, string | number | undefined> = {
    page,
    sort_by: sort,
    with_genres: filters.genre,
    with_original_language: filters.language,
    'vote_average.gte': filters.minRating,
    // Avoid obscure titles dominating "highest rated".
    'vote_count.gte': sort.startsWith('vote_average') ? 200 : 10,
  }
  if (filters.year) params[type === 'movie' ? 'primary_release_year' : 'first_air_date_year'] = filters.year
  return toPaged(await tmdb<Paged<RawListItem>>(`/discover/${type}`, params, signal), type)
}

export async function getGenres(type: MediaType) {
  const data = await tmdb<{ genres: Genre[] }>(`/genre/${type}/list`)
  return data.genres
}

export interface SearchResults {
  page: number
  total_pages: number
  total_results: number
  media: MediaItem[]
  people: PersonItem[]
}

export async function searchMulti(query: string, page = 1, signal?: AbortSignal): Promise<SearchResults> {
  const data = await tmdb<Paged<RawListItem>>('/search/multi', { query, page }, signal)
  const people: PersonItem[] = data.results
    .filter((r) => r.media_type === 'person')
    .map((p) => ({
      id: p.id,
      name: p.name ?? 'Unknown',
      profile_path: p.profile_path ?? null,
      known_for_department: p.known_for_department,
      known_for: (p.known_for ?? []).map((k) => k.title ?? k.name ?? '').filter(Boolean).slice(0, 3),
    }))
  return { page: data.page, total_pages: data.total_pages, total_results: data.total_results, media: normalizeList(data.results), people }
}

const DETAIL_APPEND = {
  movie: 'videos,credits,similar,recommendations,watch/providers,external_ids,release_dates',
  tv: 'videos,aggregate_credits,similar,recommendations,watch/providers,external_ids,content_ratings',
}

export const getMovie = (id: number, signal?: AbortSignal) =>
  tmdb<MovieDetail>(`/movie/${id}`, { append_to_response: DETAIL_APPEND.movie }, signal)
export const getTv = (id: number, signal?: AbortSignal) =>
  tmdb<TvDetail>(`/tv/${id}`, { append_to_response: DETAIL_APPEND.tv }, signal)
export const getSeason = (id: number, season: number, signal?: AbortSignal) =>
  tmdb<SeasonDetail>(`/tv/${id}/season/${season}`, {}, signal)
export const getPerson = (id: number, signal?: AbortSignal) =>
  tmdb<PersonDetail>(`/person/${id}`, { append_to_response: 'combined_credits' }, signal)

/** Choose the best YouTube trailer: official trailer > trailer > teaser > any. */
export function pickTrailer(videos?: { results: { key: string; site: string; type: string; official: boolean; iso_639_1?: string }[] }) {
  const yt = (videos?.results ?? []).filter((v) => v.site === 'YouTube' && /^[A-Za-z0-9_-]{6,20}$/.test(v.key))
  const score = (v: (typeof yt)[number]) =>
    (v.type === 'Trailer' ? 4 : v.type === 'Teaser' ? 2 : 0) + (v.official ? 2 : 0) + (v.iso_639_1 === 'en' ? 1 : 0)
  return [...yt].sort((a, b) => score(b) - score(a))[0] ?? null
}

export const getDetail = (type: MediaType, id: number, signal?: AbortSignal): Promise<MovieDetail | TvDetail> =>
  type === 'movie' ? getMovie(id, signal) : getTv(id, signal)

/** Titles that are free (or free with ads) on licensed services in a region, e.g. Tubi, Pluto TV, YouTube Free. */
export async function getFreeToStream(type: MediaType, region: string, page = 1, signal?: AbortSignal) {
  const data = await tmdb<Paged<RawListItem>>(`/discover/${type}`, {
    page, watch_region: region, with_watch_monetization_types: 'free|ads', sort_by: 'popularity.desc', 'vote_count.gte': 50,
  }, signal)
  return toPaged(data, type)
}
