import { useQuery } from '@tanstack/react-query'
import { useInView } from '@/hooks/useInView'
import { getList, type ListKey } from '@/services/tmdb'
import type { MediaItem } from '@/types/tmdb'
import { MediaCard, MediaCardSkeleton } from './MediaCard'
import { Row, rowItemClass } from './Row'

export function ItemsRow({ title, items, href, loading, subtitle }: { title: string; items?: MediaItem[]; href?: string; loading?: boolean; subtitle?: string }) {
  if (!loading && (!items || items.length === 0)) return null
  return (
    <Row title={title} href={href} subtitle={subtitle}>
      {loading || !items
        ? Array.from({ length: 8 }, (_, i) => <div key={i} className={rowItemClass}><MediaCardSkeleton /></div>)
        : items.map((item) => <MediaCard key={`${item.media_type}-${item.id}`} item={item} className={rowItemClass} />)}
    </Row>
  )
}

/** Lazily fetches its list when scrolled near, so the home page doesn't fire 10 requests up front. */
export function MediaRow({ title, list, href }: { title: string; list: ListKey; href?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>('400px', true)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['list', list, 1],
    queryFn: ({ signal }) => getList(list, 1, signal),
    enabled: inView,
  })
  if (isError) return null
  return (
    <div ref={ref} className="min-h-[300px]">
      <ItemsRow title={title} href={href} items={data?.results} loading={!inView || isLoading} />
    </div>
  )
}
