import { supabase } from '@/lib/supabase'
import type { HistoryEntry, PlaySource, Review, WatchlistEntry } from '@/types/db'
import type { MediaType } from '@/types/tmdb'

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message)
}

// ---------------- Watchlist ----------------
export async function getWatchlist(userId: string): Promise<WatchlistEntry[]> {
  const { data, error } = await supabase
    .from('rb_watchlist').select('*').eq('user_id', userId).order('added_at', { ascending: false }).limit(500)
  fail(error)
  return (data ?? []) as WatchlistEntry[]
}

export async function addToWatchlist(entry: Omit<WatchlistEntry, 'added_at'>) {
  const { error } = await supabase.from('rb_watchlist').upsert(entry, { onConflict: 'user_id,media_type,tmdb_id' })
  fail(error)
}

export async function removeFromWatchlist(userId: string, mediaType: MediaType, tmdbId: number) {
  const { error } = await supabase.from('rb_watchlist').delete()
    .eq('user_id', userId).eq('media_type', mediaType).eq('tmdb_id', tmdbId)
  fail(error)
}

// ---------------- Watch history ----------------
export async function getHistory(userId: string, limit = 30): Promise<HistoryEntry[]> {
  const { data, error } = await supabase
    .from('rb_watch_history').select('*').eq('user_id', userId).order('updated_at', { ascending: false }).limit(limit)
  fail(error)
  return (data ?? []) as HistoryEntry[]
}

export async function getProgress(userId: string, source: PlaySource, sourceId: string): Promise<HistoryEntry | null> {
  const { data, error } = await supabase.from('rb_watch_history').select('*')
    .eq('user_id', userId).eq('source', source).eq('source_id', sourceId).maybeSingle()
  fail(error)
  return (data as HistoryEntry | null) ?? null
}

export async function saveProgress(entry: Omit<HistoryEntry, 'updated_at'>) {
  const { error } = await supabase.from('rb_watch_history').upsert(
    {
      ...entry,
      position_seconds: Math.max(0, Math.round(entry.position_seconds * 100) / 100),
      duration_seconds: entry.duration_seconds && entry.duration_seconds > 0 ? Math.round(entry.duration_seconds) : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,source,source_id' },
  )
  fail(error)
}

export async function removeHistory(userId: string, source: PlaySource, sourceId: string) {
  const { error } = await supabase.from('rb_watch_history').delete()
    .eq('user_id', userId).eq('source', source).eq('source_id', sourceId)
  fail(error)
}

export async function clearHistory(userId: string) {
  const { error } = await supabase.from('rb_watch_history').delete().eq('user_id', userId)
  fail(error)
}

// ---------------- Reviews ----------------
const REVIEW_SELECT = '*, author:rb_profiles!rb_reviews_user_id_fkey(display_name, username, avatar_url)'
export const REVIEWS_PAGE = 10

export async function getReviews(mediaType: MediaType, tmdbId: number, page = 0) {
  const from = page * REVIEWS_PAGE
  const { data, error, count } = await supabase.from('rb_reviews')
    .select(REVIEW_SELECT, { count: 'exact' })
    .eq('media_type', mediaType).eq('tmdb_id', tmdbId)
    .order('created_at', { ascending: false }).range(from, from + REVIEWS_PAGE - 1)
  fail(error)
  return { reviews: (data ?? []) as Review[], total: count ?? 0 }
}

export async function getReviewStats(mediaType: MediaType, tmdbId: number) {
  const { data, error } = await supabase.from('rb_reviews').select('rating')
    .eq('media_type', mediaType).eq('tmdb_id', tmdbId).limit(5000)
  fail(error)
  const ratings = (data ?? []).map((r: { rating: number }) => r.rating)
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0
  return { count: ratings.length, average: Math.round(avg * 10) / 10 }
}

export async function getMyReviews(userId: string): Promise<Review[]> {
  const { data, error } = await supabase.from('rb_reviews').select('*')
    .eq('user_id', userId).order('updated_at', { ascending: false }).limit(200)
  fail(error)
  return (data ?? []) as Review[]
}

export async function upsertReview(input: { user_id: string; media_type: MediaType; tmdb_id: number; title: string; poster_path: string | null; rating: number; body: string | null }) {
  const { error } = await supabase.from('rb_reviews').upsert(input, { onConflict: 'user_id,media_type,tmdb_id' })
  fail(error)
}

export async function deleteReview(id: string) {
  const { error } = await supabase.from('rb_reviews').delete().eq('id', id)
  fail(error)
}
