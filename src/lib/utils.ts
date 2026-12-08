import clsx, { type ClassValue } from 'clsx'
import { TMDB_IMG } from './config'

export const cn = (...inputs: ClassValue[]) => clsx(inputs)

type PosterSize = 'w185' | 'w342' | 'w500' | 'w780' | 'original'
type BackdropSize = 'w780' | 'w1280' | 'original'
type ProfileSize = 'w185' | 'h632'

export const posterUrl = (path: string | null | undefined, size: PosterSize = 'w342') =>
  path ? `${TMDB_IMG}/${size}${path}` : null
export const backdropUrl = (path: string | null | undefined, size: BackdropSize = 'w1280') =>
  path ? `${TMDB_IMG}/${size}${path}` : null
export const profileUrl = (path: string | null | undefined, size: ProfileSize = 'w185') =>
  path ? `${TMDB_IMG}/${size}${path}` : null
export const logoUrl = (path: string | null | undefined) => (path ? `${TMDB_IMG}/w92${path}` : null)

export const yearOf = (date?: string | null) => (date && date.length >= 4 ? date.slice(0, 4) : '')

export function formatRuntime(minutes?: number | null) {
  if (!minutes || minutes <= 0) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

export function formatClock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

export const formatDate = (date?: string | null) => {
  if (!date) return ''
  const d = new Date(date)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export const formatMoney = (n?: number | null) =>
  n && n > 0 ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n) : ''

export const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

export const slugify = (input: string) =>
  input.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120)

export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.') {
  if (err instanceof Error && err.message) return err.message
  if (typeof err === 'object' && err && 'message' in err && typeof err.message === 'string') return err.message
  return fallback
}

export const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)
