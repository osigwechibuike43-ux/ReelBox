import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Film, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/layout/Seo'
import { buttonClass } from '@/components/ui/buttonClass'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { cn, errorMessage, formatDate } from '@/lib/utils'
import { deleteVideo, listAllVideos, updateVideo } from '@/services/videos'
import type { UploadedVideo } from '@/types/db'

export default function AdminDashboard() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const videos = useQuery({ queryKey: ['admin', 'videos'], queryFn: listAllVideos })
  const invalidate = () => { void qc.invalidateQueries({ queryKey: ['admin', 'videos'] }); void qc.invalidateQueries({ queryKey: ['videos'] }) }

  const publish = useMutation({
    mutationFn: (v: UploadedVideo) => updateVideo(v.id, { is_published: !v.is_published }),
    onSuccess: (v) => { toast.success(v.is_published ? 'Published' : 'Moved to drafts'); invalidate() },
    onError: (e) => toast.error(errorMessage(e)),
  })
  const remove = useMutation({
    mutationFn: deleteVideo,
    onSuccess: () => { toast.success('Video deleted'); invalidate() },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const list = useMemo(() => (videos.data ?? []).filter((v) => v.title.toLowerCase().includes(q.trim().toLowerCase())), [videos.data, q])
  const stats = useMemo(() => {
    const all = videos.data ?? []
    return [
      { label: 'Total videos', value: all.length },
      { label: 'Published', value: all.filter((v) => v.is_published).length },
      { label: 'Drafts', value: all.filter((v) => !v.is_published).length },
      { label: 'Total views', value: all.reduce((n, v) => n + v.view_count, 0) },
    ]
  }, [videos.data])

  return (
    <div className="container-page pb-10 pt-24">
      <Seo title="Admin" noindex />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Admin dashboard</h1>
          <p className="mt-1 text-muted">Manage licensed videos streamed on ReelBox.</p>
        </div>
        <Link to="/admin/videos/new" className={buttonClass('primary')}><Plus className="h-4 w-4" aria-hidden />Upload video</Link>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{videos.isLoading ? '–' : s.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <label className="relative mb-4 block max-w-sm">
        <span className="sr-only">Filter videos</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by title…" className="h-10 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm focus:border-accent focus:outline-none" />
      </label>

      {videos.isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
        : videos.isError ? <ErrorState message={videos.error.message} onRetry={() => void videos.refetch()} />
        : list.length === 0 ? (
          <EmptyState icon={<Upload className="h-7 w-7" aria-hidden />} title={q ? 'No matching videos' : 'No videos yet'}
            message={q ? undefined : 'Upload a film you hold the rights to and it will stream in the ReelBox player.'}
            action={!q && <Link to="/admin/videos/new" className={buttonClass('primary')}>Upload your first video</Link>} />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {list.map((v) => (
              <li key={v.id} className="flex items-center gap-4 p-3 sm:p-4">
                <div className="h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                  {v.poster_url ? <img src={v.poster_url} alt="" className="h-full w-full object-cover" loading="lazy" /> : <Film className="m-auto mt-5 h-5 w-5 text-muted" aria-hidden />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{v.title}</p>
                  <p className="flex flex-wrap gap-x-3 text-xs text-muted">
                    <span className={cn('font-semibold', v.is_published ? 'text-success' : 'text-gold')}>{v.is_published ? 'Published' : 'Draft'}</span>
                    <span>{v.view_count.toLocaleString()} views</span>
                    <span className="hidden sm:inline">Added {formatDate(v.created_at)}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Link to={`/watch/v/${v.slug}`} className="hidden h-9 items-center rounded-full px-3 text-sm font-medium hover:bg-surface-2 sm:flex">Preview</Link>
                  <button aria-label={v.is_published ? `Unpublish ${v.title}` : `Publish ${v.title}`} onClick={() => publish.mutate(v)} disabled={publish.isPending}
                    className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2">{v.is_published ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}</button>
                  <Link aria-label={`Edit ${v.title}`} to={`/admin/videos/${v.id}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2"><Pencil className="h-4 w-4" aria-hidden /></Link>
                  <button aria-label={`Delete ${v.title}`} disabled={remove.isPending}
                    onClick={() => { if (window.confirm(`Delete “${v.title}” and its video file permanently?`)) remove.mutate(v) }}
                    className="grid h-9 w-9 place-items-center rounded-full text-danger hover:bg-danger/10"><Trash2 className="h-4 w-4" aria-hidden /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
    </div>
  )
}
