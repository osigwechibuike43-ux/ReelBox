import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Film, Play } from 'lucide-react'
import { RatingBadge } from '@/components/ui/Rating'
import { cn, posterUrl, yearOf } from '@/lib/utils'
import type { MediaItem } from '@/types/tmdb'

export function Poster({ src, alt, className, priority }: { src: string | null; alt: string; className?: string; priority?: boolean }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error')
  return (
    <div className={cn('relative aspect-[2/3] overflow-hidden rounded-md bg-surface-2', className)}>
      {state === 'loading' && <div className="skeleton absolute inset-0" aria-hidden />}
      {src && state !== 'error' && (
        <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => setState('loaded')} onError={() => setState('error')}
          className={cn('h-full w-full object-cover transition duration-500 group-hover:scale-105', state === 'loaded' ? 'opacity-100' : 'opacity-0')} />
      )}
      {state === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-muted">
          <Film className="h-8 w-8" aria-hidden /><span className="line-clamp-3 text-xs font-medium">{alt}</span>
        </div>
      )}
    </div>
  )
}

export const MediaCard = memo(function MediaCard({ item, className, priority }: { item: MediaItem; className?: string; priority?: boolean }) {
  const href = `/${item.media_type}/${item.id}`
  return (
    <Link to={href} className={cn('group block focus-visible:outline-none', className)} aria-label={`${item.title}${item.date ? ` (${yearOf(item.date)})` : ''}`}>
      <div className="relative rounded-md ring-accent ring-offset-2 ring-offset-bg transition group-focus-visible:ring-2">
        <Poster src={posterUrl(item.poster_path)} alt={item.title} priority={priority} />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-md bg-black/0 opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-fg shadow-lg"><Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden /></span>
        </div>
        {item.vote_average > 0 && (
          <span className="absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 backdrop-blur"><RatingBadge value={item.vote_average} className="text-xs" /></span>
        )}
        <span className="absolute right-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
          {item.media_type === 'tv' ? 'TV' : 'Movie'}
        </span>
      </div>
      <div className="mt-2 px-0.5">
        <h3 className="line-clamp-1 text-sm font-semibold group-hover:text-accent">{item.title}</h3>
        <p className="text-xs text-muted">{yearOf(item.date) || 'TBA'}</p>
      </div>
    </Link>
  )
})

export function MediaCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="skeleton aspect-[2/3] rounded-md" />
      <div className="skeleton mt-2 h-3.5 w-4/5 rounded" />
      <div className="skeleton mt-1.5 h-3 w-1/3 rounded" />
    </div>
  )
}
