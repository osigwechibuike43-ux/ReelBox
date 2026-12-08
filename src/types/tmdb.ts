export type MediaType = 'movie' | 'tv'

export interface Paged<T> {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}

export interface Genre { id: number; name: string }

/** Normalized list item used across cards and rows (movie or TV). */
export interface MediaItem {
  id: number
  media_type: MediaType
  title: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
}

export interface RawListItem {
  id: number
  media_type?: 'movie' | 'tv' | 'person'
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  profile_path?: string | null
  release_date?: string
  first_air_date?: string
  vote_average?: number
  vote_count?: number
  genre_ids?: number[]
  known_for_department?: string
  known_for?: RawListItem[]
}

export interface PersonItem {
  id: number
  name: string
  profile_path: string | null
  known_for_department?: string
  known_for: string[]
}

export interface Video { key: string; site: string; type: string; name: string; official: boolean; iso_639_1?: string }
export interface CastMember { id: number; name: string; character?: string; profile_path: string | null; order?: number; roles?: { character: string }[] }
export interface CrewMember { id: number; name: string; job: string; department: string; profile_path: string | null }
export interface Provider { provider_id: number; provider_name: string; logo_path: string | null; display_priority: number }
export interface RegionProviders { link?: string; flatrate?: Provider[]; rent?: Provider[]; buy?: Provider[]; free?: Provider[]; ads?: Provider[] }

interface DetailCommon {
  id: number
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  vote_count: number
  genres: Genre[]
  tagline?: string
  status?: string
  original_language?: string
  homepage?: string | null
  videos?: { results: Video[] }
  similar?: Paged<RawListItem>
  recommendations?: Paged<RawListItem>
  'watch/providers'?: { results: Record<string, RegionProviders> }
  external_ids?: { imdb_id?: string | null }
}

export interface MovieDetail extends DetailCommon {
  title: string
  release_date: string
  runtime: number | null
  budget: number
  revenue: number
  credits?: { cast: CastMember[]; crew: CrewMember[] }
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] }
  belongs_to_collection?: { id: number; name: string } | null
}

export interface SeasonSummary { id: number; season_number: number; name: string; episode_count: number; air_date: string | null; poster_path: string | null; overview: string }

export interface TvDetail extends DetailCommon {
  name: string
  first_air_date: string
  last_air_date?: string
  episode_run_time: number[]
  number_of_seasons: number
  number_of_episodes: number
  seasons: SeasonSummary[]
  created_by?: { id: number; name: string }[]
  networks?: { id: number; name: string; logo_path: string | null }[]
  aggregate_credits?: { cast: CastMember[]; crew: CrewMember[] }
  credits?: { cast: CastMember[]; crew: CrewMember[] }
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] }
}

export interface Episode { id: number; episode_number: number; name: string; overview: string; still_path: string | null; air_date: string | null; runtime: number | null; vote_average: number }
export interface SeasonDetail { id: number; season_number: number; name: string; overview: string; episodes: Episode[] }

export interface PersonDetail {
  id: number
  name: string
  biography: string
  birthday: string | null
  deathday: string | null
  place_of_birth: string | null
  profile_path: string | null
  known_for_department: string
  combined_credits?: { cast: RawListItem[]; crew: (RawListItem & { job?: string })[] }
}

export interface ArchiveFilm {
  id: string
  title: string
  year: number | null
  overview: string
  downloads: number
  genres: string[]
  poster_url: string
}

export interface ArchiveItem {
  id: string
  title: string
  year: number | null
  overview: string
  genres: string[]
  runtime_seconds: number | null
  license_url: string | null
  poster_url: string
  source_page: string
  sources: { url: string; type: string; label: string; height: number | null }[]
  subtitles: { url: string; label: string }[]
}
