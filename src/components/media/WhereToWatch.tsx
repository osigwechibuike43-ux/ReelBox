import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { env } from '@/lib/config'
import { logoUrl } from '@/lib/utils'
import type { Provider, RegionProviders } from '@/types/tmdb'
import { Select } from '@/components/ui/Field'

const GROUPS: { key: keyof Omit<RegionProviders, 'link'>; label: string }[] = [
  { key: 'flatrate', label: 'Stream' },
  { key: 'free', label: 'Free' },
  { key: 'ads', label: 'Free with ads' },
  { key: 'rent', label: 'Rent' },
  { key: 'buy', label: 'Buy' },
]

const regionName = (code: string) => {
  try { return new Intl.DisplayNames(undefined, { type: 'region' }).of(code) ?? code } catch { return code }
}

export function WhereToWatch({ providers, title }: { providers?: Record<string, RegionProviders>; title: string }) {
  const { profile } = useAuth()
  const regions = Object.keys(providers ?? {}).sort((a, b) => regionName(a).localeCompare(regionName(b)))
  const preferred = profile?.region ?? env.defaultRegion
  const [region, setRegion] = useState(regions.includes(preferred) ? preferred : regions.includes('US') ? 'US' : regions[0] ?? preferred)
  const data = providers?.[region]

  return (
    <section aria-labelledby="where-to-watch" className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="where-to-watch" className="text-lg font-bold">Where to watch</h2>
        {regions.length > 0 && (
          <Select aria-label="Country" value={region} onChange={(e) => setRegion(e.target.value)} wrapClassName="w-48" className="h-9 text-sm">
            {regions.map((r) => <option key={r} value={r}>{regionName(r)}</option>)}
          </Select>
        )}
      </div>
      {!data ? (
        <p className="text-sm text-muted">No streaming options found for {regionName(region)} yet. Try another country.</p>
      ) : (
        <div className="space-y-4">
          {GROUPS.map(({ key, label }) => {
            const list = (data[key] as Provider[] | undefined) ?? []
            if (!list.length) return null
            return (
              <div key={key}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{label}</h3>
                <ul className="flex flex-wrap gap-2">
                  {[...list].sort((a, b) => a.display_priority - b.display_priority).map((p) => (
                    <li key={p.provider_id}>
                      <a href={data.link} target="_blank" rel="noopener noreferrer" title={`${title} on ${p.provider_name}`}
                        className="block overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-2 hover:ring-accent">
                        {logoUrl(p.logo_path) ? <img src={logoUrl(p.logo_path)!} alt={p.provider_name} className="h-11 w-11" loading="lazy" />
                          : <span className="grid h-11 w-11 place-items-center text-xs">{p.provider_name.slice(0, 2)}</span>}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          {data.link && (
            <a href={data.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent">
              Availability data by JustWatch <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          )}
        </div>
      )}
    </section>
  )
}
