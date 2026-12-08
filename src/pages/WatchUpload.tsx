import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Eye, Info } from 'lucide-react'
import { Seo } from '@/components/layout/Seo'
import { OriginalsRow } from '@/components/media/LibraryRows'
import { VideoPlayer } from '@/components/player/VideoPlayer'
import { ErrorState, PageLoader } from '@/components/ui/States'
import { usePlayback } from '@/hooks/usePlayback'
import { formatRuntime } from '@/lib/utils'
import { getStreamUrl, getVideoBySlug, incrementView } from '@/services/videos'
import NotFound from './NotFound'

export default function WatchUpload() {
  const { slug = '' } = useParams()
  const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
  const video = useQuery({ queryKey: ['videos', 'slug', slug], queryFn: () => getVideoBySlug(slug), enabled: valid })
  const stream = useQuery({
    queryKey: ['videos', 'stream', video.data?.storage_path],
    queryFn: () => getStreamUrl(video.data!.storage_path),
    enabled: Boolean(video.data),
    staleTime: 3 * 60 * 60_000, // signed URL lasts 4h
    gcTime: 3 * 60 * 60_000,
  })
  const v = video.data
  const meta = useMemo(() => (v ? { title: v.title, poster_url: v.poster_url } : null), [v])
  const playback = usePlayback('upload', slug, meta)

  if (!valid || (video.isSuccess && !v)) return <NotFound />
  if (video.isError || stream.isError) {
    return <div className="pt-24"><ErrorState title="Couldn’t load this video" message={(video.error ?? stream.error)?.message} onRetry={() => { void video.refetch(); void stream.refetch() }} /></div>
  }
  if (!v || !stream.data || !playback.ready) return <PageLoader />

  const type = v.storage_path.endsWith('.webm') ? 'video/webm' : 'video/mp4'
  return (
    <div className="pb-10 pt-16">
      <Seo title={`Watch ${v.title}`} description={v.description ?? `Stream ${v.title} on ReelBox.`} image={v.backdrop_url ?? v.poster_url} type="video.movie" />
      <div className="bg-black">
        <div className="mx-auto max-w-[1600px]">
          <VideoPlayer key={v.id} title={v.title} backHref="/" poster={v.backdrop_url ?? v.poster_url}
            sources={[{ url: stream.data, type, label: 'Original' }]}
            startAt={playback.startAt} onProgress={playback.onProgress}
            onFirstPlay={() => void incrementView(v.id).catch(() => undefined)} />
        </div>
      </div>
      <div className="container-page mt-8 max-w-4xl">
        {!v.is_published && <p className="mb-4 rounded-xl bg-gold/15 px-4 py-2 text-sm font-medium text-gold">Draft — only admins can see this video.</p>}
        <h1 className="text-2xl font-extrabold sm:text-4xl">{v.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 text-sm text-muted">
          {v.release_year && <span>{v.release_year}</span>}
          {v.duration_seconds && <span>{formatRuntime(Math.round(v.duration_seconds / 60))}</span>}
          <span className="inline-flex items-center gap-1"><Eye className="h-4 w-4" aria-hidden />{v.view_count.toLocaleString()} views</span>
        </p>
        {v.genres.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{v.genres.map((g) => <li key={g} className="rounded-full bg-surface-2 px-3 py-1 text-xs">{g}</li>)}</ul>}
        {v.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-muted">{v.description}</p>}
        {v.tmdb_id && v.media_type && <Link to={`/${v.media_type}/${v.tmdb_id}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline"><Info className="h-4 w-4" aria-hidden />Cast, reviews & details</Link>}
        <p className="mt-6 text-xs text-muted">Distribution rights: {v.license_note}</p>
      </div>
      <div className="mt-12"><OriginalsRow /></div>
    </div>
  )
}
