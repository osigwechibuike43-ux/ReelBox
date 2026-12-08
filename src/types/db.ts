import type { MediaType } from './tmdb'

export interface Profile {
  id: string
  username: string | null
  display_name: string | null
  avatar_url: string | null
  region: string
  role: 'user' | 'admin'
  created_at: string
}

export interface WatchlistEntry {
  user_id: string
  media_type: MediaType
  tmdb_id: number
  title: string
  poster_path: string | null
  added_at: string
}

export type PlaySource = 'archive' | 'upload'

export interface HistoryEntry {
  user_id: string
  source: PlaySource
  source_id: string
  title: string
  poster_url: string | null
  position_seconds: number
  duration_seconds: number | null
  updated_at: string
}

export interface Review {
  id: string
  user_id: string
  media_type: MediaType
  tmdb_id: number
  title: string
  poster_path: string | null
  rating: number
  body: string | null
  created_at: string
  updated_at: string
  author?: Pick<Profile, 'display_name' | 'username' | 'avatar_url'> | null
}

export interface UploadedVideo {
  id: string
  slug: string
  title: string
  description: string | null
  storage_path: string
  poster_url: string | null
  backdrop_url: string | null
  release_year: number | null
  duration_seconds: number | null
  genres: string[]
  tmdb_id: number | null
  media_type: MediaType | null
  license_note: string
  is_published: boolean
  view_count: number
  created_at: string
  updated_at: string
}
