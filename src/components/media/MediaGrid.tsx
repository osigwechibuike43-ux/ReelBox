import type { MediaItem } from '@/types/tmdb'
import { MediaCard, MediaCardSkeleton } from './MediaCard'

export const gridClass = 'grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 sm:gap-x-4'

export function MediaGrid({ items }: { items: MediaItem[] }) {
  return (
    <div className={gridClass}>
      {items.map((item, i) => <MediaCard key={`${item.media_type}-${item.id}`} item={item} priority={i < 6} />)}
    </div>
  )
}

export function GridSkeleton({ count = 18 }: { count?: number }) {
  return <div className={gridClass}>{Array.from({ length: count }, (_, i) => <MediaCardSkeleton key={i} />)}</div>
}
