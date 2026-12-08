import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Bookmark, Clapperboard, Film, Home, LogOut, Moon, Search, Settings, Shield, Sun, Tv, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { cn, errorMessage } from '@/lib/utils'
import { buttonClass } from '@/components/ui/buttonClass'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from './Logo'

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/movies', label: 'Movies', icon: Film },
  { to: '/tv', label: 'TV Shows', icon: Tv },
  { to: '/free', label: 'Watch Free', icon: Clapperboard },
  { to: '/library', label: 'My List', icon: Bookmark },
] as const

function UserMenu() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  if (!user) return <Link to="/login" className={buttonClass('primary', 'sm')}>Sign in</Link>
  const name = profile?.display_name || user.email?.split('@')[0] || 'You'

  const item = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-surface-2'
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" className="rounded-full ring-2 ring-transparent transition hover:ring-accent">
        <Avatar name={name} url={profile?.avatar_url} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 w-60 rounded-2xl border border-line bg-surface p-2 text-fg shadow-2xl animate-fade-in">
          <div className="border-b border-line px-3 pb-3 pt-1">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <div className="pt-2" onClick={() => setOpen(false)}>
            <Link role="menuitem" to="/library" className={item}><Bookmark className="h-4 w-4" aria-hidden />My List & history</Link>
            <Link role="menuitem" to="/account" className={item}><Settings className="h-4 w-4" aria-hidden />Account settings</Link>
            {isAdmin && <Link role="menuitem" to="/admin" className={item}><Shield className="h-4 w-4" aria-hidden />Admin dashboard</Link>}
            <button role="menuitem" className={cn(item, 'text-danger')} onClick={async () => {
              try { await signOut(); toast.success('Signed out'); navigate('/') } catch (e) { toast.error(errorMessage(e)) }
            }}><LogOut className="h-4 w-4" aria-hidden />Sign out</button>
          </div>
        </div>
      )}
    </div>
  )
}

function SearchBox({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const initial = location.pathname === '/search' ? new URLSearchParams(location.search).get('q') ?? '' : ''
  const [q, setQ] = useState(initial)
  const [synced, setSynced] = useState(initial)
  if (synced !== initial) { setSynced(initial); setQ(initial) }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const term = q.trim().slice(0, 100)
    if (!term) return
    navigate(`/search?q=${encodeURIComponent(term)}`)
    onDone?.()
  }
  return (
    <form role="search" onSubmit={submit} className="relative w-full">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} placeholder="Search movies, shows, people…" aria-label="Search"
        className="h-10 w-full rounded-full border border-line bg-surface/80 pl-10 pr-4 text-sm text-fg backdrop-blur placeholder:text-muted focus:border-accent focus:outline-none" />
    </form>
  )
}

export function Navbar() {
  const { resolved, toggle } = useTheme()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [mobileSearch, setMobileSearch] = useState(false)
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) { setLastPath(location.pathname); setMobileSearch(false) }
  const overHero = location.pathname === '/' || /^\/(movie|tv)\/\d+/.test(location.pathname)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const solid = scrolled || !overHero
  return (
    <>
      <header className={cn('fixed inset-x-0 top-0 z-50 transition-colors duration-300',
        solid ? 'bg-bg/95 shadow-[0_2px_12px_rgba(0,0,0,0.5)] backdrop-blur-xl' : 'bg-gradient-to-b from-black/80 via-black/40 to-transparent text-white')}>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg">Skip to content</a>
        <nav className="container-page flex h-16 items-center gap-4 lg:gap-8" aria-label="Main">
          <Logo />
          <ul className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map(({ to, label, ...l }) => (
              <li key={to}>
                <NavLink to={to} end={'end' in l} className={({ isActive }) => cn('px-3 py-2 text-sm transition-colors',
                  isActive ? 'font-bold text-fg' : solid ? 'text-muted hover:text-fg' : 'text-white/75 hover:text-white', !solid && isActive && 'text-white')}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden w-72 md:block"><SearchBox /></div>
            <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2/40 md:hidden" aria-label={mobileSearch ? 'Close search' : 'Open search'} onClick={() => setMobileSearch((s) => !s)}>
              {mobileSearch ? <X className="h-5 w-5" aria-hidden /> : <Search className="h-5 w-5" aria-hidden />}
            </button>
            <button onClick={toggle} className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2/40" aria-label={`Switch to ${resolved === 'dark' ? 'light' : 'dark'} mode`}>
              {resolved === 'dark' ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
            </button>
            <UserMenu />
          </div>
        </nav>
        {mobileSearch && <div className="container-page pb-3 md:hidden"><SearchBox onDone={() => setMobileSearch(false)} /></div>}
      </header>

      {/* Mobile bottom navigation */}
      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <ul className="grid grid-cols-5">
          {NAV_LINKS.map(({ to, label, icon: Icon, ...l }) => (
            <li key={to}>
              <NavLink to={to} end={'end' in l} className={({ isActive }) => cn('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-accent' : 'text-muted')}>
                <Icon className="h-5 w-5" aria-hidden />{label.replace('Watch ', '')}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

