import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Info, Play } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { buttonClass } from '@/components/ui/buttonClass'
import { RatingBadge } from '@/components/ui/Rating'
import { backdropUrl, cn, truncate, yearOf } from '@/lib/utils'
import type { MediaItem } from '@/types/tmdb'
import { getDetail, pickTrailer } from '@/services/tmdb'
import { TrailerModal } from './TrailerModal'
import { WatchlistButton } from './WatchlistButton'

const ROTATE_MS = 9000

export function HeroBanner({ items }: { items: MediaItem[] }) {
  const slides = items.filter((i) => i.backdrop_path).slice(0, 6)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [trailer, setTrailer] = useState<string | null>(null)
  const current = slides[index % Math.max(slides.length, 1)]

  useEffect(() => {
    if (paused || trailer || slides.length < 2) return
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), ROTATE_MS)
    return () => clearTimeout(t)
  }, [index, paused, trailer, slides.length])

  const { data: detail, isFetching } = useQuery({
    queryKey: [current?.media_type, current?.id, 'detail'],
    queryFn: ({ signal }) => getDetail(current!.media_type, current!.id, signal),
    enabled: Boolean(current),
    staleTime: 60 * 60_000,
  })
  const trailerKey = pickTrailer(detail?.videos)?.key ?? null

  if (!current) return <HeroSkeleton />
  return (
    <section className="relative h-[78svh] min-h-[520px] w-full overflow-hidden bg-black text-white sm:h-[88vh]"
      aria-roledescription="carousel" aria-label="Featured titles"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {slides.map((s, i) => (
        <img key={`${s.media_type}-${s.id}`} src={backdropUrl(s.backdrop_path, 'original') ?? ''} alt="" aria-hidden
          fetchPriority={i === 0 ? 'high' : 'low'} loading={i === 0 ? 'eager' : 'lazy'}
          className={cn('absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-1000', i === index ? 'opacity-100' : 'opacity-0')} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/45 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-bg to-transparent" />

      <div className="container-page relative flex h-full flex-col justify-end pb-20 sm:pb-28">
        <div key={current.id} className="max-w-2xl animate-fade-in" aria-live="polite">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest backdrop-blur">
            <span className="font-[family-name:var(--font-brand)] text-base leading-none text-accent">R</span>Trending · {current.media_type === 'tv' ? 'Series' : 'Film'}
          </p>
          <h1 className="text-shadow text-4xl font-extrabold leading-[1.05] sm:text-6xl lg:text-7xl">{current.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white/80">
            <RatingBadge value={current.vote_average} />
            {yearOf(current.date) && <span>{yearOf(current.date)}</span>}
          </div>
          <p className="text-shadow mt-4 hidden text-base text-white/85 sm:block sm:text-lg">{truncate(current.overview, 220)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className={buttonClass('light', 'lg', 'px-8')} disabled={!trailerKey} onClick={() => setTrailer(trailerKey)} aria-busy={isFetching && !trailerKey}>
              <Play className="h-5 w-5 fill-current" aria-hidden />{trailerKey || isFetching ? 'Play trailer' : 'No trailer'}
            </button>
            <Link to={`/${current.media_type}/${current.id}`} className={buttonClass('glass', 'lg')}><Info className="h-5 w-5" aria-hidden />More info</Link>
            <WatchlistButton variant="glass" size="lg" target={{ media_type: current.media_type, tmdb_id: current.id, title: current.title, poster_path: current.poster_path }} />
          </div>
        </div>
        {slides.length > 1 && (
          <div className="mt-8 flex gap-2" role="tablist" aria-label="Choose featured title">
            {slides.map((s, i) => (
              <button key={s.id} role="tab" aria-selected={i === index} aria-label={s.title} onClick={() => setIndex(i)}
                className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-10 bg-accent' : 'w-4 bg-white/40 hover:bg-white/70')} />
            ))}
          </div>
        )}
      </div>
      <TrailerModal videoKey={trailer} title={current.title} onClose={() => setTrailer(null)} />
    </section>
  )
}

export function HeroSkeleton() {
  return (
    <div className="relative h-[78svh] min-h-[520px] bg-surface-2 sm:h-[88vh]" aria-hidden>
      <div className="container-page flex h-full flex-col justify-end gap-4 pb-28">
        <div className="skeleton h-14 w-2/3 max-w-xl rounded-xl" />
        <div className="skeleton h-4 w-1/2 max-w-md rounded" />
        <div className="flex gap-3"><div className="skeleton h-12 w-40 rounded-full" /><div className="skeleton h-12 w-36 rounded-full" /></div>
      </div>
    </div>
  )
}
