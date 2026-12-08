import { Check, Plus } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Button, type ButtonProps } from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useToggleWatchlist, useWatchlist, type WatchlistTarget } from '@/hooks/useWatchlist'

export function WatchlistButton({ target, ...rest }: { target: WatchlistTarget } & Omit<ButtonProps, 'onClick'>) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { data } = useWatchlist()
  const toggle = useToggleWatchlist()
  const saved = Boolean(data?.some((e) => e.media_type === target.media_type && e.tmdb_id === target.tmdb_id))

  return (
    <Button
      {...rest}
      aria-pressed={saved}
      disabled={toggle.isPending}
      onClick={() => {
        if (!user) return navigate(`/login?next=${encodeURIComponent(location.pathname)}`)
        toggle.mutate({ target, saved })
      }}
    >
      {saved ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
      {saved ? 'In My List' : 'My List'}
    </Button>
  )
}
