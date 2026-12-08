import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { User } from 'lucide-react'
import { Seo } from '@/components/layout/Seo'
import { GridSkeleton, MediaGrid } from '@/components/media/MediaGrid'
import { ErrorState } from '@/components/ui/States'
import { formatDate, profileUrl } from '@/lib/utils'
import { HttpError } from '@/services/http'
import { getPerson, normalizeList } from '@/services/tmdb'
import NotFound from './NotFound'

export default function Person() {
  const { id: rawId } = useParams()
  const id = Number(rawId)
  const valid = Number.isInteger(id) && id > 0
  const [bioOpen, setBioOpen] = useState(false)
  const query = useQuery({ queryKey: ['person', id], queryFn: ({ signal }) => getPerson(id, signal), enabled: valid })

  const credits = useMemo(() => {
    const raw = [...(query.data?.combined_credits?.cast ?? []), ...(query.data?.combined_credits?.crew ?? [])]
    const seen = new Set<string>()
    return normalizeList(raw)
      .filter((m) => { const k = `${m.media_type}-${m.id}`; return seen.has(k) ? false : (seen.add(k), true) })
      .sort((a, b) => b.vote_count - a.vote_count)
      .slice(0, 60)
  }, [query.data])

  if (!valid || (query.error instanceof HttpError && query.error.status === 404)) return <NotFound />
  if (query.isError) return <div className="pt-24"><ErrorState message={query.error.message} onRetry={() => void query.refetch()} /></div>
  const p = query.data

  return (
    <div className="container-page pb-10 pt-24">
      {p && <Seo title={p.name} description={p.biography || `Movies and TV shows featuring ${p.name}.`} image={profileUrl(p.profile_path, 'h632')} type="profile"
        jsonLd={{ '@context': 'https://schema.org', '@type': 'Person', name: p.name, birthDate: p.birthday ?? undefined, image: profileUrl(p.profile_path, 'h632') }} />}
      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <div className="mx-auto aspect-[2/3] w-48 overflow-hidden rounded-2xl bg-surface-2 md:w-full">
          {p && profileUrl(p.profile_path, 'h632') ? <img src={profileUrl(p.profile_path, 'h632')!} alt={p.name} className="h-full w-full object-cover" />
            : <div className={p ? 'grid h-full place-items-center' : 'skeleton h-full'}>{p && <User className="h-16 w-16 text-muted" aria-hidden />}</div>}
        </div>
        <div>
          {p ? (
            <>
              <h1 className="text-3xl font-extrabold sm:text-5xl">{p.name}</h1>
              <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                {p.known_for_department && <div><dt className="text-muted">Known for</dt><dd className="font-medium">{p.known_for_department}</dd></div>}
                {p.birthday && <div><dt className="text-muted">Born</dt><dd className="font-medium">{formatDate(p.birthday)}{p.place_of_birth ? ` · ${p.place_of_birth}` : ''}</dd></div>}
                {p.deathday && <div><dt className="text-muted">Died</dt><dd className="font-medium">{formatDate(p.deathday)}</dd></div>}
              </dl>
              {p.biography && (
                <div className="mt-5 max-w-3xl">
                  <p className={`whitespace-pre-line leading-relaxed text-muted ${bioOpen ? '' : 'line-clamp-6'}`}>{p.biography}</p>
                  {p.biography.length > 500 && <button className="mt-2 text-sm font-semibold text-accent hover:underline" onClick={() => setBioOpen((o) => !o)}>{bioOpen ? 'Show less' : 'Read more'}</button>}
                </div>
              )}
            </>
          ) : <div className="space-y-3"><div className="skeleton h-12 w-2/3 rounded-xl" /><div className="skeleton h-24 rounded-xl" /></div>}
        </div>
      </div>
      <h2 className="mb-5 mt-12 text-xl font-bold">Known for</h2>
      {p ? <MediaGrid items={credits} /> : <GridSkeleton count={12} />}
    </div>
  )
}
