import { Seo } from '@/components/layout/Seo'
import { APP_NAME } from '@/lib/config'

export default function About() {
  return (
    <div className="container-page max-w-3xl pb-10 pt-24">
      <Seo title="About, terms & privacy" description={`How ${APP_NAME} works, where our films come from, and how we handle your data.`} />
      <h1 className="mb-8 text-3xl font-extrabold sm:text-4xl">About {APP_NAME}</h1>
      <div className="space-y-8 leading-relaxed text-muted [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-fg">
        <section>
          <h2>What we are</h2>
          <p>{APP_NAME} helps you discover movies and TV shows, keep a watchlist, read and write reviews, and find out where each title is legally available to stream in your country. Every title page has its official trailer.</p>
        </section>
        <section>
          <h2>What you can watch here</h2>
          <p><strong className="text-fg">Free films</strong> come from the Internet Archive’s Feature Films collection of public-domain and freely licensed works. <strong className="text-fg">Titles streaming on {APP_NAME}</strong> are uploaded by our team only where we hold distribution rights. We never host or link to unauthorized copies of copyrighted films.</p>
        </section>
        <section>
          <h2>Copyright & takedowns</h2>
          <p>If you believe any content on {APP_NAME} infringes your rights, email the site operator with the page URL and proof of ownership, and we will review and remove it promptly.</p>
        </section>
        <section>
          <h2>Privacy</h2>
          <p>We store your account email, profile, watchlist, reviews and playback progress so your library works across devices. We don’t sell your data. You can clear your watch history at any time from My List, and request account deletion by contacting us.</p>
        </section>
        <section>
          <h2>Data sources</h2>
          <p>Movie and TV metadata and images are provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability is provided by JustWatch via TMDB.</p>
        </section>
      </div>
    </div>
  )
}
