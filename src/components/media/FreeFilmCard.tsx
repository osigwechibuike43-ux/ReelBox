import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ArchiveFilm } from '@/types/tmdb'
import { Poster } from './MediaCard'

export const FreeFilmCard = memo(function FreeFilmCard({ film, className }: { film: ArchiveFilm; className?: string }) {
  return (
    <Link to={`/watch/free/${encodeURIComponent(film.id)}`} className={cn('group block', className)} aria-label={`Watch ${film.title} free`}>
      <div className="relative">
        <Poster src={film.poster_url} alt={film.title} />
        <span className="absolute left-2 top-2 rounded-md bg-success px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Free</span>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-fg"><Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden /></span>
        </div>
      </div>
      <div className="mt-2 px-0.5">
        <h3 className="line-clamp-1 text-sm font-semibold group-hover:text-accent">{film.title}</h3>
        <p className="text-xs text-muted">{film.year ?? 'Classic'}</p>
      </div>
    </Link>
  )
})
