import { describe, expect, it } from 'vitest'
import { formatClock, formatRuntime, slugify, truncate, yearOf } from '@/lib/utils'
import { normalize, pickTrailer } from '@/services/tmdb'
import { loginSchema, signupSchema } from '@/pages/auth/schemas'
import { safeNext } from '@/components/layout/Guards'

describe('utils', () => {
  it('formats runtime and clock', () => {
    expect(formatRuntime(135)).toBe('2h 15m')
    expect(formatRuntime(45)).toBe('45m')
    expect(formatRuntime(0)).toBe('')
    expect(formatClock(3725)).toBe('1:02:05')
    expect(formatClock(65)).toBe('1:05')
    expect(formatClock(Number.NaN)).toBe('0:00')
  })
  it('slugifies safely', () => {
    expect(slugify('  Ọ̀run: The Movie! (2024) ')).toBe('orun-the-movie-2024')
    expect(slugify('---')).toBe('')
  })
  it('truncates and extracts years', () => {
    expect(truncate('abcdef', 4)).toBe('abc…')
    expect(yearOf('2019-05-01')).toBe('2019')
    expect(yearOf('')).toBe('')
  })
})

describe('tmdb helpers', () => {
  it('normalizes movies and tv, drops people', () => {
    expect(normalize({ id: 1, title: 'A', release_date: '2020-01-01' }, 'movie')).toMatchObject({ media_type: 'movie', title: 'A', date: '2020-01-01' })
    expect(normalize({ id: 2, name: 'B', media_type: 'tv', first_air_date: '2021-02-02' })).toMatchObject({ media_type: 'tv', title: 'B' })
    expect(normalize({ id: 3, name: 'C', media_type: 'person' })).toBeNull()
  })
  it('prefers official YouTube trailers and rejects bad keys', () => {
    const t = pickTrailer({ results: [
      { key: 'teaser12345', site: 'YouTube', type: 'Teaser', official: true },
      { key: 'bad key<script>', site: 'YouTube', type: 'Trailer', official: true },
      { key: 'vimeo123456', site: 'Vimeo', type: 'Trailer', official: true },
      { key: 'trailer1234', site: 'YouTube', type: 'Trailer', official: true, iso_639_1: 'en' },
    ] })
    expect(t?.key).toBe('trailer1234')
    expect(pickTrailer(undefined)).toBeNull()
  })
})

describe('auth validation', () => {
  it('validates login', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: 'x' }).success).toBe(false)
    expect(loginSchema.safeParse({ email: ' User@Mail.com ', password: 'x' }).data?.email).toBe('user@mail.com')
  })
  it('enforces password rules and matching confirm', () => {
    const base = { displayName: 'Chi', email: 'a@b.co', terms: true as const }
    expect(signupSchema.safeParse({ ...base, password: 'short1', confirm: 'short1' }).success).toBe(false)
    expect(signupSchema.safeParse({ ...base, password: 'longenough', confirm: 'longenough' }).success).toBe(false)
    expect(signupSchema.safeParse({ ...base, password: 'longenough1', confirm: 'different1' }).success).toBe(false)
    expect(signupSchema.safeParse({ ...base, password: 'longenough1', confirm: 'longenough1' }).success).toBe(true)
  })
  it('blocks open redirects', () => {
    expect(safeNext('/movie/1')).toBe('/movie/1')
    expect(safeNext('//evil.com')).toBe('/')
    expect(safeNext('https://evil.com')).toBe('/')
    expect(safeNext(null)).toBe('/')
  })
})
