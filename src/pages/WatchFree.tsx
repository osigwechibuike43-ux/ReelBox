import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Info, Scale } from 'lucide-react'
import { Seo } from '@/components/layout/Seo'
import { FreeFilmsRow } from '@/components/media/LibraryRows'
import { VideoPlayer } from '@/components/player/VideoPlayer'
import { ErrorState, PageLoader } from '@/components/ui/States'
import { usePlayback } from '@/hooks/usePlayback'
import { formatRuntime } from '@/lib/utils'
import { HttpError } from '@/services/http'
import { getArchiveItem } from '@/services/archive'
import NotFound from './NotFound'

export default function WatchFree() {
  const { id = '' } = useParams()
  const valid = /^[A-Za-z0-9._-]{1,120}$/.test(id)
  const query = useQuery({ queryKey: ['archive', 'item', id], queryFn: ({ signal }) => getArchiveItem(id, signal), enabled: valid, staleTime: 60 * 60_000 })
  const item = query.data
  const meta = useMemo(() => (item ? { title: item.title, poster_url: item.poster_url } : null), [item])
  const playback = usePlayback('archive', id, meta)

  if (!valid || (query.error instanceof HttpError && query.error.status === 404)) return <NotFound />
  if (query.isError) return <div className="pt-24"><ErrorState title="Couldn’t load this film" message={query.error.message} onRetry={() => void query.refetch()} /></div>
  if (!item || !playback.ready) return <PageLoader />

  const genre = item.genres.find((g) => /comedy|drama|horror|western|noir|science|action|adventure|romance|mystery|crime|thriller|war|animation|musical|documentary|silent/i.test(g))

  return (
    <div className="pb-10 pt-16">
      <Seo title={`Watch ${item.title}${item.year ? ` (${item.year})` : ''} free`} description={item.overview || `Stream ${item.title} free and legally on ReelBox.`} image={item.poster_url} type="video.movie"
        jsonLd={{ '@context': 'https://schema.org', '@type': 'Movie', name: item.title, description: item.overview, image: item.poster_url, datePublished: item.year ? String(item.year) : undefined, isAccessibleForFree: true }} />
      <div className="bg-black">
        <div className="mx-auto max-w-[1600px]">
          <VideoPlayer
            key={id}
            title={item.title}
            backHref="/free"
            poster={item.poster_url}
            sources={item.sources}
            subtitles={item.subtitles}
            startAt={playback.startAt}
            onProgress={playback.onProgress}
          />
        </div>
      </div>
      <div className="container-page mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-4xl">{item.title}</h1>
          <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted">
            {item.year && <span>{item.year}</span>}
            {item.runtime_seconds && <span>{formatRuntime(Math.round(item.runtime_seconds / 60))}</span>}
            <span className="font-semibold text-success">Free · Public domain</span>
          </p>
          {item.genres.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">{item.genres.slice(0, 6).map((g) => <li key={g} className="rounded-full bg-surface-2 px-3 py-1 text-xs">{g}</li>)}</ul>
          )}
          {item.overview && <p className="mt-5 max-w-3xl whitespace-pre-line leading-relaxed text-muted">{item.overview}</p>}
          <p className="mt-5 text-xs text-muted">Keyboard: <kbd>Space</kbd> play/pause · <kbd>J</kbd>/<kbd>L</kbd> ±10s · <kbd>F</kbd> fullscreen · <kbd>M</kbd> mute{item.subtitles.length ? ' · C captions' : ''}</p>
        </div>
        <aside className="space-y-3 rounded-2xl border border-line bg-surface p-5 text-sm">
          <h2 className="flex items-center gap-2 font-semibold"><Scale className="h-4 w-4" aria-hidden />Rights</h2>
          <p className="text-muted">Streamed from the Internet Archive’s Feature Films collection of public-domain and freely licensed films.</p>
          {item.license_url && <a href={item.license_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-accent hover:underline">View license <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>}
          <a href={item.source_page} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-accent hover:underline">Source on archive.org <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
          <Link to="/about" className="flex items-center gap-1 text-muted hover:text-fg"><Info className="h-3.5 w-3.5" aria-hidden />Report a problem</Link>
        </aside>
      </div>
      <div className="mt-12 space-y-10">
        {genre && <FreeFilmsRow title={`More free ${genre.toLowerCase()}`} genre={genre} />}
        <FreeFilmsRow title="More free movies" />
      </div>
    </div>
  )
}
