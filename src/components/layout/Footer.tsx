import { Link } from 'react-router-dom'
import { APP_NAME } from '@/lib/config'
import { Logo } from './Logo'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line pb-24 pt-12 lg:pb-12">
      <div className="container-page grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-sm text-muted">Discover what to watch, track your list, and stream public-domain classics and licensed films — legally and free.</p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Browse</h3>
          <ul className="space-y-2 text-sm text-muted">
            <li><Link className="hover:text-fg" to="/movies">Movies</Link></li>
            <li><Link className="hover:text-fg" to="/tv">TV Shows</Link></li>
            <li><Link className="hover:text-fg" to="/free">Watch free</Link></li>
            <li><Link className="hover:text-fg" to="/search">Search</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">You</h3>
          <ul className="space-y-2 text-sm text-muted">
            <li><Link className="hover:text-fg" to="/library">My List</Link></li>
            <li><Link className="hover:text-fg" to="/account">Account</Link></li>
            <li><Link className="hover:text-fg" to="/about">About & legal</Link></li>
          </ul>
        </div>
        <div className="text-xs text-muted">
          <img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" className="mb-3 h-4" loading="lazy" />
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB. Free films are streamed from the Internet Archive.</p>
        </div>
      </div>
      <p className="container-page mt-10 text-xs text-muted">© {YEAR} {APP_NAME}. All rights reserved.</p>
    </footer>
  )
}
