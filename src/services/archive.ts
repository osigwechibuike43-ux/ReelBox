import type { ArchiveFilm, ArchiveItem, Paged } from '@/types/tmdb'
import { callFunction } from './http'

export const ARCHIVE_GENRES = [
  'Comedy', 'Drama', 'Horror', 'Western', 'Film Noir', 'Science Fiction', 'Action', 'Adventure',
  'Romance', 'Mystery', 'Crime', 'Thriller', 'War', 'Animation', 'Musical', 'Documentary', 'Silent',
] as const

export const ARCHIVE_SORTS = [
  { value: 'popular', label: 'Most watched' },
  { value: 'year_desc', label: 'Newest first' },
  { value: 'year_asc', label: 'Oldest first' },
  { value: 'title', label: 'A–Z' },
] as const

export interface ArchiveFilters { q?: string; genre?: string; sort?: string }

export const searchArchive = (filters: ArchiveFilters, page = 1, signal?: AbortSignal) =>
  callFunction<Paged<ArchiveFilm>>('archive', { action: 'search', page, rows: 24, q: filters.q, genre: filters.genre?.toLowerCase(), sort: filters.sort }, signal)

export const getArchiveItem = (id: string, signal?: AbortSignal) =>
  callFunction<ArchiveItem>('archive', { action: 'item', id }, signal)
