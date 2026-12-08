# ReelBox

A production-ready movie & TV streaming platform. Discover everything on TMDB, watch trailers, track a watchlist, write reviews, see **where to watch legally** in your country, and stream **full-length films in-app**: thousands of public-domain classics, plus any videos you hold the rights to.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · TanStack Query · React Router 7 · Supabase (Auth, Postgres + RLS, Storage, Edge Functions)

---

## Features

| Area | What's included |
|---|---|
| **Discover** | Rotating hero, trending, now playing, popular, top rated, upcoming and airing-today rows (each lazy-loaded) |
| **Browse** | Movies and TV pages with genre chips, sort, year, rating and language filters (Yoruba, Igbo and Hausa included), infinite scroll, and URL-synced filters you can share |
| **Search** | Debounced multi-search across titles, people and free films, with Movie/TV tabs |
| **Title pages** | Backdrop hero, trailer modal, cast, director and writers, certification, runtime, budget/box office, TV season and episode browser, recommendations, similar titles, IMDb link |
| **Where to watch** | Netflix, Prime and others per country (stream, free, rent, buy) via TMDB/JustWatch. Defaults to Nigeria, uses the user's saved country |
| **Watch free** | Public-domain feature films from the Internet Archive, with search, genres and sort, streamed in the ReelBox player |
| **Licensed uploads** | Admins upload videos (resumable, up to 5 GB, with a progress bar). They stream from private storage via signed URLs, and can link to a TMDB title to add a "Watch now" button |
| **Player** | Custom controls, ±10s seek, buffered bar, hover time preview, speed and quality switching, subtitles, picture-in-picture, fullscreen with landscape lock on phones, keyboard shortcuts, saved volume and speed, automatic fallback to the next source on error |
| **Continue watching** | Progress is saved to Supabase when signed in (localStorage for guests) and resumes where you stopped |
| **Library** | My List (movie/TV filter), watch history (remove or clear), my reviews |
| **Reviews** | 1–10 ratings with written reviews, average score, pagination, edit or delete your own. Admins can moderate |
| **Auth** | Email/password with a strength meter, Google, GitHub, email confirmation, forgot/reset password, protected and admin routes, safe `?next=` redirects |
| **Account** | Avatar upload, display name, unique username, country, theme (dark, light or system), password change |
| **Admin** | Stats, search, publish/unpublish, edit, delete (removes the file too), auto-fill from TMDB, artwork upload, a required distribution-rights note |
| **UX** | Dark and light mode with no flash on load, skeleton loaders, empty and error states with retry, toasts, mobile bottom nav, skip link, focus-trapped modals, ARIA labels, reduced-motion support |
| **SEO** | Per-page title, description, canonical, Open Graph and Twitter tags, JSON-LD (`Movie`, `TVSeries`, `Person`, `WebSite` + SearchAction), robots.txt, web manifest |
| **Performance** | Route-level code splitting, vendor chunks, lazy rows and images, query caching, CDN cache headers on the proxies |

---

## Setup (about 10 minutes)

### 1. Get a TMDB token
Create a free account at https://www.themoviedb.org → Settings → API, and copy the **API Read Access Token** (v4).

### 2. Supabase
```bash
npm i -g supabase            # or use npx supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF

supabase db push             # applies supabase/migrations (all tables prefixed rb_, safe in a shared project)
supabase secrets set TMDB_READ_TOKEN=your_tmdb_v4_token
supabase secrets set ALLOWED_ORIGINS=http://localhost:5173,https://your-domain.com
supabase functions deploy tmdb
supabase functions deploy archive
```
No CLI? Paste `supabase/migrations/20261207000000_reelbox_init.sql` into the SQL editor, then create the two functions in the dashboard. Turn **"Verify JWT" off** for both, because they serve public data and are rate limited in code.

### 3. Auth settings (Supabase dashboard → Authentication)
- **URL Configuration:** set Site URL to your domain, and add `http://localhost:5173/**` and `https://your-domain.com/**` to Redirect URLs.
- **Providers:** enable Google and/or GitHub with their client IDs. Social login is optional, and email works without it.

### 4. Run
```bash
cp .env.example .env        # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

### 5. Make yourself an admin
Sign up in the app, then run this in the SQL editor:
```sql
update public.rb_profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```
The **Admin dashboard** link then appears in your avatar menu.

---

## Deploy
- **Vercel:** import the repo, add the `VITE_*` env vars, and deploy. `vercel.json` handles SPA routing, security headers and asset caching.
- **Netlify:** `public/_redirects` handles SPA routing. Build command `npm run build`, publish directory `dist`.

Remember to add your production domain to Supabase redirect URLs and `ALLOWED_ORIGINS`.

---

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Type-check and production build |
| `npm run lint` | oxlint |
| `npm test` | Unit tests (Vitest) |
| `npm run test:db` | Applies the migration to an embedded Postgres and verifies every RLS rule |

---

## Security model
- **TMDB token never reaches the browser.** The `tmdb` Edge Function proxies only allowlisted read endpoints and parameters, forces `include_adult=false`, caches responses and rate-limits by IP.
- **Row Level Security on every table.** Users can only read or write their own watchlist, history and reviews. Reviews and profiles are publicly readable.
- **Roles can't be self-assigned.** Users may update only `username`, `display_name`, `avatar_url` and `region`. The `role` column is writable only via SQL or the service role.
- **Videos live in a private bucket.** Playback uses 4-hour signed URLs, and only *published* videos can be signed. Drafts are visible to admins only.
- **Inputs are validated** on the client (zod) and enforced again by database `CHECK` constraints (lengths, formats, rating range, https-only URLs).
- **No open redirects.** `?next=` accepts relative paths only.

## Content & legal
ReelBox streams only public-domain or freely licensed films (Internet Archive, Feature Films collection) and videos you upload with a recorded rights note. It does **not** embed third-party piracy sources. To block a specific Archive item, set `ARCHIVE_BLOCKLIST=id1,id2` as a function secret. Keep the TMDB attribution in the footer; their terms require it.

## Project structure
```
src/
  components/  layout/ (navbar, footer, guards, SEO) · media/ (cards, rows, hero, reviews…) · player/ · ui/
  context/     Auth + Theme providers
  hooks/       watchlist, playback progress, infinite scroll, debounce
  pages/       Home, Browse, FreeMovies, Search, TitleDetail, Person, Watch*, Library, Account, About, auth/, admin/
  services/    tmdb, archive, library, videos, upload (resumable), profile, http
  types/
supabase/
  migrations/  schema, RLS, storage buckets & policies
  functions/   tmdb + archive proxies
  tests/       RLS verification
```

## Assumptions made
- Brand name **ReelBox** (change `APP_NAME` in `src/lib/config.ts`, plus `index.html` and `public/manifest.webmanifest`).
- Default "where to watch" country is **Nigeria** (`VITE_DEFAULT_REGION`).
- Tables are prefixed `rb_` so the app can share an existing Supabase project.
