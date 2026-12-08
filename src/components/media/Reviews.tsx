import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageSquare, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Textarea } from '@/components/ui/Field'
import { RatingBadge, StarPicker } from '@/components/ui/Rating'
import { Skeleton } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { deleteReview, getReviews, getReviewStats, REVIEWS_PAGE, upsertReview } from '@/services/library'
import { errorMessage, formatDate } from '@/lib/utils'
import type { MediaType } from '@/types/tmdb'

const schema = z.object({
  rating: z.number().int().min(1, 'Pick a rating from 1 to 10').max(10),
  body: z.string().trim().max(2000, 'Keep it under 2000 characters'),
})

export function Reviews({ mediaType, tmdbId, title, posterPath }: { mediaType: MediaType; tmdbId: number; title: string; posterPath: string | null }) {
  const { user, isAdmin } = useAuth()
  const location = useLocation()
  const qc = useQueryClient()
  const baseKey = ['reviews', mediaType, tmdbId] as const

  const stats = useQuery({ queryKey: [...baseKey, 'stats'], queryFn: () => getReviewStats(mediaType, tmdbId) })
  const list = useInfiniteQuery({
    queryKey: [...baseKey, 'list'],
    queryFn: ({ pageParam }) => getReviews(mediaType, tmdbId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (pages.length * REVIEWS_PAGE < last.total ? pages.length : undefined),
  })
  const reviews = list.data?.pages.flatMap((p) => p.reviews) ?? []
  const mine = user ? reviews.find((r) => r.user_id === user.id) : undefined

  const [editing, setEditing] = useState(false)
  const [rating, setRating] = useState(0)
  const [body, setBody] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const startEdit = () => {
    setRating(mine?.rating ?? 0)
    setBody(mine?.body ?? '')
    setFormError(null)
    setEditing(true)
  }

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse({ rating, body })
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Invalid review')
      await upsertReview({ user_id: user!.id, media_type: mediaType, tmdb_id: tmdbId, title: title.slice(0, 300), poster_path: posterPath, rating: parsed.data.rating, body: parsed.data.body || null })
    },
    onSuccess: () => {
      setEditing(false)
      toast.success('Review saved')
      void qc.invalidateQueries({ queryKey: baseKey })
      void qc.invalidateQueries({ queryKey: ['me', 'reviews'] })
    },
    onError: (e) => setFormError(errorMessage(e)),
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onSuccess: () => { toast.success('Review deleted'); void qc.invalidateQueries({ queryKey: baseKey }) },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <section aria-labelledby="reviews-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="reviews-heading" className="text-xl font-bold">ReelBox reviews</h2>
          {stats.data && stats.data.count > 0 && (
            <p className="mt-1 flex items-center gap-2 text-sm text-muted"><RatingBadge value={stats.data.average} />from {stats.data.count} {stats.data.count === 1 ? 'review' : 'reviews'}</p>
          )}
        </div>
        {!user ? (
          <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className={buttonClass('outline', 'sm')}>Sign in to review</Link>
        ) : !editing && (
          <Button variant="outline" size="sm" onClick={startEdit}>{mine ? 'Edit your review' : 'Write a review'}</Button>
        )}
      </div>

      {editing && (
        <form className="space-y-4 rounded-2xl border border-line bg-surface p-5" onSubmit={(e) => { e.preventDefault(); setFormError(null); save.mutate() }} noValidate>
          <div>
            <p className="mb-2 text-sm font-medium">Your rating</p>
            <StarPicker value={rating} onChange={setRating} disabled={save.isPending} />
          </div>
          <Textarea label="Your thoughts (optional)" value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)}
            hint={`${body.length}/2000`} placeholder="What did you think? Avoid spoilers, or flag them clearly." disabled={save.isPending} />
          {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
          <div className="flex gap-2">
            <Button type="submit" loading={save.isPending}>Save review</Button>
            <Button variant="ghost" onClick={() => setEditing(false)} disabled={save.isPending}>Cancel</Button>
          </div>
        </form>
      )}

      {list.isLoading ? (
        <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : list.isError ? (
        <p className="text-sm text-danger">Couldn’t load reviews. <button className="underline" onClick={() => void list.refetch()}>Retry</button></p>
      ) : reviews.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted"><MessageSquare className="h-4 w-4" aria-hidden />No reviews yet — be the first.</p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => {
            const name = r.author?.display_name || r.author?.username || 'ReelBox viewer'
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={name} url={r.author?.avatar_url} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="font-semibold">{name}</p>
                      <RatingBadge value={r.rating} />
                      <span className="text-xs text-muted">{formatDate(r.created_at)}</span>
                    </div>
                    {r.body && <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed">{r.body}</p>}
                  </div>
                  {(r.user_id === user?.id || isAdmin) && (
                    <button aria-label="Delete review" disabled={remove.isPending}
                      onClick={() => { if (window.confirm('Delete this review?')) remove.mutate(r.id) }}
                      className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-danger"><Trash2 className="h-4 w-4" aria-hidden /></button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {list.hasNextPage && <Button variant="outline" onClick={() => void list.fetchNextPage()} loading={list.isFetchingNextPage}>Load more reviews</Button>}
    </section>
  )
}
