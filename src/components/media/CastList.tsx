import { Link } from 'react-router-dom'
import { User } from 'lucide-react'
import { profileUrl } from '@/lib/utils'
import type { CastMember } from '@/types/tmdb'
import { Row } from './Row'

export function CastList({ cast }: { cast: CastMember[] }) {
  if (!cast.length) return null
  return (
    <Row title="Top cast">
      {cast.slice(0, 20).map((c) => {
        const role = c.character ?? c.roles?.[0]?.character
        const img = profileUrl(c.profile_path)
        return (
          <Link key={c.id} to={`/person/${c.id}`} className="group w-28 shrink-0 snap-start text-center sm:w-32">
            <div className="mx-auto aspect-square w-24 overflow-hidden rounded-full bg-surface-2 ring-2 ring-transparent transition group-hover:ring-accent sm:w-28">
              {img ? <img src={img} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
                : <User className="m-auto mt-6 h-12 w-12 text-muted" aria-hidden />}
            </div>
            <p className="mt-2 line-clamp-1 text-sm font-semibold group-hover:text-accent">{c.name}</p>
            {role && <p className="line-clamp-1 text-xs text-muted">{role}</p>}
          </Link>
        )
      })}
    </Row>
  )
}
