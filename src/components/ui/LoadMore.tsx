import { useEffect } from 'react'
import { useInView } from '@/hooks/useInView'
import { Button } from './Button'

/** Infinite-scroll sentinel with a manual fallback button. */
export function LoadMore({ hasMore, loading, onLoad, error }: { hasMore: boolean; loading: boolean; onLoad: () => void; error?: boolean }) {
  const { ref, inView } = useInView<HTMLDivElement>('800px')
  useEffect(() => {
    if (inView && hasMore && !loading && !error) onLoad()
  }, [inView, hasMore, loading, error, onLoad])
  if (!hasMore) return null
  return (
    <div ref={ref} className="flex justify-center py-10">
      <Button variant="outline" loading={loading} onClick={onLoad}>{error ? 'Retry loading more' : 'Load more'}</Button>
    </div>
  )
}
