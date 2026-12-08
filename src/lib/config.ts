export const APP_NAME = 'ReelBox'
export const APP_TAGLINE = 'Discover, track and stream films you can legally watch.'

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const env = {
  supabaseUrl: rawUrl?.replace(/\/+$/, '') ?? '',
  supabaseKey: rawKey ?? '',
  siteUrl: ((import.meta.env.VITE_SITE_URL as string | undefined) ?? window.location.origin).replace(/\/+$/, ''),
  defaultRegion: ((import.meta.env.VITE_DEFAULT_REGION as string | undefined) ?? 'NG').toUpperCase(),
}

export const isConfigured = Boolean(env.supabaseUrl && env.supabaseKey)

export const TMDB_IMG = 'https://image.tmdb.org/t/p'
